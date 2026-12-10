import { useState } from "react";
import { ArrowRight, Loader2, Lock, Mail } from "lucide-react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { API_PATHS } from "../../utils/apiPaths";
import { useAuth } from "../../context/AuthContext";
import axiosInstance from "../../utils/axiosInstance";
import { getErrorMessage, validateEmail, validatePassword } from "../../utils/helper";
import AuthLayout from "../../components/auth/AuthLayout";
import AuthInput from "../../components/auth/AuthInput";

const validators = {
  email: validateEmail,
  password: validatePassword,
};

const Login = () => {
  const { login, isAuthenticated } = useAuth();
  const navigate = useNavigate();

  const [formData, setFormData] = useState({ email: "", password: "" });
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState({ email: "", password: "" });
  const [touched, setTouched] = useState({ email: false, password: false });

  if (isAuthenticated) {
    return <Navigate to="/dashboard" replace />;
  }

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));

    if (touched[name]) {
      setFieldErrors((prev) => ({ ...prev, [name]: validators[name](value) }));
    }
    if (error) setError("");
  };

  const handleBlur = (e) => {
    const { name } = e.target;
    setTouched((prev) => ({ ...prev, [name]: true }));
    setFieldErrors((prev) => ({ ...prev, [name]: validators[name](formData[name]) }));
  };

  const isFormValid =
    !validateEmail(formData.email) && !validatePassword(formData.password);

  const handleSubmit = async (e) => {
    e.preventDefault();

    const emailError = validateEmail(formData.email);
    const passwordError = validatePassword(formData.password);

    if (emailError || passwordError) {
      setFieldErrors({ email: emailError, password: passwordError });
      setTouched({ email: true, password: true });
      return;
    }

    setIsLoading(true);
    setError("");

    try {
      const response = await axiosInstance.post(API_PATHS.AUTH.LOGIN, formData);
      const { token } = response.data;

      if (!token) {
        setError("Invalid response from server.");
        return;
      }

      login(response.data, token);
      navigate("/dashboard", { replace: true });
    } catch (err) {
      setError(getErrorMessage(err, "An error occurred during login."));
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <AuthLayout
      title="Login to Your Account"
      subtitle="Welcome back to AI Invoice Generator"
      footer={
        <p className="text-sm text-slate-600">
          Don't have an account?{" "}
          <Link to="/signup" className="text-brand-700 font-semibold hover:underline">
            Sign Up
          </Link>
        </p>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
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
          error={touched.email ? fieldErrors.email : ""}
        />

        <AuthInput
          icon={Lock}
          label="Password"
          name="password"
          type="password"
          autoComplete="current-password"
          value={formData.password}
          onChange={handleInputChange}
          onBlur={handleBlur}
          placeholder="Enter your password"
          error={touched.password ? fieldErrors.password : ""}
        />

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
              Signing in...
            </>
          ) : (
            <>
              Sign in
              <ArrowRight className="w-4 h-4 ml-2 group-hover:translate-x-1 transition-transform" />
            </>
          )}
        </button>
      </form>
    </AuthLayout>
  );
};

export default Login;
