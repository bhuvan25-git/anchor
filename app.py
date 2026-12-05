"""FastAPI application for Anchor — Digital Arrest & Panic Call Hook Interrupter."""

from __future__ import annotations

import os
from pathlib import Path

from fastapi import FastAPI, File, Form, Header, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field

from analyzer import AnalysisResponse, analyze_media, analyze_text
from scenarios import SCENARIOS

BASE_DIR = Path(__file__).resolve().parent
STATIC_DIR = BASE_DIR / "static"
MAX_UPLOAD_BYTES = 10 * 1024 * 1024  # 10 MB


def _load_dotenv(env_path: Path) -> None:
    if not env_path.exists():
        return
    for raw_line in env_path.read_text(encoding="utf-8").splitlines():
        line = raw_line.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        key, value = line.split("=", 1)
        key = key.strip()
        value = value.strip().strip('"').strip("'")
        if key and key not in os.environ:
            os.environ[key] = value


_load_dotenv(BASE_DIR / ".env")

app = FastAPI(
    title="Anchor — FraudShield Hook Interrupter",
    description="AI-powered real-time scam hook detector for Digital Arrest, fake Police/CBI, and panic calls.",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

if STATIC_DIR.exists():
    app.mount("/static", StaticFiles(directory=str(STATIC_DIR)), name="static")


class TextAnalyzeRequest(BaseModel):
    text: str = Field(..., min_length=1, max_length=15000)


@app.get("/")
@app.get("/api/index")
def serve_home() -> FileResponse:
    index_file = STATIC_DIR / "index.html"
    if not index_file.exists():
        raise HTTPException(status_code=404, detail="Frontend not found")
    return FileResponse(index_file)


@app.get("/styles.css")
def serve_css() -> FileResponse:
    return FileResponse(STATIC_DIR / "styles.css", media_type="text/css")


@app.get("/app.js")
def serve_js() -> FileResponse:
    return FileResponse(STATIC_DIR / "app.js", media_type="application/javascript")


@app.get("/api/health")
def health_check() -> dict[str, str | bool]:
    gemini_configured = bool(os.getenv("GEMINI_API_KEY", "").strip())
    return {
        "status": "ok",
        "gemini_configured": gemini_configured,
        "engine": "gemini+heuristic" if gemini_configured else "heuristic",
    }


@app.get("/api/scenarios")
def get_scenarios() -> dict[str, list[dict]]:
    return {"scenarios": SCENARIOS}


@app.post("/api/analyze/text", response_model=AnalysisResponse)
def analyze_text_endpoint(
    payload: TextAnalyzeRequest,
    x_gemini_api_key: str | None = Header(default=None),
) -> AnalysisResponse:
    text = payload.text.strip()
    if not text:
        raise HTTPException(status_code=400, detail="Please enter or speak some text to analyze.")
    return analyze_text(text, api_key_override=x_gemini_api_key)


@app.post("/api/analyze/media", response_model=AnalysisResponse)
async def analyze_media_endpoint(
    file: UploadFile = File(...),
    context_note: str = Form(default=""),
    x_gemini_api_key: str | None = Header(default=None),
) -> AnalysisResponse:
    content = await file.read()
    if not content:
        raise HTTPException(status_code=400, detail="Uploaded file is empty.")
    if len(content) > MAX_UPLOAD_BYTES:
        raise HTTPException(status_code=413, detail="File too large. Maximum size is 10 MB.")

    mime_type = file.content_type or "application/octet-stream"
    allowed_prefixes = ("image/", "audio/")
    if not mime_type.startswith(allowed_prefixes):
        raise HTTPException(
            status_code=400,
            detail="Unsupported file type. Please upload an image screenshot or audio recording.",
        )
    return analyze_media(
        content,
        mime_type=mime_type,
        context_note=context_note,
        api_key_override=x_gemini_api_key,
    )


if __name__ == "__main__":
    import uvicorn

    port = int(os.getenv("PORT", "8000"))
    uvicorn.run("app:app", host="0.0.0.0", port=port, reload=False)
