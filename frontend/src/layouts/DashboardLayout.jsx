import { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  Ticket,
  LayoutDashboard,
  Calendar,
  PlusCircle,
  QrCode,
  Users,
  ShieldCheck,
  BarChart3,
  LogOut,
  Menu,
  X,
  Home,
  Bell,
  Tag,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';

const ROLE_NAV = {
  USER: [
    { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard, end: true },
    { to: '/dashboard/bookings', label: 'My Bookings', icon: Ticket },
    { to: '/dashboard/tickets', label: 'QR Tickets', icon: QrCode },
    { to: '/dashboard/notifications', label: 'Notifications', icon: Bell },
    { to: '/events', label: 'Browse Events', icon: Calendar },
  ],
  ORGANIZER: [
    { to: '/organizer/dashboard', label: 'Dashboard', icon: LayoutDashboard, end: true },
    { to: '/organizer/events', label: 'My Events', icon: Calendar },
    { to: '/organizer/events/new', label: 'Create Event', icon: PlusCircle },
    { to: '/organizer/scanner', label: 'QR Scanner', icon: QrCode },
    { to: '/organizer/coupons', label: 'Coupons', icon: Tag },
    { to: '/dashboard/notifications', label: 'Notifications', icon: Bell },
  ],
  ADMIN: [
    { to: '/admin/dashboard', label: 'Dashboard', icon: LayoutDashboard, end: true },
    { to: '/admin/events', label: 'Event Approvals', icon: ShieldCheck },
    { to: '/admin/users', label: 'Users & Organizers', icon: Users },
    { to: '/admin/categories', label: 'Categories', icon: Calendar },
    { to: '/admin/coupons', label: 'Coupons', icon: Tag },
    { to: '/dashboard/notifications', label: 'Notifications', icon: Bell },
  ],
};

export default function DashboardLayout() {
  const { user, logout } = useAuth();
  const { unreadCount } = useSocket();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const navigate = useNavigate();

  const navItems = ROLE_NAV[user?.role] || ROLE_NAV.USER;

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const SidebarContent = () => (
    <div className="flex flex-col h-full bg-navy-900 text-slate-300">
      <div className="h-16 px-5 flex items-center justify-between border-b border-white/10">
        <Link to="/" className="flex items-center gap-2.5 text-white font-extrabold text-lg">
          <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-violet-500 to-indigo-600 flex items-center justify-center shadow-lg shadow-violet-600/30">
            <Ticket className="w-4 h-4 text-white" />
          </div>
          <span>EVENTORA</span>
        </Link>
        <button
          onClick={() => setSidebarOpen(false)}
          className="lg:hidden p-1.5 rounded-lg text-slate-400 hover:text-white"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <nav className="flex-1 px-3 py-5 space-y-1.5 overflow-y-auto">
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={() => setSidebarOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm font-medium transition ${
                  isActive
                    ? 'bg-gradient-to-r from-violet-600 to-indigo-600 text-white shadow-lg shadow-violet-600/30'
                    : 'text-slate-300 hover:bg-white/5 hover:text-white'
                }`
              }
            >
              <Icon className="w-4 h-4" />
              <span>{item.label}</span>
            </NavLink>
          );
        })}

        <div className="pt-5 mt-5 border-t border-white/10">
          <p className="px-4 text-[10px] uppercase tracking-wider text-slate-500 font-semibold mb-2">
            Upcoming Modules
          </p>
          {user?.role === 'ORGANIZER' && (
            <div className="space-y-1 opacity-55">
              <div className="flex items-center gap-3 px-4 py-2 text-xs"><BarChart3 className="w-4 h-4" /> Analytics (Phase 5)</div>
            </div>
          )}
          {user?.role === 'ADMIN' && (
            <div className="space-y-1 opacity-55">
              <div className="flex items-center gap-3 px-4 py-2 text-xs"><BarChart3 className="w-4 h-4" /> Revenue Charts (Phase 5)</div>
            </div>
          )}
        </div>
      </nav>

      <div className="p-3 border-t border-white/10 space-y-1">
        <Link
          to="/"
          className="flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm font-medium text-slate-300 hover:bg-white/5 hover:text-white transition"
        >
          <Home className="w-4 h-4" />
          <span>Public Website</span>
        </Link>
        <button
          onClick={handleLogout}
          className="w-full flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm font-medium text-rose-400 hover:bg-rose-500/10 transition"
        >
          <LogOut className="w-4 h-4" />
          <span>Logout</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-canvas">
      <aside className="hidden lg:block w-60 shrink-0 sticky top-0 h-screen">
        <SidebarContent />
      </aside>

      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-navy-950/60" onClick={() => setSidebarOpen(false)} />
          <div className="relative w-60 max-w-xs h-full z-10">
            <SidebarContent />
          </div>
        </div>
      )}

      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-16 bg-white border-b border-slate-200/80 px-4 sm:px-8 flex items-center justify-between sticky top-0 z-30">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 rounded-lg text-slate-600 hover:bg-slate-100"
            >
              <Menu className="w-5 h-5" />
            </button>
            <span className="text-xs font-bold uppercase tracking-wider px-2.5 py-1 rounded-lg bg-violet-50 text-violet-700 border border-violet-200">
              {user?.role} Portal
            </span>
          </div>
          <div className="flex items-center gap-3">
            <Link
              to="/dashboard/notifications"
              className="p-2 rounded-xl text-slate-500 hover:bg-slate-100 transition relative"
              title="Notifications"
            >
              <Bell className="w-4 h-4" />
              {unreadCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 min-w-[16px] h-4 px-1 rounded-full bg-rose-500 text-white text-[10px] font-bold flex items-center justify-center">
                  {unreadCount}
                </span>
              )}
            </Link>
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-full bg-gradient-to-br from-violet-600 to-indigo-600 text-white flex items-center justify-center text-xs font-bold">
                {user?.name?.charAt(0).toUpperCase()}
              </div>
              <span className="hidden sm:inline text-sm font-semibold text-slate-800">{user?.name}</span>
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
