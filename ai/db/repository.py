# db/repository.py

from __future__ import annotations

import uuid
from datetime import datetime
from typing import Any, Dict, List, Optional
import pymysql

from db.database import DatabaseConnection


class SessionRepository:
    """
    MySQL database repository for conversations and messages.
    Maps user_id to conversations and stores messages.
    """

    def __init__(self):
        self.db = DatabaseConnection()

    def _ensure_conversation_exists(self, user_id: str, mode: str = "free", level: Optional[str] = None) -> str:
        """
        Ensure a conversation exists for the user_id.
        Returns the conversation ID (uses user_id as conversation ID if it's a valid UUID,
        otherwise creates/finds an active conversation for the user).
        """
        # Skip database calls if we know it's unavailable
        if hasattr(DatabaseConnection, "_connection_failed") and DatabaseConnection._connection_failed:
            return user_id
        
        try:
            # Check if user_id is a valid UUID format
            try:
                uuid.UUID(user_id)
                conversation_id = user_id
            except (ValueError, AttributeError):
                # If not a UUID, find or create an active conversation for this user
                conversation_id = self._get_or_create_conversation(user_id, mode, level)
            
            # Check if conversation exists
            with self.db.get_cursor() as cursor:
                if cursor is None:
                    # Database not available, return user_id as conversation_id
                    return user_id
                    
                cursor.execute(
                    "SELECT id FROM conversations WHERE id = %s",
                    (conversation_id,)
                )
                if cursor.fetchone() is None:
                    # Create conversation
                    cursor.execute(
                        """
                        INSERT INTO conversations (id, userId, mode, level, status, startedAt, updatedAt)
                        VALUES (%s, %s, %s, %s, 'active', NOW(6), NOW(6))
                        """,
                        (conversation_id, user_id, mode, level)
                    )
            
            return conversation_id
        except Exception as e:
            # Silent fail - database not available
            return user_id

    def _get_or_create_conversation(self, user_id: str, mode: str = "free", level: Optional[str] = None) -> str:
        """
        Get an active conversation for user_id, or create a new one.
        Returns conversation ID.
        """
        try:
            with self.db.get_cursor() as cursor:
                if cursor is None:
                    # Database not available, generate UUID
                    return str(uuid.uuid4())
                    
                # Try to find an active conversation
                cursor.execute(
                    """
                    SELECT id FROM conversations 
                    WHERE userId = %s AND status = 'active'
                    ORDER BY startedAt DESC
                    LIMIT 1
                    """,
                    (user_id,)
                )
                result = cursor.fetchone()
                
                if result:
                    return result["id"]
                
                # Create new conversation
                conversation_id = str(uuid.uuid4())
                cursor.execute(
                    """
                    INSERT INTO conversations (id, userId, mode, level, status, startedAt, updatedAt)
                    VALUES (%s, %s, %s, %s, 'active', NOW(6), NOW(6))
                    """,
                    (conversation_id, user_id, mode, level)
                )
                return conversation_id
        except Exception as e:
            print(f"[DB] Error getting/creating conversation: {e}")
            # Fallback: generate UUID
            return str(uuid.uuid4())

    def save_message(
        self,
        conversation_id: str,
        role: str,
        content: str,
        feedback: Optional[str] = None,
        grammar_score: Optional[int] = None,
        pronunciation_score: Optional[int] = None,
        fluency_score: Optional[int] = None,
    ) -> str:
        """
        Save a message to the database.
        Returns the message ID.
        """
        # Skip database calls if we know it's unavailable
        if hasattr(DatabaseConnection, "_connection_failed") and DatabaseConnection._connection_failed:
            return str(uuid.uuid4())
        
        try:
            message_id = str(uuid.uuid4())
            with self.db.get_cursor() as cursor:
                if cursor is None:
                    # Database not available, just return message_id
                    return message_id
                    
                cursor.execute(
                    """
                    INSERT INTO messages 
                    (id, conversationId, role, content, createdAt, feedback, grammarScore, pronunciationScore, fluencyScore)
                    VALUES (%s, %s, %s, %s, NOW(6), %s, %s, %s, %s)
                    """,
                    (message_id, conversation_id, role, content, feedback, grammar_score, pronunciation_score, fluency_score)
                )
            return message_id
        except Exception:
            # Silent fail - database not available
            return str(uuid.uuid4())

    def get_messages(self, conversation_id: str, limit: int = 60) -> List[Dict[str, Any]]:
        """
        Get messages for a conversation, ordered by createdAt.
        Returns list of message dicts with role and content.
        """
        try:
            with self.db.get_cursor() as cursor:
                if cursor is None:
                    # Database not available, return empty list
                    return []
                    
                cursor.execute(
                    """
                    SELECT role, content, createdAt, feedback, grammarScore, pronunciationScore, fluencyScore
                    FROM messages
                    WHERE conversationId = %s
                    ORDER BY createdAt ASC
                    LIMIT %s
                    """,
                    (conversation_id, limit)
                )
                rows = cursor.fetchall()
                
                result = []
                for row in rows:
                    result.append({
                        "role": row["role"],
                        "content": row["content"],
                        "createdAt": row["createdAt"],
                        "feedback": row.get("feedback"),
                        "grammarScore": row.get("grammarScore"),
                        "pronunciationScore": row.get("pronunciationScore"),
                        "fluencyScore": row.get("fluencyScore"),
                    })
                return result
        except Exception as e:
            print(f"[DB] Error getting messages: {e}")
            return []

    def update_conversation(self, conversation_id: str, **kwargs):
        """Update conversation fields."""
        try:
            if not kwargs:
                return
            
            set_clauses = []
            values = []
            for key, value in kwargs.items():
                # Convert camelCase to database column names
                db_key = key
                if key == "status":
                    set_clauses.append("status = %s")
                    values.append(value)
                elif key == "updatedAt":
                    set_clauses.append("updatedAt = NOW(6)")
            
            if set_clauses:
                values.append(conversation_id)
                with self.db.get_cursor() as cursor:
                    if cursor is None:
                        # Database not available, skip update
                        return
                    cursor.execute(
                        f"UPDATE conversations SET {', '.join(set_clauses)} WHERE id = %s",
                        values
                    )
        except Exception as e:
            print(f"[DB] Error updating conversation: {e}")

    # -------------------------
    # Legacy methods (for backward compatibility)
    # -------------------------

    def save_transcript(self, user_id, text):
        """Legacy method - prints for now."""
        print(f"[DB] Transcript saved for {user_id}")

    def save_alignment(self, user_id, alignment):
        """Legacy method - prints for now."""
        print(f"[DB] Alignment saved for {user_id}")

    def save_scores(self, user_id, scores):
        """Legacy method - prints for now."""
        print(f"[DB] Pronunciation scores saved for {user_id}")

    def save_feedback(self, user_id, feedback):
        """Legacy method - prints for now."""
        print(f"[DB] Feedback saved for {user_id}")

    def save_vocabulary_items(self, user_id, words):
        """Legacy method - prints for now."""
        print(f"[DB] Vocabulary saved: {words}")
