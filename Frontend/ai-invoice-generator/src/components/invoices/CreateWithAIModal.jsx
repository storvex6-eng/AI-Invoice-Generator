import { useState } from "react";
import { Sparkles } from "lucide-react";
import toast from "react-hot-toast";
import { useNavigate } from "react-router-dom";
import Button from "../ui/Button";
import Modal from "../ui/Modal";
import TextareaField from "../ui/TextareaField";
import axiosInstance from "../../utils/axiosInstance";
import { API_PATHS } from "../../utils/apiPaths";
import { getErrorMessage } from "../../utils/helper";

const CreateWithAIModal = ({ isOpen, onClose }) => {
  const [text, setText] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const navigate = useNavigate();

  const handleGenerate = async () => {
    if (!text.trim()) {
      toast.error("Please enter invoice text before generating.");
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
      onClose={onClose}
      title="Create Invoice with AI"
      icon={Sparkles}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={isLoading}>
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
          Paste any text that contains invoice details (like client name, items, quantity,
          etc.) and the AI will fill in the invoice for you.
        </p>
        <TextareaField
          name="invoiceText"
          label="Paste Invoice Text Here"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="e.g., Invoice for ClientCorp: 2 hours of design work at $150/hr and 1 logo for $800"
          rows={8}
        />
      </div>
    </Modal>
  );
};

export default CreateWithAIModal;
