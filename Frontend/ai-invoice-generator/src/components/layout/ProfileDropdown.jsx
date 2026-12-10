import { useEffect, useRef, useState } from "react";
import { ChevronDown, LayoutDashboard, LogOut, User } from "lucide-react";
import { useNavigate } from "react-router-dom";

// Self-contained dropdown: manages its own open state and closes on
// outside click or Escape.
const ProfileDropdown = ({ avatar, companyName = "", email = "", onLogout, showDashboardLink = false }) => {
  const [isOpen, setIsOpen] = useState(false);
  const ref = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    if (!isOpen) return;

    const handleClick = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setIsOpen(false);
    };
    const handleKey = (e) => {
      if (e.key === "Escape") setIsOpen(false);
    };

    document.addEventListener("mousedown", handleClick);
    document.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("mousedown", handleClick);
      document.removeEventListener("keydown", handleKey);
    };
  }, [isOpen]);

  const go = (path) => {
    setIsOpen(false);
    navigate(path);
  };

  const initial = (companyName || email || "?").charAt(0).toUpperCase();

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setIsOpen((open) => !open)}
        className="flex items-center gap-3 p-1.5 sm:p-2 rounded-xl hover:bg-slate-100 transition-colors duration-200"
        aria-haspopup="menu"
        aria-expanded={isOpen}
      >
        {avatar ? (
          <img src={avatar} alt="" className="h-9 w-9 object-cover rounded-xl" />
        ) : (
          <div className="h-9 w-9 bg-brand-700 rounded-xl flex items-center justify-center">
            <span className="text-white font-semibold text-sm">{initial}</span>
          </div>
        )}
        <div className="hidden md:block text-left max-w-[180px]">
          <p className="text-sm font-medium text-slate-900 truncate">{companyName}</p>
          <p className="text-xs text-slate-500 truncate">{email}</p>
        </div>
        <ChevronDown
          className={`h-4 w-4 text-slate-400 transition-transform ${isOpen ? "rotate-180" : ""}`}
        />
      </button>

      {isOpen && (
        <div
          role="menu"
          className="absolute right-0 mt-2 w-60 bg-white rounded-xl shadow-lg border border-slate-100 py-2 z-50"
        >
          <div className="px-4 py-3 border-b border-slate-100">
            <p className="text-sm font-medium text-slate-900 truncate">{companyName}</p>
            <p className="text-xs text-slate-500 truncate">{email}</p>
          </div>

          {showDashboardLink && (
            <button
              type="button"
              role="menuitem"
              onClick={() => go("/dashboard")}
              className="w-full flex items-center gap-2 px-4 py-2 text-sm text-slate-700 hover:bg-slate-50 transition-colors"
            >
              <LayoutDashboard className="w-4 h-4 text-slate-400" />
              Dashboard
            </button>
          )}

          <button
            type="button"
            role="menuitem"
            onClick={() => go("/profile")}
            className="w-full flex items-center gap-2 px-4 py-2 text-sm text-slate-700 hover:bg-slate-50 transition-colors"
          >
            <User className="w-4 h-4 text-slate-400" />
            View Profile
          </button>

          <div className="border-t border-slate-100 mt-2 pt-2">
            <button
              type="button"
              role="menuitem"
              onClick={onLogout}
              className="w-full flex items-center gap-2 px-4 py-2 text-sm text-red-600 hover:bg-red-50 transition-colors"
            >
              <LogOut className="w-4 h-4" />
              Sign out
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default ProfileDropdown;
