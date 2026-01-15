# api/realtime_voice.py

from __future__ import annotations

from fastapi import APIRouter, UploadFile, File, Form, HTTPException, BackgroundTasks
import time
import hashlib
import uuid
from typing import Dict, Any, Tuple, List, Optional

from services.whisper_asr import WhisperASR
from services.whisperx_align import WhisperXAligner
from services.pronunciation_engine import OpenAIPronunciation
from services.tts_engine import OpenAITTS
from services.session_manager import SessionManager
from services.gpt_feedback import GPTFeedback

router = APIRouter(tags=["Real-Time Voice"])

whisper_asr = WhisperASR()
whisperx_aligner = WhisperXAligner(device="cpu")
pron = OpenAIPronunciation()
tts = OpenAITTS()
session_manager = SessionManager()
gpt = GPTFeedback()


def safe_str(x) -> str:
    return (x or "").strip() if isinstance(x, str) else str(x).strip()


recent_requests: Dict[Tuple[str, str], Tuple[float, Dict[str, Any]]] = {}
DUPE_WINDOW_SEC = 3.0
MAX_CACHE_SIZE = 64


def _hash_audio(audio_bytes: bytes) -> str:
    return hashlib.sha1(audio_bytes).hexdigest()


def _prune_cache(now: float) -> None:
    dead = [k for k, (ts, _) in recent_requests.items() if (now - ts) > 30.0]
    for k in dead:
        recent_requests.pop(k, None)

    if len(recent_requests) > MAX_CACHE_SIZE:
        items = sorted(recent_requests.items(), key=lambda kv: kv[1][0])
        for k, _ in items[: max(0, len(recent_requests) - MAX_CACHE_SIZE)]:
            recent_requests.pop(k, None)


analysis_store: Dict[str, Dict[str, Any]] = {}
report_store: Dict[str, Dict[str, Any]] = {}

ANALYSIS_TTL_SEC = 180.0
REPORT_TTL_SEC = 600.0


def _prune_ttl_store(store: Dict[str, Dict[str, Any]], ttl: float) -> None:
    now = time.time()
    dead = [k for k, v in store.items() if (now - float(v.get("ts", now))) > ttl]
    for k in dead:
        store.pop(k, None)


def _first_audio_from_segments(seg_obj: Dict[str, Any]) -> Dict[str, Any]:
    try:
        segments = seg_obj.get("segments") or []
        mime = seg_obj.get("mime") or "audio/wav"
        if segments and isinstance(segments, list) and segments[0].get("audio_base64"):
            return {
                "enabled": True,
                "reason": None,
                "mime": mime,
                "audio_base64": segments[0]["audio_base64"],
            }
    except Exception:
        pass

    return {
        "enabled": False,
        "reason": seg_obj.get("reason") or "No audio segments generated",
        "mime": seg_obj.get("mime") or "audio/wav",
        "audio_base64": None,
    }


def _run_turn_analysis_background(
    analysis_id: str,
    user_id: str,
    audio_bytes: bytes,
    client_transcript: str,
    ai_reply: str,
    skip_align: int,
    score_mode: int,
    feedback_mode: int,
    filename: str,
    content_type: str,
    pre_scores: Optional[Dict[str, Any]] = None,
) -> None:
    t0 = time.perf_counter()
    try:
        _prune_ttl_store(analysis_store, ANALYSIS_TTL_SEC)

        # 1) Audio transcript (Whisper local)
        audio_transcript = ""
        try:
            tr = whisper_asr.transcribe(audio_bytes, filename=filename or "", content_type=content_type or "")
            audio_transcript = safe_str(tr.get("text"))
        except Exception:
            audio_transcript = ""

        ref_text = audio_transcript or safe_str(client_transcript)

        # 2) Alignment (optional)
        alignment: Dict[str, Any] = {}
        if not skip_align and ref_text:
            try:
                alignment = whisperx_aligner.align(audio_bytes, ref_text)
            except Exception:
                alignment = {}

        # 3) Pronunciation scoring (OpenAI) — pre_scores geldiyse tekrar yapma
        scores: Dict[str, Any] = {"enabled": False, "reason": "score_mode=0"}
        if score_mode and ref_text:
            if isinstance(pre_scores, dict) and pre_scores.get("enabled") is True:
                scores = pre_scores
            else:
                try:
                    scores = pron.analyze(
                        audio_bytes,
                        ref_text,
                        filename=filename or "",
                        content_type=content_type or "",
                    )
                except Exception as e:
                    scores = {"enabled": False, "reason": f"pronunciation scoring failed: {repr(e)}"}

        # 4) Grammar feedback (GPT) - Integrated with pronunciation scores and alignment
        turn_feedback: Dict[str, Any] = {
            "grammar_score": 0,
            "grammar_feedback": "",
            "corrected_version": ref_text,
            "vocabulary_suggestions": [],
            "pronunciation_tips": [],
            "CEFR_level": "",
        }
        if feedback_mode and ref_text:
            try:
                # GPT feedback uses pronunciation scores and alignment for comprehensive analysis
                turn_feedback = gpt.generate_turn_feedback(
                    transcript=ref_text, 
                    scores=scores, 
                    alignment=alignment
                )
                # Integrate pronunciation scores into feedback
                if scores.get("enabled") and scores.get("pronunciation"):
                    pron_score = scores.get("pronunciation", 0)
                    if pron_score < 70 and not turn_feedback.get("pronunciation_tips"):
                        turn_feedback["pronunciation_tips"] = [
                            "Focus on clear pronunciation of each word.",
                            "Practice speaking slowly and clearly."
                        ]
            except Exception as e:
                turn_feedback["grammar_feedback"] = f"Feedback failed: {repr(e)}"

        session_manager.add_turn_result(
            user_id=user_id,
            transcript=ref_text,
            ai_reply=ai_reply,
            scores=scores,
            turn_feedback={**turn_feedback, "audio_transcript": audio_transcript, "client_transcript": client_transcript},
        )

        try:
            session_manager.save_analysis(
                user_id=user_id,
                scores=scores,
                feedback={**turn_feedback, "ai_reply": ai_reply, "audio_transcript": audio_transcript, "client_transcript": client_transcript},
            )
        except Exception:
            pass

        analysis_store[analysis_id] = {
            "ts": time.time(),
            "status": "done",
            "audio_transcript": audio_transcript,
            "client_transcript": client_transcript,
            "used_transcript": ref_text,
            "scores": scores,
            "turn_feedback": turn_feedback,
            "took_sec": round(time.perf_counter() - t0, 2),
        }

    except Exception as e:
        analysis_store[analysis_id] = {"ts": time.time(), "status": "error", "error": repr(e)}


def _run_session_report_background(report_id: str, user_id: str) -> None:
    t0 = time.perf_counter()
    try:
        _prune_ttl_store(report_store, REPORT_TTL_SEC)

        history = session_manager.get_full_history(user_id)
        turns = session_manager.get_turns(user_id)

        user_utterances: List[str] = [m.get("content", "") for m in history if m.get("role") == "user"]

        turn_summaries = []
        for t in turns[-40:]:
            scores = t.get("scores") or {}
            tf = t.get("turn_feedback") or {}
            turn_summaries.append(
                {
                    "pronunciation": scores.get("pronunciation"),
                    "accuracy": scores.get("accuracy"),
                    "fluency": scores.get("fluency"),
                    "completeness": scores.get("completeness"),
                    "grammar_score": tf.get("grammar_score"),
                    "corrected_version": tf.get("corrected_version"),
                }
            )

        report = gpt.generate_session_report(user_utterances=user_utterances, turn_summaries=turn_summaries)

        pron_vals = []
        gram_vals = []
        for t in turns:
            s = (t.get("scores") or {})
            tf = (t.get("turn_feedback") or {})
            if isinstance(s.get("pronunciation"), (int, float)):
                pron_vals.append(float(s["pronunciation"]))
            if isinstance(tf.get("grammar_score"), (int, float)):
                gram_vals.append(float(tf["grammar_score"]))

        avg_pron = round(sum(pron_vals) / len(pron_vals), 1) if pron_vals else None
        avg_gram = round(sum(gram_vals) / len(gram_vals), 1) if gram_vals else None

        report_store[report_id] = {
            "ts": time.time(),
            "status": "done",
            "avg_pronunciation": avg_pron,
            "avg_grammar": avg_gram,
            "report": report,
            "took_sec": round(time.perf_counter() - t0, 2),
            "turn_count": len(turns),
        }

    except Exception as e:
        report_store[report_id] = {"ts": time.time(), "status": "error", "error": repr(e)}


@router.get("/realtime/analysis")
async def get_analysis(analysis_id: str):
    _prune_ttl_store(analysis_store, ANALYSIS_TTL_SEC)
    item = analysis_store.get(analysis_id)
    if not item:
        return {"ok": False, "status": "not_found"}
    return {"ok": True, **item}


@router.get("/realtime/session_report")
async def get_session_report(report_id: str):
    _prune_ttl_store(report_store, REPORT_TTL_SEC)
    item = report_store.get(report_id)
    if not item:
        return {"ok": False, "status": "not_found"}
    return {"ok": True, **item}


@router.post("/realtime/voice")
async def process_voice(
    background_tasks: BackgroundTasks,
    file: UploadFile = File(...),
    user_id: str = Form(...),
    skip_align: int = Form(1),
    score_mode: int = Form(1),
    feedback_mode: int = Form(1),
    client_transcript: str = Form(""),
    level: str = Form("B1"),  # CEFR level: A1, A2, B1, B2, C1, C2
    accent: str = Form("us"),  # Accent: us, uk, au, ca, ie, in, za
    language: str = Form("en"),  # Language (always "en" for voice chat)
):
    t0 = time.perf_counter()

    try:
        # Force language to "en" for voice chat (English-only)
        language = "en"
        accent = safe_str(accent).lower() or "us"
        # Validate accent
        valid_accents = {"us", "uk", "au", "ca", "ie", "in", "za"}
        if accent not in valid_accents:
            accent = "us"
        
        client_text = safe_str(client_transcript)

        print(">>> [/api/realtime/voice] request received")
        print("  user_id:", user_id)
        print("  filename:", file.filename)
        print("  content_type:", file.content_type)
        print("  skip_align:", bool(skip_align))
        print("  score_mode:", int(score_mode))
        print("  feedback_mode:", int(feedback_mode))
        print("  accent:", accent)
        print("  language:", language, "(forced to 'en')")
        if client_text:
            print("  client_transcript:", client_text)

        print("  [1] Reading upload bytes")
        audio_bytes = await file.read()
        if not audio_bytes:
            raise HTTPException(status_code=400, detail="Empty file upload.")
        t_read = time.perf_counter()
        print("  [1] Read OK. bytes:", len(audio_bytes), f"({t_read - t0:.2f}s)")

        now = time.time()
        _prune_cache(now)
        h = _hash_audio(audio_bytes)
        key = (user_id, h)

        if key in recent_requests:
            last_ts, last_resp = recent_requests[key]
            if (now - last_ts) <= DUPE_WINDOW_SEC:
                print(f"!!! DUPLICATE request detected (within {DUPE_WINDOW_SEC}s). Returning cached response.")
                return {**last_resp, "duplicate": True}

        # 2) FAST transcript (client_transcript varsa onu kullan, yoksa Whisper ASR - English-only)
        if client_text:
            print("  [2] Whisper ASR SKIPPED (client_transcript provided)")
            text = client_text
        else:
            print("  [2] Whisper ASR started (English-only)")
            # Force English-only transcription
            # Note: whisper_asr.transcribe doesn't accept language param directly,
            # but the model is initialized with language="en" by default
            transcription = whisper_asr.transcribe(
                audio_bytes, 
                filename=file.filename or "", 
                content_type=file.content_type or ""
            )
            text = safe_str(transcription.get("text"))
            print("  [2] Whisper ASR done.", f"({time.perf_counter() - t_read:.2f}s)")

        print("\n=== USER (TRANSCRIPT USED FOR FAST REPLY) ===")
        print(text if text else "(empty transcript)")
        print("===========================================\n")

        if text:
            session_manager.add_message(user_id, "user", text)

        # 3) GPT reply + quick feedback (with accent)
        print("  [3] GPT reply+quick_feedback started")
        user_level = safe_str(level) or "B1"
        if user_level.upper() not in ["A1", "A2", "B1", "B2", "C1", "C2"]:
            user_level = "B1"
        else:
            user_level = user_level.upper()
        print(f"  [Level] {user_level}")
        print(f"  [Accent] {accent}")
        history = session_manager.get_history(user_id, limit=12)
        pack = gpt.chat_reply_with_quick_feedback(text, history=history, level=user_level, accent=accent)

        ai_reply = safe_str(pack.get("reply"))
        corrected_user = safe_str(pack.get("corrected_user"))
        quick_feedback = safe_str(pack.get("quick_feedback"))
        quick_grammar_score = pack.get("quick_grammar_score", 0)

        print("  [3] GPT reply+quick_feedback done", f"({time.perf_counter() - t_read:.2f}s)")

        if ai_reply:
            session_manager.add_message(user_id, "assistant", ai_reply)

        # ✅ 3.5) PRONUNCIATION (ANINDA): score_mode=1 ise response içine koy
        pron_scores: Dict[str, Any] = {"enabled": False, "reason": "score_mode=0"}
        ref_for_scoring = client_text or text
        if int(score_mode) == 1 and ref_for_scoring:
            print("  [3.5] Pronunciation scoring started (OpenAI transcription)")
            try:
                pron_scores = pron.analyze(
                    audio_bytes,
                    ref_for_scoring,
                    filename=file.filename or "",
                    content_type=file.content_type or "",
                )
            except Exception as e:
                pron_scores = {"enabled": False, "reason": f"pronunciation scoring failed: {repr(e)}"}
            print("  [3.5] Pronunciation scoring done")

        # 4) TTS: reply always, coach only if needed (with accent)
        print("  [4] TTS started (reply + optional coach, accent:", accent, ")")
        tts_reply_segments = tts.synthesize_segments(ai_reply, max_chars=180, accent=accent)

        # Alias for older frontends:
        tts_segments = tts_reply_segments

        # Fallback single audio (older frontends use tts_audio)
        tts_audio = _first_audio_from_segments(tts_reply_segments)

        if (not tts_audio.get("enabled")) and hasattr(tts, "synthesize"):
            try:
                single = tts.synthesize(ai_reply)
                if single and single.get("enabled") and single.get("audio_base64"):
                    tts_audio = {
                        "enabled": True,
                        "reason": None,
                        "mime": single.get("mime") or "audio/wav",
                        "audio_base64": single.get("audio_base64"),
                    }
            except Exception:
                pass

        fb_text = safe_str(quick_feedback)
        if not fb_text:
            tts_feedback_segments = {"enabled": True, "mime": tts_reply_segments.get("mime", "audio/wav"), "segments": []}
        else:
            if corrected_user and corrected_user.strip() and corrected_user.strip() != text.strip():
                fb_text = f'{fb_text} Say: "{corrected_user}"'
            tts_feedback_segments = tts.synthesize_segments(fb_text, max_chars=160, accent=accent)

        tts_feedback_audio = _first_audio_from_segments(tts_feedback_segments)

        print(
            "  [4] TTS done",
            f"reply_segs={len(tts_reply_segments.get('segments', []))} "
            f"fb_segs={len(tts_feedback_segments.get('segments', []))} "
            f"reply_audio={tts_audio.get('enabled')}",
        )

        # Background deep analysis (align + report) — precomputed scores’u da gönderiyoruz
        analysis_id = uuid.uuid4().hex
        analysis_store[analysis_id] = {"ts": now, "status": "pending"}

        background_tasks.add_task(
            _run_turn_analysis_background,
            analysis_id,
            user_id,
            audio_bytes,
            client_text or text,
            ai_reply,
            int(skip_align),
            int(score_mode),
            int(feedback_mode),
            file.filename or "",
            file.content_type or "",
            pron_scores if isinstance(pron_scores, dict) else None,
        )

        resp = {
            "ok": True,
            "transcript": text,
            "ai_reply": ai_reply,
            "corrected_user": corrected_user,
            "quick_feedback": quick_feedback,
            "quick_grammar_score": int(quick_grammar_score),

            # ✅ Telaffuz analizi artık direkt response içinde
            "pron_scores": pron_scores,

            "tts_reply_segments": tts_reply_segments,
            "tts_segments": tts_segments,
            "tts_audio": tts_audio,
            "tts_feedback_segments": tts_feedback_segments,
            "tts_feedback_audio": tts_feedback_audio,

            "analysis_id": analysis_id,
            "duplicate": False,
        }

        recent_requests[key] = (now, resp)

        total = time.perf_counter() - t0
        print(f"[TIMING FAST] total={total:.2f}s")

        return resp

    except HTTPException:
        raise
    except Exception as e:
        print("!!! ERROR in /api/realtime/voice:", repr(e))
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/realtime/session_end")
async def end_session(
    background_tasks: BackgroundTasks,
    user_id: str = Form(...),
):
    try:
        rid = uuid.uuid4().hex
        report_store[rid] = {"ts": time.time(), "status": "pending"}
        background_tasks.add_task(_run_session_report_background, rid, user_id)
        return {"ok": True, "report_id": rid}
    except Exception as e:
        print("!!! ERROR in /api/realtime/session_end:", repr(e))
        raise HTTPException(status_code=500, detail=str(e))
