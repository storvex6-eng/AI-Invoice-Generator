import { Loader2 } from "lucide-react";

const baseClasses =
  "inline-flex items-center justify-center gap-2 font-medium rounded-lg whitespace-nowrap transition-colors duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed";

const variantClasses = {
  primary: "bg-brand-700 hover:bg-brand-800 text-white shadow-sm",
  secondary:
    "bg-white hover:bg-slate-50 text-slate-700 border border-slate-200",
  ghost: "bg-transparent hover:bg-slate-100 text-slate-700",
  danger: "bg-red-600 hover:bg-red-700 text-white",
};

const sizeClasses = {
  small: "px-3 h-8 text-sm",
  medium: "px-4 h-10 text-sm",
  large: "px-6 h-12 text-base",
};

const Button = ({
  variant = "primary",
  size = "medium",
  isLoading = false,
  disabled = false,
  type = "button",
  className = "",
  children,
  icon: Icon,
  ...props
}) => {
  return (
    <button
      type={type}
      disabled={isLoading || disabled}
      className={`${baseClasses} ${variantClasses[variant] ?? variantClasses.primary} ${
        sizeClasses[size] ?? sizeClasses.medium
      } ${className}`}
      {...props}
    >
      {isLoading ? (
        <Loader2 className="w-4 h-4 animate-spin" />
      ) : (
        Icon && <Icon className="w-4 h-4 shrink-0" />
      )}
      {children}
    </button>
  );
};

export default Button;
