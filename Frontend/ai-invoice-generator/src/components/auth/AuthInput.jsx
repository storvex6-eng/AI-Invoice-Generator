import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";

// Input with a leading icon, inline error and optional show/hide toggle.
const AuthInput = ({ icon: Icon, label, name, type = "text", error, ...props }) => {
  const [show, setShow] = useState(false);
  const isPassword = type === "password";

  return (
    <div>
      <label htmlFor={name} className="block text-sm font-medium text-slate-700 mb-2">
        {label}
      </label>
      <div className="relative">
        {Icon && (
          <Icon className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 w-5 h-5 pointer-events-none" />
        )}
        <input
          id={name}
          name={name}
          type={isPassword && show ? "text" : type}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${name}-error` : undefined}
          className={`w-full ${Icon ? "pl-12" : "pl-4"} ${isPassword ? "pr-12" : "pr-4"} py-3 border rounded-lg outline-none transition-all focus:ring-2 focus:border-transparent ${
            error
              ? "border-red-300 focus:ring-red-500"
              : "border-slate-300 focus:ring-brand-500"
          }`}
          {...props}
        />
        {isPassword && (
          <button
            type="button"
            onClick={() => setShow((s) => !s)}
            aria-label={show ? "Hide password" : "Show password"}
            className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition-colors"
          >
            {show ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
          </button>
        )}
      </div>
      {error && (
        <p id={`${name}-error`} className="mt-1 text-sm text-red-600">
          {error}
        </p>
      )}
    </div>
  );
};

export default AuthInput;
