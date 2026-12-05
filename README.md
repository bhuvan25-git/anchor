# Anchor — Digital Arrest & Panic Call Hook Interrupter

**Anchor** is an AI-powered scam-hook interrupter designed to protect non-tech-savvy, scared, and rushed users (elderly parents, first-time smartphone users, students, and job seekers) during **Stage 02 (The Hook)** — before any money, OTPs, or personal data are lost.

**Live Deployment:** [https://anchor-digital-arrest-interrupter.vercel.app](https://anchor-digital-arrest-interrupter.vercel.app)

---

## The Problem
Scams in India no longer look like scams. Victims receive WhatsApp video calls from "CBI / Mumbai Police", fake FedEx Customs narcotics warnings, or urgent bank KYC freeze threats. In **Stage 02 (The Hook)**, scammers isolate the victim, fabricate legal urgency, and pressure them to stay on the line until money or OTPs are stolen.

## Key Features
1. **Live Call Hook Listener**:
   - Put a suspicious call on speaker and tap **Start Listening**.
   - Uses browser `SpeechRecognition` (`en-IN`) for real-time transcription and hook detection, with an automatic **`MediaRecorder` local audio capture fallback** when browser cloud speech services are unavailable.
2. **Message, Screenshot & Audio Checker**:
   - Paste SMS, WhatsApp, or email text, or upload a screenshot (e.g., fake arrest warrant) or voice note for multimodal inspection.
3. **5-Dimension Indian Scam Hook Detection**:
   - **Fake Authority Impersonation** (CBI, Cyber Crime, Mumbai/Delhi Police, RBI, TRAI, Customs, ED)
   - **'Digital Arrest' & Legal Coercion** (arrest warrants, Aadhaar/SIM blocking, money laundering)
   - **Secrecy & Isolation Pressure** ("don't disconnect", "don't tell family", "confidential")
   - **Artificial Urgency** ("within 2 hours", "account permanently blocked today")
   - **Money, OTP & Screen-Share Traps** ("RBI safe account", AnyDesk/TeamViewer, UPI/OTP)
4. **Actionable "Break the Hook" Intervention**:
   - **Calm Reality Check**: Plain-English debunking of the exact lie being used (e.g., *"There is NO Digital Arrest in Indian law"*).
   - **Read-Aloud Safe Exit Script**: Exact words to say aloud (with 1-tap `speechSynthesis` voice playback) to hang up safely.
   - **One-Tap Family Guardian Alert**: Pre-filled WhatsApp / copyable alert to notify a trusted family member immediately.
   - **Direct Official Reporting**: Quick links to **1930** (National Cyber Crime Helpline), [cybercrime.gov.in](https://cybercrime.gov.in/), and [Chakshu (Sanchar Saathi)](https://sancharsaathi.gov.in/sfc/).
5. **Interactive Live Scam Simulations**:
   - 5 built-in scenarios (4 realistic Indian scam types + 1 Safe Control) that stream line-by-line so anyone can test real-time hook detection immediately.

---

## Tech Stack & Project Structure
- **Backend**: Python **FastAPI** (`app.py`, `analyzer.py`, `scenarios.py`)
- **AI + Reliability**: **Google Gemini** (`gemini-2.5-flash` via REST API) for contextual, screenshot, and audio analysis, paired with a deterministic Indian scam-hook fallback engine so core protection never fails even without an API key or under rate limits.
- **Frontend**: High-contrast, accessible UI (`static/index.html`, `static/app.js`, `static/styles.css`) with Tailwind CSS.
- **Deployment**: **Vercel** (`api/index.py`, `vercel.json`, `requirements.txt`).

```text
├── api/
│   └── index.py          # Vercel serverless FastAPI entrypoint
├── static/
│   ├── index.html        # Accessible, panic-proof web UI
│   ├── app.js            # Live mic listener, media upload, demo playback, alerts
│   └── styles.css        # High-contrast theme & accessibility styles
├── app.py                # FastAPI server & API routes
├── analyzer.py           # Hybrid Gemini multimodal + heuristic hook analyzer
├── scenarios.py          # Interactive Indian scam & safe-control simulations
├── test_app.py           # End-to-end live server test suite
├── requirements.txt      # Python dependencies
├── vercel.json           # Vercel build & routing configuration
└── .env.example          # Environment variable template
```

---

## Run Locally
1. Install dependencies:
   ```powershell
   pip install -r requirements.txt
   ```
2. *(Optional)* Configure Gemini AI for screenshot/audio analysis:
   ```powershell
   Copy-Item .env.example .env
   ```
   Add your `GEMINI_API_KEY` inside `.env`.
3. Start the server:
   ```powershell
   python -m uvicorn app:app --host 127.0.0.1 --port 8000
   ```
4. Open **http://127.0.0.1:8000** in your browser.

## Run Tests
```powershell
python -m pytest -v
```

## Deploy on Vercel
1. Push this repository to GitHub.
2. Import the repository at [vercel.com/new](https://vercel.com/new).
3. Add `GEMINI_API_KEY` (and optionally `GEMINI_MODEL=gemini-2.5-flash`) under **Environment Variables**.
4. Click **Deploy** — Vercel uses `vercel.json` and `api/index.py` automatically.
