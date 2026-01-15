# services/whisper_asr.py

from __future__ import annotations

import os
import subprocess
import tempfile
from typing import Any, Dict, Optional

# faster-whisper (local)
try:
    from faster_whisper import WhisperModel
except Exception:
    WhisperModel = None


class WhisperASR:
    """
    Local ASR using faster-whisper.

    HIZ ODAKLI:
    - Default model: base (CPU'da hızlı)
    - beam_size=1
    - language='en' (auto-detect kapalı)
    - WEBM/WAV gibi input'ları önce olduğu gibi dener, hata olursa ffmpeg ile WAV 16k mono yapıp retry eder
    - ffmpeg availability 1 kere cache'lenir
    """

    def __init__(
        self,
        model_name: str = "base",
        device: str = "cpu",
        compute_type: str = "int8",
        language: str = "en",
        beam_size: int = 1,
        vad_filter: bool = True,
        # ✅ HIZ için ekstra (desteklenmeyen sürümlerde otomatik ignore edeceğiz)
        without_timestamps: bool = True,
        temperature: float = 0.0,
        best_of: int = 1,
        patience: float = 1.0,
    ):
        self.model_name = model_name
        self.device = device
        self.compute_type = compute_type
        self.language = language
        self.beam_size = beam_size
        self.vad_filter = vad_filter

        # ✅ ekstra hız parametreleri
        self.without_timestamps = without_timestamps
        self.temperature = temperature
        self.best_of = best_of
        self.patience = patience

        self._model: Optional[Any] = None
        self._ffmpeg_ok: Optional[bool] = None

    def _ffmpeg_available(self) -> bool:
        if self._ffmpeg_ok is not None:
            return self._ffmpeg_ok
        try:
            r = subprocess.run(["ffmpeg", "-version"], capture_output=True, text=True)
            self._ffmpeg_ok = (r.returncode == 0)
        except Exception:
            self._ffmpeg_ok = False
        return self._ffmpeg_ok

    def _load_model(self) -> None:
        if self._model is not None:
            return
        if WhisperModel is None:
            raise RuntimeError("faster-whisper is not installed. Run: pip install faster-whisper")

        self._model = WhisperModel(
            self.model_name,
            device=self.device,
            compute_type=self.compute_type,
        )

    def _write_temp(self, audio_bytes: bytes, suffix: str) -> str:
        fd, path = tempfile.mkstemp(suffix=suffix)
        os.close(fd)
        with open(path, "wb") as f:
            f.write(audio_bytes)
        return path

    def _normalize_to_wav16k_mono(self, in_path: str) -> str:
        """
        ffmpeg ile 16kHz mono wav üretir.
        ffmpeg yoksa input path'i döndürür.
        """
        if not self._ffmpeg_available():
            return in_path

        out_path = in_path + ".wav"
        cmd = [
            "ffmpeg",
            "-y",
            "-vn",
            "-i", in_path,
            "-ac", "1",
            "-ar", "16000",
            "-f", "wav",
            out_path,
        ]
        p = subprocess.run(cmd, capture_output=True, text=True)
        if p.returncode != 0 or not os.path.exists(out_path):
            return in_path
        return out_path

    def _transcribe_safe(self, path_for_asr: str, kwargs: Dict[str, Any]):
        """
        faster-whisper sürüm farklarında parametre adı/varlığı değişebiliyor.
        TypeError alırsak, hız parametrelerini azaltarak tekrar deneriz.
        """
        try:
            return self._model.transcribe(path_for_asr, **kwargs)
        except TypeError:
            # 1) without_timestamps vs desteklenmiyorsa çıkar
            kwargs.pop("without_timestamps", None)
            try:
                return self._model.transcribe(path_for_asr, **kwargs)
            except TypeError:
                # 2) best_of/patience/temperature desteklenmiyorsa çıkar
                kwargs.pop("best_of", None)
                kwargs.pop("patience", None)
                kwargs.pop("temperature", None)
                return self._model.transcribe(path_for_asr, **kwargs)

    def _run_transcribe(self, path_for_asr: str) -> str:
        # ✅ VAD ayarları: konuşma bittiyse daha çabuk kessin (hız)
        # Orijinale sadık kalıp sadece değerleri optimize ettim.
        vad_params = {
            "min_silence_duration_ms": 150,  # (eskisi 250)
            "min_speech_duration_ms": 80,    # (eskisi 150)
        }

        # Orijinal parametreleri koru + hız parametrelerini ekle
        kwargs: Dict[str, Any] = {
            "beam_size": self.beam_size,
            "language": self.language if self.language else None,
            "vad_filter": self.vad_filter,
            "vad_parameters": vad_params if self.vad_filter else None,

            # ✅ hız odaklı ekler (desteklenmezse safe fallback var)
            "without_timestamps": self.without_timestamps,
            "temperature": self.temperature,
            "best_of": self.best_of,
            "patience": self.patience,
        }

        segments, _info = self._transcribe_safe(path_for_asr, kwargs)

        texts = []
        for seg in segments:
            t = (seg.text or "").strip()
            if t:
                texts.append(t)

        return " ".join(texts).strip()

    def transcribe(self, audio_bytes: bytes, filename: str = "", content_type: str = "") -> Dict[str, Any]:
        """
        Returns: {"text": "..."}
        Fallback stratejisi:
          1) Dosyayı uygun uzantıyla temp'e yaz → direkt transcribe dene
          2) Patlarsa: ffmpeg ile wav16k mono yap → tekrar dene
        """
        self._load_model()

        fn = (filename or "").lower()
        ct = (content_type or "").lower()

        # uzantı tahmini (ffmpeg/decoder stabilitesi için)
        suffix = ".audio"
        if fn.endswith(".webm") or "webm" in ct:
            suffix = ".webm"
        elif fn.endswith(".wav") or "wav" in ct:
            suffix = ".wav"
        elif fn.endswith(".mp3") or "mpeg" in ct or "mp3" in ct:
            suffix = ".mp3"
        elif fn.endswith(".m4a") or "mp4" in ct or "m4a" in ct:
            suffix = ".m4a"

        in_path = self._write_temp(audio_bytes, suffix=suffix)
        wav_path: Optional[str] = None

        try:
            # 1) Direkt dene (en hızlı yol)
            try:
                text = self._run_transcribe(in_path)
                return {"text": text}
            except Exception:
                # 2) Fallback: wav normalize + retry
                wav_path = self._normalize_to_wav16k_mono(in_path)
                if wav_path and wav_path != in_path:
                    text = self._run_transcribe(wav_path)
                    return {"text": text}
                raise

        finally:
            try:
                if os.path.exists(in_path):
                    os.remove(in_path)
            except Exception:
                pass
            try:
                if wav_path and wav_path != in_path and os.path.exists(wav_path):
                    os.remove(wav_path)
            except Exception:
                pass
