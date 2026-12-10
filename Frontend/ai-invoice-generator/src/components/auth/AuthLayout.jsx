import { CheckCircle2 } from "lucide-react";
import Logo from "../ui/Logo";

const POINTS = [
  "Turn emails and notes into invoices with AI",
  "Track paid and unpaid invoices at a glance",
  "Send polite payment reminders in one click",
];

// Split layout for login / sign-up: brand panel on large screens,
// a single centred form on phones and tablets.
const AuthLayout = ({ title, subtitle, children, footer }) => {
  return (
    <div className="min-h-screen grid lg:grid-cols-2 bg-white">
      <aside className="hidden lg:flex flex-col justify-between bg-brand-950 text-white p-12 relative overflow-hidden">
        <div
          className="absolute -right-24 -top-24 w-96 h-96 rounded-full bg-brand-700/40 blur-3xl"
          aria-hidden="true"
        />
        <Logo light className="relative" />
        <div className="relative max-w-md">
          <h2 className="text-4xl font-extrabold leading-tight mb-6">
            Get paid faster with less paperwork.
          </h2>
          <ul className="space-y-4">
            {POINTS.map((point) => (
              <li key={point} className="flex items-start gap-3 text-brand-100">
                <CheckCircle2 className="w-5 h-5 mt-0.5 text-accent-400 shrink-0" />
                {point}
              </li>
            ))}
          </ul>
        </div>
        <p className="relative text-sm text-brand-200/70">
          &copy; {new Date().getFullYear()} AI Invoice Generator
        </p>
      </aside>

      <main className="flex items-center justify-center px-4 py-10 sm:px-6">
        <div className="w-full max-w-sm">
          <div className="text-center mb-8">
            <div className="flex justify-center mb-6 lg:hidden">
              <Logo />
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 mb-2">{title}</h1>
            <p className="text-slate-600 text-sm">{subtitle}</p>
          </div>
          {children}
          {footer && (
            <div className="mt-6 pt-4 border-t border-slate-200 text-center">{footer}</div>
          )}
        </div>
      </main>
    </div>
  );
};

export default AuthLayout;
