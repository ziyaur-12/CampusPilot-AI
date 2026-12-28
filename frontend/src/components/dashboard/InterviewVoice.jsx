import { useCallback, useEffect, useRef, useState } from "react";
import { Mic, Square, Volume2 } from "lucide-react";

export function chooseVoice(voices, accent) {
  const lang = voice => voice.lang.replace("_", "-").toLowerCase();
  return voices.find(v => lang(v) === accent.toLowerCase()) ||
    voices.find(v => lang(v).startsWith("en-"));
}

function preference(key, fallback) {
  try { return localStorage.getItem(key) || fallback; } catch { return fallback; }
}
function remember(key, value) {
  try { localStorage.setItem(key, value); } catch { /* storage may be blocked */ }
}

const button = "inline-flex items-center gap-2 rounded-lg border border-violet-200 bg-white px-3 py-2 font-semibold text-violet-800 disabled:opacity-50";

export default function InterviewVoice({ question, append, onListening, autoRead = false, preview = false }) {
  const recognition = useRef(null);
  const playback = useRef(null);
  const [active, setActive] = useState(false);
  const [message, setMessage] = useState("");
  const [partial, setPartial] = useState("");
  const [accent, setAccent] = useState(() => preference("interview.voice", "en-IN"));
  const [automatic, setAutomatic] = useState(() => preference("interview.auto", "yes") === "yes");
  const Recognition = globalThis.SpeechRecognition || globalThis.webkitSpeechRecognition;
  const speaker = globalThis.speechSynthesis;

  const stop = useCallback(() => {
    const current = playback.current;
    if (!current) return;
    playback.current = null;
    clearTimeout(current.timer);
    speaker.removeEventListener?.("voiceschanged", current.start);
    speaker.cancel();
  }, [speaker]);

  const read = useCallback((rate = 0.92, language = accent) => {
    stop();
    speaker.cancel();
    const current = {};
    playback.current = current;
    current.start = () => {
      if (playback.current !== current || current.started) return;
      current.started = true;
      clearTimeout(current.timer);
      speaker.removeEventListener?.("voiceschanged", current.start);
      const voice = chooseVoice(speaker.getVoices(), language);
      const speech = new SpeechSynthesisUtterance(question);
      if (voice) speech.voice = voice;
      speech.lang = voice?.lang || language;
      speech.rate = rate;
      const fallback = voice && voice.lang.replace("_", "-").toLowerCase() !== language.toLowerCase()
        ? "Requested voice unavailable. Using " + voice.name + " (" + voice.lang + "). " : "";
      const status = text => { if (playback.current === current) setMessage(fallback + text); };
      speech.onstart = () => status("Speaking...");
      speech.onend = () => status(preview ? "Voice preview complete." : "Your turn. Speak or type at your own pace.");
      speech.onerror = () => status("Audio blocked or unavailable. Press Play or check your browser voice settings.");
      status("If you cannot hear audio, press Play.");
      speaker.speak(speech);
    };
    if (speaker.getVoices().length) current.start();
    else {
      speaker.addEventListener?.("voiceschanged", current.start);
      current.timer = setTimeout(current.start, 900);
    }
  }, [speaker, stop, question, accent]);

  useEffect(() => {
    if (autoRead && automatic && speaker) read();
    else if (autoRead && !automatic) stop();
  }, [autoRead, automatic, speaker, read, stop]);

  useEffect(() => stop, [stop]);

  useEffect(() => () => {
    const current = recognition.current;
    if (current) {
      current.onresult = current.onend = current.onerror = null;
      current.abort();
    }
  }, []);

  function dictate() {
    if (active) return recognition.current.stop();
    stop();
    setMessage("");
    try {
      const mic = new Recognition();
      mic.lang = "en-IN";
      mic.continuous = true;
      mic.interimResults = true;
      recognition.current = mic;
      mic.onresult = event => {
        let pending = "";
        for (let i = event.resultIndex; i < event.results.length; i++) {
          if (event.results[i].isFinal) append(event.results[i][0].transcript);
          else pending += event.results[i][0].transcript;
        }
        setPartial(pending);
      };
      mic.onerror = () => setMessage("Dictation unavailable. Check microphone permission or type your answer.");
      mic.onend = () => { setPartial(""); setActive(false); onListening(false); };
      mic.start();
      setActive(true);
      onListening(true);
    } catch {
      setMessage("Unable to start dictation. You can type instead.");
    }
  }

  return <div className="space-y-3 rounded-xl border border-violet-100 bg-violet-50 p-4 text-sm">
    {speaker ? <>
      <div className="flex flex-wrap items-center gap-3">
        <label className="font-semibold">Interviewer voice
          <select className="ml-2 rounded-lg border border-violet-200 bg-white p-2" disabled={active}
            value={accent} onChange={event => {
              const lang = event.target.value;
              remember("interview.voice", lang);
              setAccent(lang);
              if (!autoRead) read(0.92, lang);
            }}>
            <option value="en-IN">Indian English</option><option value="en-US">US English</option>
          </select>
        </label>
        {(autoRead || preview) && <label><input type="checkbox" checked={automatic} disabled={active}
          onChange={event => {
            setAutomatic(event.target.checked);
            remember("interview.auto", event.target.checked ? "yes" : "no");
            setMessage("");
          }} /> Auto-play questions</label>}
      </div>
      <div className="flex flex-wrap gap-2">
        <button type="button" className={button} disabled={active} onClick={() => read()}><Volume2 size={16} />{preview ? "Play sample" : "Play"}</button>
        {!preview && <button type="button" className={button} disabled={active} onClick={() => read(0.7)}>Play slowly</button>}
        <button type="button" className={button} disabled={active} onClick={() => { stop(); setMessage(""); }}>Stop audio</button>
      </div>
    </> : <p>Voice playback is unavailable in this browser.</p>}
    {!preview && Recognition && <button type="button" onClick={dictate}
      className={"inline-flex items-center gap-2 rounded-lg px-4 py-3 font-semibold text-white " + (active ? "bg-red-700" : "bg-violet-700")}>
      {active ? <><Square size={17} /> Stop &amp; review</> : <><Mic size={17} /> Speak answer</>}
    </button>}
    <p role="status">{active ? "Listening... " + partial : message}</p>
    {!preview && <p className="text-slate-600">{Recognition ?
      "Your browser may send audio to its speech provider. Check the English transcript before sending." :
      "Dictation is unavailable in this browser. Type your answer below."}</p>}
  </div>;
}
