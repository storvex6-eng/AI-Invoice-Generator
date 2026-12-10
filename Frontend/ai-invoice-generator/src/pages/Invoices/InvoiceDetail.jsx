import { useEffect, useMemo, useRef, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import axiosInstance from "../../utils/axiosInstance";
import { API_PATHS } from "../../utils/apiPaths";
import { AlertCircle, ArrowLeft, Edit, Loader2, Mail, Printer } from "lucide-react";
import toast from "react-hot-toast";
import CreateInvoice from "./CreateInvoice";
import Button from "../../components/ui/Button";
import ReminderModal from "../../components/invoices/ReminderModal";
import StatusBadge from "../../components/invoices/StatusBadge";
import { formatCurrency, formatDate, getErrorMessage } from "../../utils/helper";

const InvoiceDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();

  const [invoice, setInvoice] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isEditing, setIsEditing] = useState(false);
  const [isReminderModalOpen, setIsReminderModalOpen] = useState(false);

  const invoiceRef = useRef();

  // Fetch invoice
  useEffect(() => {
    const fetchInvoice = async () => {
      try {
        setLoading(true);

        const response = await axiosInstance.get(
          API_PATHS.INVOICE.GET_INVOICE_BY_ID(id)
        );

        const invoiceData =
          response.data?.invoice ?? response.data?.data ?? response.data;

        setInvoice(invoiceData);
      } catch (error) {
        toast.error("Failed to fetch invoice.");
        console.error("Fetch invoice error:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchInvoice();
  }, [id]);

  // Calculate financial totals from ALL items.
  const financialSummary = useMemo(() => {
    const items = Array.isArray(invoice?.items)
      ? invoice.items
      : [];

    let subtotal = 0;
    let taxTotal = 0;

    const calculatedItems = items.map((item) => {
      const quantity = Number(item.quantity) || 0;
      const unitPrice = Number(item.unitPrice) || 0;
      const taxPercent = Number(item.taxPercent) || 0;

      const itemSubtotal = quantity * unitPrice;
      const itemTax = itemSubtotal * (taxPercent / 100);
      const itemTotal = itemSubtotal + itemTax;

      subtotal += itemSubtotal;
      taxTotal += itemTax;

      return {
        ...item,
        quantity,
        unitPrice,
        taxPercent,
        itemSubtotal,
        itemTax,
        calculatedTotal: itemTotal,
      };
    });

    return {
      items: calculatedItems,
      subtotal,
      taxTotal,
      total: subtotal + taxTotal,
    };
  }, [invoice]);

  // Update invoice
  const handleUpdate = async (formData) => {
    try {
      const response = await axiosInstance.put(
        API_PATHS.INVOICE.UPDATE_INVOICE(id),
        formData
      );

      const updatedInvoice =
        response.data?.invoice ??
        response.data?.data ??
        response.data;

      setInvoice(updatedInvoice);
      setIsEditing(false);

      toast.success("Invoice updated successfully!");
    } catch (error) {
      toast.error(getErrorMessage(error, "Failed to update invoice."));

      console.error("Update invoice error:", error);
    }
  };

  // Print invoice
  const handlePrint = () => {
    window.print();
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-96">
        <Loader2 className="w-8 h-8 animate-spin text-brand-600" />
      </div>
    );
  }

  if (!invoice) {
    return (
      <div className="flex flex-col items-center justify-center py-12 text-center bg-slate-50 rounded-lg">
        <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mb-4">
          <AlertCircle className="w-8 h-8 text-red-600" />
        </div>

        <h3 className="text-lg font-medium text-slate-900 mb-2">
          Invoice Not Found
        </h3>

        <p className="text-slate-500 mb-6 max-w-md">
          The invoice you are looking for does not exist or could not be loaded.
        </p>

        <Button onClick={() => navigate("/invoices")}>
          Back to All Invoices
        </Button>
      </div>
    );
  }

  if (isEditing) {
    return (
      <CreateInvoice
        existingInvoice={invoice}
        onSave={handleUpdate}
        onCancel={() => setIsEditing(false)}
      />
    );
  }

  return (
    <>
      <ReminderModal
        isOpen={isReminderModalOpen}
        onClose={() => setIsReminderModalOpen(false)}
        invoiceId={id}
      />

      {/* Page Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-6 print:hidden">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => navigate("/invoices")}
            className="p-2 -ml-2 rounded-lg hover:bg-slate-100 text-slate-500"
            aria-label="Back to invoices"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <h1 className="text-xl sm:text-2xl font-semibold text-slate-900">
            Invoice{" "}
            <span className="font-mono text-slate-500">{invoice.invoiceNumber}</span>
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2 w-full md:w-auto [&>button]:flex-1 sm:[&>button]:flex-none">
          {invoice.status !== "Paid" && (
            <Button
              variant="secondary"
              onClick={() => setIsReminderModalOpen(true)}
              icon={Mail}
            >
              Generate Reminder
            </Button>
          )}

          <Button
            variant="secondary"
            onClick={() => setIsEditing(true)}
            icon={Edit}
          >
            Edit
          </Button>

          <Button
            variant="primary"
            onClick={handlePrint}
            icon={Printer}
          >
            Print / PDF
          </Button>
        </div>
      </div>

      {/* Invoice Preview */}
      <div id="invoice-content-wrapper">
        <div
          ref={invoiceRef}
          id="invoice-preview"
          className="bg-white p-5 sm:p-10 lg:p-12 rounded-xl shadow-sm border border-slate-200"
        >
          {/* Invoice Title */}
          <div className="flex flex-col sm:flex-row justify-between items-start pb-8 border-b border-slate-200">
            <div>
              <h2 className="text-2xl sm:text-3xl font-bold text-brand-800 tracking-wide">
                INVOICE
              </h2>

              <p className="text-sm text-slate-500 mt-2">
                {invoice.invoiceNumber}
              </p>
            </div>

            <div className="text-left sm:text-right mt-4 sm:mt-0">
              <p className="text-sm text-slate-500">
                Status
              </p>

              <div className="mt-1">
                <StatusBadge status={invoice.status} />
              </div>
            </div>
          </div>

          {/* Bill From / Bill To */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-8 my-8">
            <div>
              <h3 className="text-sm font-semibold text-slate-500 uppercase tracking-wider mb-3">
                Bill From
              </h3>

              <p className="font-semibold text-slate-800">
                {invoice.billFrom?.businessName || ""}
              </p>

              {invoice.billFrom?.address && (
                <p className="text-slate-600 whitespace-pre-line">
                  {invoice.billFrom.address}
                </p>
              )}

              {invoice.billFrom?.email && (
                <p className="text-slate-600">
                  {invoice.billFrom.email}
                </p>
              )}

              {invoice.billFrom?.phone && (
                <p className="text-slate-600">
                  {invoice.billFrom.phone}
                </p>
              )}
            </div>

            <div className="sm:text-right">
              <h3 className="text-sm font-semibold text-slate-500 uppercase tracking-wider mb-3">
                Bill To
              </h3>

              <p className="font-semibold text-slate-800">
                {invoice.billTo?.clientName || ""}
              </p>

              {invoice.billTo?.address && (
                <p className="text-slate-600 whitespace-pre-line">
                  {invoice.billTo.address}
                </p>
              )}

              {invoice.billTo?.email && (
                <p className="text-slate-600">
                  {invoice.billTo.email}
                </p>
              )}

              {invoice.billTo?.phone && (
                <p className="text-slate-600">
                  {invoice.billTo.phone}
                </p>
              )}
            </div>
          </div>

          {/* Dates and Payment Terms */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-6 sm:gap-8 my-8">
            <div>
              <h3 className="text-sm font-semibold text-slate-500 uppercase tracking-wider mb-3">
                Invoice Date
              </h3>

              <p className="font-medium text-slate-800">
                {formatDate(invoice.invoiceDate)}
              </p>
            </div>

            <div>
              <h3 className="text-sm font-semibold text-slate-500 uppercase tracking-wider mb-3">
                Due Date
              </h3>

              <p className="font-medium text-slate-800">
                {formatDate(invoice.dueDate)}
              </p>
            </div>

            <div>
              <h3 className="text-sm font-semibold text-slate-500 uppercase tracking-wider mb-3">
                Payment Terms
              </h3>

              <p className="font-medium text-slate-800">
                {invoice.paymentTerms || "—"}
              </p>
            </div>
          </div>

          {/* Invoice Items */}
          <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[520px] divide-y divide-slate-200">
                <thead className="bg-slate-50">
                  <tr>
                    <th className="px-4 sm:px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">
                      Item
                    </th>

                    <th className="px-4 sm:px-6 py-3 text-center text-xs font-medium text-slate-500 uppercase tracking-wider">
                      Qty
                    </th>

                    <th className="px-4 sm:px-6 py-3 text-right text-xs font-medium text-slate-500 uppercase tracking-wider">
                      Price
                    </th>

                    <th className="px-4 sm:px-6 py-3 text-right text-xs font-medium text-slate-500 uppercase tracking-wider">
                      Tax
                    </th>

                    <th className="px-4 sm:px-6 py-3 text-right text-xs font-medium text-slate-500 uppercase tracking-wider">
                      Total
                    </th>
                  </tr>
                </thead>

                <tbody className="bg-white divide-y divide-slate-200">
                  {financialSummary.items.map((item, index) => (
                    <tr key={item._id || index}>
                      <td className="px-4 sm:px-6 py-4 text-sm font-medium text-slate-900">
                        {item.name}
                      </td>

                      <td className="px-4 sm:px-6 py-4 text-center text-sm text-slate-600">
                        {item.quantity}
                      </td>

                      <td className="px-4 sm:px-6 py-4 text-right text-sm text-slate-600">
                        {formatCurrency(item.unitPrice)}
                      </td>

                      <td className="px-4 sm:px-6 py-4 text-right text-sm text-slate-600">
                        {item.taxPercent}%
                      </td>

                      <td className="px-4 sm:px-6 py-4 text-right text-sm font-medium text-slate-900">
                        {formatCurrency(item.calculatedTotal)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Financial Summary */}
          <div className="flex justify-end mt-8">
            <div className="w-full max-w-sm space-y-3">
              <div className="flex justify-between text-sm text-slate-600">
                <span>Subtotal</span>
                <span>
                  {formatCurrency(financialSummary.subtotal)}
                </span>
              </div>

              <div className="flex justify-between text-sm text-slate-600">
                <span>Tax</span>
                <span>
                  {formatCurrency(financialSummary.taxTotal)}
                </span>
              </div>

              <div className="flex justify-between font-semibold text-lg text-slate-900 border-t border-slate-200 pt-3 mt-3">
                <span>Total</span>
                <span>
                  {formatCurrency(financialSummary.total)}
                </span>
              </div>
            </div>
          </div>

          {/* Notes */}
          {invoice.notes && (
            <div className="mt-8 pt-8 border-t border-slate-200">
              <h3 className="text-sm font-semibold text-slate-500 uppercase tracking-wider mb-3">
                Notes & Terms
              </h3>

              <p className="text-sm text-slate-600 whitespace-pre-line">
                {invoice.notes}
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Print Styles */}
      <style>
        {`
          @page {
            margin: 12mm;
          }

          @media print {
            body * {
              visibility: hidden;
            }

            #invoice-content-wrapper,
            #invoice-content-wrapper * {
              visibility: visible;
            }

            #invoice-content-wrapper {
              position: absolute;
              left: 0;
              top: 0;
              right: 0;
              width: 100%;
            }

            #invoice-content-wrapper table {
              min-width: 0 !important;
            }

            #invoice-preview {
              box-shadow: none;
              border: none;
              border-radius: 0;
              padding: 0;
            }
          }
        `}
      </style>
    </>
  );
};

export default InvoiceDetail;
