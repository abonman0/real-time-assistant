import argparse
import os
import sys
import time
from pathlib import Path

import uvicorn
import requests
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, HTMLResponse
from fastapi.staticfiles import StaticFiles

from api.realtime_voice import router as realtime_router
from api.text_chat import router as text_chat_router


APP_HOST = "127.0.0.1"
APP_PORT = 7000


def create_app() -> FastAPI:
    app = FastAPI(title="Real-Time Speaking Partner")

    app.add_middleware(
        CORSMiddleware,
        allow_origins=["*"],
        allow_credentials=False,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    # API
    app.include_router(realtime_router, prefix="/api")
    app.include_router(text_chat_router, prefix="/api")

    # Frontend paths
    base_dir = Path(__file__).parent
    frontend_dir = base_dir / "frontend"
    index_path = frontend_dir / "index.html"

    # Static serving (JS/CSS/images varsa burada çalışır)
    if frontend_dir.exists():
        app.mount("/frontend", StaticFiles(directory=str(frontend_dir), html=True), name="frontend")

    @app.get("/health")
    def health():
        return {"ok": True, "time": int(time.time())}

    @app.get("/", response_class=HTMLResponse)
    def serve_frontend_root():
        # / -> frontend/index.html
        if index_path.exists():
            return FileResponse(str(index_path))
        return HTMLResponse(
            "<h3>Backend is running.</h3>"
            "<p>frontend/index.html bulunamadı. /docs üzerinden API'yi görebilirsin.</p>"
        )

    return app


app = create_app()


def run_local_voice_test(audio_path: str, user_id: str = "demo", skip_align: str = "1") -> None:
    url = f"http://{APP_HOST}:{APP_PORT}/api/realtime/voice"
    print(f"[TEST] POST {url}")
    print(f"[TEST] file: {audio_path}")
    print(f"[TEST] user_id: {user_id}")
    print(f"[TEST] skip_align: {skip_align}")

    if not os.path.exists(audio_path):
        raise FileNotFoundError(f"Audio file not found: {audio_path}")

    with open(audio_path, "rb") as f:
        files = {"file": (os.path.basename(audio_path), f, "application/octet-stream")}
        data = {"user_id": user_id, "skip_align": skip_align}
        r = requests.post(url, files=files, data=data, timeout=600)

    print("[TEST] status:", r.status_code)
    try:
        js = r.json()
        print("[TEST] response keys:", list(js.keys()))
        print("\n--- transcript ---")
        print(js.get("transcript", ""))
        print("\n--- ai_reply ---")
        print(js.get("ai_reply", ""))
        print("-----------------\n")
    except Exception:
        print("[TEST] raw response:")
        print(r.text)


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--host", default=APP_HOST)
    parser.add_argument("--port", type=int, default=APP_PORT)
    parser.add_argument("--test", dest="test_audio", default=None, help="Run local test against running server")
    parser.add_argument("--user_id", default="demo")
    parser.add_argument("--skip_align", default="1")
    args = parser.parse_args()

    if args.test_audio:
        run_local_voice_test(
            audio_path=args.test_audio,
            user_id=args.user_id,
            skip_align=args.skip_align,
        )
        return

    uvicorn.run(
        "main:app",
        host=args.host,
        port=args.port,
        reload=False,
        log_level="info",
    )


if __name__ == "__main__":
    try:
        main()
    except KeyboardInterrupt:
        sys.exit(0)
