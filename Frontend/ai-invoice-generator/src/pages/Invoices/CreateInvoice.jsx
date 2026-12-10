
import { useEffect, useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import axiosInstance from "../../utils/axiosInstance";
import { API_PATHS } from "../../utils/apiPaths";
import { ArrowLeft, Plus, Trash2 } from "lucide-react";
import toast from "react-hot-toast";
import moment from "moment";
import { useAuth } from "../../context/AuthContext";
import { formatCurrency, getErrorMessage } from "../../utils/helper";

import InputField from "../../components/ui/InputField";
import TextareaField from "../../components/ui/TextareaField";
import SelectField from "../../components/ui/SelectField";
import Button from "../../components/ui/Button";

// Normalize invoice items to prevent undefined input values.
const normalizeItem = (item = {}) => ({
  name: item.name ?? "",
  quantity: item.quantity ?? 1,
  unitPrice: item.unitPrice ?? item.price ?? 0,
  taxPercent: item.taxPercent ?? 0,
});

// Convert any date the AI returns into the YYYY-MM-DD format date inputs need.
const toInputDate = (value) => {
  if (!value) return "";
  const parsed = moment(value, [moment.ISO_8601, "YYYY-MM-DD", "DD/MM/YYYY", "MM/DD/YYYY", "MMMM D, YYYY", "D MMMM YYYY"], true);
  const date = parsed.isValid() ? parsed : moment(new Date(value));
  return date.isValid() ? date.format("YYYY-MM-DD") : "";
};

const lineTotal = (item) =>
  (Number(item.quantity) || 0) *
  (Number(item.unitPrice) || 0) *
  (1 + (Number(item.taxPercent) || 0) / 100);

// Create initial form data.
const createInitialFormData = (existingInvoice, user) => {
  const defaults = {
    invoiceNumber: "",
    invoiceDate: new Date().toISOString().split("T")[0],
    dueDate: "",
    billFrom: {
      businessName: user?.businessName ?? "",
      email: user?.email ?? "",
      address: user?.address ?? "",
      phone: user?.phone ?? "",
    },
    billTo: {
      clientName: "",
      email: "",
      address: "",
      phone: "",
    },
    items: [normalizeItem()],
    notes: "",
    paymentTerms: "Net 15",
  };

  if (!existingInvoice) {
    return defaults;
  }

  return {
    ...defaults,
    ...existingInvoice,

    invoiceDate: existingInvoice.invoiceDate
      ? moment(existingInvoice.invoiceDate).format("YYYY-MM-DD")
      : defaults.invoiceDate,

    dueDate: existingInvoice.dueDate
      ? moment(existingInvoice.dueDate).format("YYYY-MM-DD")
      : "",

    billFrom: {
      ...defaults.billFrom,
      ...(existingInvoice.billFrom ?? {}),
    },

    billTo: {
      ...defaults.billTo,
      ...(existingInvoice.billTo ?? {}),
    },

    items:
      Array.isArray(existingInvoice.items) &&
      existingInvoice.items.length > 0
        ? existingInvoice.items.map(normalizeItem)
        : [normalizeItem()],

    notes: existingInvoice.notes ?? "",
    paymentTerms: existingInvoice.paymentTerms ?? "Net 15",
  };
};

const CreateInvoice = ({ existingInvoice, onSave, onCancel }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuth();

  const aiData = location.state?.aiData;

  const [formData, setFormData] = useState(() =>
    createInitialFormData(existingInvoice, user)
  );

  const [loading, setLoading] = useState(false);
  const [isGeneratingNumber, setIsGeneratingNumber] = useState(
    !existingInvoice
  );

  // Load existing invoice when editing.
  useEffect(() => {
    if (existingInvoice) {
      setFormData(createInitialFormData(existingInvoice, user));
    }
    // Only reset when a different invoice is loaded, not when the user object changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [existingInvoice]);

  // Populate the form with AI-generated data.
  useEffect(() => {
    if (!aiData || existingInvoice) return;

    setFormData((prev) => ({
      ...prev,

      invoiceNumber:
        aiData.invoiceNumber || prev.invoiceNumber,

      invoiceDate:
        toInputDate(aiData.invoiceDate) || prev.invoiceDate,

      dueDate: toInputDate(aiData.dueDate),

      paymentTerms:
        aiData.paymentTerms || prev.paymentTerms,

      billFrom: {
        ...prev.billFrom,
        businessName:
          aiData.businessName || prev.billFrom.businessName,
        email:
          aiData.businessEmail || prev.billFrom.email,
        address:
          aiData.businessAddress || prev.billFrom.address,
        phone:
          aiData.businessPhone || prev.billFrom.phone,
      },

      billTo: {
        ...prev.billTo,
        clientName: aiData.clientName ?? "",
        email: aiData.email ?? "",
        address: aiData.address ?? "",
        phone: aiData.phone ?? "",
      },

      items:
        Array.isArray(aiData.items) && aiData.items.length > 0
          ? aiData.items.map(normalizeItem)
          : [normalizeItem()],

      notes: aiData.notes ?? "",
    }));
  }, [aiData, existingInvoice]);

  // Generate invoice number only when AI has not supplied one.
  useEffect(() => {
    if (existingInvoice) {
      setIsGeneratingNumber(false);
      return;
    }

    if (aiData?.invoiceNumber) {
      setIsGeneratingNumber(false);
      return;
    }

    let cancelled = false;

    const generateNewInvoiceNumber = async () => {
      setIsGeneratingNumber(true);

      try {
        const response = await axiosInstance.get(
          API_PATHS.INVOICE.GET_ALL_INVOICES
        );

        if (cancelled) return;

        const invoices = Array.isArray(response.data)
          ? response.data
          : [];

        let maxNum = 0;

        invoices.forEach((invoice) => {
          const number = invoice.invoiceNumber ?? "";
          const num = parseInt(number.split("-")[1], 10);

          if (!isNaN(num) && num > maxNum) {
            maxNum = num;
          }
        });

        const newInvoiceNumber = `INV-${String(
          maxNum + 1
        ).padStart(3, "0")}`;

        setFormData((prev) => ({
          ...prev,
          invoiceNumber: newInvoiceNumber,
        }));
      } catch (error) {
        if (cancelled) return;

        console.error("Failed to generate invoice number:", error);

        setFormData((prev) => ({
          ...prev,
          invoiceNumber: `INV-${Date.now()
            .toString()
            .slice(-5)}`,
        }));
      } finally {
        if (!cancelled) {
          setIsGeneratingNumber(false);
        }
      }
    };

    generateNewInvoiceNumber();

    return () => {
      cancelled = true;
    };
  }, [existingInvoice, aiData?.invoiceNumber]);

  // Handle input changes.
  const handleInputChange = (e, section, index) => {
    const { name, value } = e.target;

    if (section) {
      setFormData((prev) => ({
        ...prev,
        [section]: {
          ...prev[section],
          [name]: value,
        },
      }));
    } else if (index !== undefined) {
      setFormData((prev) => ({
        ...prev,
        items: prev.items.map((item, i) =>
          i === index
            ? { ...item, [name]: value }
            : item
        ),
      }));
    } else {
      setFormData((prev) => ({
        ...prev,
        [name]: value,
      }));
    }
  };

  // Add item.
  const handleAddItem = () => {
    setFormData((prev) => ({
      ...prev,
      items: [...prev.items, normalizeItem()],
    }));
  };

  // Remove item (always keep at least one row).
  const handleRemoveItem = (index) => {
    setFormData((prev) => ({
      ...prev,
      items:
        prev.items.length > 1
          ? prev.items.filter((_, i) => i !== index)
          : [normalizeItem()],
    }));
  };

  // Return a message for the first problem found, or "" if the form is valid.
  const validateForm = () => {
    if (!formData.billTo?.clientName?.trim()) return "Please enter the client name.";
    if (formData.items.length === 0) return "Add at least one item.";
    if (formData.items.some((item) => !String(item.name ?? "").trim())) {
      return "Every item needs a name.";
    }
    if (formData.items.some((item) => Number(item.quantity) <= 0)) {
      return "Item quantity must be greater than 0.";
    }
    if (formData.dueDate && formData.invoiceDate && formData.dueDate < formData.invoiceDate) {
      return "Due date cannot be before the invoice date.";
    }
    return "";
  };

  // Calculate subtotal, tax and total.
  const { subtotal, taxTotal, total } = (() => {
    let subtotal = 0;
    let taxTotal = 0;

    formData.items.forEach((item) => {
      const quantity = Number(item.quantity) || 0;
      const unitPrice = Number(item.unitPrice) || 0;
      const taxPercent = Number(item.taxPercent) || 0;

      const itemSubtotal = quantity * unitPrice;

      subtotal += itemSubtotal;
      taxTotal += itemSubtotal * (taxPercent / 100);
    });

    return {
      subtotal,
      taxTotal,
      total: subtotal + taxTotal,
    };
  })();

  // Save invoice.
  const handleSubmit = async (e) => {
    e.preventDefault();

    const validationError = validateForm();
    if (validationError) {
      toast.error(validationError);
      return;
    }

    setLoading(true);

    try {
      const itemsWithTotal = formData.items.map((item) => {
        const quantity = Number(item.quantity) || 0;
        const unitPrice = Number(item.unitPrice) || 0;
        const taxPercent = Number(item.taxPercent) || 0;

        return {
          ...item,
          quantity,
          unitPrice,
          taxPercent,
          total: Number(lineTotal(item).toFixed(2)),
        };
      });

      const finalFormData = {
        ...formData,
        items: itemsWithTotal,
        subtotal,
        taxTotal,
        total,
      };

      if (onSave) {
        await onSave(finalFormData);
      } else {
        await axiosInstance.post(
          API_PATHS.INVOICE.CREATE,
          finalFormData
        );

        toast.success("Invoice created successfully!");
        navigate("/invoices");
      }
    } catch (error) {
      console.error("Invoice save error:", error);

      toast.error(getErrorMessage(error, "Failed to save invoice. Please try again."));
    } finally {
      setLoading(false);
    }
  };

  const inputClass =
    "w-full h-10 px-3 py-2 border border-slate-200 rounded-lg bg-white text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-brand-500";
  const cardClass = "bg-white p-4 sm:p-6 rounded-xl shadow-sm border border-slate-200";
  const isBusy = loading || isGeneratingNumber;

  return (
    <form onSubmit={handleSubmit} className="space-y-6 sm:space-y-8 pb-24 sm:pb-8" noValidate>
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4">
        <div className="flex items-center gap-2">
          {onCancel && (
            <button
              type="button"
              onClick={onCancel}
              className="p-2 -ml-2 rounded-lg hover:bg-slate-100 text-slate-500"
              aria-label="Back"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
          )}
          <div>
            <h2 className="text-xl sm:text-2xl font-semibold text-slate-900">
              {existingInvoice ? "Edit Invoice" : "Create Invoice"}
            </h2>
            {aiData && !existingInvoice && (
              <p className="text-sm text-brand-700 mt-1">
                Filled in by AI — please review before saving.
              </p>
            )}
          </div>
        </div>

        {/* Desktop actions; phones use the sticky bar at the bottom */}
        <div className="hidden sm:flex gap-2">
          {onCancel && (
            <Button variant="secondary" onClick={onCancel} disabled={loading}>
              Cancel
            </Button>
          )}
          <Button type="submit" isLoading={isBusy}>
            {existingInvoice ? "Save Changes" : "Save Invoice"}
          </Button>
        </div>
      </div>

      {/* Invoice Details */}
      <div className={cardClass}>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-6">
          <InputField
            label="Invoice Number"
            name="invoiceNumber"
            readOnly
            value={formData.invoiceNumber ?? ""}
            placeholder={isGeneratingNumber ? "Generating..." : ""}
            disabled
          />
          <InputField
            label="Invoice Date"
            type="date"
            name="invoiceDate"
            value={formData.invoiceDate ?? ""}
            onChange={handleInputChange}
          />
          <InputField
            label="Due Date"
            type="date"
            name="dueDate"
            min={formData.invoiceDate || undefined}
            value={formData.dueDate ?? ""}
            onChange={handleInputChange}
          />
        </div>
      </div>

      {/* Bill From and Bill To */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 lg:gap-8">
        <div className={`${cardClass} space-y-4`}>
          <h3 className="text-lg font-semibold text-slate-900">Bill From</h3>
          <InputField
            label="Business Name"
            name="businessName"
            value={formData.billFrom?.businessName ?? ""}
            onChange={(e) => handleInputChange(e, "billFrom")}
          />
          <InputField
            label="Email"
            type="email"
            name="email"
            value={formData.billFrom?.email ?? ""}
            onChange={(e) => handleInputChange(e, "billFrom")}
          />
          <TextareaField
            label="Address"
            name="address"
            value={formData.billFrom?.address ?? ""}
            onChange={(e) => handleInputChange(e, "billFrom")}
          />
          <InputField
            label="Phone"
            type="tel"
            name="phone"
            value={formData.billFrom?.phone ?? ""}
            onChange={(e) => handleInputChange(e, "billFrom")}
          />
        </div>

        <div className={`${cardClass} space-y-4`}>
          <h3 className="text-lg font-semibold text-slate-900">Bill To</h3>
          <InputField
            label="Client Name *"
            name="clientName"
            required
            value={formData.billTo?.clientName ?? ""}
            onChange={(e) => handleInputChange(e, "billTo")}
          />
          <InputField
            label="Client Email"
            type="email"
            name="email"
            value={formData.billTo?.email ?? ""}
            onChange={(e) => handleInputChange(e, "billTo")}
          />
          <TextareaField
            label="Client Address"
            name="address"
            value={formData.billTo?.address ?? ""}
            onChange={(e) => handleInputChange(e, "billTo")}
          />
          <InputField
            label="Client Phone"
            type="tel"
            name="phone"
            value={formData.billTo?.phone ?? ""}
            onChange={(e) => handleInputChange(e, "billTo")}
          />
        </div>
      </div>

      {/* Invoice Items */}
      <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">
        <div className="px-4 sm:px-6 py-4 border-b border-slate-200 bg-slate-50">
          <h3 className="text-lg font-semibold text-slate-900">Items</h3>
        </div>

        {/* Column headings (tablet & desktop only) */}
        <div className="hidden md:grid grid-cols-12 gap-3 px-6 py-3 bg-slate-50 border-b border-slate-200 text-xs font-medium text-slate-500 uppercase tracking-wider">
          <div className="col-span-4">Item</div>
          <div className="col-span-2">Qty</div>
          <div className="col-span-2">Price</div>
          <div className="col-span-2">Tax (%)</div>
          <div className="col-span-2 text-right pr-10">Total</div>
        </div>

        <ul className="divide-y divide-slate-200">
          {formData.items.map((item, index) => (
            <li
              key={index}
              className="grid grid-cols-6 md:grid-cols-12 gap-3 px-4 sm:px-6 py-4 items-end md:items-center"
            >
              <label className="col-span-6 md:col-span-4">
                <span className="md:hidden block text-xs font-medium text-slate-500 mb-1">
                  Item {index + 1}
                </span>
                <input
                  type="text"
                  name="name"
                  value={item.name ?? ""}
                  onChange={(e) => handleInputChange(e, null, index)}
                  className={inputClass}
                  placeholder="Item name"
                  aria-label={`Item ${index + 1} name`}
                />
              </label>

              <label className="col-span-2">
                <span className="md:hidden block text-xs font-medium text-slate-500 mb-1">Qty</span>
                <input
                  type="number"
                  inputMode="decimal"
                  min="0"
                  name="quantity"
                  value={item.quantity ?? 1}
                  onChange={(e) => handleInputChange(e, null, index)}
                  className={inputClass}
                  placeholder="1"
                  aria-label={`Item ${index + 1} quantity`}
                />
              </label>

              <label className="col-span-2">
                <span className="md:hidden block text-xs font-medium text-slate-500 mb-1">Price</span>
                <input
                  type="number"
                  inputMode="decimal"
                  min="0"
                  step="0.01"
                  name="unitPrice"
                  value={item.unitPrice ?? 0}
                  onChange={(e) => handleInputChange(e, null, index)}
                  className={inputClass}
                  placeholder="0.00"
                  aria-label={`Item ${index + 1} price`}
                />
              </label>

              <label className="col-span-2">
                <span className="md:hidden block text-xs font-medium text-slate-500 mb-1">Tax %</span>
                <input
                  type="number"
                  inputMode="decimal"
                  min="0"
                  name="taxPercent"
                  value={item.taxPercent ?? 0}
                  onChange={(e) => handleInputChange(e, null, index)}
                  className={inputClass}
                  placeholder="0"
                  aria-label={`Item ${index + 1} tax percent`}
                />
              </label>

              <div className="col-span-6 md:col-span-2 flex items-center justify-between md:justify-end gap-2">
                <span className="text-sm font-medium text-slate-700">
                  <span className="md:hidden text-slate-500 font-normal">Line total: </span>
                  {formatCurrency(lineTotal(item))}
                </span>
                <Button
                  variant="ghost"
                  size="small"
                  onClick={() => handleRemoveItem(index)}
                  aria-label={`Remove item ${index + 1}`}
                  title="Remove item"
                >
                  <Trash2 className="w-4 h-4 text-red-500" />
                </Button>
              </div>
            </li>
          ))}
        </ul>

        <div className="p-4 sm:p-6 border-t border-slate-200">
          <Button variant="secondary" onClick={handleAddItem} icon={Plus}>
            Add Item
          </Button>
        </div>
      </div>

      {/* Notes and Terms */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 lg:gap-8">
        <div className={`${cardClass} space-y-4`}>
          <h3 className="text-lg font-semibold text-slate-900">Notes & Terms</h3>
          <TextareaField
            label="Notes"
            name="notes"
            value={formData.notes ?? ""}
            onChange={handleInputChange}
          />
          <SelectField
            label="Payment Terms"
            name="paymentTerms"
            value={formData.paymentTerms ?? "Net 15"}
            onChange={handleInputChange}
            options={["Net 15", "Net 30", "Net 60", "Due on receipt"]}
          />
        </div>

        {/* Financial Summary */}
        <div className={`${cardClass} flex flex-col justify-center`}>
          <div className="space-y-4">
            <div className="flex justify-between text-sm text-slate-600">
              <p>Subtotal</p>
              <p>{formatCurrency(subtotal)}</p>
            </div>
            <div className="flex justify-between text-sm text-slate-600">
              <p>Tax</p>
              <p>{formatCurrency(taxTotal)}</p>
            </div>
            <div className="flex justify-between text-lg font-semibold text-slate-900 border-t border-slate-200 pt-4">
              <p>Total</p>
              <p className="text-brand-700">{formatCurrency(total)}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Sticky save bar on phones */}
      <div className="sm:hidden fixed bottom-0 inset-x-0 z-20 bg-white/95 backdrop-blur border-t border-slate-200 p-3 flex gap-2">
        {onCancel && (
          <Button variant="secondary" onClick={onCancel} disabled={loading} className="flex-1">
            Cancel
          </Button>
        )}
        <Button type="submit" isLoading={isBusy} className="flex-1">
          {existingInvoice ? "Save Changes" : `Save · ${formatCurrency(total)}`}
        </Button>
      </div>
    </form>
  );
};

export default CreateInvoice;
