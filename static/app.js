(() => {
  const els = {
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
  let isListening = false;
  let simTimer = null;
  let liveDebounce = null;

  const RISK_STYLES = {
    critical: {
      card: "bg-rose-950/50 border-rose-500",
      badge: "bg-rose-600 text-white",
      badgeText: "CRITICAL SCAM HOOK",
      bar: "bg-rose-500",
    },
    high: {
      card: "bg-orange-950/50 border-orange-500",
      badge: "bg-orange-500 text-slate-950",
      badgeText: "HIGH SCAM RISK",
      bar: "bg-orange-500",
    },
    caution: {
      card: "bg-amber-950/40 border-amber-400",
      badge: "bg-amber-400 text-slate-950",
      badgeText: "PAUSE & VERIFY",
      bar: "bg-amber-400",
    },
    safe: {
      card: "bg-emerald-950/40 border-emerald-500",
      badge: "bg-emerald-500 text-slate-950",
      badgeText: "LOOKS SAFE",
      bar: "bg-emerald-500",
    },
  };

  function switchTab(mode) {
    const isCall = mode === "call";
    els.panelCall.classList.toggle("hidden", !isCall);
    els.panelCheck.classList.toggle("hidden", isCall);

    els.tabCallBtn.className = isCall
      ? "tap-target p-4 rounded-2xl border-2 border-amber-400 bg-slate-800/90 text-left transition flex items-start gap-3 shadow-lg"
      : "tap-target p-4 rounded-2xl border-2 border-slate-700 bg-slate-900/80 hover:border-slate-500 text-left transition flex items-start gap-3";

    els.tabCheckBtn.className = !isCall
      ? "tap-target p-4 rounded-2xl border-2 border-amber-400 bg-slate-800/90 text-left transition flex items-start gap-3 shadow-lg"
      : "tap-target p-4 rounded-2xl border-2 border-slate-700 bg-slate-900/80 hover:border-slate-500 text-left transition flex items-start gap-3";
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
        headers: { "Content-Type": "application/json" },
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

    els.verdictCard.className = `rounded-2xl border-2 p-5 sm:p-6 space-y-3 shadow-2xl ${style.card}`;
    els.riskBadge.className = `px-3.5 py-1.5 rounded-full text-xs sm:text-sm font-black uppercase tracking-wide ${style.badge}`;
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
      p.className = "text-sm text-slate-400";
      p.textContent = "No psychological hook tactics were detected.";
      els.tacticsList.appendChild(p);
    } else {
      data.tactics.forEach((t) => {
        const card = document.createElement("div");
        card.className = "rounded-xl bg-slate-950/90 border border-slate-800 p-3.5 space-y-1.5";

        const titleRow = document.createElement("div");
        titleRow.className = "flex items-center justify-between gap-2";

        const title = document.createElement("span");
        title.className = "font-bold text-sm text-white";
        title.textContent = t.name;

        const sev = document.createElement("span");
        sev.className =
          t.severity === "high"
            ? "px-2 py-0.5 rounded text-xs font-bold bg-rose-500/20 text-rose-300 uppercase"
            : "px-2 py-0.5 rounded text-xs font-bold bg-amber-500/20 text-amber-300 uppercase";
        sev.textContent = t.severity;

        titleRow.appendChild(title);
        titleRow.appendChild(sev);

        const exp = document.createElement("p");
        exp.className = "text-xs sm:text-sm text-slate-300";
        exp.textContent = t.explanation;

        card.appendChild(titleRow);
        card.appendChild(exp);

        if (t.evidence && t.evidence.length > 0) {
          const evWrap = document.createElement("div");
          evWrap.className = "flex flex-wrap gap-1.5 pt-1";
          t.evidence.forEach((quote) => {
            const chip = document.createElement("span");
            chip.className = "px-2 py-0.5 rounded bg-rose-950 text-rose-200 border border-rose-500/30 text-xs font-mono";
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

  function startListening() {
    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRec) {
      showError("Live microphone transcription is not supported in this browser. Please use Chrome/Edge or paste what the caller says.");
      return;
    }

    stopSimulation();
    hideError();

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
      showError(`Microphone error: ${e.error}. You can still type or paste what the caller says.`);
      stopListening();
    };

    recognition.onend = () => {
      if (isListening) {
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
      els.micStatus.classList.remove("hidden");
    } catch (err) {
      showError("Could not start microphone. Please allow microphone permission or type the call text.");
    }
  }

  function stopListening() {
    isListening = false;
    if (recognition) {
      try {
        recognition.stop();
      } catch (_) {}
      recognition = null;
    }
    els.micBtn.textContent = "Start Listening";
    els.micBtn.classList.remove("pulse-ring");
    els.micStatus.classList.add("hidden");
  }

  async function init() {
    try {
      const healthResp = await fetch("/api/health");
      if (healthResp.ok) {
        const health = await healthResp.json();
        els.engineBadge.textContent = health.gemini_configured
          ? "AI: Gemini + Hook Engine"
          : "AI: Instant Hook Engine";
        els.engineBadge.classList.remove("hidden");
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
            ? "px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-amber-500 hover:text-slate-950 text-xs sm:text-sm font-bold text-slate-100 border border-slate-700 transition"
            : "px-3.5 py-2 rounded-xl bg-emerald-950/60 hover:bg-emerald-500 hover:text-slate-950 text-xs sm:text-sm font-bold text-emerald-200 border border-emerald-700/50 transition";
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

  init();
})();
