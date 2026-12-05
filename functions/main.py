"""Firebase Cloud Functions (2nd Gen Python) entrypoint for Anchor API."""

from __future__ import annotations

import json
import os

from firebase_functions import https_fn, options

from analyzer import analyze_media, analyze_text
from scenarios import SCENARIOS

MAX_UPLOAD_BYTES = 10 * 1024 * 1024  # 10 MB


def _json_response(data: dict, status: int = 200) -> https_fn.Response:
    return https_fn.Response(
        json.dumps(data),
        status=status,
        headers={
            "Content-Type": "application/json",
            "Access-Control-Allow-Origin": "*",
            "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
            "Access-Control-Allow-Headers": "Content-Type, X-Gemini-Api-Key",
        },
    )


@https_fn.on_request(
    region="us-central1",
    memory=options.MemoryOption.MB_512,
    timeout_sec=60,
)
def api(req: https_fn.Request) -> https_fn.Response:
    if req.method == "OPTIONS":
        return _json_response({}, status=204)

    path = req.path.rstrip("/")
    api_key_override = req.headers.get("X-Gemini-Api-Key")

    if req.method == "GET" and path.endswith("/api/health"):
        gemini_configured = bool(os.getenv("GEMINI_API_KEY", "").strip())
        return _json_response(
            {
                "status": "ok",
                "gemini_configured": gemini_configured,
                "engine": "gemini+heuristic" if gemini_configured else "heuristic",
            }
        )

    if req.method == "GET" and path.endswith("/api/scenarios"):
        return _json_response({"scenarios": SCENARIOS})

    if req.method == "POST" and path.endswith("/api/analyze/text"):
        body = req.get_json(silent=True) or {}
        text = (body.get("text") or "").strip()
        if not text:
            return _json_response({"detail": "Please enter or speak some text to analyze."}, status=400)
        result = analyze_text(text, api_key_override=api_key_override)
        return _json_response(result.model_dump())

    if req.method == "POST" and path.endswith("/api/analyze/media"):
        uploaded = req.files.get("file")
        if not uploaded:
            return _json_response({"detail": "No file uploaded."}, status=400)
        content = uploaded.read()
        if not content:
            return _json_response({"detail": "Uploaded file is empty."}, status=400)
        if len(content) > MAX_UPLOAD_BYTES:
            return _json_response({"detail": "File too large. Maximum size is 10 MB."}, status=413)

        mime_type = uploaded.mimetype or "application/octet-stream"
        if not mime_type.startswith(("image/", "audio/")):
            return _json_response(
                {"detail": "Unsupported file type. Please upload an image screenshot or audio recording."},
                status=400,
            )

        context_note = req.form.get("context_note", "")
        result = analyze_media(
            content,
            mime_type=mime_type,
            context_note=context_note,
            api_key_override=api_key_override,
        )
        return _json_response(result.model_dump())

    return _json_response({"detail": f"Route not found: {req.path}"}, status=404)
