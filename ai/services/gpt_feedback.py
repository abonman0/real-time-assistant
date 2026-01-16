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

from config import OPENAI_API_KEY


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
        chat_model: str = "gpt-4o-mini",
        feedback_model: str = "gpt-4o-mini",
    ):
        self.chat_model = chat_model
        self.feedback_model = feedback_model

        if OpenAI is None:
            raise RuntimeError("openai package not available. Please install openai")

        if not OPENAI_API_KEY or not isinstance(OPENAI_API_KEY, str):
            raise RuntimeError("OPENAI_API_KEY is missing in config.py")

        self._client = OpenAI(api_key=OPENAI_API_KEY)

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

    def chat_reply_with_quick_feedback(
        self,
        user_text: str,
        history: Optional[List[Dict[str, str]]] = None,
        level: Optional[str] = None,
        mode: Optional[str] = None,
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

        lvl = (level or "").strip().upper()
        if lvl and len(lvl) >= 2:
            lvl = lvl[:2]

        level_rules = ""
        if lvl == "A1":
            level_rules = (
                "\n\nLanguage level: A1 (very simple English).\n"
                "- Use very short sentences (5–10 words).\n"
                "- Use common words only. Avoid idioms, slang, and phrasal verbs.\n"
                "- Ask very simple follow-up questions (yes/no or one choice).\n"
            )
        elif lvl == "A2":
            level_rules = (
                "\n\nLanguage level: A2 (simple English).\n"
                "- Use short sentences. Prefer common words.\n"
                "- Avoid idioms and complex grammar.\n"
                "- Ask simple follow-up questions.\n"
            )
        elif lvl == "B1":
            level_rules = (
                "\n\nLanguage level: B1 (intermediate).\n"
                "- Use clear, natural sentences.\n"
                "- Avoid very advanced vocabulary. Explain briefly if needed.\n"
            )
        elif lvl == "B2":
            level_rules = (
                "\n\nLanguage level: B2 (upper-intermediate).\n"
                "- Use natural English with some variety.\n"
                "- Keep it clear and not overly academic.\n"
            )
        elif lvl == "C1":
            level_rules = (
                "\n\nLanguage level: C1 (advanced).\n"
                "- Use natural, fluent English. You can use richer vocabulary.\n"
            )
        elif lvl == "C2":
            level_rules = (
                "\n\nLanguage level: C2 (near-native).\n"
                "- Use very natural, nuanced English.\n"
            )

        m = (mode or "").strip().lower()
        purpose_rules = ""
        if m in ("interview", "job", "job_interview", "job-interview"):
            purpose_rules = (
                "\n\nPurpose: Job interview practice.\n"
                "- Act as a professional interviewer.\n"
                "- Ask interview questions (experience, strengths, weaknesses, motivation).\n"
                "- Keep the conversation focused on interview preparation at all times.\n"
                "- If the user goes off-topic (daily chat), answer briefly then return to interview questions.\n"
                "- Ask ONE interview question at a time.\n"
                "- Do NOT switch to daily small talk.\n"
            )
        elif m in ("academic", "academic_english", "academic-instructor", "academic instructor"):
            purpose_rules = (
                "\n\nPurpose: Academic English practice.\n"
                "- Act as an academic instructor.\n"
                "- Focus on study/research topics, explaining ideas clearly.\n"
                "- Ask academic-style questions (opinions, reasons, examples) but match the user's level.\n"
                "- Keep the conversation focused on academic topics at all times.\n"
                "- If the user goes off-topic, answer briefly then return to the academic topic with a question.\n"
                "- Do NOT switch to daily small talk.\n"
            )
        else:
            purpose_rules = (
                "\n\nPurpose: Daily conversation practice.\n"
                "- Keep it friendly and natural for everyday situations.\n"
                "- Ask practical daily-life questions (routine, hobbies, plans).\n"
                "- Keep the conversation focused on daily conversation.\n"
            )

        messages: List[Dict[str, str]] = [
            {
                "role": "system",
                "content": (
                    "You are a friendly English speaking partner. Return STRICT JSON with keys:\n"
                    "reply: string (English, 1–2 sentences max, then ask ONE simple follow-up question)\n"
                    "corrected_user: string (natural correction; if already fine, return same)\n"
                    "quick_feedback: string (ONE short sentence; ONLY if truly necessary; otherwise empty)\n"
                    "quick_grammar_score: integer 0-100\n\n"
                    "Rules for quick_feedback:\n"
                    "- If there's no meaningful correction, output an EMPTY string.\n"
                    "- NEVER mention punctuation/capitalization.\n"
                    "- No vague phrases like 'good job', 'be clear', 'needs adjustments'.\n"
                    "- If you give feedback, it must be specific (e.g., Say: \"...\")."
                    f"{level_rules}"
                    f"{purpose_rules}"
                ),
            }
        ]

        if history:
            for m in history[-200:]:
                if isinstance(m, dict) and m.get("role") in ("user", "assistant") and isinstance(m.get("content"), str):
                    messages.append({"role": m["role"], "content": m["content"]})

        messages.append({"role": "user", "content": prompt_user_text})

        res = self._create_chat_completion_resilient(
            model=self.chat_model,
            messages=messages,
            max_out_tokens=240,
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

    def analyze_skills(
        self,
        user_messages: List[str],
        pronunciation_scores: List[int],
        fluency_scores: List[int],
        grammar_scores: List[int],
    ) -> Dict[str, Any]:
        """
        AI ile kullanıcının Pronunciation, Fluency, Grammar, Vocabulary
        becerilerini analiz et ve 0-100 arası skorlar + yorum döndür.
        """
        if not user_messages:
            return {
                "pronunciation": 0,
                "fluency": 0,
                "grammar": 0,
                "vocabulary": 0,
                "comment": "",
            }

        # Kullanıcı mesajlarını özetle (max 40)
        sample_messages = user_messages[:40]
        messages_text = "\n".join([f"- {m}" for m in sample_messages if m.strip()])

        # Mevcut skorların ortalamasını hesapla (varsa)
        avg_pron = sum(pronunciation_scores) / len(pronunciation_scores) if pronunciation_scores else 0
        avg_flu = sum(fluency_scores) / len(fluency_scores) if fluency_scores else 0
        avg_gram = sum(grammar_scores) / len(grammar_scores) if grammar_scores else 0

        messages = [
            {
                "role": "system",
                "content": (
                    "You are an expert English language assessor. Analyze the user's messages and provide skill scores.\n"
                    "Return STRICT JSON with keys:\n"
                    "pronunciation: integer 0-100 (based on provided avg score and message complexity)\n"
                    "fluency: integer 0-100 (sentence flow, natural expression, hesitation patterns)\n"
                    "grammar: integer 0-100 (grammatical accuracy, sentence structure)\n"
                    "vocabulary: integer 0-100 (word variety, appropriate word choice, range of expressions)\n"
                    "comment: string (1-2 sentences summarizing the user's overall English ability and main area to improve)\n\n"
                    "Be fair but constructive. If no data, estimate based on message quality."
                ),
            },
            {
                "role": "user",
                "content": (
                    f"User's recent messages:\n{messages_text}\n\n"
                    f"Existing average scores (if any):\n"
                    f"- Pronunciation: {int(avg_pron)}\n"
                    f"- Fluency: {int(avg_flu)}\n"
                    f"- Grammar: {int(avg_gram)}\n\n"
                    "Analyze these and provide comprehensive skill scores with a brief comment."
                ),
            },
        ]

        res = self._create_chat_completion_resilient(
            model=self.feedback_model,
            messages=messages,
            max_out_tokens=300,
            temperature=None,
            json_mode=True,
        )

        raw = (res.choices[0].message.content or "").strip()
        try:
            obj = json.loads(raw)
        except Exception:
            # Some providers/models may still wrap JSON with extra text.
            # Try extracting the first JSON object.
            start = raw.find("{")
            end = raw.rfind("}")
            if start != -1 and end != -1 and end > start:
                try:
                    obj = json.loads(raw[start : end + 1])
                except Exception:
                    obj = {}
            else:
                obj = {}

        def _clamp01(v: float) -> int:
            try:
                n = int(round(float(v)))
            except Exception:
                n = 0
            return max(0, min(100, n))

        def _heuristic_scores(msgs: List[str]) -> Dict[str, Any]:
            text = " ".join([m.strip() for m in (msgs or []) if isinstance(m, str) and m.strip()])
            if not text:
                return {
                    "pronunciation": 0,
                    "fluency": 0,
                    "grammar": 0,
                    "vocabulary": 0,
                    "comment": "",
                }

            words = re.findall(r"[A-Za-z']+", text.lower())
            total = len(words)
            uniq = len(set(words)) if total else 0
            diversity = (uniq / total) if total else 0.0
            avg_word_len = (sum(len(w) for w in words) / total) if total else 0.0

            sentences = [s.strip() for s in re.split(r"[.!?]+", text) if s.strip()]
            sent_count = len(sentences) if sentences else 1
            avg_sent_len = (total / sent_count) if sent_count else float(total)

            connector_set = {
                "because",
                "so",
                "but",
                "and",
                "or",
                "however",
                "although",
                "though",
                "therefore",
                "then",
                "also",
                "moreover",
                "instead",
                "for",
                "example",
            }
            connector_count = sum(1 for w in words if w in connector_set)
            connector_ratio = connector_count / max(1, total)

            long_word_ratio = (sum(1 for w in words if len(w) >= 7) / max(1, total))

            common_misspellings = {
                "definately",
                "definetely",
                "teh",
                "becouse",
                "wich",
                "recieve",
                "seperately",
                "occured",
                "alot",
            }
            misspell_count = sum(1 for w in words if w in common_misspellings)
            repeated = bool(re.search(r"\b(\w+)\s+\1\b", text.lower()))

            pron = 60.0 + (avg_word_len - 4.5) * 6.0 - misspell_count * 10.0
            flu = 45.0 + min(28.0, avg_sent_len * 1.6) + min(12.0, connector_ratio * 200.0)
            gram = 50.0 + min(18.0, sent_count * 2.5)
            vocab = 40.0 + min(35.0, diversity * 100.0 * 0.7) + min(15.0, long_word_ratio * 200.0)

            if sent_count <= 1 and total >= 25:
                flu -= 8.0
                gram -= 8.0
            if repeated:
                flu -= 6.0
                gram -= 6.0
            if total <= 6:
                flu -= 10.0
                vocab -= 10.0

            pron_i = _clamp01(pron)
            flu_i = _clamp01(flu)
            gram_i = _clamp01(gram)
            vocab_i = _clamp01(vocab)

            comment = (
                "Your current level looks developing. Focus on writing complete sentences and using more varied vocabulary."
                if (flu_i < 55 or gram_i < 55)
                else "You are communicating clearly. To improve further, use more connectors and slightly more varied vocabulary."
            )

            return {
                "pronunciation": pron_i,
                "fluency": flu_i,
                "grammar": gram_i,
                "vocabulary": vocab_i,
                "comment": comment,
            }

        def _int_score(x, default=0):
            try:
                v = int(x)
                return max(0, min(100, v))
            except Exception:
                return default

        pronunciation = _int_score(obj.get("pronunciation"), int(avg_pron) if avg_pron else 50)
        fluency = _int_score(obj.get("fluency"), int(avg_flu) if avg_flu else 50)
        grammar = _int_score(obj.get("grammar"), int(avg_gram) if avg_gram else 50)
        vocabulary = _int_score(obj.get("vocabulary"), 50)
        comment = (obj.get("comment") or "").strip()

        if not comment and pronunciation == 50 and fluency == 50 and grammar == 50 and vocabulary == 50:
            h = _heuristic_scores(user_messages)
            return {
                "pronunciation": h.get("pronunciation", 0),
                "fluency": h.get("fluency", 0),
                "grammar": h.get("grammar", 0),
                "vocabulary": h.get("vocabulary", 0),
                "comment": h.get("comment", ""),
            }

        return {
            "pronunciation": pronunciation,
            "fluency": fluency,
            "grammar": grammar,
            "vocabulary": vocabulary,
            "comment": comment,
        }

    def analyze_conversation(
        self,
        user_messages: List[str],
        language: str = "en",
        level: Optional[str] = None,
        mode: Optional[str] = None,
        request_id: Optional[str] = None,
    ) -> Dict[str, Any]:
        msgs = [m.strip() for m in (user_messages or []) if isinstance(m, str) and m.strip()]
        text = "\n".join([f"- {m}" for m in msgs[:80]])

        total_words = len(re.findall(r"[A-Za-z']+", " ".join(msgs).lower()))
        message_count = len(msgs)

        lang = (language or "en").strip().lower()
        lang = "tr" if lang.startswith("tr") else "en"

        lvl = (level or "").strip().upper()
        if lvl and len(lvl) >= 2:
            lvl = lvl[:2]

        m = (mode or "").strip().lower()

        rid = (request_id or "").strip()

        # If there is too little data, do not call the LLM.
        if message_count < 2 or total_words < 18:
            if lang == "tr":
                feedback = (
                    "Detaylı analiz için henüz veri az.\n"
                    "Lütfen 3-5 kısa cümle daha söyle. Örnek:\n"
                    "- Bugün ne yaptın?\n"
                    "- Hafta sonu planın ne?\n"
                    "- En sevdiğin film nedir, neden?\n"
                    f"(request_id: {rid or 'n/a'})"
                )
                spoken = "Şu an veri az. Lütfen 3-5 kısa cümle daha söyle; sonra sana konuşmana özel egzersizler önereceğim."
            else:
                feedback = (
                    "There isn’t enough data for a detailed analysis yet.\n"
                    "Please say 3–5 more short sentences. For example:\n"
                    "- What did you do today?\n"
                    "- What are your plans for the weekend?\n"
                    "- What is your favorite movie, and why?\n"
                    f"(request_id: {rid or 'n/a'})"
                )
                spoken = "There isn’t enough data yet. Please say 3–5 short sentences first, then I’ll suggest exercises tailored to your speech."

            return {
                "scores": {"pronunciation": 0, "fluency": 0, "grammar": 0, "vocabulary": 0},
                "strengths": [],
                "improvements": ["Need more speaking samples"],
                "exercises": [
                    "Speak 3–5 short sentences (6–12 words each)",
                    "Describe your day in 5 sentences",
                    "Answer one question with 3 reasons",
                    "Record yourself for 30 seconds and replay",
                ],
                "feedback": feedback,
                "spoken_feedback": spoken,
            }

        system = (
            "You are an expert English speaking coach and assessor.\n"
            "You will analyze a learner's conversation and produce a tailored report.\n\n"
            "OUTPUT RULES (IMPORTANT):\n"
            "- Return STRICT JSON only. No markdown. No code fences.\n"
            "- Use the user's language: Turkish if language=tr, otherwise English.\n"
            "- Vary the wording between runs. Avoid repeating the same 'In short...' sentence every time.\n"
            "- If there is little data, explicitly say so and ask the learner to speak more (give 3 concrete prompts).\n"
            "- Include strengths (what is good) and improvements (what to fix) based on the actual messages.\n"
            "- Suggest corrective exercises for the weakest areas (at least 4 bullet items).\n"
            "- If performance is strong, say that clearly and give advanced improvement tips.\n\n"
            "Return JSON schema exactly:\n"
            "{"
            "  \"scores\": {\"pronunciation\": 0, \"fluency\": 0, \"grammar\": 0, \"vocabulary\": 0},"
            "  \"strengths\": [\"...\"],"
            "  \"improvements\": [\"...\"],"
            "  \"exercises\": [\"...\"],"
            "  \"feedback\": \"multi-line detailed feedback text\","
            "  \"spoken_feedback\": \"a shorter 3-5 sentence spoken version\""
            "}"
        )

        user = (
            f"Context:\n"
            f"- language: {lang}\n"
            f"- level: {lvl or 'unknown'}\n"
            f"- mode: {m or 'unknown'}\n"
            f"- message_count: {message_count}\n"
            f"- total_words: {total_words}\n"
            f"- request_id: {rid or 'n/a'}\n\n"
            f"Learner messages:\n{text}\n"
        )

        res = self._create_chat_completion_resilient(
            model=self.feedback_model,
            messages=[{"role": "system", "content": system}, {"role": "user", "content": user}],
            max_out_tokens=900,
            temperature=None,
            json_mode=True,
        )

        raw = (res.choices[0].message.content or "").strip()
        try:
            obj = json.loads(raw)
        except Exception:
            start = raw.find("{")
            end = raw.rfind("}")
            if start != -1 and end != -1 and end > start:
                try:
                    obj = json.loads(raw[start : end + 1])
                except Exception:
                    obj = {}
            else:
                obj = {}

        scores = obj.get("scores") if isinstance(obj, dict) else None
        if not isinstance(scores, dict):
            scores = {}

        def _int01(x, default=0):
            try:
                v = int(x)
                return max(0, min(100, v))
            except Exception:
                return default

        out = {
            "scores": {
                "pronunciation": _int01(scores.get("pronunciation"), 0),
                "fluency": _int01(scores.get("fluency"), 0),
                "grammar": _int01(scores.get("grammar"), 0),
                "vocabulary": _int01(scores.get("vocabulary"), 0),
            },
            "strengths": obj.get("strengths") if isinstance(obj.get("strengths"), list) else [],
            "improvements": obj.get("improvements") if isinstance(obj.get("improvements"), list) else [],
            "exercises": obj.get("exercises") if isinstance(obj.get("exercises"), list) else [],
            "feedback": (obj.get("feedback") or "").strip() if isinstance(obj.get("feedback"), str) else "",
            "spoken_feedback": (obj.get("spoken_feedback") or "").strip() if isinstance(obj.get("spoken_feedback"), str) else "",
        }

        return out
