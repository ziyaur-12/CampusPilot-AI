import { Notifications } from "./Notifications";
import { Link } from "react-router-dom";
import { useAuth } from "../../hooks/useAuth";

function Topbar() {
  const { user } = useAuth();

  return (
    <header className="flex items-center justify-between border-b bg-white px-4 py-3 sm:px-8 shadow-sm">
      <div className="hidden sm:block">
        <h2 className="text-2xl font-bold text-slate-800">
          Dashboard
        </h2>

        <p className="text-slate-500">
          Welcome back 👋
        </p>
      </div>

      <div className="ml-auto mr-4"><Notifications /></div>
      <Link to="/dashboard/profile" className="flex min-w-0 items-center gap-4">
        <div className="min-w-0 truncate text-right">
          <h3 className="font-semibold">
            {user?.fullName || "Student"}
          </h3>

          <p className="truncate text-sm text-slate-500">
            {user?.email}
          </p>
        </div>

        {user.avatar ? <img src={user.avatar} alt="" className="size-12 rounded-full" /> : <div className="flex shrink-0 h-12 w-12 items-center justify-center rounded-full bg-violet-600 text-lg font-bold text-white">
          {(user?.fullName || "S")[0].toUpperCase()}
        </div>}
      </Link>
    </header>
  );
}

export default Topbar;