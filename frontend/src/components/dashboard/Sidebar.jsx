import { NavLink, useNavigate } from "react-router-dom";
import {
  LayoutDashboard,
  Target,
  ListChecks,
  PanelsTopLeft,
  Building2,
  Code2,
  GraduationCap,
  Mic,
  Briefcase,
  ClipboardList,
  FileSearch,
  FileText,
  User,
  LogOut,
} from "lucide-react";

import { logoutUser } from "../../services/authService";
import { useAuth } from "../../hooks/useAuth";

const menus = [
  {
    name: "Dashboard",
    path: "/dashboard",
    icon: LayoutDashboard,
  },
  { name: "Placement readiness", path: "/dashboard/readiness", icon: Target },
  { name: "Portfolio builder", path: "/dashboard/portfolio", icon: PanelsTopLeft },
  { name: "Job simulations", path: "/dashboard/simulations", icon: Briefcase },
  { name: "Aptitude tests", path: "/dashboard/aptitude", icon: ListChecks },
  { name: "Company prep", path: "/dashboard/companies", icon: Building2 },
  { name: "Coding playground", path: "/dashboard/coding", icon: Code2 },
  { name: "Mock interviews", path: "/dashboard/interviews", icon: Mic },
  { name: "AI Learning", path: "/dashboard/learning", icon: GraduationCap },
  { name: "Campus drives", path: "/dashboard/campus", icon: GraduationCap },
  { name: "Find jobs", path: "/dashboard/jobs", icon: Briefcase },
  { name: "My applications", path: "/dashboard/applications", icon: ClipboardList },
  {
    name: "Resume Analyzer",
    path: "/dashboard/resume",
    icon: FileSearch,
  },
  {
    name: "Resume Builder",
    path: "/dashboard/resume-builder",
    icon: FileText,
  },
  {
    name: "Profile",
    path: "/dashboard/profile",
    icon: User,
  },
];

function Sidebar() {
  const navigate = useNavigate();
  const { setUser } = useAuth();

  const handleLogout = async () => {
    try {
      await logoutUser();

      setUser(null);

      navigate("/login");
    } catch (error) {
      console.log(error);
      alert("Logout Failed");
    }
  };

  return (
    <aside className="flex w-full flex-wrap items-center lg:sticky lg:top-0 lg:h-screen lg:w-64 lg:shrink-0 lg:flex-col lg:flex-nowrap lg:items-stretch lg:overflow-y-auto bg-slate-900 text-white shadow-lg">

      {/* Logo */}

      <div className="p-4 lg:border-b lg:border-slate-700 lg:p-6">

        <h1 className="text-xl lg:text-2xl font-bold text-violet-400">
          CampusPilot AI
        </h1>

        <p className="hidden lg:block mt-2 text-sm text-slate-400">
          Placement Dashboard
        </p>

      </div>

      {/* Menu */}

      <nav className="order-last flex w-full gap-2 overflow-x-auto p-3 lg:order-none lg:flex-1 lg:flex-col">

        {menus.map((item) => {
          const Icon = item.icon;

          return (
            <NavLink
              end key={item.path}
              to={item.path}
              className={({ isActive }) =>
                `flex shrink-0 items-center gap-3 rounded-xl px-4 py-3 transition ${
                  isActive
                    ? "bg-violet-600 text-white"
                    : "hover:bg-slate-800"
                }`
              }
            >
              <Icon size={20} />

              <span>{item.name}</span>

            </NavLink>
          );
        })}

      </nav>

      {/* Logout */}

      <div className="ml-auto p-3 lg:ml-0 lg:border-t lg:border-slate-700">

        <button
          onClick={handleLogout}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-slate-800 px-3 py-2 font-semibold transition hover:bg-red-700"
        >
          <LogOut size={18} />
          Logout
        </button>

      </div>

    </aside>
  );
}

export default Sidebar;