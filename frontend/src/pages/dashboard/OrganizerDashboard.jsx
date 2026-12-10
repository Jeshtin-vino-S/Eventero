import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Calendar, Ticket, IndianRupee, Users, Download } from 'lucide-react';
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';
import { dashboardService } from '../../services/dashboardService';
import { phase5Service } from '../../services/phase5Service';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { DashboardSkeleton } from '../../components/common/LoadingSkeleton';

const STATUS_BADGE = {
  PUBLISHED: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  PENDING_APPROVAL: 'bg-amber-50 text-amber-700 border-amber-200',
  REJECTED: 'bg-rose-50 text-rose-700 border-rose-200',
  DRAFT: 'bg-slate-100 text-slate-700 border-slate-200',
};

export default function OrganizerDashboard() {
  const { user } = useAuth();
  const toast = useToast();
  const [data, setData] = useState(null);
  const [analytics, setAnalytics] = useState({ salesTrend: [], topEvent: null });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([dashboardService.getOrganizerDashboard(), phase5Service.getOrganizerAnalytics()])
      .then(([dashRes, anaRes]) => {
        setData(dashRes.data);
        setAnalytics(anaRes.data || { salesTrend: [], topEvent: null });
      })
      .catch((err) => toast.error(err.response?.data?.message || 'Failed to load organizer dashboard'))
      .finally(() => setLoading(false));
  }, [toast]);

  if (loading) return <DashboardSkeleton />;

  const stats = [
    { label: 'Total Events', value: data?.stats?.totalEvents ?? 0, icon: Calendar, color: 'text-violet-600 bg-violet-100' },
    { label: 'Tickets Sold', value: data?.stats?.ticketsSold ?? 0, icon: Ticket, color: 'text-blue-600 bg-blue-100' },
    { label: 'Total Revenue', value: `₹${(data?.stats?.totalRevenue ?? 0).toLocaleString('en-IN')}`, icon: IndianRupee, color: 'text-emerald-600 bg-emerald-100' },
    { label: 'Total Capacity', value: data?.stats?.totalCapacity ?? 0, icon: Users, color: 'text-amber-600 bg-amber-100' },
  ];

  return (
    <div className="space-y-7">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-extrabold text-slate-900">Organizer Dashboard</h2>
          <p className="text-sm text-slate-500 mt-1">
            {user?.organizationName || user?.name} — Track your events and sales performance
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() =>
              phase5Service.downloadCsvReport('/dashboard/organizer/export', 'eventora-organizer-bookings.csv')
            }
            className="px-4 py-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-sm font-semibold inline-flex items-center gap-2 transition"
          >
            <Download className="w-4 h-4" /> Export CSV
          </button>
          <Link
            to="/organizer/events/new"
            className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 text-white text-sm font-semibold shadow-md shadow-violet-600/20 transition"
          >
            + Create Event
          </Link>
        </div>
      </div>

      {/* 4 Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((s) => {
          const Icon = s.icon;
          return (
            <div key={s.label} className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm">
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center mb-3 ${s.color}`}>
                <Icon className="w-5 h-5" />
              </div>
              <p className="text-2xl font-extrabold text-slate-900">{s.value}</p>
              <p className="text-xs font-medium text-slate-500 mt-0.5">{s.label}</p>
            </div>
          );
        })}
      </div>

      {/* Analytics Row: Ticket Sales Overview + Top Event */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200/80 p-6 shadow-sm">
          <h3 className="text-base font-bold text-slate-900 mb-4">Ticket Sales Overview</h3>
          {analytics.salesTrend.length === 0 ? (
            <div className="h-56 flex items-center justify-center text-sm text-slate-400">
              No confirmed bookings yet to chart.
            </div>
          ) : (
            <div className="h-56">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={analytics.salesTrend}>
                  <defs>
                    <linearGradient id="salesGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#6D28D9" stopOpacity={0.35} />
                      <stop offset="95%" stopColor="#6D28D9" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="date" tick={{ fontSize: 12 }} />
                  <YAxis tick={{ fontSize: 12 }} />
                  <Tooltip />
                  <Area type="monotone" dataKey="revenue" stroke="#6D28D9" strokeWidth={2.5} fill="url(#salesGrad)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-sm flex flex-col justify-between">
          <h3 className="text-base font-bold text-slate-900 mb-3">Top Event</h3>
          {analytics.topEvent ? (
            <div className="space-y-3">
              {analytics.topEvent.bannerUrl && (
                <img
                  src={analytics.topEvent.bannerUrl}
                  alt={analytics.topEvent.title}
                  className="w-full h-32 rounded-xl object-cover"
                />
              )}
              <div>
                <p className="font-bold text-slate-900 line-clamp-1">{analytics.topEvent.title}</p>
                <p className="text-xs text-slate-500 mt-1">
                  <strong>{analytics.topEvent.ticketsSold}</strong> / {analytics.topEvent.totalCapacity} tickets sold
                </p>
              </div>
            </div>
          ) : (
            <p className="text-sm text-slate-400">No events yet.</p>
          )}
        </div>
      </div>

      {/* My Events Table */}
      <div className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden shadow-sm">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
          <h3 className="text-base font-bold text-slate-900">My Events</h3>
          <span className="text-xs font-medium text-slate-400">
            Published: {data?.stats?.publishedEvents ?? 0} • Pending: {data?.stats?.pendingEvents ?? 0}
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-slate-500 text-xs uppercase">
              <tr>
                <th className="px-6 py-3 font-semibold">Event</th>
                <th className="px-6 py-3 font-semibold">Category</th>
                <th className="px-6 py-3 font-semibold">Date</th>
                <th className="px-6 py-3 font-semibold">Sold / Capacity</th>
                <th className="px-6 py-3 font-semibold">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {(data?.events || []).map((ev) => (
                <tr key={ev._id} className="hover:bg-slate-50/70">
                  <td className="px-6 py-4 font-semibold text-slate-900">{ev.title}</td>
                  <td className="px-6 py-4 text-slate-600">{ev.category?.name}</td>
                  <td className="px-6 py-4 text-slate-600">
                    {new Date(ev.startDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                  </td>
                  <td className="px-6 py-4 text-slate-600">
                    {ev.ticketsSold} / {ev.totalCapacity}
                  </td>
                  <td className="px-6 py-4">
                    <span
                      className={`px-2.5 py-1 rounded-full text-xs font-semibold border ${
                        STATUS_BADGE[ev.status] || STATUS_BADGE.DRAFT
                      }`}
                    >
                      {ev.status.replace('_', ' ')}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
