# Anchor — Digital Arrest & Panic Call Hook Interrupter

> **PromptWars x Quad Bengaluru | Fraud Shield: Fighting AI-Powered Scams**  
> **Target Stage**: **Stage 02 — The Hook** (breaking false authority, panic, urgency, and secrecy *before* any money or data is lost).

## Why Anchor?
Scams in India no longer look like scams. Victims receive WhatsApp video calls from "CBI / Mumbai Police", fake FedEx Customs narcotics warnings, or urgent bank KYC freeze threats. The scammer's goal in **Stage 02 (The Hook)** is to isolate the victim, create panic, and keep them on the line until money or OTPs are stolen.

**Anchor** is built specifically for **non-tech-savvy, scared, and rushed users** (elderly parents, first-time smartphone users, students, and job seekers) who need calm, actionable help *in the moment*.

## Key Features
1. **Live Call Hook Listener**: Put a suspicious call on speaker and tap **Start Listening** (uses browser SpeechRecognition) or type/paste what the caller says. Anchor flags psychological hook tactics in real time.
2. **Message, Screenshot & Audio Checker**: Paste SMS/WhatsApp text or upload a screenshot (e.g., fake arrest warrant) or voice note for multimodal inspection.
3. **5-Dimension Indian Scam Hook Detection**:
   - **Fake Authority Impersonation** (CBI, Cyber Crime, Mumbai/Delhi Police, RBI, TRAI, Customs, ED)
   - **'Digital Arrest' & Legal Coercion** (arrest warrants, Aadhaar/SIM blocking, money laundering)
   - **Secrecy & Isolation Pressure** ("don't disconnect", "don't tell family", "confidential")
   - **Artificial Urgency** ("within 2 hours", "account permanently blocked today")
   - **Money, OTP & Screen-Share Traps** ("RBI safe account", AnyDesk/TeamViewer, UPI/OTP)
4. **Actionable "Break the Hook" Intervention**:
   - **Calm Reality Check**: Debunks the exact lie being used (e.g., *"There is NO Digital Arrest in Indian law"*).
   - **Read-Aloud Safe Exit Script**: Exact words to say aloud (with a 1-tap voice Read Aloud button) to hang up safely.
   - **One-Tap Family Guardian Alert**: Pre-filled WhatsApp / copyable alert to notify a trusted family member immediately.
   - **Direct Official Reporting**: Quick access to **1930** (National Cyber Crime Helpline), `cybercrime.gov.in`, and `sancharsaathi.gov.in` (Chakshu).
5. **Interactive Live Scam Simulations**: 5 built-in scenarios (4 Indian scam types + 1 Safe Control) that stream line-by-line so anyone can test real-time hook detection immediately.

## Architecture
- **Backend**: Python **FastAPI** (`app.py`, `analyzer.py`, `scenarios.py`)
- **AI + Reliability**: Uses **Google Gemini** (`gemini-2.5-flash` via REST API) for deep contextual & multimodal (screenshot/audio) analysis when `GEMINI_API_KEY` is configured, paired with a deterministic Indian scam-hook engine so the app works reliably even without an API key or under rate limits.
- **Frontend**: Accessible, high-contrast HTML/Tailwind CSS + Vanilla JS (`static/index.html`, `static/app.js`, `static/styles.css`).

## Run Locally
```bash
pip install -r requirements.txt
cp .env.example .env   # Optional: add your GEMINI_API_KEY
uvicorn app:app --host 0.0.0.0 --port 8000
```
Open `http://localhost:8000` in your browser.

## Run Tests
```bash
python -m pytest -v
```
