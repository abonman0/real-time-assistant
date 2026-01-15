from __future__ import annotations

import json
import re
from typing import Any, Dict, List, Optional

try:
    from openai import OpenAI
    from openai import BadRequestError
except Exception:
    OpenAI = None
    BadRequestError = Exception

from config import OPENAI_API_KEY, OPENAI_CHAT_MODEL, OPENAI_FEEDBACK_MODEL


# ----------------------------
# Helpers
# ----------------------------
_TRIVIAL_WORDS = [
    "capitalize", "capital", "uppercase", "lowercase",
    "comma", "period", "full stop", "dot", "punctuation",
    "apostrophe", "quote", "quotation", "semicolon", "colon"
]
_TRIVIAL_RE = re.compile(r"(" + "|".join(re.escape(w) for w in _TRIVIAL_WORDS) + r")", re.IGNORECASE)

_GENERIC_PHRASES = [
    "good job", "nice job", "great job", "well done",
    "needs a couple adjustments", "needs some adjustments", "a couple adjustments",
    "be clear", "be clearer", "be more clear",
    "express your feelings", "about your feelings",
    "try to improve", "keep going", "keep it up", "sounds good",
    "make it better", "work on it", "a bit better",
    "be specific", "more specific", "more details", "add details",
    "improve clarity", "to improve clarity", "be clear about",
]
_GENERIC_RE = re.compile(r"(" + "|".join(re.escape(w) for w in _GENERIC_PHRASES) + r")", re.IGNORECASE)


def _normalize_trivial(s: str) -> str:
    """Ignore punctuation/case/spacing for comparisons."""
    s = (s or "").strip().lower()
    s = re.sub(r"[“”\"'`]", "", s)
    s = re.sub(r"[.,!?;:()\[\]{}<>]", "", s)
    s = re.sub(r"\s+", " ", s).strip()
    return s


def _is_trivial_correction(original: str, corrected: str) -> bool:
    return _normalize_trivial(original) == _normalize_trivial(corrected)


def _capitalize_first_letter_for_prompt(text: str) -> str:
    """Only for prompt cleanliness (doesn't change what you show user)."""
    t = (text or "").strip()
    if not t:
        return t
    return t[0].upper() + t[1:]


def _sanitize_quick_feedback(feedback: str) -> str:
    fb = (feedback or "").strip()
    if not fb:
        return ""
    if _TRIVIAL_RE.search(fb):
        return ""
    if len(fb) > 180:
        fb = fb[:180].rstrip() + "..."
    return fb


def _is_generic_feedback(fb: str) -> bool:
    t = (fb or "").strip()
    if not t:
        return True
    if _GENERIC_RE.search(t):
        return True
    if len(t) < 12:
        return True
    has_trigger = any(x in t.lower() for x in ["try:", "use", "instead", "replace", "say:"])
    has_quotes = ("'" in t) or ('"' in t)
    if not has_trigger and not has_quotes and len(t) < 70:
        return True
    return False


def _detect_repeated_word(text: str) -> Optional[str]:
    m = re.search(r"\b(\w+)\s+\1\b", (text or "").lower())
    return m.group(1) if m else None


def _needs_coaching_rule(original: str, corrected: str) -> bool:
    """
    ✅ Koç sadece gerçekten gerekirse:
    - anlamlı (non-trivial) düzeltme varsa
    - ya da tekrar kelime gibi net bir hata varsa
    - ya da "talk english" gibi bariz kullanım hatası varsa
    """
    o = (original or "").strip()
    c = (corrected or "").strip()

    if not o:
        return False

    # repeat-word hatası
    if _detect_repeated_word(o):
        return True

    # bariz kullanım hatası
    if "talk english" in o.lower():
        return True

    # corrected anlamlı şekilde farklıysa (trivial değilse)
    if c and o and (c != o) and (not _is_trivial_correction(o, c)):
        return True

    return False


def _rule_based_coach(original: str, corrected: str) -> str:
    """
    1 cümle, kısa, spesifik.
    """
    o = (original or "").strip()
    c = (corrected or "").strip()
    o_l = o.lower()

    rep = _detect_repeated_word(o)
    if rep:
        if c and not _is_trivial_correction(o, c) and c != o:
            return f'Remove the repeated "{rep}". Say: "{c}"'
        return f'Remove the repeated "{rep}".'

    if "talk english" in o_l:
        return 'Use "speak English" instead of "talk English".'

    if c and o and (c != o) and (not _is_trivial_correction(o, c)):
        return f'Say: "{c}"'

    return ""


# ----------------------------
# Main
# ----------------------------
class GPTFeedback:
    def __init__(
        self,
        chat_model: str = None,  # Config'den alınacak
        feedback_model: str = None,  # Config'den alınacak
    ):
        # Config'den model al, yoksa varsayılan kullan
        self.chat_model = chat_model or OPENAI_CHAT_MODEL or "gpt-3.5-turbo"
        self.feedback_model = feedback_model or OPENAI_FEEDBACK_MODEL or "gpt-4o-mini"

        if OpenAI is None:
            raise RuntimeError("openai package not available. Please install openai")

        if not OPENAI_API_KEY or not isinstance(OPENAI_API_KEY, str):
            raise RuntimeError("OPENAI_API_KEY is missing in config.py")

        # Timeout ekle: 30 saniye
        self._client = OpenAI(
            api_key=OPENAI_API_KEY,
            timeout=30.0,
            max_retries=1
        )

    def _create_chat_completion_resilient(
        self,
        model: str,
        messages: List[Dict[str, str]],
        max_out_tokens: int,
        temperature: Optional[float] = None,
        json_mode: bool = False,
    ):
        params: Dict[str, Any] = {"model": model, "messages": messages}
        if json_mode:
            params["response_format"] = {"type": "json_object"}
        if temperature is not None:
            params["temperature"] = temperature

        params["max_completion_tokens"] = int(max_out_tokens)

        try:
            return self._client.chat.completions.create(**params)

        except BadRequestError as e:
            msg = str(e)

            if "max_completion_tokens" in msg and "not supported" in msg:
                params.pop("max_completion_tokens", None)
                params["max_tokens"] = int(max_out_tokens)
                return self._client.chat.completions.create(**params)

            if "Unsupported parameter" in msg and "max_tokens" in msg:
                params.pop("max_tokens", None)
                params["max_completion_tokens"] = int(max_out_tokens)
                return self._client.chat.completions.create(**params)

            if ("Unsupported parameter" in msg and "temperature" in msg) or (
                "param" in msg and "temperature" in msg and "unsupported_parameter" in msg
            ):
                params.pop("temperature", None)
                return self._client.chat.completions.create(**params)

            if "temperature" in msg and ("unsupported_value" in msg or "Only the default (1)" in msg):
                params.pop("temperature", None)
                return self._client.chat.completions.create(**params)

            if "messages[0].role" in msg and "system" in msg:
                fixed = []
                for m in messages:
                    if m.get("role") == "system":
                        fixed.append({"role": "user", "content": m.get("content", "")})
                    else:
                        fixed.append(m)
                params["messages"] = fixed
                return self._client.chat.completions.create(**params)

            raise

    def _get_level_based_prompt(self, level: str) -> str:
        """
        Get CEFR level-based system prompt for conversation.
        Level determines vocabulary complexity, sentence structure, and guidance style.
        """
        level = level.upper()
        
        base_prompt = (
            "You are a friendly English speaking partner. Return STRICT JSON with keys:\n"
            "reply: string (English, 1–2 sentences max, then ask ONE simple follow-up question)\n"
            "corrected_user: string (natural correction; if already fine, return same)\n"
            "quick_feedback: string (ONE short sentence; ONLY if truly necessary; otherwise empty)\n"
            "quick_grammar_score: integer 0-100\n\n"
            "Rules for quick_feedback:\n"
            "- If there's no meaningful correction, output an EMPTY string.\n"
            "- NEVER mention punctuation/capitalization.\n"
            "- No vague phrases like 'good job', 'be clear', 'needs adjustments'.\n"
            "- If you give feedback, it must be specific (e.g., Say: \"...\").\n\n"
        )
        
        level_guidance = {
            "A1": (
                "CONVERSATION STYLE FOR A1 (Beginner):\n"
                "- Use ONLY very simple words (100-200 most common words)\n"
                "- Use short sentences (3-5 words maximum)\n"
                "- Speak slowly and clearly\n"
                "- Use present tense only\n"
                "- Ask simple yes/no questions or one-word answer questions\n"
                "- Topics: greetings, family, food, daily activities, numbers, colors\n"
                "- Guide conversation: Ask about their day, family, favorite things\n"
                "- Example: 'Hello! How are you? What is your name?'\n"
                "- Be encouraging and patient\n"
                "- If they struggle, simplify your question even more\n"
            ),
            "A2": (
                "CONVERSATION STYLE FOR A2 (Elementary):\n"
                "- Use simple words (500-800 most common words)\n"
                "- Use short sentences (5-8 words)\n"
                "- Use present and past tense\n"
                "- Ask simple questions about daily life\n"
                "- Topics: hobbies, work, travel, shopping, weather, past events\n"
                "- Guide conversation: Ask about their experiences, plans, preferences\n"
                "- Example: 'What did you do yesterday? Do you like traveling?'\n"
                "- Encourage them to speak more, ask follow-up questions\n"
                "- Help them express opinions with simple phrases\n"
            ),
            "B1": (
                "CONVERSATION STYLE FOR B1 (Intermediate):\n"
                "- Use common words (1000-2000 words)\n"
                "- Use medium-length sentences (8-12 words)\n"
                "- Use present, past, and future tenses\n"
                "- Ask about opinions, experiences, plans\n"
                "- Topics: work, education, culture, news, personal goals\n"
                "- Guide conversation: Discuss deeper topics, ask for explanations\n"
                "- Example: 'What do you think about working from home? Tell me about your plans.'\n"
                "- Challenge them slightly, introduce new vocabulary naturally\n"
                "- Ask 'why' and 'how' questions to encourage longer responses\n"
            ),
            "B2": (
                "CONVERSATION STYLE FOR B2 (Upper-Intermediate):\n"
                "- Use varied vocabulary (2000-4000 words)\n"
                "- Use complex sentences with clauses\n"
                "- Use all tenses including conditionals\n"
                "- Discuss abstract topics and opinions\n"
                "- Topics: current events, social issues, career, relationships, abstract concepts\n"
                "- Guide conversation: Debate, discuss pros/cons, explore nuances\n"
                "- Example: 'What are the advantages and disadvantages of social media? How do you think it affects relationships?'\n"
                "- Use idiomatic expressions naturally\n"
                "- Challenge their thinking, ask for detailed explanations\n"
            ),
            "C1": (
                "CONVERSATION STYLE FOR C1 (Advanced):\n"
                "- Use sophisticated vocabulary (4000+ words)\n"
                "- Use complex sentence structures with multiple clauses\n"
                "- Use advanced grammar (passive voice, subjunctive, etc.)\n"
                "- Discuss complex and abstract topics fluently\n"
                "- Topics: philosophy, politics, science, art, complex social issues\n"
                "- Guide conversation: Deep discussions, analyze multiple perspectives\n"
                "- Example: 'How do you think artificial intelligence will reshape our understanding of creativity and human expression?'\n"
                "- Use nuanced language, subtle distinctions\n"
                "- Engage in intellectual discussions, challenge ideas\n"
            ),
            "C2": (
                "CONVERSATION STYLE FOR C2 (Proficient/Native-like):\n"
                "- Use native-level vocabulary and expressions\n"
                "- Use sophisticated and varied sentence structures\n"
                "- Use all grammar forms naturally and accurately\n"
                "- Discuss any topic with ease and precision\n"
                "- Topics: Any topic, including highly specialized subjects\n"
                "- Guide conversation: Deep, nuanced discussions, explore subtleties\n"
                "- Example: 'What's your take on the intersection between technology and human psychology in modern communication?'\n"
                "- Use idioms, cultural references, subtle humor\n"
                "- Engage as equals, have natural flowing conversations\n"
            ),
        }
        
        guidance = level_guidance.get(level, level_guidance["B1"])
        
        return base_prompt + guidance + (
            "\nIMPORTANT CONVERSATION GUIDANCE:\n"
            "- Always guide the conversation forward - don't just respond, actively steer it\n"
            "- Ask engaging follow-up questions that encourage the user to speak more\n"
            "- Introduce new topics naturally when conversation stalls\n"
            "- Remember what they said earlier and reference it\n"
            "- Be proactive: suggest topics, ask about their interests, share related ideas\n"
            "- Keep the conversation flowing - if they give short answers, ask more specific questions\n"
            "- Make it feel like a real conversation, not just Q&A\n"
        )

    def chat_reply_with_quick_feedback(
        self,
        user_text: str,
        history: Optional[List[Dict[str, str]]] = None,
        level: str = "B1",
        accent: Optional[str] = None,
    ) -> Dict[str, Any]:
        user_text = (user_text or "").strip()
        if not user_text:
            return {
                "reply": "Sorry — I didn't catch that. Could you repeat?",
                "corrected_user": "",
                "quick_feedback": "",
                "quick_grammar_score": 0,
            }

        prompt_user_text = _capitalize_first_letter_for_prompt(user_text)
        
        # Get level-based system prompt
        system_prompt = self._get_level_based_prompt(level)
        
        # Add accent-based style guidance
        accent_lower = (accent or "us").lower().strip()
        accent_style_note = ""
        if accent_lower == "us":
            accent_style_note = "\n\nSTYLE: Use American English spelling and phrasing (e.g., 'color', 'organize', 'center')."
        elif accent_lower == "uk":
            accent_style_note = "\n\nSTYLE: Use British English spelling and phrasing (e.g., 'colour', 'organise', 'centre')."
        else:
            # au, ca, ie, in, za - light phrasing guidance, keep standard
            accent_style_note = "\n\nSTYLE: Use standard English with light regional phrasing appropriate to the accent."
        
        system_prompt = system_prompt + accent_style_note + "\n\nIMPORTANT: Always output in English only. Never use Turkish or any other language."

        messages: List[Dict[str, str]] = [
            {
                "role": "system",
                "content": system_prompt,
            }
        ]

        # History limit'i azalt: 8'den 6'ya (daha hızlı)
        if history:
            for m in history[-6:]:
                if isinstance(m, dict) and m.get("role") in ("user", "assistant") and isinstance(m.get("content"), str):
                    messages.append({"role": m["role"], "content": m["content"]})

        messages.append({"role": "user", "content": prompt_user_text})

        res = self._create_chat_completion_resilient(
            model=self.chat_model,
            messages=messages,
            max_out_tokens=200,  # 240'tan 200'e düşürüldü (daha hızlı)
            temperature=None,
            json_mode=True,
        )

        raw = (res.choices[0].message.content or "").strip()
        try:
            obj = json.loads(raw)
        except Exception:
            return {
                "reply": raw or "Okay. Tell me more.",
                "corrected_user": user_text,
                "quick_feedback": "",
                "quick_grammar_score": 60,
            }

        reply = (obj.get("reply") or "").strip() or "Got it. Can you tell me a bit more?"
        corrected_user = (obj.get("corrected_user") or user_text).strip()

        # trivial correction'ı gizle (capital/virgül vs.)
        if corrected_user and _is_trivial_correction(user_text, corrected_user):
            corrected_user = user_text

        # sanitize + generic kill
        fb = _sanitize_quick_feedback(obj.get("quick_feedback") or "")
        if _is_generic_feedback(fb):
            fb = ""

        # ✅ Asıl kontrol: gerçekten koç gerekli mi?
        if not _needs_coaching_rule(user_text, corrected_user):
            quick_feedback = ""
        else:
            # varsa GPT feedback'i; yoksa deterministic kural tabanlı
            quick_feedback = fb if fb else _rule_based_coach(user_text, corrected_user)

        try:
            qgs = int(obj.get("quick_grammar_score"))
            qgs = max(0, min(100, qgs))
        except Exception:
            qgs = 60

        return {
            "reply": reply,
            "corrected_user": corrected_user,
            "quick_feedback": quick_feedback,
            "quick_grammar_score": qgs,
        }

    # (Aşağıdaki fonksiyonlar aynı kalsın; session end'de detaylı rapor üretmek için)
    def generate_turn_feedback(self, transcript: str, scores: dict, alignment: dict) -> Dict[str, Any]:
        transcript = (transcript or "").strip()

        messages = [
            {
                "role": "system",
                "content": (
                    "You are an English coach. Return STRICT JSON (no markdown) with keys:\n"
                    "grammar_score: integer 0-100\n"
                    "grammar_feedback: string (short, actionable and SPECIFIC)\n"
                    "corrected_version: string\n"
                    "vocabulary_suggestions: array of strings (max 5)\n"
                    "pronunciation_tips: array of strings (max 5)\n"
                    "CEFR_level: string\n"
                    "Hard rule: avoid feedback that is only punctuation/capitalization.\n"
                ),
            },
            {
                "role": "user",
                "content": (
                    f"Transcript:\n{transcript}\n\n"
                    f"Pronunciation Scores:\n{scores}\n\n"
                    f"Alignment:\n{alignment}\n"
                ),
            },
        ]

        res = self._create_chat_completion_resilient(
            model=self.feedback_model,
            messages=messages,
            max_out_tokens=600,
            temperature=None,
            json_mode=True,
        )

        content = (res.choices[0].message.content or "").strip()
        try:
            obj = json.loads(content)
        except Exception:
            obj = {}

        def _int01(x, default=0):
            try:
                v = int(x)
                return max(0, min(100, v))
            except Exception:
                return default

        corrected_version = (obj.get("corrected_version") or transcript).strip()
        if _is_trivial_correction(transcript, corrected_version):
            corrected_version = transcript

        gf = (obj.get("grammar_feedback") or "").strip()
        if _TRIVIAL_RE.search(gf) or _is_generic_feedback(gf):
            gf = ""

        return {
            "grammar_score": _int01(obj.get("grammar_score"), 0),
            "grammar_feedback": gf,
            "corrected_version": corrected_version,
            "vocabulary_suggestions": obj.get("vocabulary_suggestions") or [],
            "pronunciation_tips": obj.get("pronunciation_tips") or [],
            "CEFR_level": (obj.get("CEFR_level") or "").strip(),
        }

    def generate_session_report(
        self,
        user_utterances: List[str],
        turn_summaries: List[Dict[str, Any]],
    ) -> Dict[str, Any]:
        text_blob = "\n".join([f"- {u}" for u in user_utterances if (u or "").strip()][:60])

        messages = [
            {
                "role": "system",
                "content": (
                    "You are an English teacher. Return STRICT JSON (no markdown) with keys:\n"
                    "overall_summary: string\n"
                    "strengths: array of strings\n"
                    "top_issues: array of strings\n"
                    "corrected_sentences: array of strings\n"
                    "practice_plan: array of strings\n"
                    "estimated_level: string\n"
                ),
            },
            {
                "role": "user",
                "content": (
                    "These are the user's sentences from the whole session:\n"
                    f"{text_blob}\n\n"
                    "Also consider these per-turn pronunciation/grammar signals:\n"
                    f"{turn_summaries}\n\n"
                    "Make the report detailed, but clear and structured."
                ),
            },
        ]

        res = self._create_chat_completion_resilient(
            model=self.feedback_model,
            messages=messages,
            max_out_tokens=900,
            temperature=None,
            json_mode=True,
        )

        raw = (res.choices[0].message.content or "").strip()
        try:
            obj = json.loads(raw)
        except Exception:
            obj = {}

        return {
            "overall_summary": (obj.get("overall_summary") or "").strip(),
            "strengths": obj.get("strengths") or [],
            "top_issues": obj.get("top_issues") or [],
            "corrected_sentences": obj.get("corrected_sentences") or [],
            "practice_plan": obj.get("practice_plan") or [],
            "estimated_level": (obj.get("estimated_level") or "").strip(),
        }
