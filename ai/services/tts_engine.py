# services/tts_engine.py

from __future__ import annotations

import base64
import os
import tempfile
from typing import Any, Dict, List, Optional

try:
    from openai import OpenAI
except Exception:
    OpenAI = None  # type: ignore

from config import (
    OPENAI_API_KEY,
    OPENAI_TTS_MODEL,
    OPENAI_TTS_VOICE,
    OPENAI_TTS_FORMAT,
    OPENAI_TTS_SPEED,
)


def _safe_str(x: Any) -> str:
    return (x or "").strip() if isinstance(x, str) else str(x).strip()


def _clamp(x: float, lo: float, hi: float) -> float:
    return max(lo, min(hi, x))


# Accent to voice mapping (best-effort)
ACCENT_VOICE_MAP: Dict[str, str] = {
    "us": "alloy",   # American
    "uk": "nova",    # British
    "au": "shimmer", # Australian
    "ca": "coral",   # Canadian
    "ie": "sage",    # Irish
    "in": "ash",     # Indian
    "za": "onyx",    # South African
}


class OpenAITTS:
    """OpenAI Text-to-Speech wrapper."""

    def __init__(
        self,
        model: Optional[str] = None,
        voice: Optional[str] = None,
        response_format: Optional[str] = None,
        speed: Optional[float] = None,
    ):
        self.model = (model or OPENAI_TTS_MODEL or "gpt-4o-mini-tts").strip()
        self.voice = (voice or OPENAI_TTS_VOICE or "coral").strip()
        self.response_format = (response_format or OPENAI_TTS_FORMAT or "wav").strip().lower()

        # ✅ speed
        sp = float(speed) if isinstance(speed, (int, float)) else float(OPENAI_TTS_SPEED)
        self.speed = _clamp(sp, 0.25, 4.0)

        self.mime = (
            "audio/wav" if self.response_format == "wav"
            else "audio/mpeg" if self.response_format == "mp3"
            else "audio/pcm"
        )

        if OpenAI is None:
            self.enabled = False
            self.reason = "openai package not installed"
            self._client = None
            print("[OpenAITTS] OpenAI TTS disabled: openai package missing.")
            return

        if not OPENAI_API_KEY:
            self.enabled = False
            self.reason = "OPENAI_API_KEY missing"
            self._client = None
            print("[OpenAITTS] OpenAI TTS disabled: OPENAI_API_KEY missing.")
            return

        self.enabled = True
        self.reason = None
        self._client = OpenAI(api_key=OPENAI_API_KEY)
        print(f"[OpenAITTS] OpenAI TTS enabled. model={self.model} voice={self.voice} format={self.response_format} speed={self.speed}")

    def _dummy(self, reason: str) -> Dict[str, Any]:
        return {"enabled": False, "reason": reason, "mime": self.mime, "audio_base64": None}

    def _synthesize_bytes(self, text: str, voice: Optional[str] = None) -> bytes:
        if self._client is None:
            raise RuntimeError("OpenAI client not initialized")

        # Use provided voice or fallback to instance voice
        voice_to_use = (voice or self.voice).strip()

        speech = self._client.audio.speech

        # Streaming path
        if hasattr(speech, "with_streaming_response"):
            with tempfile.NamedTemporaryFile(delete=False, suffix=f".{self.response_format}") as tmp:
                tmp_path = tmp.name
            try:
                with speech.with_streaming_response.create(
                    model=self.model,
                    voice=voice_to_use,
                    input=text,
                    response_format=self.response_format,
                    speed=self.speed,  # ✅
                ) as response:
                    response.stream_to_file(tmp_path)
                with open(tmp_path, "rb") as f:
                    return f.read()
            finally:
                try:
                    os.remove(tmp_path)
                except Exception:
                    pass

        # Fallback path
        resp = speech.create(
            model=self.model,
            voice=voice_to_use,
            input=text,
            response_format=self.response_format,
            speed=self.speed,  # ✅
        )
        if hasattr(resp, "read"):
            return resp.read()
        if hasattr(resp, "content"):
            return resp.content
        return bytes(resp)

    def synthesize(self, text: str, accent: Optional[str] = None) -> Dict[str, Any]:
        text = _safe_str(text)
        if not self.enabled:
            return self._dummy(self.reason or "tts_disabled")
        if not text:
            return self._dummy("empty_text")

        # Map accent to voice (best-effort)
        voice_to_use = self.voice
        if accent:
            accent_lower = accent.lower().strip()
            mapped_voice = ACCENT_VOICE_MAP.get(accent_lower)
            if mapped_voice:
                voice_to_use = mapped_voice

        try:
            audio_bytes = self._synthesize_bytes(text, voice=voice_to_use)
            if not audio_bytes:
                return self._dummy("empty_audio")
            return {
                "enabled": True,
                "reason": None,
                "mime": self.mime,
                "audio_base64": base64.b64encode(audio_bytes).decode("utf-8"),
            }
        except Exception as e:
            # Fallback to default voice if accent voice fails
            if voice_to_use != self.voice:
                try:
                    audio_bytes = self._synthesize_bytes(text, voice=self.voice)
                    if audio_bytes:
                        return {
                            "enabled": True,
                            "reason": None,
                            "mime": self.mime,
                            "audio_base64": base64.b64encode(audio_bytes).decode("utf-8"),
                        }
                except Exception:
                    pass
            return self._dummy(f"tts_failed: {repr(e)}")

    def synthesize_segments(self, text: str, max_chars: int = 180, accent: Optional[str] = None) -> Dict[str, Any]:
        text = _safe_str(text)
        if not self.enabled:
            return {"enabled": False, "reason": self.reason or "tts_disabled", "mime": self.mime, "segments": []}
        if not text:
            return {"enabled": True, "reason": None, "mime": self.mime, "segments": []}

        parts: List[str] = []
        buf = ""
        for token in text.replace("\n", " ").split(" "):
            if not token:
                continue
            if len(buf) + 1 + len(token) <= max_chars:
                buf = (buf + " " + token).strip()
            else:
                if buf:
                    parts.append(buf)
                buf = token
        if buf:
            parts.append(buf)

        segments: List[Dict[str, Any]] = []
        last_error = ""
        for p in parts:
            r = self.synthesize(p, accent=accent)
            if r.get("enabled") and r.get("audio_base64"):
                segments.append({"text": p, "audio_base64": r["audio_base64"]})
            else:
                last_error = _safe_str(r.get("reason"))

        if not segments:
            return {"enabled": False, "reason": last_error or "no_segments_generated", "mime": self.mime, "segments": []}

        return {"enabled": True, "reason": None, "mime": self.mime, "segments": segments}
