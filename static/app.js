(() => {
  const els = {
    geminiKeyBtn: document.getElementById("geminiKeyBtn"),
    engineBadge: document.getElementById("engineBadge"),
    tabCallBtn: document.getElementById("tabCallBtn"),
    tabCheckBtn: document.getElementById("tabCheckBtn"),
    panelCall: document.getElementById("panelCall"),
    panelCheck: document.getElementById("panelCheck"),
    micBtn: document.getElementById("micBtn"),
    micStatus: document.getElementById("micStatus"),
    callTranscript: document.getElementById("callTranscript"),
    analyzeCallBtn: document.getElementById("analyzeCallBtn"),
    clearCallBtn: document.getElementById("clearCallBtn"),
    messageText: document.getElementById("messageText"),
    analyzeTextBtn: document.getElementById("analyzeTextBtn"),
    mediaFile: document.getElementById("mediaFile"),
    mediaNote: document.getElementById("mediaNote"),
    analyzeMediaBtn: document.getElementById("analyzeMediaBtn"),
    scenarioButtons: document.getElementById("scenarioButtons"),
    stopSimBtn: document.getElementById("stopSimBtn"),
    loadingBox: document.getElementById("loadingBox"),
    errorBox: document.getElementById("errorBox"),
    resultsSection: document.getElementById("resultsSection"),
    verdictCard: document.getElementById("verdictCard"),
    riskBadge: document.getElementById("riskBadge"),
    scamTypeLabel: document.getElementById("scamTypeLabel"),
    resultHeadline: document.getElementById("resultHeadline"),
    resultSummary: document.getElementById("resultSummary"),
    riskScoreText: document.getElementById("riskScoreText"),
    riskMeterBar: document.getElementById("riskMeterBar"),
    extractedTextBox: document.getElementById("extractedTextBox"),
    extractedTextContent: document.getElementById("extractedTextContent"),
    safeExitScript: document.getElementById("safeExitScript"),
    speakScriptBtn: document.getElementById("speakScriptBtn"),
    copyScriptBtn: document.getElementById("copyScriptBtn"),
    familyAlertPreview: document.getElementById("familyAlertPreview"),
    whatsappAlertLink: document.getElementById("whatsappAlertLink"),
    copyFamilyBtn: document.getElementById("copyFamilyBtn"),
    realityChecksList: document.getElementById("realityChecksList"),
    tacticsList: document.getElementById("tacticsList"),
    nextStepsList: document.getElementById("nextStepsList"),
  };

  let recognition = null;
  let mediaRecorder = null;
  let audioChunks = [];
  let micStream = null;
  let isListening = false;
  let simTimer = null;
  let liveDebounce = null;

  const RISK_STYLES = {
    critical: {
      card: "bg-white border-[#fecdca] border-l-4 border-l-[#d92d20]",
      badge: "bg-[#fef3f2] text-[#b42318] border border-[#fecdca]",
      badgeText: "CRITICAL SCAM HOOK",
      bar: "bg-[#d92d20]",
    },
    high: {
      card: "bg-white border-[#fcd5b5] border-l-4 border-l-[#f38020]",
      badge: "bg-[#fff4ec] text-[#c75b05] border border-[#fcd5b5]",
      badgeText: "HIGH SCAM RISK",
      bar: "bg-[#f38020]",
    },
    caution: {
      card: "bg-white border-[#fedf89] border-l-4 border-l-[#f79009]",
      badge: "bg-[#fffaeb] text-[#b54708] border border-[#fedf89]",
      badgeText: "PAUSE & VERIFY",
      bar: "bg-[#f79009]",
    },
    safe: {
      card: "bg-white border-[#a6f4c5] border-l-4 border-l-[#0d8a5e]",
      badge: "bg-[#ecfdf3] text-[#067647] border border-[#a6f4c5]",
      badgeText: "LOOKS SAFE",
      bar: "bg-[#0d8a5e]",
    },
  };

  function switchTab(mode) {
    const isCall = mode === "call";
    els.panelCall.classList.toggle("hidden", !isCall);
    els.panelCheck.classList.toggle("hidden", isCall);

    els.tabCallBtn.className = isCall
      ? "tap-target p-4 rounded-lg border-2 border-[#f38020] bg-white text-left transition flex items-start gap-3 shadow-sm"
      : "tap-target p-4 rounded-lg border border-[#e2e5e9] bg-white hover:border-[#b9c0c9] text-left transition flex items-start gap-3";

    els.tabCheckBtn.className = !isCall
      ? "tap-target p-4 rounded-lg border-2 border-[#f38020] bg-white text-left transition flex items-start gap-3 shadow-sm"
      : "tap-target p-4 rounded-lg border border-[#e2e5e9] bg-white hover:border-[#b9c0c9] text-left transition flex items-start gap-3";
  }

  function showError(msg) {
    els.errorBox.textContent = msg;
    els.errorBox.classList.remove("hidden");
  }

  function hideError() {
    els.errorBox.classList.add("hidden");
  }

  function setLoading(loading) {
    els.loadingBox.classList.toggle("hidden", !loading);
  }

  function getGeminiHeaders() {
    const key = sessionStorage.getItem("anchor_gemini_key") || "";
    return key ? { "X-Gemini-Api-Key": key } : {};
  }

  async function analyzeText(text, { silentLoading = false } = {}) {
    const clean = (text || "").trim();
    if (!clean) {
      showError("Please enter, paste, or speak what the caller or message says first.");
      return;
    }
    hideError();
    if (!silentLoading) setLoading(true);

    try {
      const resp = await fetch("/api/analyze/text", {
        method: "POST",
        headers: { "Content-Type": "application/json", ...getGeminiHeaders() },
        body: JSON.stringify({ text: clean }),
      });
      if (!resp.ok) {
        const err = await resp.json().catch(() => ({}));
        throw new Error(err.detail || "Analysis failed.");
      }
      const data = await resp.json();
      renderResult(data);
    } catch (err) {
      showError(err.message || "Could not analyze text. Please try again.");
    } finally {
      if (!silentLoading) setLoading(false);
    }
  }

  async function analyzeMedia() {
    const file = els.mediaFile.files && els.mediaFile.files[0];
    if (!file) {
      showError("Please choose a screenshot image or audio recording file first.");
      return;
    }
    hideError();
    setLoading(true);

    try {
      const form = new FormData();
      form.append("file", file);
      form.append("context_note", els.mediaNote.value || "");
      const resp = await fetch("/api/analyze/media", {
        method: "POST",
        headers: getGeminiHeaders(),
        body: form,
      });
      if (!resp.ok) {
        const err = await resp.json().catch(() => ({}));
        throw new Error(err.detail || "Media analysis failed.");
      }
      const data = await resp.json();
      renderResult(data);
    } catch (err) {
      showError(err.message || "Could not analyze uploaded file.");
    } finally {
      setLoading(false);
    }
  }

  function renderResult(data) {
    const style = RISK_STYLES[data.risk_level] || RISK_STYLES.caution;

    els.verdictCard.className = `rounded-lg border p-5 sm:p-6 space-y-3 shadow-sm ${style.card}`;
    els.riskBadge.className = `px-3 py-1 rounded-md text-xs font-bold uppercase tracking-wide ${style.badge}`;
    els.riskBadge.textContent = style.badgeText;
    els.scamTypeLabel.textContent = `${data.scam_type} • Engine: ${data.analysis_mode === "gemini" ? "Gemini AI" : "Instant Hook Engine"}`;

    els.resultHeadline.textContent = data.headline;
    els.resultSummary.textContent = data.summary;
    els.riskScoreText.textContent = `${data.risk_score} / 100`;
    els.riskMeterBar.className = `h-full transition-all duration-500 ${style.bar}`;
    els.riskMeterBar.style.width = `${data.risk_score}%`;

    if (data.extracted_text) {
      els.extractedTextContent.textContent = data.extracted_text;
      els.extractedTextBox.classList.remove("hidden");
    } else {
      els.extractedTextBox.classList.add("hidden");
    }

    els.safeExitScript.textContent = data.safe_exit_script;
    els.familyAlertPreview.textContent = data.family_alert_message;
    els.whatsappAlertLink.href = `https://wa.me/?text=${encodeURIComponent(data.family_alert_message)}`;

    els.realityChecksList.innerHTML = "";
    (data.reality_checks || []).forEach((item) => {
      const li = document.createElement("li");
      li.textContent = item;
      els.realityChecksList.appendChild(li);
    });

    els.tacticsList.innerHTML = "";
    if (!data.tactics || data.tactics.length === 0) {
      const p = document.createElement("p");
      p.className = "text-sm text-[#5c626b]";
      p.textContent = "No psychological hook tactics were detected.";
      els.tacticsList.appendChild(p);
    } else {
      data.tactics.forEach((t) => {
        const card = document.createElement("div");
        card.className = "rounded-md bg-[#f9fafb] border border-[#e2e5e9] p-3.5 space-y-1.5";

        const titleRow = document.createElement("div");
        titleRow.className = "flex items-center justify-between gap-2";

        const title = document.createElement("span");
        title.className = "font-bold text-sm text-[#1d1f20]";
        title.textContent = t.name;

        const sev = document.createElement("span");
        sev.className =
          t.severity === "high"
            ? "px-2 py-0.5 rounded text-xs font-bold bg-[#fef3f2] text-[#b42318] border border-[#fecdca] uppercase"
            : "px-2 py-0.5 rounded text-xs font-bold bg-[#fff4ec] text-[#c75b05] border border-[#fcd5b5] uppercase";
        sev.textContent = t.severity;

        titleRow.appendChild(title);
        titleRow.appendChild(sev);

        const exp = document.createElement("p");
        exp.className = "text-xs sm:text-sm text-[#313438]";
        exp.textContent = t.explanation;

        card.appendChild(titleRow);
        card.appendChild(exp);

        if (t.evidence && t.evidence.length > 0) {
          const evWrap = document.createElement("div");
          evWrap.className = "flex flex-wrap gap-1.5 pt-1";
          t.evidence.forEach((quote) => {
            const chip = document.createElement("span");
            chip.className = "px-2 py-0.5 rounded bg-[#fef3f2] text-[#b42318] border border-[#fecdca] text-xs font-mono";
            chip.textContent = `"${quote}"`;
            evWrap.appendChild(chip);
          });
          card.appendChild(evWrap);
        }

        els.tacticsList.appendChild(card);
      });
    }

    els.nextStepsList.innerHTML = "";
    (data.next_steps || []).forEach((step) => {
      const li = document.createElement("li");
      li.textContent = step;
      els.nextStepsList.appendChild(li);
    });

    els.resultsSection.classList.remove("hidden");
  }

  function stopSimulation() {
    if (simTimer) {
      clearTimeout(simTimer);
      simTimer = null;
    }
    els.stopSimBtn.classList.add("hidden");
  }

  function runSimulation(scenario) {
    stopSimulation();
    stopListening();
    switchTab("call");
    els.callTranscript.value = "";
    els.stopSimBtn.classList.remove("hidden");

    let idx = 0;
    const chunks = scenario.chunks || [];

    function nextChunk() {
      if (idx >= chunks.length) {
        stopSimulation();
        return;
      }
      const prefix = els.callTranscript.value ? "\n" : "";
      els.callTranscript.value += prefix + chunks[idx];
      idx += 1;
      analyzeText(els.callTranscript.value, { silentLoading: true });
      if (idx < chunks.length) {
        simTimer = setTimeout(nextChunk, 1300);
      } else {
        stopSimulation();
      }
    }

    nextChunk();
  }

  async function startMediaRecorderFallback() {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || typeof MediaRecorder === "undefined") {
      showError("Microphone recording is not supported in this browser. Please type or paste what the caller says.");
      stopListening();
      return;
    }

    try {
      micStream = await navigator.mediaDevices.getUserMedia({ audio: true });
      audioChunks = [];
      mediaRecorder = new MediaRecorder(micStream);

      mediaRecorder.ondataavailable = (event) => {
        if (event.data && event.data.size > 0) {
          audioChunks.push(event.data);
        }
      };

      mediaRecorder.onstop = async () => {
        if (micStream) {
          micStream.getTracks().forEach((t) => t.stop());
          micStream = null;
        }
        if (audioChunks.length === 0) return;

        const mimeType = mediaRecorder.mimeType || "audio/webm";
        const blob = new Blob(audioChunks, { type: mimeType });
        audioChunks = [];

        setLoading(true);
        hideError();
        try {
          const form = new FormData();
          form.append("file", blob, "call-recording.webm");
          form.append("context_note", els.callTranscript.value || "");
          const resp = await fetch("/api/analyze/media", {
            method: "POST",
            headers: getGeminiHeaders(),
            body: form,
          });
          if (!resp.ok) {
            const err = await resp.json().catch(() => ({}));
            throw new Error(err.detail || "Audio analysis failed.");
          }
          const data = await resp.json();
          if (data.extracted_text && !els.callTranscript.value.trim()) {
            els.callTranscript.value = data.extracted_text;
          }
          renderResult(data);
        } catch (err) {
          showError(err.message || "Could not analyze recorded audio.");
        } finally {
          setLoading(false);
        }
      };

      mediaRecorder.start();
      isListening = true;
      els.micBtn.textContent = "Stop & Analyze";
      els.micBtn.classList.add("pulse-ring");
      els.micStatus.textContent = "Recording call audio locally... Tap 'Stop & Analyze' when ready.";
      els.micStatus.classList.remove("hidden");
    } catch (err) {
      showError("Microphone permission denied or unavailable. You can still type or paste what the caller says.");
      stopListening();
    }
  }

  function startListening() {
    stopSimulation();
    hideError();

    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRec) {
      startMediaRecorderFallback();
      return;
    }

    recognition = new SpeechRec();
    recognition.lang = "en-IN";
    recognition.continuous = true;
    recognition.interimResults = true;

    let finalTranscript = els.callTranscript.value ? els.callTranscript.value + "\n" : "";

    recognition.onresult = (event) => {
      let interim = "";
      for (let i = event.resultIndex; i < event.results.length; i += 1) {
        const segment = event.results[i][0].transcript;
        if (event.results[i].isFinal) {
          finalTranscript += segment.trim() + " ";
        } else {
          interim += segment;
        }
      }
      els.callTranscript.value = (finalTranscript + interim).trim();

      clearTimeout(liveDebounce);
      liveDebounce = setTimeout(() => {
        if (els.callTranscript.value.trim().length > 15) {
          analyzeText(els.callTranscript.value, { silentLoading: true });
        }
      }, 900);
    };

    recognition.onerror = (e) => {
      if (e.error === "network" || e.error === "service-not-allowed") {
        // Browser speech-to-text service unreachable (common in Brave/restricted networks); fall back to local mic recording.
        recognition = null;
        isListening = false;
        startMediaRecorderFallback();
        return;
      }
      showError(`Microphone error: ${e.error}. You can still type or paste what the caller says.`);
      stopListening();
    };

    recognition.onend = () => {
      if (isListening && recognition) {
        try {
          recognition.start();
        } catch (_) {
          stopListening();
        }
      }
    };

    try {
      recognition.start();
      isListening = true;
      els.micBtn.textContent = "Stop Listening";
      els.micBtn.classList.add("pulse-ring");
      els.micStatus.textContent = "Listening... Speak or play caller audio near your microphone.";
      els.micStatus.classList.remove("hidden");
    } catch (err) {
      startMediaRecorderFallback();
    }
  }

  function stopListening() {
    isListening = false;
    if (recognition) {
      const rec = recognition;
      recognition = null;
      try {
        rec.stop();
      } catch (_) {}
    }
    if (mediaRecorder && mediaRecorder.state !== "inactive") {
      try {
        mediaRecorder.stop();
      } catch (_) {}
    }
    els.micBtn.textContent = "Start Listening";
    els.micBtn.classList.remove("pulse-ring");
    els.micStatus.classList.add("hidden");
  }

  let serverGeminiConfigured = false;

  function updateEngineBadge() {
    const hasSessionKey = Boolean(sessionStorage.getItem("anchor_gemini_key"));
    if (serverGeminiConfigured || hasSessionKey) {
      els.engineBadge.textContent = "AI: Gemini + Hook Engine";
    } else {
      els.engineBadge.textContent = "Instant Hook Engine (Add Gemini Key)";
    }
    if (els.geminiKeyBtn) {
      els.geminiKeyBtn.classList.remove("hidden");
    }
  }

  async function init() {
    try {
      const healthResp = await fetch("/api/health");
      if (healthResp.ok) {
        const health = await healthResp.json();
        serverGeminiConfigured = Boolean(health.gemini_configured);
        updateEngineBadge();
      }
    } catch (_) {}

    try {
      const scenResp = await fetch("/api/scenarios");
      if (scenResp.ok) {
        const { scenarios } = await scenResp.json();
        els.scenarioButtons.innerHTML = "";
        scenarios.forEach((sc) => {
          const btn = document.createElement("button");
          btn.type = "button";
          btn.className = sc.is_scam
            ? "px-3.5 py-2 rounded-md bg-white hover:bg-[#fff4ec] hover:border-[#f38020] hover:text-[#c75b05] text-xs sm:text-sm font-semibold text-[#313438] border border-[#d0d5dd] transition"
            : "px-3.5 py-2 rounded-md bg-[#ecfdf3] hover:bg-[#d1fadf] text-xs sm:text-sm font-semibold text-[#067647] border border-[#a6f4c5] transition";
          btn.textContent = sc.title;
          btn.addEventListener("click", () => runSimulation(sc));
          els.scenarioButtons.appendChild(btn);
        });
      }
    } catch (_) {
      els.scenarioButtons.textContent = "Unable to load demo scenarios.";
    }
  }

  els.tabCallBtn.addEventListener("click", () => switchTab("call"));
  els.tabCheckBtn.addEventListener("click", () => switchTab("check"));

  els.micBtn.addEventListener("click", () => {
    if (isListening) stopListening();
    else startListening();
  });

  els.analyzeCallBtn.addEventListener("click", () => analyzeText(els.callTranscript.value));
  els.clearCallBtn.addEventListener("click", () => {
    stopSimulation();
    stopListening();
    els.callTranscript.value = "";
    els.resultsSection.classList.add("hidden");
    hideError();
  });

  els.analyzeTextBtn.addEventListener("click", () => analyzeText(els.messageText.value));
  els.analyzeMediaBtn.addEventListener("click", analyzeMedia);
  els.stopSimBtn.addEventListener("click", stopSimulation);

  els.speakScriptBtn.addEventListener("click", () => {
    const text = els.safeExitScript.textContent;
    if (!text || !("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text.replace(/"/g, ""));
    utter.rate = 0.92;
    window.speechSynthesis.speak(utter);
  });

  els.copyScriptBtn.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(els.safeExitScript.textContent);
      els.copyScriptBtn.textContent = "Copied!";
      setTimeout(() => (els.copyScriptBtn.textContent = "Copy Script"), 1500);
    } catch (_) {}
  });

  els.copyFamilyBtn.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(els.familyAlertPreview.textContent);
      els.copyFamilyBtn.textContent = "Copied!";
      setTimeout(() => (els.copyFamilyBtn.textContent = "Copy Alert"), 1500);
    } catch (_) {}
  });

  if (els.geminiKeyBtn) {
    els.geminiKeyBtn.addEventListener("click", () => {
      const current = sessionStorage.getItem("anchor_gemini_key") || "";
      const entered = window.prompt(
        "Optional: Paste your Google Gemini API key to enable live audio transcription and screenshot reading (stored only for this browser tab):",
        current
      );
      if (entered === null) return;
      const trimmed = entered.trim();
      if (trimmed) {
        sessionStorage.setItem("anchor_gemini_key", trimmed);
      } else {
        sessionStorage.removeItem("anchor_gemini_key");
      }
      updateEngineBadge();
    });
  }

  init();
})();
