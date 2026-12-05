"""Automated tests for Anchor (FraudShield Hook Interrupter)."""

import json
import socket
import threading
import time
import urllib.error
import urllib.request

import uvicorn

from app import app
from functions.scenarios import SCENARIOS


def _get_free_port() -> int:
    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as s:
        s.bind(("127.0.0.1", 0))
        return s.getsockname()[1]


class _LiveServer:
    def __init__(self) -> None:
        self.port = _get_free_port()
        self.base_url = f"http://127.0.0.1:{self.port}"
        config = uvicorn.Config(app, host="127.0.0.1", port=self.port, log_level="error")
        self.server = uvicorn.Server(config)
        self.thread = threading.Thread(target=self.server.run, daemon=True)

    def __enter__(self) -> "_LiveServer":
        self.thread.start()
        deadline = time.time() + 10.0
        while time.time() < deadline:
            try:
                with urllib.request.urlopen(f"{self.base_url}/api/health", timeout=1) as resp:
                    if resp.status == 200:
                        return self
            except Exception:
                time.sleep(0.1)
        raise RuntimeError("Live server did not start in time")

    def __exit__(self, *args) -> None:
        self.server.should_exit = True
        self.thread.join(timeout=5)


def _post_json(url: str, payload: dict) -> tuple[int, dict]:
    req = urllib.request.Request(
        url,
        data=json.dumps(payload).encode("utf-8"),
        headers={"Content-Type": "application/json"},
        method="POST",
    )
    with urllib.request.urlopen(req, timeout=5) as resp:
        return resp.status, json.loads(resp.read().decode("utf-8"))


def test_live_server_end_to_end():
    with _LiveServer() as srv:
        # 1. Health & Homepage
        with urllib.request.urlopen(f"{srv.base_url}/api/health") as resp:
            assert resp.status == 200
            assert json.loads(resp.read().decode("utf-8"))["status"] == "ok"

        with urllib.request.urlopen(f"{srv.base_url}/") as resp:
            assert resp.status == 200
            html = resp.read().decode("utf-8")
            assert "Anchor" in html
            assert "/app.js" in html

        # 2. Scenarios
        with urllib.request.urlopen(f"{srv.base_url}/api/scenarios") as resp:
            assert resp.status == 200
            scenarios = json.loads(resp.read().decode("utf-8"))["scenarios"]
            assert len(scenarios) == len(SCENARIOS)

        # 3. Critical Digital Arrest Scam Detection
        cbi_text = " ".join(SCENARIOS[0]["chunks"])
        status, data = _post_json(f"{srv.base_url}/api/analyze/text", {"text": cbi_text})
        assert status == 200
        assert data["risk_level"] == "critical"
        assert data["risk_score"] >= 70
        tactic_ids = {t["id"] for t in data["tactics"]}
        assert "authority_impersonation" in tactic_ids
        assert "digital_arrest_coercion" in tactic_ids
        assert "isolation_secrecy" in tactic_ids
        assert "financial_data_hook" in tactic_ids
        assert "1930" in data["safe_exit_script"]

        # 4. Safe Control Message
        safe_text = " ".join(SCENARIOS[-1]["chunks"])
        status, safe_data = _post_json(f"{srv.base_url}/api/analyze/text", {"text": safe_text})
        assert status == 200
        assert safe_data["risk_level"] == "safe"
        assert safe_data["risk_score"] < 20
