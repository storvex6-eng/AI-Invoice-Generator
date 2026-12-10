// Invoices are stored as "Paid" or "UnPaid".
const StatusBadge = ({ status }) => {
  const isPaid = status === "Paid";
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium ${
        isPaid ? "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200" : "bg-accent-100 text-accent-600 ring-1 ring-accent-400/40"
      }`}
    >
      <span className={`w-1.5 h-1.5 rounded-full ${isPaid ? "bg-emerald-500" : "bg-accent-500"}`} />
      {isPaid ? "Paid" : "Unpaid"}
    </span>
  );
};

export default StatusBadge;
