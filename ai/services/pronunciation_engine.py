from __future__ import annotations

import os
import re
import tempfile
from typing import Any, Dict, List, Optional, Tuple

try:
    from openai import OpenAI
except Exception:
    OpenAI = None  # type: ignore

from config import OPENAI_API_KEY, OPENAI_TRANSCRIBE_MODEL


def _safe_str(x: Any) -> str:
    return (x or "").strip() if isinstance(x, str) else str(x).strip()


def _words(text: str) -> List[str]:
    t = (text or "").lower()
    t = re.sub(r"[^a-z0-9\s']+", " ", t)
    t = re.sub(r"\s+", " ", t).strip()
    return [w for w in t.split(" ") if w]


def _diff_counts(ref: List[str], hyp: List[str]) -> Tuple[int, int, int, int]:
    """Return (S, D, I, M) using a simple sequence matcher."""
    import difflib

    sm = difflib.SequenceMatcher(a=ref, b=hyp)
    S = D = I = M = 0
    for tag, i1, i2, j1, j2 in sm.get_opcodes():
        a = i2 - i1
        b = j2 - j1
        if tag == "equal":
            M += a
        elif tag == "delete":
            D += a
        elif tag == "insert":
            I += b
        elif tag == "replace":
            s = min(a, b)
            S += s
            if a > b:
                D += a - b
            elif b > a:
                I += b - a
    return S, D, I, M


def _clamp01(x: float) -> float:
    return max(0.0, min(100.0, x))


def _map_pron_score_to_level(score: Optional[float]) -> Optional[str]:
    if score is None:
        return None
    if score >= 90:
        return "Near-native"
    if score >= 80:
        return "Strong (C1-C2-like)"
    if score >= 70:
        return "Good (B2-like, minor issues)"
    if score >= 60:
        return "Understandable but needs practice (B1-like)"
    return "Basic / needs focused work (A2-B1 or below)"


class OpenAIPronunciation:
    """Pronunciation-style scoring powered by OpenAI transcription."""

    def __init__(self, model: Optional[str] = None) -> None:
        self.model = (model or OPENAI_TRANSCRIBE_MODEL or "whisper-1").strip()

        if OpenAI is None:
            self.enabled = False
            self.reason = "openai package not installed"
            self._client = None
            return

        if not OPENAI_API_KEY or not isinstance(OPENAI_API_KEY, str):
            self.enabled = False
            self.reason = "OPENAI_API_KEY missing"
            self._client = None
            return

        self.enabled = True
        self.reason = None
        self._client = OpenAI(api_key=OPENAI_API_KEY)

    def _dummy(self, reason: str) -> Dict[str, Any]:
        return {
            "enabled": False,
            "reason": reason,
            "accuracy": None,
            "fluency": None,
            "completeness": None,
            "pronunciation": None,
        }

    def _suffix_from_meta(self, filename: str, content_type: str) -> str:
        fn = (filename or "").lower()
        ct = (content_type or "").lower()
        if fn.endswith(".webm") or "webm" in ct:
            return ".webm"
        if fn.endswith(".wav") or "wav" in ct:
            return ".wav"
        if fn.endswith(".mp3") or "mp3" in ct or "mpeg" in ct:
            return ".mp3"
        if fn.endswith(".m4a") or "m4a" in ct or "mp4" in ct:
            return ".m4a"
        return ".audio"

    def analyze(
        self,
        audio_bytes: bytes,
        reference_text: str,
        filename: str = "",
        content_type: str = "",
    ) -> Dict[str, Any]:
        ref = _safe_str(reference_text)
        if not ref:
            return self._dummy("Empty reference text")
        if not self.enabled or self._client is None:
            return self._dummy(self.reason or "Pronunciation scoring disabled")

        suffix = self._suffix_from_meta(filename, content_type)
        tmp_path = None
        try:
            with tempfile.NamedTemporaryFile(delete=False, suffix=suffix) as f:
                f.write(audio_bytes)
                tmp_path = f.name

            with open(tmp_path, "rb") as audio_file:
                tr = self._client.audio.transcriptions.create(
                    model="whisper-1",  # timestamp_granularities is whisper-1 only
                    file=audio_file,
                    response_format="verbose_json",
                    timestamp_granularities=["word"],
                )

            hyp_text = _safe_str(getattr(tr, "text", ""))

            dur_sec: Optional[float] = None
            try:
                words = getattr(tr, "words", None)
                if words and len(words) > 0:
                    last = words[-1]
                    end_t = getattr(last, "end", None)
                    if isinstance(end_t, (int, float)):
                        dur_sec = float(end_t)
            except Exception:
                dur_sec = None
            if dur_sec is None:
                try:
                    segs = getattr(tr, "segments", None)
                    if segs and len(segs) > 0:
                        last = segs[-1]
                        end_t = getattr(last, "end", None)
                        if isinstance(end_t, (int, float)):
                            dur_sec = float(end_t)
                except Exception:
                    dur_sec = None

            ref_w = _words(ref)
            hyp_w = _words(hyp_text)
            if not ref_w:
                return self._dummy("Empty reference after normalization")

            S, D, I, M = _diff_counts(ref_w, hyp_w)

            wer = (S + D + I) / max(1, len(ref_w))
            accuracy = _clamp01((1.0 - wer) * 100.0)
            completeness = _clamp01((M / max(1, len(ref_w))) * 100.0)

            fluency: Optional[float]
            wpm: Optional[float] = None
            if dur_sec and dur_sec > 0 and hyp_w:
                wpm = (len(hyp_w) / (dur_sec / 60.0))
                fluency = _clamp01(100.0 - (abs(wpm - 150.0) / 150.0) * 100.0)
            else:
                fluency = None

            if fluency is None:
                pronunciation = _clamp01(accuracy * 0.75 + completeness * 0.25)
            else:
                pronunciation = _clamp01(accuracy * 0.6 + completeness * 0.2 + float(fluency) * 0.2)

            out: Dict[str, Any] = {
                "enabled": True,
                "reason": None,
                "accuracy": round(float(accuracy), 1),
                "fluency": round(float(fluency), 1) if fluency is not None else None,
                "completeness": round(float(completeness), 1),
                "pronunciation": round(float(pronunciation), 1),
                "level_label": _map_pron_score_to_level(pronunciation),
                "details": {
                    "hypothesis": hyp_text,
                    "wer": round(float(wer), 4),
                    "wpm": round(float(wpm), 1) if wpm is not None else None,
                    "duration_sec": round(float(dur_sec), 2) if isinstance(dur_sec, (int, float)) else None,
                    "counts": {"S": S, "D": D, "I": I, "M": M, "ref_words": len(ref_w), "hyp_words": len(hyp_w)},
                },
            }
            return out

        except Exception as e:
            return self._dummy(f"OpenAI transcription scoring failed: {repr(e)}")

        finally:
            if tmp_path:
                try:
                    os.remove(tmp_path)
                except Exception:
                    pass
