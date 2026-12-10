import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { Ticket, Menu, X, Search, Bell, LogOut, LayoutDashboard } from 'lucide-react';
import { useAuth, getDashboardPath } from '../../context/AuthContext';
import { useSocket } from '../../context/SocketContext';

export default function Navbar() {
  const { user, isAuthenticated, logout } = useAuth();
  const { unreadCount } = useSocket();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [navSearch, setNavSearch] = useState('');
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    setMobileOpen(false);
    navigate('/');
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    const q = navSearch.trim();
    navigate(q ? `/events?search=${encodeURIComponent(q)}` : '/events');
    setMobileOpen(false);
  };

  const navLinkClass = ({ isActive }) =>
    `text-sm font-medium transition-colors ${
      isActive ? 'text-white font-semibold' : 'text-slate-300 hover:text-white'
    }`;

  return (
    <header className="sticky top-0 z-40 bg-navy-950/95 backdrop-blur-md border-b border-white/10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        <Link to="/" className="flex items-center gap-2.5 text-white font-extrabold text-xl tracking-tight shrink-0">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-violet-500 to-indigo-600 flex items-center justify-center shadow-lg shadow-violet-600/30">
            <Ticket className="w-5 h-5 text-white" />
          </div>
          <span>EVENTORA</span>
        </Link>

        <nav className="hidden lg:flex items-center gap-7">
          <NavLink to="/" end className={navLinkClass}>
            Home
          </NavLink>
          <NavLink to="/events" className={navLinkClass}>
            Events
          </NavLink>
          <Link to="/events?category=music-concerts" className="text-sm font-medium text-slate-300 hover:text-white transition">
            Categories
          </Link>
          {isAuthenticated && (
            <NavLink to={getDashboardPath(user.role)} className={navLinkClass}>
              Dashboard
            </NavLink>
          )}
        </nav>

        <form onSubmit={handleSearchSubmit} className="hidden md:flex items-center relative flex-1 max-w-xs">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5" />
          <input
            type="text"
            value={navSearch}
            onChange={(e) => setNavSearch(e.target.value)}
            placeholder="Search events..."
            className="w-full pl-9 pr-4 py-1.5 rounded-xl bg-white/10 border border-white/10 text-sm text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-violet-500"
          />
        </form>

        <div className="hidden md:flex items-center gap-3 shrink-0">
          {isAuthenticated ? (
            <>
              <button
                type="button"
                onClick={() => navigate('/dashboard/notifications')}
                className="p-2 rounded-xl text-slate-300 hover:text-white hover:bg-white/10 transition relative"
                title="Notifications"
              >
                <Bell className="w-4 h-4" />
                {unreadCount > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 min-w-[16px] h-4 px-1 rounded-full bg-rose-500 text-white text-[10px] font-bold flex items-center justify-center">
                    {unreadCount}
                  </span>
                )}
              </button>
              <Link
                to={getDashboardPath(user.role)}
                className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/10 text-white text-sm font-medium transition"
              >
                <div className="w-6 h-6 rounded-full bg-gradient-to-br from-violet-500 to-indigo-600 flex items-center justify-center text-xs font-bold">
                  {user.name?.charAt(0).toUpperCase()}
                </div>
                <span>{user.name.split(' ')[0]}</span>
                <span className="px-1.5 py-0.5 text-[10px] font-bold uppercase rounded bg-violet-500/30 text-violet-200">
                  {user.role}
                </span>
              </Link>
              <button
                onClick={handleLogout}
                className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-white/10 transition"
                title="Logout"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </>
          ) : (
            <>
              <Link
                to="/login"
                className="px-4 py-2 rounded-xl border border-white/15 text-sm font-medium text-white hover:bg-white/10 transition"
              >
                Login
              </Link>
              <Link
                to="/register"
                className="px-4 py-2 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 text-white text-sm font-semibold shadow-lg shadow-violet-600/30 transition"
              >
                Sign Up
              </Link>
            </>
          )}
        </div>

        <button
          onClick={() => setMobileOpen(!mobileOpen)}
          className="md:hidden p-2 rounded-lg text-slate-300 hover:text-white hover:bg-white/10"
          aria-label="Toggle menu"
        >
          {mobileOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
        </button>
      </div>

      {mobileOpen && (
        <div className="md:hidden bg-navy-900 border-b border-white/10 px-4 py-4 space-y-3">
          <form onSubmit={handleSearchSubmit} className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={navSearch}
              onChange={(e) => setNavSearch(e.target.value)}
              placeholder="Search events..."
              className="w-full pl-9 pr-4 py-2 rounded-xl bg-white/10 border border-white/10 text-sm text-white placeholder-slate-400"
            />
          </form>
          <Link to="/" onClick={() => setMobileOpen(false)} className="block py-2 text-sm font-medium text-slate-200">
            Home
          </Link>
          <Link to="/events" onClick={() => setMobileOpen(false)} className="block py-2 text-sm font-medium text-slate-200">
            Events
          </Link>
          {isAuthenticated ? (
            <>
              <Link
                to={getDashboardPath(user.role)}
                onClick={() => setMobileOpen(false)}
                className="flex items-center gap-2 py-2 text-sm font-medium text-violet-300"
              >
                <LayoutDashboard className="w-4 h-4" /> Dashboard ({user.role})
              </Link>
              <button onClick={handleLogout} className="w-full text-left py-2 text-sm font-medium text-rose-400">
                Logout
              </button>
            </>
          ) : (
            <div className="pt-2 flex gap-2">
              <Link
                to="/login"
                onClick={() => setMobileOpen(false)}
                className="flex-1 text-center py-2.5 rounded-xl border border-white/15 text-white text-sm font-medium"
              >
                Login
              </Link>
              <Link
                to="/register"
                onClick={() => setMobileOpen(false)}
                className="flex-1 text-center py-2.5 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 text-white text-sm font-semibold"
              >
                Sign Up
              </Link>
            </div>
          )}
        </div>
      )}
    </header>
  );
}
