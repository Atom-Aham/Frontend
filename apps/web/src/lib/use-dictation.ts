import { useEffect, useRef, useState } from "react";

/** The browser's speech service. TypeScript doesn't know it yet. */
type Recognition = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((event: { results: SpeechRecognitionResultList }) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
};
type SpeechWindow = Window & {
  SpeechRecognition?: new () => Recognition;
  webkitSpeechRecognition?: new () => Recognition;
};

const problems: Record<string, string> = {
  "not-allowed":
    "The microphone is blocked. Allow it with the icon next to the web address, then try again.",
  "service-not-allowed": "This browser doesn't allow voice typing. Try Chrome or Edge.",
  "audio-capture": "No microphone found. Connect one and try again.",
  network: "Voice typing needs the internet. Check your connection and try again.",
  "no-speech": "I didn't hear anything. Try again a little closer to the microphone.",
};
const notSupported = "This browser can't do voice typing. Try Chrome or Edge.";
const unknownProblem = "Voice typing stopped. Please try again.";

/** Turns speech into text. `onText` gets everything heard so far, again and again. */
export function useDictation() {
  const recognition = useRef<Recognition | null>(null);
  const [isListening, setIsListening] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  /** Ends at once. Words that weren't finished are dropped. */
  function cancel() {
    const current = recognition.current;
    recognition.current = null;
    setIsListening(false);
    if (!current) return;
    current.onresult = null;
    current.onerror = null;
    current.onend = null;
    current.abort();
  }

  /** Stops listening, but still writes down the last words. */
  function stop() {
    recognition.current?.stop();
  }

  function start(onText: (text: string) => void) {
    cancel();
    setProblem(null);
    const { SpeechRecognition, webkitSpeechRecognition } = window as SpeechWindow;
    const Service = SpeechRecognition ?? webkitSpeechRecognition;
    if (!Service) {
      setProblem(notSupported);
      return;
    }

    const current = new Service();
    current.lang = navigator.language;
    current.continuous = true;
    current.interimResults = true;
    current.onresult = ({ results }) => {
      const heard = Array.from(results, (result) => result[0].transcript.trim());
      onText(heard.filter(Boolean).join(" "));
    };
    current.onerror = ({ error }) => {
      if (error !== "aborted") setProblem(problems[error] ?? unknownProblem);
    };
    current.onend = () => {
      recognition.current = null;
      setIsListening(false);
    };
    try {
      current.start();
    } catch {
      setProblem(unknownProblem);
      return;
    }
    recognition.current = current;
    setIsListening(true);
  }

  // Never keep listening in a hidden tab or after leaving the page.
  useEffect(() => {
    const stopWhenHidden = () => {
      if (document.hidden) recognition.current?.stop();
    };
    document.addEventListener("visibilitychange", stopWhenHidden);
    return () => {
      document.removeEventListener("visibilitychange", stopWhenHidden);
      cancel();
    };
  }, []);

  return { isListening, problem, start, stop, cancel };
}
