import { useEffect, useState } from "react";
import { LogOut, Menu, X } from "lucide-react";
import { useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import ProfileDropdown from "./ProfileDropdown";
import Logo from "../ui/Logo";
import InvoiceChat from "../chat/InvoiceChat";
import { NAVIGATION_MENU } from "../../utils/data";

// Work out which menu item matches the current URL.
const getActiveId = (pathname) => {
  const path = pathname.replace(/^\/+|\/+$/g, "");
  if (path === "invoices/new") return "invoices/new";
  if (path.startsWith("invoices")) return "invoices";
  return path.split("/")[0] || "dashboard";
};

const NavigationItem = ({ item, isActive, onClick }) => {
  const Icon = item.icon;

  return (
    <button
      type="button"
      onClick={() => onClick(item.id)}
      aria-current={isActive ? "page" : undefined}
      className={`w-full flex items-center gap-3 px-3 py-2.5 text-sm font-medium rounded-lg transition-colors duration-200 ${
        isActive
          ? "bg-brand-50 text-brand-800"
          : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
      }`}
    >
      <Icon
        className={`h-5 w-5 shrink-0 ${isActive ? "text-brand-700" : "text-slate-400"}`}
      />
      <span className="truncate">{item.name}</span>
    </button>
  );
};

const DashboardLayout = ({ children }) => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const activeId = getActiveId(pathname);

  // Close the mobile drawer whenever the route changes.
  useEffect(() => {
    setSidebarOpen(false);
  }, [pathname]);

  // Lock page scroll while the mobile drawer is open.
  useEffect(() => {
    document.body.style.overflow = sidebarOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [sidebarOpen]);

  const firstName = (user?.name || "").split(" ")[0];

  return (
    <div className="min-h-screen bg-[#f6f8f7]">
      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-64 bg-white border-r border-slate-200 flex flex-col transition-transform duration-300 lg:translate-x-0 ${
          sidebarOpen ? "translate-x-0 shadow-xl" : "-translate-x-full"
        }`}
      >
        <div className="flex items-center justify-between h-16 border-b border-slate-200 px-4">
          <Logo to="/dashboard" className="[&>span:last-child]:text-base" />
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden p-2 rounded-lg hover:bg-slate-100"
            aria-label="Close menu"
          >
            <X className="h-5 w-5 text-slate-500" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto p-4 space-y-1">
          {NAVIGATION_MENU.map((item) => (
            <NavigationItem
              key={item.id}
              item={item}
              isActive={activeId === item.id}
              onClick={(id) => navigate(`/${id}`)}
            />
          ))}
        </nav>

        <div className="p-4 border-t border-slate-100">
          <button
            type="button"
            className="w-full flex items-center gap-3 px-3 py-2.5 text-sm font-medium rounded-lg text-slate-600 hover:bg-red-50 hover:text-red-600 transition-colors duration-200"
            onClick={logout}
          >
            <LogOut className="h-5 w-5 shrink-0" />
            <span>Logout</span>
          </button>
        </div>
      </aside>

      {/* Mobile overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-slate-900/40 z-40 backdrop-blur-sm lg:hidden"
          onClick={() => setSidebarOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Main column */}
      <div className="lg:pl-64 flex flex-col min-h-screen min-w-0">
        <header className="bg-white/85 backdrop-blur-sm border-b border-slate-200 h-16 flex items-center justify-between gap-3 px-4 sm:px-6 sticky top-0 z-30">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 -ml-2 rounded-lg hover:bg-slate-100 transition-colors duration-200"
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5 text-slate-600" />
            </button>
            <div className="min-w-0">
              <h1 className="text-sm sm:text-base font-semibold text-slate-900 truncate">
                Welcome back{firstName ? `, ${firstName}` : ""}!
              </h1>
              <p className="text-sm text-slate-500 hidden sm:block truncate">
                Here's your invoice overview.
              </p>
            </div>
          </div>

          <ProfileDropdown
            avatar={user?.avatar || ""}
            companyName={user?.name || ""}
            email={user?.email || ""}
            onLogout={logout}
          />
        </header>

        <main className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8">
          <div className="max-w-7xl mx-auto w-full">{children}</div>
        </main>
      </div>

      <InvoiceChat />
    </div>
  );
};

export default DashboardLayout;
