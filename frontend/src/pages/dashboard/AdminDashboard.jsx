import { useEffect, useState } from 'react';
import { Users, Building2, Calendar, IndianRupee, Download, Activity } from 'lucide-react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';
import { dashboardService } from '../../services/dashboardService';
import { phase5Service } from '../../services/phase5Service';
import { useToast } from '../../context/ToastContext';
import { DashboardSkeleton } from '../../components/common/LoadingSkeleton';

export default function AdminDashboard() {
  const toast = useToast();
  const [data, setData] = useState(null);
  const [analytics, setAnalytics] = useState({ revenueTrend: [], activityLogs: [] });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([dashboardService.getAdminDashboard(), phase5Service.getAdminAnalytics()])
      .then(([dashRes, anaRes]) => {
        setData(dashRes.data);
        setAnalytics(anaRes.data || { revenueTrend: [], activityLogs: [] });
      })
      .catch((err) => toast.error(err.response?.data?.message || 'Failed to load admin dashboard'))
      .finally(() => setLoading(false));
  }, [toast]);

  if (loading) return <DashboardSkeleton />;

  const stats = [
    { label: 'Total Users', value: data?.stats?.totalUsers ?? 0, icon: Users, color: 'text-violet-600 bg-violet-100' },
    { label: 'Organizers', value: data?.stats?.totalOrganizers ?? 0, icon: Building2, color: 'text-cyan-600 bg-cyan-100' },
    { label: 'Events', value: data?.stats?.totalEvents ?? 0, icon: Calendar, color: 'text-emerald-600 bg-emerald-100' },
    { label: 'Revenue', value: `₹${(data?.stats?.platformRevenue ?? 0).toLocaleString('en-IN')}`, icon: IndianRupee, color: 'text-amber-600 bg-amber-100' },
  ];

  return (
    <div className="space-y-7">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-extrabold text-slate-900">Admin Dashboard</h2>
          <p className="text-sm text-slate-500 mt-1">Platform Overview &amp; Management</p>
        </div>
        <button
          onClick={() => phase5Service.downloadCsvReport('/admin/export-bookings', 'eventora-platform-bookings.csv')}
          className="px-4 py-2.5 rounded-xl bg-navy-900 hover:bg-violet-600 text-white text-sm font-semibold inline-flex items-center gap-2 transition"
        >
          <Download className="w-4 h-4" /> Export Platform Report (CSV)
        </button>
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

      {/* Revenue Analytics + Recent Activities */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200/80 p-6 shadow-sm">
          <h3 className="text-base font-bold text-slate-900 mb-4">Revenue Analytics</h3>
          {analytics.revenueTrend.length === 0 ? (
            <div className="h-60 flex items-center justify-center text-sm text-slate-400">
              No confirmed revenue data yet.
            </div>
          ) : (
            <div className="h-60">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={analytics.revenueTrend}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="date" tick={{ fontSize: 12 }} />
                  <YAxis tick={{ fontSize: 12 }} />
                  <Tooltip />
                  <Bar dataKey="revenue" fill="#6D28D9" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-sm">
          <h3 className="text-base font-bold text-slate-900 mb-4 flex items-center gap-2">
            <Activity className="w-4 h-4 text-violet-600" /> Recent Activities
          </h3>
          <div className="space-y-3 max-h-60 overflow-y-auto">
            {analytics.activityLogs.length === 0 ? (
              <p className="text-sm text-slate-400">No activity logs recorded yet.</p>
            ) : (
              analytics.activityLogs.map((log) => (
                <div key={log._id} className="text-xs border-l-2 border-violet-500 pl-3 py-0.5">
                  <p className="font-bold text-slate-800">{log.action.replace(/_/g, ' ')}</p>
                  <p className="text-slate-500">{log.details}</p>
                  <p className="text-[10px] text-slate-400 mt-0.5">
                    {new Date(log.createdAt).toLocaleString('en-IN')}
                  </p>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Recent Events & Registrations */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden shadow-sm">
          <div className="px-6 py-4 border-b border-slate-100">
            <h3 className="text-base font-bold text-slate-900">Recent Events</h3>
          </div>
          <div className="divide-y divide-slate-100">
            {(data?.recentEvents || []).map((ev) => (
              <div key={ev._id} className="px-6 py-3.5 flex items-center justify-between gap-4">
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-slate-900 truncate">{ev.title}</p>
                  <p className="text-xs text-slate-500">
                    {ev.organizer?.organizationName || ev.organizer?.name} • {ev.category?.name}
                  </p>
                </div>
                <span
                  className={`shrink-0 px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                    ev.status === 'PUBLISHED'
                      ? 'bg-emerald-50 text-emerald-700'
                      : ev.status === 'PENDING_APPROVAL'
                      ? 'bg-amber-50 text-amber-700'
                      : 'bg-slate-100 text-slate-700'
                  }`}
                >
                  {ev.status.replace('_', ' ')}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden shadow-sm">
          <div className="px-6 py-4 border-b border-slate-100">
            <h3 className="text-base font-bold text-slate-900">Recent Registrations</h3>
          </div>
          <div className="divide-y divide-slate-100">
            {(data?.recentUsers || []).map((u) => (
              <div key={u._id} className="px-6 py-3.5 flex items-center justify-between gap-4">
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-slate-900 truncate">{u.name}</p>
                  <p className="text-xs text-slate-500 truncate">{u.email}</p>
                </div>
                <span className="shrink-0 px-2.5 py-0.5 rounded-md text-xs font-bold bg-violet-50 text-violet-700">
                  {u.role}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
