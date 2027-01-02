import PasswordField from "./PasswordField";
import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";

import { loginUser } from "../../services/authService";
import { useAuth } from "../../hooks/useAuth";
import { recruiterDestination } from "../../routes/recruiterDestination";

function LoginForm() {
  const navigate = useNavigate();
  const { state } = useLocation();
  const page = recruiterDestination(state?.recruiterPath);

  const { setUser } = useAuth();
  const [formData, setFormData] = useState({
    email: state?.registeredEmail || "",
    password: "",
    remember: false,
  });

  const [errorMessage, setErrorMessage] = useState("");
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;

    setFormData((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? checked : value,
    }));
  };

const handleSubmit = async (e) => {
  e.preventDefault();

  setErrorMessage("");
  setLoading(true);

  try {
    const res = await loginUser({
      email: formData.email,
      password: formData.password,
    });

    if (res.data.success) {
      // Save user in Context
      setUser(res.data.user);

      const home = res.data.user.role === "student" ? "/dashboard" : "/account";
      navigate(page?.path ?? home, { replace: true });
    }

  } catch (error) {

    setErrorMessage(error.response?.data?.message || "Cannot reach the server. Please try again.");

  } finally {

    setLoading(false);

  }
};

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-6"
    >
      {page && <p className="rounded-lg bg-violet-50 p-3 text-sm text-violet-900">
        Sign in with your recruiter account to open {page.title}.
      </p>}
      {errorMessage && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-800">{errorMessage}</p>}
      {/* Email */}
      <div>
        <label className="mb-2 block font-semibold text-slate-700">
          Email
        </label>

        <input
          type="email"
          name="email"
          required
          value={formData.email}
          onChange={handleChange}
          placeholder="Enter your email"
          className="w-full rounded-xl border border-slate-300 px-4 py-3 outline-none transition focus:border-blue-600"
        />
      </div>

      <PasswordField label="Password" name="password" value={formData.password} onChange={handleChange} />

      {/* Remember */}
      <div className="flex items-center justify-between">
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            name="remember"
            checked={formData.remember}
            onChange={handleChange}
          />
          Remember Me
        </label>

        <Link
          to="/forgot-password"
          className="text-sm font-semibold text-blue-600 hover:underline"
        >
          Forgot Password?
        </Link>
      </div>

      {/* Login */}
      <button
        disabled={loading}
        className="w-full rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 py-3 font-semibold text-white transition hover:opacity-90 disabled:opacity-60"
      >
        {loading ? "Signing In..." : "Login"}
      </button>

      {/* Register */}
      <p className="text-center text-slate-600">
        Don't have an account?{" "}
        <Link
          to="/register" state={{ recruiterPath: page?.path }}
          className="font-semibold text-blue-600 hover:underline"
        >
          Register
        </Link>
      </p>
    </form>
  );
}

export default LoginForm;
