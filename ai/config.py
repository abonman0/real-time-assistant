"""
config.py

API anahtarını koda yazma. ENV kullan:
  - Windows (PowerShell):  setx OPENAI_API_KEY "..."
"""

import os


def _env(name: str, default: str = "") -> str:
    v = os.getenv(name, default)
    return v.strip() if isinstance(v, str) else default


def _env_float(name: str, default: float) -> float:
    raw = os.getenv(name, "")
    try:
        return float(raw) if raw else float(default)
    except Exception:
        return float(default)


def _env_int(name: str, default: int) -> int:
    raw = os.getenv(name, "")
    try:
        return int(raw) if raw else int(default)
    except Exception:
        return int(default)


# --- MySQL Database ---
MYSQL_HOST = _env("MYSQL_HOST", "localhost")
MYSQL_PORT = _env_int("MYSQL_PORT", 3306)
MYSQL_USER = _env("MYSQL_USER", "root")
MYSQL_PASSWORD = _env("MYSQL_PASSWORD", "Taha2003ToyranAbC")
MYSQL_DATABASE = _env("MYSQL_DATABASE", "speaking_partner")


# --- OpenAI ---
OPENAI_API_KEY = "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"

# Chat/feedback models
OPENAI_CHAT_MODEL = _env("OPENAI_CHAT_MODEL", "gpt-4o-mini")
OPENAI_FEEDBACK_MODEL = _env("OPENAI_FEEDBACK_MODEL", "gpt-4o-mini")

# TTS
OPENAI_TTS_MODEL = _env("OPENAI_TTS_MODEL", "gpt-4o-mini-tts")
OPENAI_TTS_VOICE = _env("OPENAI_TTS_VOICE", "coral")
OPENAI_TTS_FORMAT = _env("OPENAI_TTS_FORMAT", "wav")  # wav | mp3 | pcm

# ✅ TTS speed (0.25 - 4.0, default 1.0)
OPENAI_TTS_SPEED = _env_float("OPENAI_TTS_SPEED", 0.90)

# Pronunciation-style scoring (audio transcription based)
OPENAI_TRANSCRIBE_MODEL = _env("OPENAI_TRANSCRIBE_MODEL", "whisper-1")
