import { useCallback, useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import {
  AlertCircle,
  Edit,
  FileText,
  Loader2,
  Mail,
  Plus,
  Search,
  Sparkles,
  Trash2,
} from "lucide-react";
import { API_PATHS } from "../../utils/apiPaths";
import axiosInstance from "../../utils/axiosInstance";
import { formatCurrency, formatDate, getErrorMessage } from "../../utils/helper";
import Button from "../../components/ui/Button";
import CreateWithAIModal from "../../components/invoices/CreateWithAIModal";
import ReminderModal from "../../components/invoices/ReminderModal";
import StatusBadge from "../../components/invoices/StatusBadge";

const AllInvoices = () => {
  const navigate = useNavigate();
  const location = useLocation();

  const [invoices, setInvoices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [statusChangeLoading, setStatusChangeLoading] = useState(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  // The dashboard's "Create with AI" button opens this modal on arrival.
  const [isAIModalOpen, setIsAIModalOpen] = useState(Boolean(location.state?.openAI));
  const [reminderInvoiceId, setReminderInvoiceId] = useState(null);

  const fetchInvoices = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const response = await axiosInstance.get(API_PATHS.INVOICE.GET_ALL_INVOICES);
      const invoiceData = Array.isArray(response.data) ? response.data : [];

      setInvoices(
        [...invoiceData].sort(
          (a, b) => new Date(b.invoiceDate || 0) - new Date(a.invoiceDate || 0)
        )
      );
    } catch (err) {
      console.error("Fetch invoices error:", err);
      setError(getErrorMessage(err, "Failed to fetch invoices."));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchInvoices();
  }, [fetchInvoices]);

  // Clear the one-off "openAI" flag so a refresh doesn't reopen the modal.
  useEffect(() => {
    if (location.state?.openAI) {
      navigate(location.pathname, { replace: true, state: null });
    }
  }, [location.state, location.pathname, navigate]);

  const handleDelete = async (id) => {
    if (!window.confirm("Are you sure you want to delete this invoice?")) return;

    try {
      await axiosInstance.delete(API_PATHS.INVOICE.DELETE_INVOICE(id));
      setInvoices((prev) => prev.filter((invoice) => invoice._id !== id));
      toast.success("Invoice deleted successfully.");
    } catch (err) {
      console.error("Delete invoice error:", err);
      toast.error(getErrorMessage(err, "Failed to delete invoice."));
    }
  };

  const handleStatusChange = async (invoice) => {
    setStatusChangeLoading(invoice._id);

    try {
      const newStatus = invoice.status === "Paid" ? "UnPaid" : "Paid";
      const response = await axiosInstance.put(API_PATHS.INVOICE.UPDATE_INVOICE(invoice._id), {
        status: newStatus,
      });

      const savedInvoice = response.data;
      if (!savedInvoice?._id) {
        throw new Error("The server did not return the updated invoice.");
      }

      setInvoices((prev) => prev.map((inv) => (inv._id === invoice._id ? savedInvoice : inv)));
      toast.success(`Invoice marked as ${newStatus === "Paid" ? "Paid" : "Unpaid"}.`);
    } catch (err) {
      console.error("Update invoice status error:", err);
      toast.error(getErrorMessage(err, "Failed to update invoice status."));
    } finally {
      setStatusChangeLoading(null);
    }
  };

  const filteredInvoices = useMemo(() => {
    const search = searchTerm.toLowerCase().trim();
    return invoices.filter((invoice) => {
      if (statusFilter !== "All" && invoice.status !== statusFilter) return false;
      const invoiceNumber = String(invoice.invoiceNumber ?? "").toLowerCase();
      const clientName = String(invoice.billTo?.clientName ?? "").toLowerCase();
      return invoiceNumber.includes(search) || clientName.includes(search);
    });
  }, [invoices, searchTerm, statusFilter]);

  const openInvoice = (id) => navigate(`/invoices/${id}`);

  // Action buttons shared by the mobile cards and desktop table.
  const renderActions = (invoice) => (
    <div className="flex items-center justify-end gap-1">
      <Button
        size="small"
        variant="secondary"
        onClick={() => handleStatusChange(invoice)}
        isLoading={statusChangeLoading === invoice._id}
      >
        {invoice.status === "Paid" ? "Mark Unpaid" : "Mark Paid"}
      </Button>
      <Button size="small" variant="ghost" onClick={() => openInvoice(invoice._id)} title="View / edit" aria-label="View or edit invoice">
        <Edit className="w-4 h-4" />
      </Button>
      {invoice.status !== "Paid" && (
        <Button
          size="small"
          variant="ghost"
          onClick={() => setReminderInvoiceId(invoice._id)}
          title="Generate reminder"
          aria-label="Generate reminder"
        >
          <Mail className="w-4 h-4 text-brand-600" />
        </Button>
      )}
      <Button size="small" variant="ghost" onClick={() => handleDelete(invoice._id)} title="Delete" aria-label="Delete invoice">
        <Trash2 className="w-4 h-4 text-red-500" />
      </Button>
    </div>
  );

  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-[300px]">
        <Loader2 className="w-8 h-8 animate-spin text-brand-600" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <CreateWithAIModal isOpen={isAIModalOpen} onClose={() => setIsAIModalOpen(false)} />

      <ReminderModal
        isOpen={Boolean(reminderInvoiceId)}
        onClose={() => setReminderInvoiceId(null)}
        invoiceId={reminderInvoiceId}
      />

      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-semibold text-slate-900">All Invoices</h1>
          <p className="text-sm mt-1 text-slate-600">Manage all your invoices in one place.</p>
        </div>

        <div className="grid grid-cols-2 sm:flex gap-2 w-full sm:w-auto">
          <Button variant="secondary" onClick={() => setIsAIModalOpen(true)} icon={Sparkles}>
            Create with AI
          </Button>
          <Button onClick={() => navigate("/invoices/new")} icon={Plus}>
            Create Invoice
          </Button>
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-lg bg-red-50 border border-red-200" role="alert">
          <div className="flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-red-600 mt-0.5 shrink-0" />
            <div className="flex-1">
              <h3 className="text-sm font-medium text-red-800 mb-1">Error</h3>
              <p className="text-sm text-red-700">{error}</p>
            </div>
            <button type="button" onClick={fetchInvoices} className="text-sm text-red-700 underline">
              Retry
            </button>
          </div>
        </div>
      )}

      <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">
        {/* Search & filter */}
        <div className="p-4 sm:p-6 border-b border-slate-200">
          <div className="flex flex-col sm:flex-row gap-3 sm:gap-4">
            <div className="relative flex-grow">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <Search className="w-5 h-5 text-slate-400" />
              </div>
              <input
                type="search"
                placeholder="Search by invoice # or client..."
                aria-label="Search invoices"
                className="w-full h-10 pl-10 pr-4 py-2 border border-slate-200 rounded-lg bg-white text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-brand-500"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
            <select
              aria-label="Filter by status"
              className="w-full sm:w-auto h-10 px-3 py-2 border border-slate-200 rounded-lg bg-white text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-brand-500"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="All">All Statuses</option>
              <option value="Paid">Paid</option>
              <option value="UnPaid">Unpaid</option>
            </select>
          </div>
        </div>

        {filteredInvoices.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 px-4 text-center">
            <div className="w-16 h-16 bg-brand-50 rounded-full flex items-center justify-center mb-4">
              <FileText className="w-8 h-8 text-brand-600" />
            </div>
            <h3 className="text-lg font-medium text-slate-900 mb-2">No invoices found</h3>
            <p className="text-slate-500 mb-6 max-w-md">
              {invoices.length === 0
                ? "You haven't created any invoices yet."
                : "Your search or filter criteria did not match any invoices."}
            </p>
            {invoices.length === 0 && (
              <Button onClick={() => navigate("/invoices/new")} icon={Plus}>
                Create First Invoice
              </Button>
            )}
          </div>
        ) : (
          <>
            {/* Mobile & tablet: cards */}
            <ul className="lg:hidden divide-y divide-slate-200">
              {filteredInvoices.map((invoice) => (
                <li key={invoice._id} className="p-4 space-y-3">
                  <button
                    type="button"
                    onClick={() => openInvoice(invoice._id)}
                    className="w-full text-left flex items-start justify-between gap-4"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-900 truncate">
                        {invoice.billTo?.clientName || "Unnamed client"}
                      </p>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {invoice.invoiceNumber || "N/A"} · Due {formatDate(invoice.dueDate)}
                      </p>
                    </div>
                    <div className="text-right shrink-0 space-y-1">
                      <p className="text-sm font-semibold text-slate-900">
                        {formatCurrency(invoice.total)}
                      </p>
                      <StatusBadge status={invoice.status} />
                    </div>
                  </button>
                  {renderActions(invoice)}
                </li>
              ))}
            </ul>

            {/* Desktop: table */}
            <div className="hidden lg:block overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200">
                <thead className="bg-slate-50">
                  <tr>
                    {["Invoice #", "Client", "Amount", "Due Date", "Status"].map((h) => (
                      <th key={h} className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">
                        {h}
                      </th>
                    ))}
                    <th className="px-6 py-3 text-right text-xs font-medium text-slate-500 uppercase tracking-wider">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-slate-200">
                  {filteredInvoices.map((invoice) => (
                    <tr key={invoice._id} className="hover:bg-slate-50">
                      <td onClick={() => openInvoice(invoice._id)} className="px-6 py-4 whitespace-nowrap text-sm font-medium text-slate-900 cursor-pointer">
                        {invoice.invoiceNumber || "N/A"}
                      </td>
                      <td onClick={() => openInvoice(invoice._id)} className="px-6 py-4 whitespace-nowrap text-sm text-slate-600 cursor-pointer">
                        {invoice.billTo?.clientName || "N/A"}
                      </td>
                      <td onClick={() => openInvoice(invoice._id)} className="px-6 py-4 whitespace-nowrap text-sm font-medium text-slate-800 cursor-pointer">
                        {formatCurrency(invoice.total)}
                      </td>
                      <td onClick={() => openInvoice(invoice._id)} className="px-6 py-4 whitespace-nowrap text-sm text-slate-600 cursor-pointer">
                        {formatDate(invoice.dueDate)}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm">
                        <StatusBadge status={invoice.status} />
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                        {renderActions(invoice)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default AllInvoices;
