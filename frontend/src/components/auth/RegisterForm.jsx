import PasswordField from "./PasswordField";
import { useState } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { registerUser } from "../../services/authService";
import { recruiterDestination } from "../../routes/recruiterDestination";

export default function RegisterForm() {
  const navigate = useNavigate();
  const { state } = useLocation();
  const page = recruiterDestination(state?.recruiterPath);

  const [formData, setFormData] = useState({
    role: page ? "recruiter" : "student",
    fullName: "",
    email: "",
    password: "",
    confirmPassword: "",
  });

  const [errorMessage, setErrorMessage] = useState("");
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMessage("");

    if (formData.password !== formData.confirmPassword) {
      setErrorMessage("Passwords do not match");
      return;
    }

    try {
      setLoading(true);

      const res = await registerUser({
        role: formData.role,
        college: formData.role === "tpo" ? formData.college : undefined,
        fullName: formData.fullName,
        email: formData.email,
        password: formData.password,
      });

      alert(res.data.message);

      navigate("/login", { state: { recruiterPath: page?.path, registeredEmail: res.data.user.email } });

    } catch (error) {
      setErrorMessage(error.response?.data?.message ||
        (error.response ? "Registration failed. Please try again." :
          "Cannot reach the server. Check your connection and try again."));
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5">

      <label className="block font-semibold">
        Account type
        <select name="role" value={formData.role} onChange={handleChange}
          className="mt-2 w-full rounded-xl border bg-white p-3 font-normal">
          <option value="student">Student</option>
          <option value="tpo">Training and Placement Officer</option>
          <option value="recruiter">Recruiter</option>
        </select>
      </label>

      {formData.role === "tpo" && <label className="block font-semibold">College name
        <input className="mt-2 w-full rounded-xl border p-3" required name="college" maxLength={160}
          value={formData.college || ""} onChange={handleChange} />
        <span className="text-sm font-normal">Admin approval is required before managing students.</span>
      </label>}
      <div>
        <label className="block mb-2 font-semibold">
          Full Name
        </label>

        <input
          type="text"
          name="fullName"
          value={formData.fullName}
          onChange={handleChange}
          placeholder="Enter your full name"
          className="w-full rounded-xl border p-3"
          required
        />
      </div>

      <div>
        <label className="block mb-2 font-semibold">
          Email
        </label>

        <input
          type="email"
          name="email"
          value={formData.email}
          onChange={handleChange}
          placeholder="Enter your email"
          className="w-full rounded-xl border p-3"
          required
        />
      </div>

      <PasswordField label="Password" name="password" value={formData.password} onChange={handleChange} creating />
      <PasswordField label="Confirm Password" name="confirmPassword" value={formData.confirmPassword} onChange={handleChange} creating />

      {errorMessage && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-800">{errorMessage}</p>}

      <button
        type="submit"
        disabled={loading}
        className="w-full rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 py-3 text-white font-semibold"
      >
        {loading ? "Creating Account..." : "Register"}
      </button>

      <p className="text-center">
        Already have an account?{" "}
        <Link
          to="/login" state={{ recruiterPath: page?.path }}
          className="text-blue-600 font-semibold"
        >
          Login
        </Link>
      </p>

    </form>
  );
}
