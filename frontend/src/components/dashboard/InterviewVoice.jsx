import { useEffect, useRef, useState } from "react";

export default function InterviewVoice({ question, append, onListening, autoRead = false }) {
  const recognition = useRef(null);
  const [active, setActive] = useState(false);
  const [message, setMessage] = useState("");
  const Recognition = globalThis.SpeechRecognition || globalThis.webkitSpeechRecognition;
  const speaker = globalThis.speechSynthesis;

  useEffect(() => () => {
    const current = recognition.current;
    if (current) {
      current.onresult = current.onend = current.onerror = null;
      current.abort();
    }
    speaker?.cancel();
  }, [speaker]);

  function read(rate = 1) {
    speaker.cancel();
    const speech = new SpeechSynthesisUtterance(question);
    speech.lang = "en-IN";
    speech.rate = rate;
    speaker.speak(speech);
  }

  useEffect(() => {
    if (autoRead && speaker) read(0.85);
  }, [question, autoRead, speaker]);

  function dictate() {
    if (active) return recognition.current.stop();
    speaker?.cancel();
    setMessage("");
    try {
      const mic = new Recognition();
      mic.lang = "en-IN";
      mic.continuous = true;
      recognition.current = mic;
      mic.onresult = event => {
        for (let i = event.resultIndex; i < event.results.length; i++) {
          if (event.results[i].isFinal) append(event.results[i][0].transcript);
        }
      };
      mic.onerror = () => setMessage("Dictation unavailable. Check microphone permission or type your answer.");
      mic.onend = () => { setActive(false); onListening(false); };
      mic.start();
      setActive(true);
      onListening(true);
    } catch {
      setMessage("Unable to start dictation. You can type instead.");
    }
  }

  return <div className="space-y-2 text-sm">
    <div className="flex flex-wrap gap-4 font-semibold text-violet-700">
      {speaker && <button type="button" disabled={active} onClick={() => read()}>Read question aloud</button>}
      {speaker && <button type="button" disabled={active} onClick={() => read(0.7)}>Play slowly</button>}
      {speaker && <button type="button" onClick={() => speaker.cancel()}>Stop reading</button>}
      {Recognition && <button type="button" onClick={dictate}>{active ? "Stop dictation" : "Dictate answer"}</button>}
    </div>
    <p role="status" className="text-slate-600">{message || (active ? "Listening... Stop before saving." :
      Recognition ? "Your browser may send audio to its speech provider. Check the transcript before saving." :
        "Dictation is unavailable in this browser. Type your answer below.")}</p>
  </div>;
}
