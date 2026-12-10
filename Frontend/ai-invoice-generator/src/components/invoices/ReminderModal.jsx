import { useEffect, useRef, useState } from "react";
import { Check, Copy, Loader2, Mail } from "lucide-react";
import toast from "react-hot-toast";
import Button from "../ui/Button";
import Modal from "../ui/Modal";
import TextareaField from "../ui/TextareaField";
import axiosInstance from "../../utils/axiosInstance";
import { API_PATHS } from "../../utils/apiPaths";
import { getErrorMessage } from "../../utils/helper";

const ReminderModal = ({ isOpen, onClose, invoiceId }) => {
  const [reminderText, setReminderText] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [hasCopied, setHasCopied] = useState(false);

  // Keep the latest onClose without re-running the fetch effect whenever the
  // parent re-renders (which previously re-generated the email repeatedly).
  const onCloseRef = useRef(onClose);
  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    if (!isOpen || !invoiceId) return;

    let cancelled = false;

    const generateReminder = async () => {
      setIsLoading(true);
      setReminderText("");
      try {
        const response = await axiosInstance.post(API_PATHS.AI.GENERATE_REMINDER, { invoiceId });
        if (!cancelled) setReminderText(response.data?.reminderText || "");
      } catch (error) {
        if (cancelled) return;
        console.error("AI reminder error", error);
        toast.error(getErrorMessage(error, "Failed to generate reminder."));
        onCloseRef.current();
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    };

    generateReminder();
    return () => {
      cancelled = true;
    };
  }, [isOpen, invoiceId]);

  const handleCopyToClipboard = async () => {
    try {
      await navigator.clipboard.writeText(reminderText);
      setHasCopied(true);
      toast.success("Reminder copied to clipboard!");
      setTimeout(() => setHasCopied(false), 2000);
    } catch {
      toast.error("Could not copy. Please select the text and copy it manually.");
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="AI-Generated Reminder"
      icon={Mail}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Close
          </Button>
          <Button
            onClick={handleCopyToClipboard}
            icon={hasCopied ? Check : Copy}
            disabled={isLoading || !reminderText}
          >
            {hasCopied ? "Copied!" : "Copy Text"}
          </Button>
        </>
      }
    >
      {isLoading ? (
        <div className="flex flex-col justify-center items-center h-48 gap-3 text-sm text-slate-500">
          <Loader2 className="w-8 h-8 animate-spin text-brand-600" />
          Writing your reminder...
        </div>
      ) : (
        <TextareaField name="reminderText" value={reminderText} readOnly rows={12} />
      )}
    </Modal>
  );
};

export default ReminderModal;
