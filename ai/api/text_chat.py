# api/text_chat.py

from __future__ import annotations

from fastapi import APIRouter, HTTPException, Request
from pydantic import BaseModel
from typing import Dict, Any, Optional, List

from services.session_manager import SessionManager
from services.gpt_feedback import GPTFeedback

router = APIRouter(tags=["Text Chat"])

session_manager = SessionManager()
gpt = GPTFeedback()


def safe_str(x) -> str:
    return (x or "").strip() if isinstance(x, str) else str(x).strip()


class ChatMessageRequest(BaseModel):
    user_id: str
    message: str
    session_id: Optional[str] = None
    history: Optional[List[Dict[str, str]]] = None
    level: Optional[str] = None
    mode: Optional[str] = None


class ChatStartRequest(BaseModel):
    user_id: Optional[str] = None
    session_id: Optional[str] = None


class ChatMessageResponse(BaseModel):
    ok: bool
    reply: str
    corrected_user: Optional[str] = None
    quick_feedback: Optional[str] = None
    quick_grammar_score: Optional[int] = None


@router.post("/chat/start")
async def start_chat_session(request: ChatStartRequest) -> Dict[str, Any]:
    """
    Start a new chat session. Returns session info (user_id can be used as session_id).
    """
    try:
        user_id = safe_str(request.user_id or request.session_id) or "demo"
        
        # Clear previous session if needed (optional - you can remove this if you want persistent sessions)
        # session_manager.clear_session(user_id)
        
        return {
            "ok": True,
            "session_id": user_id,
        }
    except Exception as e:
        print(f"!!! ERROR in /api/chat/start: {repr(e)}")
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/chat/message")
async def send_chat_message(request: ChatMessageRequest, http_request: Request) -> Dict[str, Any]:
    """
    Text-only chat endpoint. Takes a text message and returns AI response.
    """
    try:
        # Use session_id if provided, otherwise use user_id
        user_id = safe_str(request.session_id or request.user_id) or "demo"
        user_message = safe_str(request.message)

        if not user_message:
            raise HTTPException(status_code=400, detail="Message cannot be empty")

        print(f">>> [/api/chat/message] request received")
        print(f"  user_id: {user_id}")
        print(f"  message: {user_message[:100]}...")

        level = safe_str(request.level) if request.level is not None else ""
        if level:
            print(f"  level: {level}")

        mode = safe_str(request.mode) if request.mode is not None else ""
        if mode:
            print(f"  mode: {mode}")

        try:
            raw = await http_request.json()
            if isinstance(raw, dict):
                raw_hist = raw.get("history")
                raw_hist_len = len(raw_hist) if isinstance(raw_hist, list) else 0
                print(f"  raw_keys: {list(raw.keys())}")
                print(f"  raw_history_len: {raw_hist_len}")
            else:
                print("  raw_keys: (non-dict)")
        except Exception as e:
            print(f"  raw_json_error: {repr(e)}")

        # Add user message to session history
        session_manager.add_message(user_id, "user", user_message)

        # Get conversation history
        history = session_manager.get_history(user_id, limit=200)
        if request.history and isinstance(request.history, list):
            provided = []
            for m in request.history[-200:]:
                if (
                    isinstance(m, dict)
                    and m.get("role") in ("user", "assistant")
                    and isinstance(m.get("content"), str)
                ):
                    provided.append({"role": m["role"], "content": m["content"]})
            if provided:
                history = provided
                print(f"  provided_history_len: {len(provided)}")
            else:
                print("  provided_history_len: 0")
        else:
            print("  provided_history_len: (none)")

        print(f"  effective_history_len: {len(history) if isinstance(history, list) else 0}")

        # Get GPT reply with feedback
        print("  [1] GPT reply+quick_feedback started")
        pack = gpt.chat_reply_with_quick_feedback(
            user_message,
            history=history,
            level=level or None,
            mode=mode or None,
        )

        ai_reply = safe_str(pack.get("reply"))
        corrected_user = safe_str(pack.get("corrected_user"))
        quick_feedback = safe_str(pack.get("quick_feedback"))
        quick_grammar_score = pack.get("quick_grammar_score", 0)

        print("  [1] GPT reply+quick_feedback done")

        # Add AI reply to session history
        if ai_reply:
            session_manager.add_message(user_id, "assistant", ai_reply)

        return {
            "ok": True,
            "reply": ai_reply or "I'm sorry, I didn't understand that. Could you please repeat?",
            "corrected_user": corrected_user if corrected_user and corrected_user != user_message else None,
            "quick_feedback": quick_feedback if quick_feedback else None,
            "quick_grammar_score": int(quick_grammar_score) if quick_grammar_score else None,
        }

    except HTTPException:
        raise
    except Exception as e:
        print(f"!!! ERROR in /api/chat/message: {repr(e)}")
        raise HTTPException(status_code=500, detail=str(e))


class AnalyzeSkillsRequest(BaseModel):
    user_messages: List[str]
    pronunciation_scores: Optional[List[int]] = None
    fluency_scores: Optional[List[int]] = None
    grammar_scores: Optional[List[int]] = None


@router.post("/analyze-skills")
async def analyze_skills(request: AnalyzeSkillsRequest) -> Dict[str, Any]:
    """
    AI ile kullanıcının Pronunciation, Fluency, Grammar, Vocabulary
    becerilerini analiz et ve skorlar + yorum döndür.
    """
    try:
        user_messages = request.user_messages or []
        pronunciation_scores = request.pronunciation_scores or []
        fluency_scores = request.fluency_scores or []
        grammar_scores = request.grammar_scores or []

        print(f">>> [/api/analyze-skills] request received")
        print(f"  user_messages_count: {len(user_messages)}")

        result = gpt.analyze_skills(
            user_messages=user_messages,
            pronunciation_scores=pronunciation_scores,
            fluency_scores=fluency_scores,
            grammar_scores=grammar_scores,
        )

        print(f"  result: {result}")

        return {
            "ok": True,
            "skills": {
                "pronunciation": result.get("pronunciation", 0),
                "fluency": result.get("fluency", 0),
                "grammar": result.get("grammar", 0),
                "vocabulary": result.get("vocabulary", 0),
            },
            "comment": result.get("comment", ""),
        }

    except Exception as e:
        print(f"!!! ERROR in /api/analyze-skills: {repr(e)}")
        raise HTTPException(status_code=500, detail=str(e))


class ConversationAnalysisRequest(BaseModel):
    user_messages: List[str]
    language: Optional[str] = None
    level: Optional[str] = None
    mode: Optional[str] = None
    request_id: Optional[str] = None


@router.post("/conversation-analysis")
async def conversation_analysis(request: ConversationAnalysisRequest) -> Dict[str, Any]:
    """Generate per-conversation, per-request analysis (scores + tailored feedback + exercises)."""
    try:
        user_messages = request.user_messages or []
        language = safe_str(request.language) if request.language is not None else "en"
        level = safe_str(request.level) if request.level is not None else ""
        mode = safe_str(request.mode) if request.mode is not None else ""
        request_id = safe_str(request.request_id) if request.request_id is not None else ""

        print(f">>> [/api/conversation-analysis] request received")
        print(f"  user_messages_count: {len(user_messages)}")
        if request_id:
            print(f"  request_id: {request_id}")
        if language:
            print(f"  language: {language}")
        if level:
            print(f"  level: {level}")
        if mode:
            print(f"  mode: {mode}")

        analysis = gpt.analyze_conversation(
            user_messages=user_messages,
            language=language or "en",
            level=level or None,
            mode=mode or None,
            request_id=request_id or None,
        )

        return {
            "ok": True,
            "analysis": analysis,
        }

    except Exception as e:
        print(f"!!! ERROR in /api/conversation-analysis: {repr(e)}")
        raise HTTPException(status_code=500, detail=str(e))



