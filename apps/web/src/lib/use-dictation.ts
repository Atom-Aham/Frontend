import { useEffect, useRef, useState } from "react";

/** The browser's speech service. TypeScript doesn't know it yet. */
type Recognition = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onstart: (() => void) | null;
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
/** One go at speaking: from pressing the microphone until it's over. */
type Session = {
  recognition?: Recognition;
  stream?: MediaStream;
  context?: AudioContext;
  meter?: ReturnType<typeof setInterval>;
  timer?: ReturnType<typeof setTimeout>;
};

const METER_MS = 80;
/** Opera has the speech service but never starts it, and reports no error. */
const START_LIMIT_MS = 3000;
const QUIET_LIMIT_MS = 5000;
const NO_WORDS_LIMIT_MS = 12_000;
const QUIET_LEVEL = 0.01;

const blocked =
  "The microphone is blocked. Allow it with the icon next to the web address, then try again.";
const noMicrophone = "No microphone found. Connect one and try again.";
const notSupported =
  "This browser can't turn speech into text. Opera and Firefox have this problem. You could try Edge or Chrome.";
const noWords =
  "Your microphone works, but this browser isn't sending any words back. You could try another browser.";
const unknownProblem = "Voice typing stopped. Please try again.";
const problems: Record<string, string> = {
  "not-allowed": blocked,
  NotAllowedError: blocked,
  "audio-capture": noMicrophone,
  NotFoundError: noMicrophone,
  NotReadableError: "Another app is using the microphone. Close it and try again.",
  "service-not-allowed": notSupported,
  network:
    "The browser's speech service can't be reached. Check your internet, or try another browser.",
  "no-speech": "I didn't hear any words. Try again a little closer to the microphone.",
};

/** Turns speech into text. `onText` gets everything heard so far, again and again. */
export function useDictation() {
  const session = useRef<Session | null>(null);
  const [isListening, setIsListening] = useState(false);
  /** How loud the microphone is right now, from 0 to 1. */
  const [level, setLevel] = useState(0);
  const [problem, setProblem] = useState<string | null>(null);

  /** Ends at once. Words that weren't finished are dropped. */
  function cancel() {
    const current = session.current;
    session.current = null;
    setIsListening(false);
    setLevel(0);
    if (!current) return;
    clearInterval(current.meter);
    clearTimeout(current.timer);
    current.stream?.getTracks().forEach((track) => track.stop());
    void current.context?.close();
    const { recognition } = current;
    if (!recognition) return;
    recognition.onstart = null;
    recognition.onresult = null;
    recognition.onerror = null;
    recognition.onend = null;
    recognition.abort();
  }

  /** Stops listening, but still writes down the last words. */
  function stop() {
    const current = session.current;
    if (!current?.recognition) return cancel();
    current.recognition.stop();
    // Don't wait forever for a browser that never answers.
    clearTimeout(current.timer);
    current.timer = setTimeout(cancel, 2000);
  }

  function fail(code: string, message = problems[code] ?? unknownProblem) {
    console.warn("Voice typing:", code);
    setProblem(message);
    cancel();
  }

  async function start(onText: (text: string) => void) {
    cancel();
    setProblem(null);
    const { SpeechRecognition, webkitSpeechRecognition } = window as SpeechWindow;
    const Service = SpeechRecognition ?? webkitSpeechRecognition;
    if (!Service || !navigator.mediaDevices) return fail("not-supported", notSupported);

    const current: Session = {};
    session.current = current;
    setIsListening(true);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      // It may have been cancelled while the browser asked for permission.
      if (session.current !== current) {
        stream.getTracks().forEach((track) => track.stop());
        return;
      }
      current.stream = stream;
    } catch (error) {
      if (session.current === current) fail(error instanceof Error ? error.name : "unknown");
      return;
    }

    let hasWords = false;
    if (window.matchMedia("(pointer: coarse)").matches) {
      // Phones let only one thing use the microphone at a time.
      current.stream.getTracks().forEach((track) => track.stop());
    } else {
      watchVolume(current, () => hasWords);
    }

    const recognition = new Service();
    current.recognition = recognition;
    recognition.lang = navigator.language;
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.onstart = () => clearTimeout(current.timer);
    recognition.onresult = ({ results }) => {
      const heard = Array.from(results, (result) => result[0].transcript.trim())
        .filter(Boolean)
        .join(" ");
      if (!heard) return;
      hasWords = true;
      setProblem(null);
      onText(heard);
    };
    recognition.onerror = ({ error }) => {
      if (error !== "aborted") fail(error);
    };
    recognition.onend = cancel;
    current.timer = setTimeout(() => fail("never-started", notSupported), START_LIMIT_MS);
    try {
      recognition.start();
    } catch {
      fail("start-failed");
    }
  }

  /** Shows how loud it is, and says so when the microphone or the browser stays silent. */
  function watchVolume(current: Session, hasWords: () => boolean) {
    const { stream } = current;
    if (!stream) return;
    const context = new AudioContext();
    current.context = context;
    const analyser = context.createAnalyser();
    context.createMediaStreamSource(stream).connect(analyser);
    const samples = new Float32Array(analyser.fftSize);
    const startedAt = performance.now();
    let loudest = 0;
    let hasWarned = false;

    current.meter = setInterval(() => {
      analyser.getFloatTimeDomainData(samples);
      const volume = Math.sqrt(samples.reduce((sum, x) => sum + x * x, 0) / samples.length);
      loudest = Math.max(loudest, volume);
      setLevel(Math.min(1, volume * 8));

      const waited = performance.now() - startedAt;
      const isQuiet = loudest < QUIET_LEVEL;
      if (hasWarned || hasWords() || waited < (isQuiet ? QUIET_LIMIT_MS : NO_WORDS_LIMIT_MS)) return;
      hasWarned = true;
      console.warn("Voice typing:", isQuiet ? "microphone is silent" : "no words came back");
      const name = stream.getAudioTracks()[0]?.label || "your microphone";
      setProblem(
        isQuiet
          ? `I can't hear anything from ${name}. Check that it isn't muted, or choose another microphone in your browser.`
          : noWords,
      );
    }, METER_MS);
  }

  // Never keep listening in a hidden tab or after leaving the page.
  useEffect(() => {
    const stopWhenHidden = () => {
      if (document.hidden) cancel();
    };
    document.addEventListener("visibilitychange", stopWhenHidden);
    return () => {
      document.removeEventListener("visibilitychange", stopWhenHidden);
      cancel();
    };
  }, []);

  return { isListening, level, problem, start, stop, cancel };
}
