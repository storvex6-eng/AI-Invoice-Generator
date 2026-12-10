import { useState } from "react";
import { Mic, MicOff, Sparkles } from "lucide-react";
import toast from "react-hot-toast";
import { useNavigate } from "react-router-dom";
import Button from "../ui/Button";
import Modal from "../ui/Modal";
import TextareaField from "../ui/TextareaField";
import axiosInstance from "../../utils/axiosInstance";
import { API_PATHS } from "../../utils/apiPaths";
import { getErrorMessage } from "../../utils/helper";
import useSpeechRecognition from "../../hooks/useSpeechRecognition";

const VOICE_LANGUAGES = [
  { value: "en-US", label: "English (US)" },
  { value: "en-GB", label: "English (UK)" },
  { value: "en-IN", label: "English (India)" },
  { value: "bn-BD", label: "বাংলা (Bangla)" },
  { value: "hi-IN", label: "हिन्दी (Hindi)" },
];

const CreateWithAIModal = ({ isOpen, onClose }) => {
  const [text, setText] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [voiceLang, setVoiceLang] = useState("en-US");
  const navigate = useNavigate();

  const { isSupported, isListening, interimText, start, stop } = useSpeechRecognition({
    lang: voiceLang,
    onFinalText: (phrase) => {
      if (!phrase) return;
      setText((prev) => (prev.trim() ? `${prev.trimEnd()} ${phrase}` : phrase));
    },
    onError: (message) => toast.error(message),
  });

  const toggleVoice = () => (isListening ? stop() : start());

  const handleClose = () => {
    stop();
    onClose();
  };

  const handleGenerate = async () => {
    stop();

    if (!text.trim()) {
      toast.error("Please enter or speak invoice details before generating.");
      return;
    }

    setIsLoading(true);

    try {
      const response = await axiosInstance.post(API_PATHS.AI.PARSE_INVOICE_TEXT, { text });

      toast.success("Invoice generated! Review it before saving.");
      setText("");
      onClose();

      navigate("/invoices/new", { state: { aiData: response.data } });
    } catch (error) {
      console.error("AI parsing error:", error);
      toast.error(getErrorMessage(error, "Failed to generate invoice. Please try again."));
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      title="Create Invoice with AI"
      icon={Sparkles}
      footer={
        <>
          <Button variant="secondary" onClick={handleClose} disabled={isLoading}>
            Cancel
          </Button>
          <Button onClick={handleGenerate} isLoading={isLoading} icon={Sparkles}>
            {isLoading ? "Generating..." : "Generate with AI"}
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <p className="text-sm text-slate-600">
          Type, paste or speak the invoice details (client name, items, quantity, price, etc.)
          and the AI will fill in the invoice for you.
        </p>

        {isSupported ? (
          <div className="flex flex-wrap items-center gap-3">
            <Button
              variant={isListening ? "danger" : "secondary"}
              icon={isListening ? MicOff : Mic}
              onClick={toggleVoice}
              disabled={isLoading}
              aria-pressed={isListening}
            >
              {isListening ? "Stop listening" : "Speak details"}
            </Button>

            <select
              value={voiceLang}
              onChange={(e) => setVoiceLang(e.target.value)}
              disabled={isListening || isLoading}
              aria-label="Voice language"
              className="h-10 px-3 text-sm border border-slate-200 rounded-lg bg-white text-slate-700 focus:outline-none focus:ring-2 focus:ring-brand-500 disabled:opacity-50"
            >
              {VOICE_LANGUAGES.map((l) => (
                <option key={l.value} value={l.value}>
                  {l.label}
                </option>
              ))}
            </select>

            {isListening && (
              <span className="flex items-center gap-2 text-sm text-red-600">
                <span className="relative flex h-2.5 w-2.5">
                  <span className="absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75 animate-ping" />
                  <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-red-500" />
                </span>
                Listening…
              </span>
            )}
          </div>
        ) : (
          <p className="text-xs text-slate-500">
            Voice input isn't supported in this browser. Use Chrome, Edge or Safari to speak
            your invoice details.
          </p>
        )}

        <div>
          <TextareaField
            name="invoiceText"
            label="Invoice Details"
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="e.g., Invoice for ClientCorp: 2 hours of design work at $150/hr and 1 logo for $800"
            rows={8}
          />
          {interimText && (
            <p className="mt-2 text-sm italic text-slate-400" aria-live="polite">
              {interimText}
            </p>
          )}
        </div>
      </div>
    </Modal>
  );
};

export default CreateWithAIModal;
