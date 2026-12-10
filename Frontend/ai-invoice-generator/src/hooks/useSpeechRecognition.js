import { useCallback, useEffect, useRef, useState } from "react";

const SpeechRecognitionAPI =
  typeof window !== "undefined"
    ? window.SpeechRecognition || window.webkitSpeechRecognition
    : null;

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
 */
const useSpeechRecognition = ({ lang = "en-US", onFinalText, onError } = {}) => {
  const [isListening, setIsListening] = useState(false);
  const [interimText, setInterimText] = useState("");
  const recognitionRef = useRef(null);
  const wantListeningRef = useRef(false);

  // Keep the latest callbacks without re-creating the recognizer.
  const callbacksRef = useRef({ onFinalText, onError });
  callbacksRef.current = { onFinalText, onError };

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
    recognition.continuous = true;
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
      // Chrome ends a session after a silence; restart if the user hasn't stopped.
      if (wantListeningRef.current && recognitionRef.current === recognition) {
        try {
          recognition.start();
          return;
        } catch {
          wantListeningRef.current = false;
        }
      }
      setIsListening(false);
      setInterimText("");
    };

    recognitionRef.current = recognition;
    wantListeningRef.current = true;

    try {
      recognition.start();
      setIsListening(true);
    } catch {
      wantListeningRef.current = false;
      callbacksRef.current.onError?.("Could not start voice input.");
    }
  }, [lang]);

  // Stop the microphone when the component using the hook unmounts.
  useEffect(() => {
    return () => {
      wantListeningRef.current = false;
      recognitionRef.current?.abort();
    };
  }, []);

  return { isSupported, isListening, interimText, start, stop };
};

export default useSpeechRecognition;
