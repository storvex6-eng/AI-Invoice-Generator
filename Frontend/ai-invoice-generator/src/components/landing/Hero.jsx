import { Link } from "react-router-dom";
import { ArrowRight, CheckCircle2, Sparkles } from "lucide-react";
import dashboardScreenshot from "../../assets/dashboard-screenshot.png";
import { useAuth } from "../../context/AuthContext";

const HIGHLIGHTS = ["No credit card needed", "AI fills the form for you", "Print or save as PDF"];

const Hero = () => {
  const { isAuthenticated } = useAuth();

  return (
    <section className="relative overflow-hidden bg-gradient-to-b from-brand-50 via-white to-white">
      {/* Soft dotted backdrop */}
      <div
        className="absolute inset-0 opacity-60 [background-image:radial-gradient(#c8f5ea_1px,transparent_1px)] [background-size:22px_22px] [mask-image:linear-gradient(to_bottom,black,transparent_70%)]"
        aria-hidden="true"
      />

      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-28 pb-16 sm:pt-36 sm:pb-24 lg:pt-40">
        <div className="text-center max-w-4xl mx-auto">
          <span className="inline-flex items-center gap-2 rounded-full border border-brand-200 bg-white px-3 py-1 text-xs sm:text-sm font-medium text-brand-800 mb-6">
            <Sparkles className="w-4 h-4 text-accent-500" />
            Invoices from plain text, in seconds
          </span>

          <h1 className="text-[2rem] leading-[1.15] sm:text-5xl lg:text-6xl font-extrabold text-slate-900 tracking-tight mb-6">
            AI-Powered Invoicing,{" "}
            <span className="text-brand-700">Made Effortless</span>
          </h1>

          <p className="text-base sm:text-xl text-slate-600 mb-8 leading-relaxed max-w-2xl mx-auto">
            Let our AI create invoices from simple text, generate payment reminders, and
            give you smart insights to manage your finances better.
          </p>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-3 sm:gap-4 max-w-sm sm:max-w-none mx-auto">
            <Link
              to={isAuthenticated ? "/dashboard" : "/signup"}
              className="inline-flex items-center justify-center gap-2 bg-brand-700 hover:bg-brand-800 text-white px-7 py-3.5 rounded-xl font-semibold text-base sm:text-lg transition-colors duration-200 shadow-lg shadow-brand-700/20"
            >
              {isAuthenticated ? "Go to Dashboard" : "Get Started for Free"}
              <ArrowRight className="w-5 h-5" />
            </Link>

            <a
              href="#features"
              className="inline-flex items-center justify-center border border-slate-300 bg-white text-slate-800 px-7 py-3.5 rounded-xl font-semibold text-base sm:text-lg hover:border-brand-300 hover:text-brand-800 transition-colors duration-200"
            >
              Learn More
            </a>
          </div>

          <ul className="mt-8 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-sm text-slate-600">
            {HIGHLIGHTS.map((item) => (
              <li key={item} className="flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-brand-600" />
                {item}
              </li>
            ))}
          </ul>
        </div>

        {/* Dashboard screenshot in a browser frame */}
        <div className="mt-12 sm:mt-16 relative max-w-6xl mx-auto">
          <div
            className="absolute -inset-x-6 -bottom-6 top-10 rounded-[2rem] bg-brand-100/60 blur-2xl"
            aria-hidden="true"
          />
          <div className="relative rounded-xl sm:rounded-2xl border border-slate-200 bg-white shadow-2xl shadow-slate-300/50 overflow-hidden">
            <div className="flex items-center gap-2 px-3 sm:px-4 h-8 sm:h-10 border-b border-slate-200 bg-slate-50">
              <span className="w-2.5 h-2.5 sm:w-3 sm:h-3 rounded-full bg-red-400" />
              <span className="w-2.5 h-2.5 sm:w-3 sm:h-3 rounded-full bg-amber-400" />
              <span className="w-2.5 h-2.5 sm:w-3 sm:h-3 rounded-full bg-emerald-400" />
              <span className="ml-3 hidden sm:block flex-1 max-w-xs h-5 rounded-md bg-white border border-slate-200 text-[11px] leading-5 text-slate-400 px-2 truncate">
                ai-invoice-generator.app/dashboard
              </span>
            </div>
            <img
              src={dashboardScreenshot}
              alt="AI Invoice Generator dashboard showing invoice totals, AI insights and recent invoices"
              className="block w-full h-auto"
              loading="eager"
            />
          </div>
        </div>
      </div>
    </section>
  );
};

export default Hero;
