import { useEffect, useRef, useState } from "react";
import { Bot, Loader2, MessageCircle, Mic, MicOff, Send, Volume2, X } from "lucide-react";
import toast from "react-hot-toast";
import axiosInstance from "../../utils/axiosInstance";
import { API_PATHS } from "../../utils/apiPaths";
import { getErrorMessage } from "../../utils/helper";
import useSpeechRecognition, { VOICE_LANGUAGES } from "../../hooks/useSpeechRecognition";

const MAX_MESSAGE = 1000;
const HISTORY_TURNS = 6;

const synth = typeof window !== "undefined" ? window.speechSynthesis : null;

// Markdown symbols sound odd when read aloud.
const toSpeakable = (text) => text.replace(/[*_#`>]/g, "").replace(/\s+/g, " ").trim();

const pickVoice = (lang) => {
  const voices = synth?.getVoices() || [];
  const norm = (l) => l.replace("_", "-").toLowerCase();
  return (
    voices.find((v) => norm(v.lang) === lang.toLowerCase()) ||
    voices.find((v) => norm(v.lang).startsWith(lang.slice(0, 2).toLowerCase()))
  );
};

const InvoiceChat = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [voiceLang, setVoiceLang] = useState("en-US");
  const [voiceOn, setVoiceOn] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const listRef = useRef(null);
  const inputRef = useRef(null);

  // Refs so speech callbacks (which fire later) always see current values.
  const voiceOnRef = useRef(false);
  const gotPhraseRef = useRef(false);
  const messagesRef = useRef(messages);
  messagesRef.current = messages;

  const speech = useSpeechRecognition({
    lang: voiceLang,
    continuous: false, // one question at a time, sent as soon as you stop talking
    onFinalText: (phrase) => {
      if (!phrase || !voiceOnRef.current) return;
      gotPhraseRef.current = true;
      sendMessage(phrase, { fromVoice: true });
    },
    onEnd: () => {
      // Mic turned off without hearing anything: end the voice chat quietly.
      if (voiceOnRef.current && !gotPhraseRef.current) endVoiceChat();
      gotPhraseRef.current = false;
    },
    onError: (message) => {
      toast.error(message);
      endVoiceChat();
    },
  });
  const startListeningRef = useRef(speech.start);
  startListeningRef.current = speech.start;

  // Keep the newest message in view.
  useEffect(() => {
    if (listRef.current) listRef.current.scrollTop = listRef.current.scrollHeight;
  }, [messages, isLoading, isOpen, speech.interimText]);

  useEffect(() => {
    if (isOpen) inputRef.current?.focus();
  }, [isOpen]);

  // Silence the assistant if the user leaves the page.
  useEffect(() => () => synth?.cancel(), []);

  const speak = (text, { thenListen = false } = {}) => {
    const done = () => {
      setIsSpeaking(false);
      if (thenListen && voiceOnRef.current) startListeningRef.current();
    };
    if (!synth) return done();

    synth.cancel();
    const utterance = new SpeechSynthesisUtterance(toSpeakable(text));
    utterance.lang = voiceLang;
    const voice = pickVoice(voiceLang);
    if (voice) utterance.voice = voice;
    utterance.onend = done;
    utterance.onerror = done;
    setIsSpeaking(true);
    synth.speak(utterance);
  };

  const startVoiceChat = () => {
    synth?.cancel();
    voiceOnRef.current = true;
    gotPhraseRef.current = false;
    setVoiceOn(true);
    speech.start();
  };

  function endVoiceChat() {
    voiceOnRef.current = false;
    setVoiceOn(false);
    speech.stop();
    synth?.cancel();
    setIsSpeaking(false);
  }

  async function sendMessage(text, { fromVoice = false } = {}) {
    if (!text || isLoading) return;

    const history = messagesRef.current
      .filter((m) => !m.isError)
      .slice(-HISTORY_TURNS)
      .map(({ role, content }) => ({ role, content }));

    setMessages((prev) => [...prev, { role: "user", content: text, fromVoice }]);
    setIsLoading(true);

    try {
      const response = await axiosInstance.post(API_PATHS.AI.CHAT, { message: text, history });
      const reply = response.data?.reply || "I couldn't find an answer.";
      setMessages((prev) => [...prev, { role: "assistant", content: reply }]);
      // In a voice chat, read the answer aloud and then listen for the next question.
      if (fromVoice && voiceOnRef.current) speak(reply, { thenListen: true });
    } catch (error) {
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: getErrorMessage(error, "Something went wrong. Please try again."),
          isError: true,
        },
      ]);
      if (fromVoice) endVoiceChat();
    } finally {
      setIsLoading(false);
    }
  }

  const handleSubmit = (e) => {
    e.preventDefault();
    const text = input.trim();
    if (!text) return;
    setInput("");
    sendMessage(text);
  };

  const handleClose = () => {
    endVoiceChat();
    setIsOpen(false);
  };

  const voiceStatus = !voiceOn
    ? null
    : speech.isListening
      ? "listening"
      : isLoading
        ? "thinking"
        : isSpeaking
          ? "speaking"
          : "listening";

  return (
    <div className="fixed bottom-4 right-4 sm:bottom-6 sm:right-6 z-40 flex flex-col items-end gap-3 print:hidden">
      {isOpen && (
        <div className="w-[calc(100vw-2rem)] sm:w-96 h-[30rem] max-h-[calc(100vh-7rem)] bg-white border border-slate-200 rounded-2xl shadow-xl flex flex-col overflow-hidden">
          <div className="flex items-center justify-between gap-2 px-4 h-14 border-b border-slate-200 bg-brand-700 text-white">
            <div className="flex items-center gap-2 min-w-0">
              <Bot className="w-5 h-5 shrink-0" />
              <span className="font-semibold text-sm truncate">Invoice Assistant</span>
            </div>
            <div className="flex items-center gap-1">
              {speech.isSupported && (
                <select
                  value={voiceLang}
                  onChange={(e) => setVoiceLang(e.target.value)}
                  disabled={voiceOn}
                  aria-label="Voice language"
                  className="h-8 max-w-[7.5rem] px-1.5 text-xs rounded-md bg-white/15 text-white border border-white/20 focus:outline-none focus:ring-2 focus:ring-white/60 disabled:opacity-60 [&>option]:text-slate-900"
                >
                  {VOICE_LANGUAGES.map((l) => (
                    <option key={l.value} value={l.value}>
                      {l.label}
                    </option>
                  ))}
                </select>
              )}
              <button
                type="button"
                onClick={handleClose}
                className="p-1.5 rounded-lg hover:bg-white/15"
                aria-label="Close chat"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div ref={listRef} className="flex-1 overflow-y-auto p-4 space-y-3 bg-slate-50">
            {messages.length === 0 && (
              <p className="text-sm text-slate-500 text-center mt-8">
                Ask about your invoices, e.g. "Which invoices are overdue?" or "How much is
                unpaid?"
                {speech.isSupported && (
                  <>
                    <br />
                    <br />
                    Tap <Mic className="inline w-4 h-4 -mt-0.5" /> to talk instead of typing.
                  </>
                )}
              </p>
            )}

            {messages.map((m, i) => (
              <div
                key={i}
                className={`group flex items-end gap-1 ${
                  m.role === "user" ? "justify-end" : "justify-start"
                }`}
              >
                <div
                  className={`max-w-[85%] px-3 py-2 rounded-2xl text-sm whitespace-pre-wrap break-words ${
                    m.role === "user"
                      ? "bg-brand-700 text-white rounded-br-sm"
                      : m.isError
                        ? "bg-red-50 text-red-700 border border-red-200 rounded-bl-sm"
                        : "bg-white text-slate-800 border border-slate-200 rounded-bl-sm"
                  }`}
                >
                  {m.fromVoice && <Mic className="inline w-3.5 h-3.5 mr-1 -mt-0.5 opacity-70" />}
                  {m.content}
                </div>
                {m.role === "assistant" && !m.isError && synth && !voiceOn && (
                  <button
                    type="button"
                    onClick={() => speak(m.content)}
                    className="p-1 rounded-md text-slate-400 hover:text-brand-700 hover:bg-white sm:opacity-0 sm:group-hover:opacity-100 focus:opacity-100"
                    aria-label="Read this reply aloud"
                  >
                    <Volume2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            ))}

            {speech.interimText && (
              <div className="flex justify-end">
                <div className="max-w-[85%] px-3 py-2 rounded-2xl rounded-br-sm text-sm italic bg-brand-100 text-brand-900">
                  {speech.interimText}
                </div>
              </div>
            )}

            {isLoading && (
              <div className="flex justify-start">
                <div className="flex items-center gap-2 px-3 py-2 rounded-2xl rounded-bl-sm bg-white border border-slate-200 text-sm text-slate-500">
                  <Loader2 className="w-4 h-4 animate-spin text-brand-600" />
                  Thinking...
                </div>
              </div>
            )}
          </div>

          {voiceStatus && (
            <div
              className="flex items-center justify-between gap-2 px-3 py-2 text-xs border-t border-slate-200 bg-brand-50 text-brand-900"
              aria-live="polite"
            >
              <span className="flex items-center gap-2">
                {voiceStatus === "listening" && (
                  <span className="relative flex h-2.5 w-2.5">
                    <span className="absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75 animate-ping" />
                    <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-red-500" />
                  </span>
                )}
                {voiceStatus === "thinking" && (
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-brand-600" />
                )}
                {voiceStatus === "speaking" && (
                  <Volume2 className="w-3.5 h-3.5 text-brand-700 animate-pulse" />
                )}
                {voiceStatus === "listening" && "Listening… speak your question"}
                {voiceStatus === "thinking" && "Thinking…"}
                {voiceStatus === "speaking" && "Speaking…"}
              </span>
              <button
                type="button"
                onClick={endVoiceChat}
                className="font-medium text-red-600 hover:underline"
              >
                End voice chat
              </button>
            </div>
          )}

          <form onSubmit={handleSubmit} className="flex items-center gap-2 p-3 border-t border-slate-200">
            <input
              ref={inputRef}
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              maxLength={MAX_MESSAGE}
              placeholder={voiceOn ? "Voice chat is on…" : "Ask about your invoices..."}
              aria-label="Message"
              className="flex-1 min-w-0 h-10 px-3 text-sm border border-slate-200 rounded-lg bg-white text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-transparent"
            />
            {speech.isSupported && (
              <button
                type="button"
                onClick={voiceOn ? endVoiceChat : startVoiceChat}
                disabled={isLoading && !voiceOn}
                className={`h-10 w-10 shrink-0 inline-flex items-center justify-center rounded-lg border transition-colors disabled:opacity-50 disabled:cursor-not-allowed ${
                  voiceOn
                    ? "bg-red-600 hover:bg-red-700 border-red-600 text-white"
                    : "bg-white hover:bg-slate-50 border-slate-200 text-slate-700"
                }`}
                aria-label={voiceOn ? "End voice chat" : "Start voice chat"}
                aria-pressed={voiceOn}
                title={voiceOn ? "End voice chat" : "Talk to the assistant"}
              >
                {voiceOn ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
              </button>
            )}
            <button
              type="submit"
              disabled={isLoading || !input.trim()}
              className="h-10 w-10 shrink-0 inline-flex items-center justify-center rounded-lg bg-brand-700 hover:bg-brand-800 text-white disabled:opacity-50 disabled:cursor-not-allowed"
              aria-label="Send message"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      )}

      <button
        type="button"
        onClick={() => (isOpen ? handleClose() : setIsOpen(true))}
        className="h-14 w-14 inline-flex items-center justify-center rounded-full bg-brand-700 hover:bg-brand-800 text-white shadow-lg transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-offset-2"
        aria-label={isOpen ? "Close invoice assistant" : "Open invoice assistant"}
        aria-expanded={isOpen}
      >
        {isOpen ? <X className="w-6 h-6" /> : <MessageCircle className="w-6 h-6" />}
      </button>
    </div>
  );
};

export default InvoiceChat;
