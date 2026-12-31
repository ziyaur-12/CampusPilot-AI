import { Campus, Officer } from "../pages/dashboard/Placement";
import Companies from "../pages/dashboard/Companies";
import { lazy, Suspense } from "react";
const Coding = lazy(() => import("../pages/dashboard/Coding"));
import Admin from "../pages/dashboard/Admin";
import Interviews from "../pages/dashboard/Interviews";
import Learning from "../pages/dashboard/Learning";
import InboxProvider from "../context/InboxContext";
import { useAuth } from "../hooks/useAuth";
import RecruiterDashboard from "../pages/dashboard/RecruiterDashboard";
import AccountHome from "../pages/dashboard/AccountHome";
import DashboardLayout from "../layouts/DashboardLayout";
import { Routes, Route, Navigate, Outlet } from "react-router-dom";

import LandingPage from "../pages/public/LandingPage";
import AboutPage from "../pages/public/AboutPage";
import ContactPage from "../pages/public/ContactPage";

import Login from "../pages/auth/Login";
import Register from "../pages/auth/Register";

import StudentProfile from "../pages/dashboard/StudentProfile";
import Jobs from "../pages/dashboard/Jobs";
import DashboardHome from "../pages/dashboard/DashboardHome";
import ResumeAnalyzer from "../pages/dashboard/ResumeAnalyzer";
import ResumeBuilder from "../pages/dashboard/ResumeBuilder";

function RequireAccount({ role }) {
  const { user, loading } = useAuth();
  if (loading) return <p role="status" className="p-6">Checking your session...</p>;
  if (!user) return <Navigate to="/login" replace />;
  if (role && user.role !== role) return <Navigate to="/account" replace />;
  return ["student", "recruiter"].includes(role) ? <InboxProvider key={user._id || user.id} role={role}><Outlet /></InboxProvider> : <Outlet />;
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
      <Route element={<RequireAccount role="tpo" />}><Route path="/tpo" element={<Officer />} /></Route>
      <Route element={<RequireAccount role="admin" />}><Route path="/admin" element={<Admin />} /></Route>
      <Route element={<RequireAccount role="recruiter" />}>
        <Route path="/recruiter" element={<RecruiterDashboard />} />
        <Route path="/recruiter/jobs" element={<RecruiterDashboard managing />} />
        <Route path="/recruiter/profile" element={<RecruiterDashboard editing />} />
      </Route>
      <Route element={<RequireAccount role="student" />}>
        <Route path="/dashboard/campus" element={<Campus />} />
        <Route path="/dashboard/companies" element={<Companies />} />
        <Route path="/dashboard/coding" element={<Suspense fallback={<p>Loading editor...</p>}><Coding /></Suspense>} />
        <Route path="/dashboard/interviews" element={<Interviews />} />
        <Route path="/dashboard/learning" element={<Learning />} />
        <Route path="/dashboard/jobs" element={<Jobs />} />
        <Route path="/dashboard/jobs/:id" element={<Jobs />} />
        <Route path="/dashboard/saved" element={<Jobs view="saved" />} />
        <Route path="/dashboard/applications" element={<Jobs view="applications" />} />
        <Route path="/dashboard/profile" element={<StudentProfile />} />
        <Route path="/dashboard/readiness" element={<DashboardHome detailed />} />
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