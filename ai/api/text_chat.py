# api/text_chat.py

from __future__ import annotations

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from typing import Dict, Any, Optional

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
async def send_chat_message(request: ChatMessageRequest) -> Dict[str, Any]:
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

        # Add user message to session history
        session_manager.add_message(user_id, "user", user_message)

        # Get conversation history
        history = session_manager.get_history(user_id, limit=12)

        # Get GPT reply with feedback
        print("  [1] GPT reply+quick_feedback started")
        pack = gpt.chat_reply_with_quick_feedback(user_message, history=history)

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



