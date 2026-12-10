import { useState } from "react";
import { ArrowRight, Loader2, Lock, Mail, User } from "lucide-react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { API_PATHS } from "../../utils/apiPaths";
import { useAuth } from "../../context/AuthContext";
import axiosInstance from "../../utils/axiosInstance";
import { getErrorMessage, validateEmail, validatePassword } from "../../utils/helper";
import AuthLayout from "../../components/auth/AuthLayout";
import AuthInput from "../../components/auth/AuthInput";

const validateName = (name) => {
  const trimmed = name.trim();
  if (!trimmed) return "Name is required";
  if (trimmed.length < 2) return "Name must be at least 2 characters";
  if (trimmed.length > 50) return "Name must be less than 50 characters";
  return "";
};

const validateConfirmPassword = (confirmPassword, password) => {
  if (!confirmPassword) return "Please confirm your password";
  if (confirmPassword !== password) return "Passwords do not match";
  return "";
};

const validateField = (name, data) => {
  switch (name) {
    case "name":
      return validateName(data.name);
    case "email":
      return validateEmail(data.email);
    case "password":
      return validatePassword(data.password);
    case "confirmPassword":
      return validateConfirmPassword(data.confirmPassword, data.password);
    default:
      return "";
  }
};

const FIELDS = ["name", "email", "password", "confirmPassword"];
const EMPTY = { name: "", email: "", password: "", confirmPassword: "" };

const SignUp = () => {
  const { login, isAuthenticated } = useAuth();
  const navigate = useNavigate();

  const [formData, setFormData] = useState(EMPTY);
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState(EMPTY);
  const [touched, setTouched] = useState({});

  if (isAuthenticated) {
    return <Navigate to="/dashboard" replace />;
  }

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    const next = { ...formData, [name]: value };
    setFormData(next);

    // Re-validate touched fields; password changes also affect the confirmation.
    setFieldErrors((prev) => {
      const updated = { ...prev };
      if (touched[name]) updated[name] = validateField(name, next);
      if (name === "password" && touched.confirmPassword) {
        updated.confirmPassword = validateField("confirmPassword", next);
      }
      return updated;
    });

    if (error) setError("");
  };

  const handleBlur = (e) => {
    const { name } = e.target;
    setTouched((prev) => ({ ...prev, [name]: true }));
    setFieldErrors((prev) => ({ ...prev, [name]: validateField(name, formData) }));
  };

  const isFormValid =
    FIELDS.every((field) => !validateField(field, formData)) && acceptedTerms;

  const handleSubmit = async (e) => {
    e.preventDefault();

    const errors = Object.fromEntries(
      FIELDS.map((field) => [field, validateField(field, formData)])
    );

    if (Object.values(errors).some(Boolean)) {
      setFieldErrors(errors);
      setTouched(Object.fromEntries(FIELDS.map((f) => [f, true])));
      return;
    }

    if (!acceptedTerms) {
      setError("Please accept the Terms of Service and Privacy Policy.");
      return;
    }

    setIsLoading(true);
    setError("");

    try {
      const response = await axiosInstance.post(API_PATHS.AUTH.REGISTER, {
        name: formData.name.trim(),
        email: formData.email.trim(),
        password: formData.password,
      });

      // Log the user in straight away after registering.
      login(response.data, response.data.token);
      navigate("/dashboard", { replace: true });
    } catch (err) {
      setError(getErrorMessage(err, "Registration failed. Please try again."));
    } finally {
      setIsLoading(false);
    }
  };

  const fieldError = (name) => (touched[name] ? fieldErrors[name] : "");

  return (
    <AuthLayout
      title="Create Account"
      subtitle="Join AI Invoice Generator today"
      footer={
        <p className="text-sm text-slate-600">
          Already have an account?{" "}
          <Link to="/login" className="text-brand-700 font-semibold hover:underline">
            Sign in
          </Link>
        </p>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        <AuthInput
          icon={User}
          label="Full Name"
          name="name"
          autoComplete="name"
          value={formData.name}
          onChange={handleInputChange}
          onBlur={handleBlur}
          placeholder="Enter your full name"
          error={fieldError("name")}
        />

        <AuthInput
          icon={Mail}
          label="Email"
          name="email"
          type="email"
          autoComplete="email"
          value={formData.email}
          onChange={handleInputChange}
          onBlur={handleBlur}
          placeholder="Enter your email"
          error={fieldError("email")}
        />

        <AuthInput
          icon={Lock}
          label="Password"
          name="password"
          type="password"
          autoComplete="new-password"
          value={formData.password}
          onChange={handleInputChange}
          onBlur={handleBlur}
          placeholder="Create a password"
          error={fieldError("password")}
        />

        <AuthInput
          icon={Lock}
          label="Confirm Password"
          name="confirmPassword"
          type="password"
          autoComplete="new-password"
          value={formData.confirmPassword}
          onChange={handleInputChange}
          onBlur={handleBlur}
          placeholder="Confirm your password"
          error={fieldError("confirmPassword")}
        />

        <label htmlFor="terms" className="flex items-start gap-2 pt-1 text-sm text-slate-600">
          <input
            type="checkbox"
            id="terms"
            checked={acceptedTerms}
            onChange={(e) => setAcceptedTerms(e.target.checked)}
            className="w-4 h-4 mt-0.5 accent-brand-700"
          />
          <span>
            I agree to the <span className="text-slate-900 font-medium">Terms of Service</span>{" "}
            and <span className="text-slate-900 font-medium">Privacy Policy</span>
          </span>
        </label>

        {error && (
          <div className="p-3 bg-red-50 border border-red-200 rounded-lg" role="alert">
            <p className="text-red-600 text-sm">{error}</p>
          </div>
        )}

        <button
          type="submit"
          disabled={isLoading || !isFormValid}
          className="w-full bg-brand-700 hover:bg-brand-800 text-white py-3 px-4 rounded-lg font-medium disabled:bg-slate-300 disabled:cursor-not-allowed transition-colors flex items-center justify-center group"
        >
          {isLoading ? (
            <>
              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              Creating account...
            </>
          ) : (
            <>
              Create Account
              <ArrowRight className="w-4 h-4 ml-2 group-hover:translate-x-1 transition-transform" />
            </>
          )}
        </button>
      </form>
    </AuthLayout>
  );
};

export default SignUp;
