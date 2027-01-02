import { Link } from "react-router-dom";

function Navbar() {
  return (
    <header className="sticky top-0 z-50 border-b border-slate-200 bg-white/80 backdrop-blur-md">
      <nav className="mx-auto flex h-20 max-w-7xl items-center justify-between px-3 sm:px-6">
        {/* Logo */}
        <Link
          to="/"
          onClick={(event) => {
            if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
            window.scrollTo(0, 0);
          }}
          className="text-lg font-extrabold tracking-tight min-[380px]:text-xl sm:text-3xl md:text-2xl lg:text-4xl"
        >
          <span className="bg-gradient-to-r from-blue-600 to-violet-600 bg-clip-text text-transparent">
            CampusPilot AI
          </span>
        </Link>

        {/* Menu */}
        <div className="hidden items-center gap-3 text-sm md:flex lg:gap-5 lg:text-base xl:gap-8">
          <a
            href="#features"
            className="font-medium text-slate-600 transition hover:text-blue-600"
          >
            Features
          </a>

          <a href="#placements" className="font-medium text-slate-600 transition hover:text-blue-600">
            Placements
          </a>
          <a
            href="#companies"
            className="font-medium text-slate-600 transition hover:text-blue-600"
          >
            Companies
          </a>

          <a
            href="#footer"
            className="font-medium text-slate-600 transition hover:text-blue-600"
          >
            Contact
          </a>
        </div>

        {/* Buttons */}
        <div className="flex items-center gap-2 text-sm sm:gap-4 sm:text-base">
          <Link
            to="/login"
            className="rounded-xl border border-slate-300 px-2 py-2 sm:px-4 sm:py-3 lg:px-6 font-semibold text-slate-700 transition hover:border-blue-600 hover:text-blue-600"
          >
            Login
          </Link>

          <Link
            to="/register"
            className="rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 px-2 py-2 sm:px-4 sm:py-3 lg:px-6 font-semibold text-white shadow-lg transition hover:scale-105"
          >
            Register
          </Link>
        </div>
      </nav>
    </header>
  );
}

export default Navbar;
