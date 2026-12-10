import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Ticket, Calendar, ShieldCheck, ArrowRight, MapPin } from 'lucide-react';
import { dashboardService } from '../../services/dashboardService';
import { authService } from '../../services/authService';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { DashboardSkeleton } from '../../components/common/LoadingSkeleton';

export default function UserDashboard() {
  const { user, updateUser } = useAuth();
  const toast = useToast();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [profileForm, setProfileForm] = useState({ name: user?.name || '', phone: user?.phone || '' });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    dashboardService
      .getUserDashboard()
      .then((res) => setData(res.data))
      .catch((err) => toast.error(err.response?.data?.message || 'Failed to load dashboard'))
      .finally(() => setLoading(false));
  }, [toast]);

  const handleProfileSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await authService.updateProfile(profileForm);
      updateUser(res.data.user);
      toast.success('Profile updated');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update profile');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <DashboardSkeleton />;

  const stats = [
    { label: 'Total Bookings', value: data?.stats?.totalBookings ?? 0, icon: Ticket, color: 'text-violet-600 bg-violet-100' },
    { label: 'Upcoming Events', value: data?.upcomingEvents?.length ?? 0, icon: Calendar, color: 'text-cyan-600 bg-cyan-100' },
    { label: 'Account Status', value: user?.isActive ? 'Active' : 'Inactive', icon: ShieldCheck, color: 'text-emerald-600 bg-emerald-100' },
  ];

  return (
    <div className="space-y-7">
      <div>
        <h2 className="text-2xl font-extrabold text-slate-900">
          Welcome back, {user?.name?.split(' ')[0]}!
        </h2>
        <p className="text-sm text-slate-500 mt-1">Explore more events and manage your bookings.</p>
      </div>

      {/* 3 Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {stats.map((s) => {
          const Icon = s.icon;
          return (
            <div key={s.label} className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm flex items-center gap-4">
              <div className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 ${s.color}`}>
                <Icon className="w-6 h-6" />
              </div>
              <div>
                <p className="text-2xl font-extrabold text-slate-900">{s.value}</p>
                <p className="text-xs font-medium text-slate-500">{s.label}</p>
              </div>
            </div>
          );
        })}
      </div>

      {/* Upcoming Events List */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-sm">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-bold text-slate-900">Upcoming Events</h3>
          <Link to="/events" className="text-sm font-semibold text-violet-600 hover:text-violet-500 flex items-center gap-1">
            View All <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="space-y-3">
          {(data?.upcomingEvents || []).map((ev) => (
            <div
              key={ev._id}
              className="p-3.5 rounded-2xl border border-slate-100 hover:border-violet-200 bg-slate-50/50 flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition"
            >
              <div className="flex items-center gap-4 min-w-0">
                <img
                  src={ev.bannerUrl}
                  alt={ev.title}
                  className="w-20 h-14 rounded-xl object-cover shrink-0"
                />
                <div className="min-w-0">
                  <h4 className="font-bold text-slate-900 truncate">{ev.title}</h4>
                  <p className="text-xs text-slate-500 mt-0.5 flex items-center gap-2">
                    <span>
                      {new Date(ev.startDate).toLocaleDateString('en-IN', {
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric',
                      })}
                    </span>
                    <span>•</span>
                    <span className="inline-flex items-center gap-1 truncate">
                      <MapPin className="w-3 h-3" /> {ev.venue?.city}
                    </span>
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-3 shrink-0">
                <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700">
                  Upcoming
                </span>
                <Link
                  to={`/events/${ev.slug || ev._id}`}
                  className="px-4 py-2 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 text-white text-xs font-semibold hover:from-violet-500 hover:to-indigo-500 transition inline-flex items-center gap-1.5"
                >
                  View Event <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Profile Quick Edit */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-sm">
        <h3 className="text-lg font-bold text-slate-900 mb-4">Profile Settings</h3>
        <form onSubmit={handleProfileSave} className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-end">
          <div>
            <label className="block text-xs font-semibold uppercase text-slate-500 mb-1">Full Name</label>
            <input
              type="text"
              required
              value={profileForm.name}
              onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase text-slate-500 mb-1">Phone</label>
            <input
              type="tel"
              value={profileForm.phone}
              onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500"
            />
          </div>
          <button
            type="submit"
            disabled={saving}
            className="px-5 py-2.5 rounded-xl bg-navy-900 hover:bg-violet-600 text-white text-sm font-semibold transition disabled:opacity-60"
          >
            {saving ? 'Saving...' : 'Update Profile'}
          </button>
        </form>
      </div>
    </div>
  );
}
