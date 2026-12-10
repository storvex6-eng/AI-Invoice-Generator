import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { AlertCircle, CheckCircle2, Clock, FileText, Loader2, Plus, Sparkles } from "lucide-react";
import axiosInstance from "../../utils/axiosInstance";
import { API_PATHS } from "../../utils/apiPaths";
import { formatCurrency, formatDate, getErrorMessage } from "../../utils/helper";
import Button from "../../components/ui/Button";
import AIInsightsCard from "../../components/AIInsightsCard";
import StatusBadge from "../../components/invoices/StatusBadge";

const Dashboard = () => {
  const [stats, setStats] = useState({ totalInvoices: 0, totalPaid: 0, totalUnpaid: 0 });
  const [recentInvoices, setRecentInvoices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const navigate = useNavigate();

  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        const response = await axiosInstance.get(API_PATHS.INVOICE.GET_ALL_INVOICES);
        const invoices = Array.isArray(response.data) ? response.data : [];

        const sum = (list) => list.reduce((acc, inv) => acc + (Number(inv.total) || 0), 0);
        const paid = invoices.filter((inv) => inv.status === "Paid");
        const unpaid = invoices.filter((inv) => inv.status !== "Paid");

        setStats({
          totalInvoices: invoices.length,
          totalPaid: sum(paid),
          totalUnpaid: sum(unpaid),
        });

        setRecentInvoices(
          [...invoices]
            .sort((a, b) => new Date(b.invoiceDate || 0) - new Date(a.invoiceDate || 0))
            .slice(0, 5)
        );
      } catch (err) {
        console.error("Failed to fetch dashboard data", err);
        setError(getErrorMessage(err, "Failed to load dashboard data."));
      } finally {
        setLoading(false);
      }
    };
    fetchDashboardData();
  }, []);

  const statsData = [
    {
      icon: FileText,
      label: "Total Invoices",
      value: stats.totalInvoices,
      iconClass: "bg-brand-50 text-brand-700",
    },
    {
      icon: CheckCircle2,
      label: "Total Paid",
      value: formatCurrency(stats.totalPaid),
      iconClass: "bg-emerald-50 text-emerald-600",
    },
    {
      icon: Clock,
      label: "Total Unpaid",
      value: formatCurrency(stats.totalUnpaid),
      iconClass: "bg-accent-100 text-accent-600",
    },
  ];

  if (loading) {
    return (
      <div className="flex justify-center items-center h-96">
        <Loader2 className="w-8 h-8 animate-spin text-brand-600" />
      </div>
    );
  }

  const openInvoice = (id) => navigate(`/invoices/${id}`);

  return (
    <div className="space-y-6 sm:space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-semibold text-slate-900">Dashboard</h2>
          <p className="text-sm text-slate-600 mt-1">
            A quick overview of your business finances.
          </p>
        </div>
        <div className="grid grid-cols-2 sm:flex gap-2">
          <Button variant="secondary" icon={Sparkles} onClick={() => navigate("/invoices", { state: { openAI: true } })}>
            Create with AI
          </Button>
          <Button icon={Plus} onClick={() => navigate("/invoices/new")}>
            New Invoice
          </Button>
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-lg bg-red-50 border border-red-200 flex items-start gap-3" role="alert">
          <AlertCircle className="w-5 h-5 text-red-600 mt-0.5 shrink-0" />
          <p className="text-sm text-red-700">{error}</p>
        </div>
      )}

      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
        {statsData.map((stat) => (
          <div
            key={stat.label}
            className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm sm:last:col-span-2 lg:last:col-span-1"
          >
            <div className="flex items-center gap-4">
              <div className={`shrink-0 w-12 h-12 rounded-lg flex items-center justify-center ${stat.iconClass}`}>
                <stat.icon className="w-6 h-6" />
              </div>
              <div className="min-w-0">
                <div className="text-sm font-medium text-slate-500 truncate">{stat.label}</div>
                <div className="text-2xl font-bold text-slate-900 truncate">{stat.value}</div>
              </div>
            </div>
          </div>
        ))}
      </div>

      <AIInsightsCard />

      {/* Recent Invoices */}
      <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">
        <div className="px-4 sm:px-6 py-4 border-b border-slate-200 flex justify-between items-center gap-4">
          <h3 className="text-lg font-semibold text-slate-900">Recent Invoices</h3>
          <button
            type="button"
            className="text-sm font-medium text-brand-700 hover:text-brand-800 hover:underline"
            onClick={() => navigate("/invoices")}
          >
            View All
          </button>
        </div>

        {recentInvoices.length > 0 ? (
          <>
            {/* Mobile: cards */}
            <ul className="md:hidden divide-y divide-slate-200">
              {recentInvoices.map((invoice) => (
                <li key={invoice._id}>
                  <button
                    type="button"
                    onClick={() => openInvoice(invoice._id)}
                    className="w-full text-left px-4 py-4 hover:bg-slate-50 flex items-center justify-between gap-4"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-slate-900 truncate">
                        {invoice.billTo?.clientName || "Unnamed client"}
                      </p>
                      <p className="text-xs text-slate-500 mt-0.5">
                        #{invoice.invoiceNumber} · Due {formatDate(invoice.dueDate)}
                      </p>
                    </div>
                    <div className="text-right shrink-0 space-y-1">
                      <p className="text-sm font-semibold text-slate-900">
                        {formatCurrency(invoice.total)}
                      </p>
                      <StatusBadge status={invoice.status} />
                    </div>
                  </button>
                </li>
              ))}
            </ul>

            {/* Tablet & desktop: table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full divide-y divide-slate-200">
                <thead className="bg-slate-50">
                  <tr>
                    {["Client", "Amount", "Status", "Due Date"].map((h) => (
                      <th
                        key={h}
                        className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider"
                      >
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-slate-200">
                  {recentInvoices.map((invoice) => (
                    <tr
                      key={invoice._id}
                      className="hover:bg-slate-50 cursor-pointer"
                      onClick={() => openInvoice(invoice._id)}
                    >
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm font-medium text-slate-900">
                          {invoice.billTo?.clientName || "Unnamed client"}
                        </div>
                        <div className="text-xs text-slate-500">#{invoice.invoiceNumber}</div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-slate-800">
                        {formatCurrency(invoice.total)}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <StatusBadge status={invoice.status} />
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-500">
                        {formatDate(invoice.dueDate)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        ) : (
          <div className="flex flex-col items-center justify-center py-12 px-4 text-center">
            <div className="w-16 h-16 bg-brand-50 rounded-full flex items-center justify-center mb-4">
              <FileText className="w-8 h-8 text-brand-600" />
            </div>
            <h3 className="text-lg font-medium text-slate-900 mb-2">No invoices yet</h3>
            <p className="text-slate-500 mb-6 max-w-md">
              You haven't created any invoices yet. Get started by creating your first one.
            </p>
            <Button icon={Plus} onClick={() => navigate("/invoices/new")}>
              Create Invoice
            </Button>
          </div>
        )}
      </div>
    </div>
  );
};

export default Dashboard;
