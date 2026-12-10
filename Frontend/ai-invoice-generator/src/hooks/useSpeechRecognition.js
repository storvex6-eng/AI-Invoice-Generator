import { useCallback, useEffect, useRef, useState } from "react";

const SpeechRecognitionAPI =
  typeof window !== "undefined"
    ? window.SpeechRecognition || window.webkitSpeechRecognition
    : null;

export const VOICE_LANGUAGES = [
  { value: "en-US", label: "English (US)" },
  { value: "en-GB", label: "English (UK)" },
  { value: "en-IN", label: "English (India)" },
  { value: "bn-BD", label: "বাংলা (Bangla)" },
  { value: "hi-IN", label: "हिन्दी (Hindi)" },
];

const ERROR_MESSAGES = {
  "not-allowed": "Microphone access was blocked. Allow it in your browser settings.",
  "service-not-allowed": "Microphone access was blocked. Allow it in your browser settings.",
  "no-speech": "No speech detected. Try again and speak clearly.",
  "audio-capture": "No microphone was found.",
  network: "Speech recognition needs an internet connection.",
};

/**
 * Wraps the browser Web Speech API.
 * onFinalText is called with each finished phrase; interimText holds the
 * phrase currently being spoken so it can be shown live.
 * continuous: true keeps listening until stop(); false stops after one phrase.
 * onEnd is called once the microphone has really turned off.
 */
const useSpeechRecognition = ({
  lang = "en-US",
  continuous = true,
  onFinalText,
  onError,
  onEnd,
} = {}) => {
  const [isListening, setIsListening] = useState(false);
  const [interimText, setInterimText] = useState("");
  const recognitionRef = useRef(null);
  const wantListeningRef = useRef(false);

  // Keep the latest callbacks without re-creating the recognizer.
  const callbacksRef = useRef({ onFinalText, onError, onEnd });
  callbacksRef.current = { onFinalText, onError, onEnd };

  const isSupported = Boolean(SpeechRecognitionAPI);

  const stop = useCallback(() => {
    wantListeningRef.current = false;
    recognitionRef.current?.stop();
  }, []);

  const start = useCallback(() => {
    if (!SpeechRecognitionAPI) return;

    recognitionRef.current?.abort();

    const recognition = new SpeechRecognitionAPI();
    recognition.lang = lang;
    recognition.continuous = continuous;
    recognition.interimResults = true;

    recognition.onresult = (event) => {
      let interim = "";
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const result = event.results[i];
        const transcript = result[0].transcript;
        if (result.isFinal) {
          callbacksRef.current.onFinalText?.(transcript.trim());
        } else {
          interim += transcript;
        }
      }
      setInterimText(interim);
    };

    recognition.onerror = (event) => {
      if (event.error === "aborted") return;
      // "no-speech" is common in pauses; only report it if we are stopping anyway.
      if (event.error !== "no-speech") wantListeningRef.current = false;
      if (event.error === "no-speech" && wantListeningRef.current) return;
      callbacksRef.current.onError?.(
        ERROR_MESSAGES[event.error] || "Voice input failed. Please try again."
      );
    };

    recognition.onend = () => {
      // An older recognizer that was replaced by start() must not touch state.
      if (recognitionRef.current !== recognition) return;

      // Chrome ends a session after a silence; restart if the user hasn't stopped.
      if (continuous && wantListeningRef.current) {
        try {
          recognition.start();
          return;
        } catch {
          // fall through and finish
        }
      }
      wantListeningRef.current = false;
      setIsListening(false);
      setInterimText("");
      callbacksRef.current.onEnd?.();
    };

    recognitionRef.current = recognition;
    wantListeningRef.current = true;

    try {
      recognition.start();
      setIsListening(true);
    } catch {
      wantListeningRef.current = false;
      callbacksRef.current.onError?.("Could not start voice input.");
      callbacksRef.current.onEnd?.();
    }
  }, [lang, continuous]);

  // Stop the microphone when the component using the hook unmounts.
  useEffect(() => {
    return () => {
      wantListeningRef.current = false;
      const recognition = recognitionRef.current;
      recognitionRef.current = null;
      recognition?.abort();
    };
  }, []);

  return { isSupported, isListening, interimText, start, stop };
};

export default useSpeechRecognition;
