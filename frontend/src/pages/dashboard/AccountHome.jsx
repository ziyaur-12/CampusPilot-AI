import { useState } from "react";
import { Navigate } from "react-router-dom";
import { useAuth } from "../../hooks/useAuth";
import { logoutUser } from "../../services/authService";

export default function AccountHome() {
  const { user, setUser } = useAuth();
  const [error, setError] = useState(false);
  if (user.role === "tpo") return <Navigate to="/tpo" replace />;
  if (user.role === "admin") return <Navigate to="/admin" replace />;
  if (user.role === "recruiter") return <Navigate to="/recruiter" replace />;
  if (user.role === "student") return <Navigate to="/dashboard" replace />;

  async function signOut() {
    try {
      await logoutUser();
      setUser(null);
    } catch {
      setError(true);
    }
  }

  return (
    <main className="grid min-h-screen place-items-center bg-slate-100 p-6">
      <section className="w-full max-w-lg space-y-5 rounded-2xl bg-white p-8 shadow-sm">
        <p className="font-semibold text-blue-700">CampusPilot AI</p>
        <h1 className="text-3xl font-bold">Welcome, {user.fullName}</h1>
        <p className="capitalize">{user.role} account</p>
        <p className="text-slate-600">Your dashboard is still in development.</p>
        <button onClick={signOut} className="rounded-xl bg-blue-700 px-5 py-3 text-white">
          Sign out
        </button>
        {error && <p role="alert">Unable to sign out. Please try again.</p>}
      </section>
    </main>
  );
}
