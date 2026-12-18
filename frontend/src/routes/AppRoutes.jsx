import { useAuth } from "../hooks/useAuth";
import AccountHome from "../pages/dashboard/AccountHome";
import DashboardLayout from "../layouts/DashboardLayout";
import { Routes, Route, Navigate, Outlet } from "react-router-dom";

import LandingPage from "../pages/public/LandingPage";
import AboutPage from "../pages/public/AboutPage";
import ContactPage from "../pages/public/ContactPage";

import Login from "../pages/auth/Login";
import Register from "../pages/auth/Register";

import StudentProfile from "../pages/dashboard/StudentProfile";
import DashboardHome from "../pages/dashboard/DashboardHome";
import ResumeAnalyzer from "../pages/dashboard/ResumeAnalyzer";
import ResumeBuilder from "../pages/dashboard/ResumeBuilder";

function RequireAccount({ studentOnly = false }) {
  const { user, loading } = useAuth();
  if (loading) return <p role="status" className="p-6">Checking your session...</p>;
  if (!user) return <Navigate to="/login" replace />;
  if (studentOnly && user.role !== "student") return <Navigate to="/account" replace />;
  return <Outlet />;
}

function AppRoutes() {
  return (
    <Routes>

      {/* Public */}
      <Route path="/" element={<LandingPage />} />
      <Route path="/about" element={<AboutPage />} />
      <Route path="/contact" element={<ContactPage />} />

      {/* Auth */}
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />

      <Route element={<RequireAccount />}>
        <Route path="/account" element={<AccountHome />} />
      </Route>
      <Route element={<RequireAccount studentOnly />}>
        <Route path="/dashboard/profile" element={<StudentProfile />} />
        <Route path="/dashboard" element={<DashboardHome />} />
        <Route path="/dashboard/resume" element={
          <DashboardLayout><ResumeAnalyzer /></DashboardLayout>
        } />
        <Route path="/dashboard/resume-builder" element={<ResumeBuilder />} />
      </Route>
    </Routes>
  );
}

export default AppRoutes;