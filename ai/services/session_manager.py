# services/session_manager.py

from __future__ import annotations

import time
from typing import Any, Dict, List, Optional

from db.repository import SessionRepository
from db.database import DatabaseConnection


class SessionManager:
    """
    Session manager that uses MySQL database for storing conversations and messages.
    Falls back to in-memory storage if database is unavailable.
    """

    def __init__(self):
        self.repo = SessionRepository()
        # In-memory fallback storage
        self._in_memory_sessions: Dict[str, List[Dict[str, str]]] = {}

    # -------------------------
    # History (Messages)
    # -------------------------
    def add_message(self, user_id: str, role: str, content: str) -> None:
        """
        Add a message to the conversation.
        user_id is used as conversation_id (or to find/create a conversation).
        Always saves to in-memory first, then tries database if available.
        """
        user_id = (user_id or "").strip() or "demo"
        role = role if role in ("user", "assistant") else "user"
        content = (content or "").strip()

        if not content:
            return

        # Always add to in-memory storage first (guaranteed to work)
        if user_id not in self._in_memory_sessions:
            self._in_memory_sessions[user_id] = []
        self._in_memory_sessions[user_id].append({"role": role, "content": content})
        # Keep only last 50 messages in memory
        if len(self._in_memory_sessions[user_id]) > 50:
            self._in_memory_sessions[user_id] = self._in_memory_sessions[user_id][-50:]

        # Try to save to database as well (if available, silent fail if not)
        # Only try if we haven't confirmed database is unavailable
        if not hasattr(DatabaseConnection, "_connection_failed") or not DatabaseConnection._connection_failed:
            try:
                conversation_id = self.repo._ensure_conversation_exists(user_id)
                self.repo.save_message(conversation_id, role, content)
            except Exception:
                # Database not available, but in-memory already saved - that's OK
                pass

    def get_history(self, user_id: str, limit: int = 10) -> List[Dict[str, str]]:
        """
        Get conversation history (last N messages).
        Returns list of dicts with 'role' and 'content' keys.
        """
        user_id = (user_id or "").strip() or "demo"
        
        # First check in-memory storage (faster and works when DB is unavailable)
        if user_id in self._in_memory_sessions and self._in_memory_sessions[user_id]:
            return self._in_memory_sessions[user_id][-limit:]
        
        # Try to get from database (if available)
        try:
            conversation_id = self.repo._ensure_conversation_exists(user_id)
            messages = self.repo.get_messages(conversation_id, limit=limit)
            
            # Format as expected: [{"role": "...", "content": "..."}]
            result = []
            for msg in messages:
                if isinstance(msg, dict) and msg.get("role") in ("user", "assistant"):
                    result.append({
                        "role": msg["role"],
                        "content": msg.get("content", ""),
                    })
            # If database returned messages, return them
            if result:
                return result
        except Exception:
            # Database error, fallback already handled above
            pass
        
        # No history found
        return []

    def get_full_history(self, user_id: str) -> List[Dict[str, Any]]:
        """
        Get full conversation history with all fields.
        Returns list of message dicts with all available fields.
        """
        user_id = (user_id or "").strip() or "demo"
        
        try:
            conversation_id = self.repo._ensure_conversation_exists(user_id)
            messages = self.repo.get_messages(conversation_id, limit=60)
            
            # Convert to format with 'ts' timestamp
            result = []
            for msg in messages:
                created_at = msg.get("createdAt")
                if created_at:
                    # Convert datetime to timestamp
                    if hasattr(created_at, 'timestamp'):
                        ts = created_at.timestamp()
                    else:
                        ts = time.time()
                else:
                    ts = time.time()
                
                result.append({
                    "role": msg.get("role", "user"),
                    "content": msg.get("content", ""),
                    "ts": ts,
                })
            return result
        except Exception as e:
            print(f"[SessionManager] Error getting full history: {e}")
            return []

    # -------------------------
    # Turn results (for end-session report)
    # -------------------------
    def add_turn_result(
        self,
        user_id: str,
        transcript: str,
        ai_reply: str,
        scores: Dict[str, Any],
        turn_feedback: Dict[str, Any],
    ) -> None:
        """
        Save a turn result (user message with scores/feedback + AI reply).
        Saves both user message (with scores/feedback) and AI reply as separate messages.
        """
        user_id = (user_id or "").strip() or "demo"
        transcript = (transcript or "").strip()
        ai_reply = (ai_reply or "").strip()

        try:
            conversation_id = self.repo._ensure_conversation_exists(user_id)
            
            # Extract scores from scores dict
            grammar_score = None
            pronunciation_score = None
            fluency_score = None
            
            if isinstance(scores, dict):
                pronunciation_score = scores.get("pronunciation")
                fluency_score = scores.get("fluency")
                # Grammar score might be in turn_feedback
                grammar_score = scores.get("grammar") or scores.get("grammar_score")
            
            # Extract grammar score from turn_feedback if not in scores
            if grammar_score is None and isinstance(turn_feedback, dict):
                grammar_score = turn_feedback.get("grammar_score")
            
            # Extract feedback text
            feedback_text = None
            if isinstance(turn_feedback, dict):
                feedback_text = turn_feedback.get("grammar_feedback") or turn_feedback.get("feedback")
                if isinstance(feedback_text, str):
                    feedback_text = feedback_text.strip() or None
            
            # Save user message with scores and feedback
            if transcript:
                self.repo.save_message(
                    conversation_id=conversation_id,
                    role="user",
                    content=transcript,
                    feedback=feedback_text,
                    grammar_score=int(grammar_score) if grammar_score is not None else None,
                    pronunciation_score=int(pronunciation_score) if pronunciation_score is not None else None,
                    fluency_score=int(fluency_score) if fluency_score is not None else None,
                )
            
            # Save AI reply
            if ai_reply:
                self.repo.save_message(
                    conversation_id=conversation_id,
                    role="assistant",
                    content=ai_reply,
                )
        except Exception as e:
            print(f"[SessionManager] Error adding turn result: {e}")
            # Continue silently

    def get_turns(self, user_id: str) -> List[Dict[str, Any]]:
        """
        Get turn results for a user.
        Returns list of turn dicts with transcript, ai_reply, scores, turn_feedback.
        """
        user_id = (user_id or "").strip() or "demo"
        
        try:
            conversation_id = self.repo._ensure_conversation_exists(user_id)
            messages = self.repo.get_messages(conversation_id, limit=60)
            
            # Group messages into turns (user message + assistant reply)
            turns = []
            i = 0
            while i < len(messages):
                msg = messages[i]
                if msg.get("role") == "user":
                    created_at = msg.get("createdAt")
                    if created_at and hasattr(created_at, 'timestamp'):
                        ts = created_at.timestamp()
                    else:
                        ts = time.time()
                    
                    turn = {
                        "ts": ts,
                        "transcript": msg.get("content", ""),
                        "ai_reply": "",
                        "scores": {},
                        "turn_feedback": {},
                    }
                    
                    # Extract scores and feedback
                    if msg.get("grammarScore") is not None:
                        turn["scores"]["grammar"] = msg["grammarScore"]
                    if msg.get("pronunciationScore") is not None:
                        turn["scores"]["pronunciation"] = msg["pronunciationScore"]
                    if msg.get("fluencyScore") is not None:
                        turn["scores"]["fluency"] = msg["fluencyScore"]
                    
                    if msg.get("feedback"):
                        turn["turn_feedback"]["grammar_feedback"] = msg["feedback"]
                    
                    # Get next assistant message if available
                    if i + 1 < len(messages) and messages[i + 1].get("role") == "assistant":
                        turn["ai_reply"] = messages[i + 1].get("content", "")
                        i += 2
                    else:
                        i += 1
                    
                    turns.append(turn)
                else:
                    i += 1
            
            return turns
        except Exception as e:
            print(f"[SessionManager] Error getting turns: {e}")
            return []

    # -------------------------
    # Old compatibility: save_session
    # -------------------------
    def save_session(self, user_id, transcript, alignment, scores, feedback):
        """Legacy method - keep for backward compatibility."""
        try:
            self.repo.save_transcript(user_id, transcript)
            self.repo.save_alignment(user_id, alignment)
            self.repo.save_scores(user_id, scores)
            self.repo.save_feedback(user_id, feedback)

            vocab = []
            if isinstance(feedback, dict):
                vocab = feedback.get("vocabulary_suggestions", []) or []
            self.repo.save_vocabulary_items(user_id, vocab)
        except Exception as e:
            print(f"[SessionManager] Error in save_session: {e}")

    def save_analysis(self, user_id: str, scores: Dict[str, Any], feedback: Dict[str, Any]) -> None:
        """
        Legacy method - save analysis separately.
        """
        try:
            self.repo.save_scores(user_id, scores)
            self.repo.save_feedback(user_id, feedback)
        except Exception as e:
            print(f"[SessionManager] Error in save_analysis: {e}")

    def clear_session(self, user_id: str) -> None:
        """
        Clear/reset session for a user.
        Marks conversation as inactive instead of deleting.
        """
        user_id = (user_id or "").strip() or "demo"
        try:
            conversation_id = self.repo._ensure_conversation_exists(user_id)
            self.repo.update_conversation(conversation_id, status="inactive")
        except Exception as e:
            print(f"[SessionManager] Error clearing session: {e}")
