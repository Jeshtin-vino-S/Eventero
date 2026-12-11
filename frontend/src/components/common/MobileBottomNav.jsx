import { NavLink } from 'react-router-dom';
import { Home, Calendar, Ticket, User } from 'lucide-react';
import { useAuth, getDashboardPath } from '../../context/AuthContext';

export default function MobileBottomNav() {
  const { user, isAuthenticated } = useAuth();

  const linkClass = ({ isActive }) =>
    `flex flex-col items-center justify-center gap-1 py-2 text-[11px] font-medium transition ${
      isActive ? 'text-violet-400' : 'text-slate-400 hover:text-white'
    }`;

  return (
    <nav className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-navy-950/95 backdrop-blur-md border-t border-white/10 grid grid-cols-4 px-2">
      <NavLink to="/" end className={linkClass}>
        <Home className="w-5 h-5" />
        <span>Home</span>
      </NavLink>
      <NavLink to="/events" className={linkClass}>
        <Calendar className="w-5 h-5" />
        <span>Events</span>
      </NavLink>
      <NavLink to={isAuthenticated ? '/dashboard/bookings' : '/login'} className={linkClass}>
        <Ticket className="w-5 h-5" />
        <span>Bookings</span>
      </NavLink>
      <NavLink to={isAuthenticated ? getDashboardPath(user.role) : '/login'} className={linkClass}>
        <User className="w-5 h-5" />
        <span>{isAuthenticated ? 'Profile' : 'Sign In'}</span>
      </NavLink>
    </nav>
  );
}
