const errors = {
  "not-allowed": "Microphone blocked. Allow microphone access in site settings and Windows privacy settings, then retry.",
  "service-not-allowed": "Speech recognition is blocked in this browser. Try Chrome or type your answer.",
  "audio-capture": "No microphone available. Check the selected input device and close other apps using it.",
  "network": "Speech service disconnected. Check your internet connection and try again.",
  "language-not-supported": "Indian English dictation is unavailable in this browser. Try another browser.",
  "aborted": "The browser interrupted dictation. Press Speak answer to resume.",
};

export function startDictation(Recognition, { append, partial, finish }, delay = 300) {
  let mic, timer, draft = "", stopping = false, closed = false, failures = 0;

  function detach() {
    if (mic) mic.onresult = mic.onerror = mic.onend = null;
  }
  function keepDraft() {
    if (draft.trim()) append(draft);
    draft = "";
    partial("");
  }
  function close(message = "") {
    if (closed) return;
    closed = true;
    clearTimeout(timer);
    detach();
    keepDraft();
    finish(message);
  }
  function listen() {
    if (closed || stopping) return;
    try {
      mic = new Recognition();
      mic.lang = "en-IN";
      mic.continuous = true;
      mic.interimResults = true;
      const started = Date.now();
      let hadSpeech = false;
      let error = "";
      mic.onresult = event => {
        let pending = "";
        for (let i = 0; i < event.results.length; i++) {
          const result = event.results[i];
          if (!result.isFinal) pending += result[0].transcript;
          else if (i >= event.resultIndex) append(result[0].transcript);
        }
        hadSpeech = true;
        draft = pending;
        partial(draft);
      };
      mic.onerror = event => {
        error = event.error;
        if (stopping) return;
        if (!["no-speech", "network", "aborted"].includes(error)) {
          close(errors[error] || "Speech recognition failed (" + error + "). Try again or type your answer.");
        }
      };
      mic.onend = () => {
        detach();
        if (stopping) return close();
        keepDraft();
        // A recognition session can end even with continuous mode enabled.
        const interrupted = error === "network" || error === "aborted";
        failures = !hadSpeech && (interrupted || Date.now() - started < 1500) ? failures + 1 : 0;
        if (failures >= 3) return close(errors[error] || "Speech recognition keeps stopping. Check your microphone and retry.");
        if (interrupted) partial("Reconnecting to speech service...");
        timer = setTimeout(listen, delay * (1 + failures));
      };
      mic.start();
    } catch (err) {
      close(err.name === "NotAllowedError" ? errors["not-allowed"] : "Could not start dictation. Check your browser and microphone.");
    }
  }
  listen();
  return {
    stop() {
      if (closed || stopping) return;
      stopping = true;
      clearTimeout(timer);
      if (!mic?.onend) return close();
      // Allow final words to arrive after the user presses Stop.
      timer = setTimeout(() => { close(); mic.abort(); }, 2500);
      try { mic.stop(); } catch { close(); }
    },
    dispose() {
      if (closed) return;
      closed = true;
      clearTimeout(timer);
      detach();
      mic?.abort();
    },
  };
}
