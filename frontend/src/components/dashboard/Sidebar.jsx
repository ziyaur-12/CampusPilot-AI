import { NavLink, useNavigate } from "react-router-dom";
import {
  LayoutDashboard,
  FileSearch,
  FileText,
  Briefcase,
  MessageSquareText,
  User,
  Settings,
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
    name: "Job Tracker",
    path: "/dashboard/jobs",
    icon: Briefcase,
  },
  {
    name: "Interview Prep",
    path: "/dashboard/interview",
    icon: MessageSquareText,
  },
  {
    name: "Profile",
    path: "/dashboard/profile",
    icon: User,
  },
  {
    name: "Settings",
    path: "/dashboard/settings",
    icon: Settings,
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
    <aside className="flex h-screen w-72 flex-col bg-slate-900 text-white shadow-lg">

      {/* Logo */}

      <div className="border-b border-slate-700 p-6">

        <h1 className="text-3xl font-bold text-violet-400">
          CampusPilot AI
        </h1>

        <p className="mt-2 text-sm text-slate-400">
          Placement Dashboard
        </p>

      </div>

      {/* Menu */}

      <nav className="mt-6 flex flex-1 flex-col gap-2 px-4">

        {menus.map((item) => {
          const Icon = item.icon;

          return (
            <NavLink
              key={item.path}
              to={item.path}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-xl px-4 py-3 transition ${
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

      <div className="border-t border-slate-700 p-4">

        <button
          onClick={handleLogout}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-red-600 px-4 py-3 font-semibold transition hover:bg-red-700"
        >
          <LogOut size={18} />
          Logout
        </button>

      </div>

    </aside>
  );
}

export default Sidebar;