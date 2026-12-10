import { useEffect, useRef, useState } from "react";
import { Check, Copy, Loader2, Mail, Send } from "lucide-react";
import toast from "react-hot-toast";
import Button from "../ui/Button";
import Modal from "../ui/Modal";
import TextareaField from "../ui/TextareaField";
import axiosInstance from "../../utils/axiosInstance";
import { API_PATHS } from "../../utils/apiPaths";
import { getErrorMessage } from "../../utils/helper";

const ReminderModal = ({ isOpen, onClose, invoiceId }) => {
  const [reminderText, setReminderText] = useState("");
  const [recipientEmail, setRecipientEmail] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isSending, setIsSending] = useState(false);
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
      setRecipientEmail("");
      try {
        const response = await axiosInstance.post(API_PATHS.AI.GENERATE_REMINDER, { invoiceId });
        if (cancelled) return;
        setReminderText(response.data?.reminderText || "");
        setRecipientEmail(response.data?.recipientEmail || "");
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

  const handleSend = async () => {
    setIsSending(true);
    try {
      const response = await axiosInstance.post(API_PATHS.AI.SEND_REMINDER, {
        invoiceId,
        reminderText,
      });
      toast.success(response.data?.message || "Reminder sent!");
      onClose();
    } catch (error) {
      console.error("Send reminder error", error);
      toast.error(getErrorMessage(error, "Failed to send reminder."));
    } finally {
      setIsSending(false);
    }
  };

  const canSend = Boolean(recipientEmail) && Boolean(reminderText.trim());

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="AI-Generated Reminder"
      icon={Mail}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={isSending}>
            Close
          </Button>
          <Button
            variant="secondary"
            onClick={handleCopyToClipboard}
            icon={hasCopied ? Check : Copy}
            disabled={isLoading || !reminderText}
          >
            {hasCopied ? "Copied!" : "Copy Text"}
          </Button>
          <Button
            onClick={handleSend}
            icon={Send}
            isLoading={isSending}
            disabled={isLoading || !canSend}
            title={recipientEmail ? undefined : "This invoice has no client email"}
          >
            {isSending ? "Sending..." : "Send Email"}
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
        <div className="space-y-3">
          {recipientEmail ? (
            <p className="text-sm text-slate-600">
              To: <span className="font-medium text-slate-900">{recipientEmail}</span>
            </p>
          ) : (
            <p className="text-sm text-amber-700 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
              This invoice has no client email. Edit the invoice and add one to send the
              reminder directly.
            </p>
          )}
          <TextareaField
            name="reminderText"
            value={reminderText}
            onChange={(e) => setReminderText(e.target.value)}
            disabled={isSending}
            rows={12}
          />
          <p className="text-xs text-slate-500">You can edit the email before sending.</p>
        </div>
      )}
    </Modal>
  );
};

export default ReminderModal;
