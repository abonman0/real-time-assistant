# services/whisperx_align.py
import os
import tempfile
from typing import Any, Dict, Optional

# Bu proje için Transformers'ın TensorFlow'a bulaşmasını engelle.
# TensorFlow sistemde kalır; sadece bu proses içinde Transformers TF import etmez.
os.environ.setdefault("TRANSFORMERS_NO_TF", "1")
os.environ.setdefault("TRANSFORMERS_NO_FLAX", "1")


class WhisperXAligner:
    """
    WhisperX alignment'ı bu sınıfa koyduk ama
    model yüklemesi LAZY (ihtiyaç olunca) ve HATA TOLERANSLI.
    Ortamda torch / torchvision düzgün değilse sunucuyu çökertmiyor.
    """

    def __init__(self, device: str = "cpu") -> None:
        self.device = device
        self._model = None
        self._align_model = None
        self._metadata = None
        self._whisperx = None
        self._available: bool = False
        self._error: Optional[str] = None

    def _ensure_loaded(self) -> None:
        """
        İlk align çağrısında modeli yüklemeyi dener.
        Başarısız olursa alignment tamamen devre dışı kalır.
        """
        if self._model is not None or self._error:
            # Zaten denenmiş
            return

        try:
            import whisperx  # lazy import
            self._whisperx = whisperx

            # ASR + align model
            self._model = whisperx.load_model("large-v3", self.device)
            self._align_model, self._metadata = whisperx.load_align_model(
                language_code="en",
                device=self.device,
            )
            self._available = True
            print("[WhisperXAligner] WhisperX models loaded successfully.")

        except Exception as e:
            self._error = str(e)
            self._available = False
            print(
                "[WhisperXAligner] Failed to load WhisperX. "
                "Alignment will be disabled.\nError:", e
            )

    def align(self, audio_bytes: bytes, transcript_text: str) -> Dict[str, Any]:
        """
        Alignment isteği.
        Ortam desteklemiyorsa:
        {
          "enabled": False,
          "reason": "...hata..."
        }
        döner.
        """
        self._ensure_loaded()

        if not self._available or self._whisperx is None:
            return {
                "enabled": False,
                "reason": self._error or "WhisperX not available on this environment.",
            }

        whisperx = self._whisperx

        with tempfile.NamedTemporaryFile(delete=False, suffix=".wav") as tmp:
            tmp.write(audio_bytes)
            path = tmp.name

        try:
            audio = whisperx.load_audio(path)

            # WhisperX'e transcript + audio verip word-level alignment alıyoruz
            result = self._model.transcribe(audio)
            segments = result.get("segments", [])

            aligned = whisperx.align(
                segments,
                self._align_model,
                self._metadata,
                path,
                device=self.device,
            )

            return {
                "enabled": True,
                "alignment": aligned,
            }

        except Exception as e:
            return {
                "enabled": False,
                "reason": f"Alignment failed: {e}",
            }
