import { Link } from "react-router-dom";
import { FileText } from "lucide-react";

// Shared brand mark used in the header, sidebar, footer and auth pages.
const Logo = ({ to = "/", light = false, compact = false, className = "" }) => {
  return (
    <Link
      to={to}
      className={`flex items-center gap-2.5 min-w-0 ${className}`}
      aria-label="AI Invoice Generator home"
    >
      <span className="relative w-9 h-9 shrink-0 rounded-xl bg-brand-700 flex items-center justify-center">
        <FileText className="w-5 h-5 text-white" />
        <span className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-accent-400 ring-2 ring-white" />
      </span>
      {!compact && (
        <span
          className={`font-bold text-lg leading-tight truncate ${
            light ? "text-white" : "text-slate-900"
          }`}
        >
          AI Invoice Generator
        </span>
      )}
    </Link>
  );
};

export default Logo;
