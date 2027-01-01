import { Aptitude, Assessments } from "../pages/dashboard/Aptitude";
import { PortfolioEditor, PublicPortfolio } from "../pages/dashboard/Portfolio";
import { Simulations, VerifyCertificate, Assignments } from "../pages/dashboard/Simulations";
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
import { Routes, Route, Navigate, Outlet, Link, useLocation } from "react-router-dom";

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
  const { pathname } = useLocation();
  const assignments = pathname.replace(/\/$/, "") === "/recruiter/simulations";
  if (loading) return <p role="status" className="p-6">Checking your session...</p>;
  if (!user) return <Navigate to="/login" state={{ assignments }} replace />;
  if (assignments && user.role !== "recruiter") return <AssignmentAccess role={user.role} />;
  if (role && user.role !== role) return <Navigate to="/account" replace />;
  return ["student", "recruiter"].includes(role) ? <InboxProvider key={user._id || user.id} role={role}><Outlet /></InboxProvider> : <Outlet />;
}

export function AssignmentAccess({ role }) {
  const student = role === "student";
  return <main className="grid min-h-screen place-items-center bg-slate-100 px-5">
    <section className="max-w-lg space-y-5 rounded-2xl border border-slate-200 bg-white p-7 shadow-sm">
      <p className="font-semibold text-violet-700">CampusPilot AI &middot; Assignments</p>
      <h1 className="text-2xl font-bold text-slate-900">Recruiter account required</h1>
      <p className="text-slate-700">You are signed in as {role}. Only recruiters can publish assignments and review submissions.</p>
      <div className="flex flex-wrap gap-3">
        <Link className="rounded-lg bg-violet-700 px-4 py-3 text-sm font-semibold text-white"
          to={student ? "/dashboard/simulations" : "/account"}>{student ? "View student simulations" : "My dashboard"}</Link>
        <Link className="rounded-lg border border-slate-300 px-4 py-3 text-sm font-semibold"
          to="/login" state={{ assignments: true }}>Sign in as recruiter</Link>
      </div>
      <p className="text-sm text-slate-600">Signing in with another account changes your session in this browser. Save your work first.</p>
    </section>
  </main>;
}

function AppRoutes() {
  return (
    <Routes>

      {/* Public */}
      <Route path="/portfolio/:slug" element={<PublicPortfolio />} />
      <Route path="/verify/:code" element={<VerifyCertificate />} />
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
        <Route path="/recruiter/assessments" element={<Assessments />} />
        <Route path="/recruiter/simulations" element={<Assignments />} />
        <Route path="/recruiter" element={<RecruiterDashboard />} />
        <Route path="/recruiter/jobs" element={<RecruiterDashboard managing />} />
        <Route path="/recruiter/profile" element={<RecruiterDashboard editing />} />
      </Route>
      <Route element={<RequireAccount role="student" />}>
        <Route path="/dashboard/portfolio" element={<PortfolioEditor />} />
        <Route path="/dashboard/aptitude" element={<Aptitude />} />
        <Route path="/dashboard/simulations" element={<Simulations />} />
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