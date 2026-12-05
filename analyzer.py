"""Hybrid AI + deterministic hook-tactic analyzer for Stage 02 (The Hook) scams."""

from __future__ import annotations

import base64
import json
import os
import re
import urllib.error
import urllib.request
from dataclasses import dataclass
from typing import Any

from pydantic import BaseModel, Field


class HookTactic(BaseModel):
    id: str
    name: str
    severity: str  # "high" | "medium" | "low"
    explanation: str
    evidence: list[str] = Field(default_factory=list)


class AnalysisResponse(BaseModel):
    risk_score: int = Field(ge=0, le=100)
    risk_level: str  # "safe" | "caution" | "high" | "critical"
    scam_type: str
    headline: str
    summary: str
    tactics: list[HookTactic] = Field(default_factory=list)
    reality_checks: list[str] = Field(default_factory=list)
    safe_exit_script: str
    family_alert_message: str
    next_steps: list[str] = Field(default_factory=list)
    analysis_mode: str  # "gemini" | "heuristic"
    extracted_text: str | None = None


@dataclass(frozen=True)
class TacticRule:
    id: str
    name: str
    weight: int
    severity: str
    explanation: str
    reality_check: str
    patterns: tuple[str, ...]


TACTIC_RULES: tuple[TacticRule, ...] = (
    TacticRule(
        id="authority_impersonation",
        name="Fake Authority Impersonation",
        weight=28,
        severity="high",
        explanation="Caller or message claims to be Police, CBI, Cyber Crime, RBI, TRAI, Customs, or Bank Fraud Desk to scare you into obeying.",
        reality_check="Real Indian police, CBI, RBI, and TRAI NEVER interrogate citizens on WhatsApp, Skype, or phone calls, and never ask for money.",
        patterns=(
            r"\bcbi\b",
            r"\bcyber\s*crime\b",
            r"\bmumbai\s*police\b",
            r"\bdelhi\s*police\b",
            r"\bnarcotics\b",
            r"\bcustoms\b",
            r"\btrai\b",
            r"\brbi\b",
            r"\benforcement\s*directorate\b",
            r"\bincome\s*tax\b",
            r"\bsub[-\s]*inspector\b",
            r"\binspector\b",
            r"\bfraud\s*desk\b",
            r"\bnational\s*security\b",
        ),
    ),
    TacticRule(
        id="digital_arrest_coercion",
        name="'Digital Arrest' & Fake Legal Threat",
        weight=35,
        severity="high",
        explanation="Uses fake arrest warrants, Aadhaar/SIM blocking, or 'digital arrest' threats to paralyze you with fear.",
        reality_check="There is NO such thing as 'Digital Arrest' under Indian law. Police cannot arrest you over video call or send valid warrants on WhatsApp.",
        patterns=(
            r"\bdigital\s*arrest\b",
            r"\barrest\s*warrant\b",
            r"\bwarrant\s*(?:has\s*been\s*)?issued\b",
            r"\bmoney\s*laundering\b",
            r"\bfake\s*passports?\b",
            r"\billegal\s*(?:narcotics|drugs|items|parcel)\b",
            r"\bseized\b",
            r"\baadhaar\b.*\b(?:used|blocked|linked|seized)\b",
            r"\b(?:sim|mobile\s*number)\b.*\b(?:blocked|disconnected|deactivated)\b",
            r"\bfile\s*an?\s*fir\b",
            r"\bdetained\b",
        ),
    ),
    TacticRule(
        id="isolation_secrecy",
        name="Secrecy & Isolation Pressure",
        weight=25,
        severity="high",
        explanation="Pressures you to stay on the line and hide the call from your family so nobody can warn you.",
        reality_check="Legitimate officials NEVER forbid you from speaking to your family, lawyer, or visiting a local police station or bank branch.",
        patterns=(
            r"\bdo\s*not\s*(?:disconnect|hang\s*up|cut\s*the\s*call|tell\s*anyone)\b",
            r"\bdon'?t\s*(?:disconnect|hang\s*up|tell\s*(?:anyone|your\s*(?:family|son|daughter|mother|father)))\b",
            r"\bstay\s*on\s*(?:the\s*line|video|this\s*call)\b",
            r"\bconfidential\b",
            r"\bdo\s*not\s*visit\s*the\s*branch\b",
            r"\blet\s*(?:him|her|them)\s*go\s*quietly\b",
        ),
    ),
    TacticRule(
        id="artificial_urgency",
        name="Artificial Urgency & Deadlines",
        weight=18,
        severity="medium",
        explanation="Creates a ticking-clock panic ('within 2 hours', 'today at 5 PM') so you act before thinking.",
        reality_check="Urgent countdowns are a classic psychological trap. Hanging up to verify with family or 1930 is always safe.",
        patterns=(
            r"\bwithin\s*\d+\s*(?:minutes?|hours?)\b",
            r"\bin\s*\d+\s*minutes?\b",
            r"\bpermanently\s*blocked\b",
            r"\baccount\s*will\s*be\s*(?:blocked|frozen|suspended)\b",
            r"\blast\s*warning\b",
            r"\bimmediately\b",
            r"\bright\s*now\b",
            r"\bunder\s*2\s*hours\b",
        ),
    ),
    TacticRule(
        id="financial_data_hook",
        name="Money, OTP, or Screen-Share Hook",
        weight=35,
        severity="high",
        explanation="Asks you to transfer money for 'verification/bail', share an OTP, or install screen-sharing apps like AnyDesk.",
        reality_check="NEVER transfer money to a 'safe' or 'RBI verification' account, NEVER share OTPs, and NEVER install AnyDesk/TeamViewer for anyone.",
        patterns=(
            r"\bsafe\s*(?:verification\s*)?account\b",
            r"\bverification\s*account\b",
            r"\brefunded\s*after\s*clearance\b",
            r"\btransfer\s*(?:rs\.?|inr|₹)?\s*\d+",
            r"\bsend\s*(?:rs\.?|inr|₹)?\s*\d+",
            r"\bvia\s*upi\b",
            r"\banydesk\b",
            r"\bteamviewer\b",
            r"\bshare\s*your\s*screen\b",
            r"\bshare\s*(?:the\s*)?(?:\d[-\s]*digit\s*)?otp\b",
            r"\bread\s*out\s*the\s*\d[-\s]*digit\s*code\b",
            r"\bkyc\b.*\b(?:blocked|pending|update|suspended)\b",
        ),
    ),
)

SAFE_SIGNALS = (
    r"\bnever\s*asks\s*for\s*(?:your\s*)?otp\b",
    r"\btoll[-\s]*free\s*number\s*printed\s*on\s*the\s*back\b",
    r"\bvisit\s*your\s*nearest\s*branch\b",
)


def _clamp_score(score: int) -> int:
    return max(0, min(100, score))


def _risk_level_from_score(score: int) -> str:
    if score >= 70:
        return "critical"
    if score >= 45:
        return "high"
    if score >= 20:
        return "caution"
    return "safe"


def _infer_scam_type(tactic_ids: set[str], text_lower: str) -> str:
    if "digital_arrest_coercion" in tactic_ids or "digital arrest" in text_lower:
        return "Digital Arrest / Fake Police & CBI Scam"
    if "customs" in text_lower or "fedex" in text_lower or "parcel" in text_lower:
        return "Fake Courier & Customs Narcotics Scam"
    if "kyc" in text_lower or "anydesk" in text_lower or "otp" in text_lower:
        return "Urgent Bank KYC / Remote Access Scam"
    if "accident" in text_lower or "detained" in text_lower or "son" in text_lower:
        return "Emergency / Cloned Relative Secrecy Scam"
    if tactic_ids:
        return "High-Pressure Impersonation Scam"
    return "No Scam Hook Detected"


def analyze_heuristically(text: str, extracted_text: str | None = None) -> AnalysisResponse:
    """Deterministic, fast, zero-dependency hook-tactic analyzer."""
    clean_text = (text or "").strip()
    text_lower = clean_text.lower()

    matched_tactics: list[HookTactic] = []
    reality_checks: list[str] = []
    total_score = 0
    matched_ids: set[str] = set()

    for rule in TACTIC_RULES:
        evidence: list[str] = []
        for pattern in rule.patterns:
            for match in re.finditer(pattern, text_lower):
                snippet = clean_text[match.start() : match.end()].strip()
                if snippet and snippet not in evidence:
                    evidence.append(snippet)
        if evidence:
            matched_ids.add(rule.id)
            total_score += rule.weight
            matched_tactics.append(
                HookTactic(
                    id=rule.id,
                    name=rule.name,
                    severity=rule.severity,
                    explanation=rule.explanation,
                    evidence=evidence[:4],
                )
            )
            reality_checks.append(rule.reality_check)

    # Reduce false positives on genuine bank warnings that explicitly tell users not to share OTPs.
    if any(re.search(p, text_lower) for p in SAFE_SIGNALS) and len(matched_ids) <= 1:
        total_score = max(0, total_score - 25)

    score = _clamp_score(total_score)
    level = _risk_level_from_score(score)
    scam_type = _infer_scam_type(matched_ids, text_lower)

    if level in ("critical", "high"):
        headline = "STOP — This is a Scam Hook. Do Not Pay or Share Details."
        summary = (
            f"Detected {len(matched_tactics)} psychological manipulation tactic(s) commonly used in "
            f"{scam_type}. Take a deep breath and hang up or ignore the message."
        )
        safe_exit_script = (
            "\"I am disconnecting this call right now to verify with my family and the official "
            "1930 Cyber Crime helpline. Do not call me back.\""
        )
        family_alert = (
            f"URGENT CHECK: I just received a suspicious call/message claiming '{scam_type}'. "
            "I have stopped and have not sent any money or OTPs. Please call me back right now."
        )
        next_steps = [
            "Hang up immediately or close the video call — nothing bad will happen if you disconnect.",
            "Call a trusted family member right now using their saved number.",
            "Do NOT transfer money, share OTPs, or install AnyDesk/TeamViewer.",
            "Report the number on 1930 (National Cyber Crime Helpline) or sancharsaathi.gov.in (Chakshu).",
        ]
    elif level == "caution":
        headline = "Pause & Verify — Suspicious Pressure Signals Found"
        summary = (
            "Some urgency or authority language was detected. Verify independently before taking any action."
        )
        safe_exit_script = (
            "\"Thank you. I will verify this directly through my bank's official number or local branch.\""
        )
        family_alert = (
            "Hey, I got a message/call asking for urgent action. Can you help me double-check if it's real?"
        )
        next_steps = [
            "Do not click any links or call back the number that contacted you.",
            "Call the official number printed on your bank card or government website.",
            "Ask a family member to review the message with you.",
        ]
    else:
        headline = "Looks Safe — No Scam Hook Tactics Detected"
        summary = (
            "No common authority threats, secrecy demands, or payment/OTP traps were found in this text."
        )
        safe_exit_script = "\"Thank you, I will check this through official channels if needed.\""
        family_alert = "Checking in — I verified a message using Anchor and it looks safe."
        next_steps = [
            "Even when a message looks safe, never share your OTP, PIN, or passwords.",
            "If you still feel unsure, call your bank or family member directly.",
        ]

    if not reality_checks:
        reality_checks = [
            "Real banks and government agencies never ask for OTPs, PINs, or money transfers over calls or WhatsApp."
        ]

    return AnalysisResponse(
        risk_score=score,
        risk_level=level,
        scam_type=scam_type,
        headline=headline,
        summary=summary,
        tactics=matched_tactics,
        reality_checks=reality_checks,
        safe_exit_script=safe_exit_script,
        family_alert_message=family_alert,
        next_steps=next_steps,
        analysis_mode="heuristic",
        extracted_text=extracted_text,
    )


GEMINI_SYSTEM_PROMPT = """You are Anchor, an AI scam-hook interrupter protecting non-tech-savvy, scared, and rushed people in India (especially elderly parents, students, and job seekers) from Stage 02 ("The Hook") scams: Digital Arrest, fake Police/CBI/Cyber Crime/Customs/TRAI calls, fake WhatsApp warrants, urgent KYC freeze scams, and cloned relative emergencies.

Analyze the provided content (call transcript, message, screenshot, or audio) and respond ONLY with valid JSON matching this exact schema:
{
  "risk_score": <integer 0-100>,
  "risk_level": "<safe|caution|high|critical>",
  "scam_type": "<short label in English>",
  "headline": "<calm, clear, reassuring 1-sentence headline in plain English>",
  "summary": "<2-sentence plain English explanation>",
  "tactics": [
    {
      "id": "<authority_impersonation|digital_arrest_coercion|isolation_secrecy|artificial_urgency|financial_data_hook>",
      "name": "<human readable tactic name>",
      "severity": "<high|medium|low>",
      "explanation": "<plain English explanation of why this scares or traps victims>",
      "evidence": ["<exact quote or visual detail from input>"]
    }
  ],
  "reality_checks": ["<clear factual rebuttal, e.g., India has no Digital Arrest under law>"],
  "safe_exit_script": "<exact calm sentence the user can read aloud to hang up safely>",
  "family_alert_message": "<short message to send to a family member>",
  "next_steps": ["<actionable step 1>", "<actionable step 2>", "<actionable step 3>"],
  "extracted_text": "<if image or audio was provided, include a concise transcript/OCR text; otherwise null>"
}"""


def _call_gemini_rest(parts: list[dict[str, Any]], api_key: str) -> dict[str, Any]:
    model = os.getenv("GEMINI_MODEL", "gemini-2.5-flash").strip() or "gemini-2.5-flash"
    url = f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent?key={api_key}"

    payload = {
        "system_instruction": {"parts": [{"text": GEMINI_SYSTEM_PROMPT}]},
        "contents": [{"role": "user", "parts": parts}],
        "generationConfig": {
            "temperature": 0.2,
            "responseMimeType": "application/json",
        },
    }

    req = urllib.request.Request(
        url,
        data=json.dumps(payload).encode("utf-8"),
        headers={"Content-Type": "application/json"},
        method="POST",
    )
    with urllib.request.urlopen(req, timeout=25) as resp:
        data = json.loads(resp.read().decode("utf-8"))

    raw_text = data["candidates"][0]["content"]["parts"][0]["text"]
    return json.loads(raw_text)


def analyze_text(text: str, api_key_override: str | None = None) -> AnalysisResponse:
    """Analyze text with Gemini if configured, falling back to heuristic analysis."""
    api_key = (api_key_override or os.getenv("GEMINI_API_KEY") or "").strip()
    if api_key:
        try:
            result = _call_gemini_rest(
                [{"text": f"Analyze this call transcript or message for scam hooks:\n\n{text}"}],
                api_key,
            )
            result["analysis_mode"] = "gemini"
            return AnalysisResponse(**result)
        except Exception:
            pass
    return analyze_heuristically(text)


def analyze_media(
    file_bytes: bytes,
    mime_type: str,
    context_note: str = "",
    api_key_override: str | None = None,
) -> AnalysisResponse:
    """Analyze screenshot or audio file with Gemini multimodal, with graceful fallback."""
    api_key = (api_key_override or os.getenv("GEMINI_API_KEY") or "").strip()
    if api_key:
        try:
            b64_data = base64.b64encode(file_bytes).decode("ascii")
            prompt = (
                "Analyze this uploaded screenshot/document/audio from a suspected scam. "
                "Extract any visible text or spoken transcript into 'extracted_text' and evaluate all scam hooks."
            )
            if context_note.strip():
                prompt += f"\nUser note: {context_note.strip()}"
            parts = [
                {"text": prompt},
                {"inline_data": {"mime_type": mime_type, "data": b64_data}},
            ]
            result = _call_gemini_rest(parts, api_key)
            result["analysis_mode"] = "gemini"
            return AnalysisResponse(**result)
        except Exception:
            pass

    # If Gemini is unavailable or no key is set, analyze any user-provided note or explain how to enable OCR/audio.
    if context_note.strip():
        fallback = analyze_heuristically(context_note, extracted_text=context_note.strip())
        fallback.summary = (
            "Analyzed your description using the built-in hook engine (Gemini multimodal key not active). "
            + fallback.summary
        )
        return fallback

    return AnalysisResponse(
        risk_score=35,
        risk_level="caution",
        scam_type="Audio / Image Received — Quick Check",
        headline="Audio / Image Saved — Type a Few Words They Said for Instant Detection",
        summary=(
            "Live voice-to-text and image reading require an active Gemini AI connection. "
            "Type or paste any phrase the caller used (for example: 'CBI', 'Digital Arrest', 'OTP', or 'do not tell family') in the box above for an instant check."
        ),
        tactics=[],
        reality_checks=[
            "Official arrest warrants, CBI notices, and RBI orders are NEVER sent over WhatsApp or Telegram.",
            "If someone is pressuring you to stay on a call or pay immediately, hang up and call 1930.",
        ],
        safe_exit_script="\"I am disconnecting now and verifying this with my family and 1930.\"",
        family_alert_message="I received a suspicious call/notice and need help verifying if it is real before replying.",
        next_steps=[
            "Type or paste the main threat or claim from the call or screenshot into the text box.",
            "Never scan a QR code, share an OTP, or install AnyDesk/TeamViewer.",
            "Call 1930 or a trusted family member to verify.",
        ],
        analysis_mode="heuristic",
    )
