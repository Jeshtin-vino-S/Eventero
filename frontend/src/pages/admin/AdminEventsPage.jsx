import { useEffect, useState, useCallback } from 'react';
import { CheckCircle2, XCircle, Star, Calendar, MapPin } from 'lucide-react';
import { adminService } from '../../services/adminService';
import { useToast } from '../../context/ToastContext';
import EmptyState from '../../components/common/EmptyState';

const STATUS_BADGE = {
  PUBLISHED: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  PENDING_APPROVAL: 'bg-amber-50 text-amber-700 border-amber-200',
  REJECTED: 'bg-rose-50 text-rose-700 border-rose-200',
  DRAFT: 'bg-slate-100 text-slate-700 border-slate-200',
};

export default function AdminEventsPage() {
  const toast = useToast();
  const [events, setEvents] = useState([]);
  const [statusFilter, setStatusFilter] = useState('PENDING_APPROVAL');
  const [loading, setLoading] = useState(true);
  const [rejectTarget, setRejectTarget] = useState(null);
  const [rejectReason, setRejectReason] = useState('');

  const fetchEvents = useCallback(async () => {
    setLoading(true);
    try {
      const res = await adminService.getAllEvents({ status: statusFilter });
      setEvents(res.data.events || []);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to load events');
    } finally {
      setLoading(false);
    }
  }, [statusFilter, toast]);

  useEffect(() => {
    fetchEvents();
  }, [fetchEvents]);

  const handleApprove = async (id) => {
    try {
      await adminService.approveEvent(id);
      toast.success('Event approved and published!');
      fetchEvents();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Approval failed');
    }
  };

  const handleRejectSubmit = async (e) => {
    e.preventDefault();
    if (!rejectTarget) return;
    try {
      await adminService.rejectEvent(rejectTarget._id, rejectReason);
      toast.info('Event rejected');
      setRejectTarget(null);
      setRejectReason('');
      fetchEvents();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Rejection failed');
    }
  };

  const handleToggleFeature = async (id) => {
    try {
      const res = await adminService.toggleFeatureEvent(id);
      toast.success(res.message);
      fetchEvents();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update featured status');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-extrabold text-slate-900">Event Approvals &amp; Moderation</h2>
        <p className="text-sm text-slate-500 mt-1">Review submitted events, approve for publishing, or feature top shows.</p>
      </div>

      <div className="flex flex-wrap gap-2">
        {['PENDING_APPROVAL', 'PUBLISHED', 'REJECTED', 'DRAFT', 'ALL'].map((st) => (
          <button
            key={st}
            onClick={() => setStatusFilter(st)}
            className={`px-4 py-2 rounded-xl text-xs font-bold uppercase tracking-wider transition ${
              statusFilter === st
                ? 'bg-navy-900 text-white'
                : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
            }`}
          >
            {st.replace('_', ' ')}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="space-y-4">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="h-28 bg-white rounded-2xl border border-slate-200 animate-pulse" />
          ))}
        </div>
      ) : events.length === 0 ? (
        <EmptyState title="No events in this queue" description="Switch status tabs to inspect other events." />
      ) : (
        <div className="space-y-4">
          {events.map((ev) => (
            <div
              key={ev._id}
              className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-4"
            >
              <div className="flex flex-col sm:flex-row gap-4 min-w-0">
                <img src={ev.bannerUrl} alt={ev.title} className="w-full sm:w-32 h-24 rounded-xl object-cover shrink-0" />
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2 mb-1">
                    <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${STATUS_BADGE[ev.status]}`}>
                      {ev.status.replace('_', ' ')}
                    </span>
                    <span className="text-xs text-slate-500">{ev.category?.name}</span>
                  </div>
                  <h3 className="text-lg font-bold text-slate-900 truncate">{ev.title}</h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Organizer: <strong>{ev.organizer?.organizationName || ev.organizer?.name}</strong> ({ev.organizer?.email})
                  </p>
                  <div className="mt-1 flex flex-wrap items-center gap-4 text-xs text-slate-500">
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5" />
                      {new Date(ev.startDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5" /> {ev.venue?.city}
                    </span>
                    <span>Capacity: {ev.totalCapacity}</span>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                {ev.status === 'PUBLISHED' && (
                  <button
                    onClick={() => handleToggleFeature(ev._id)}
                    className={`px-3.5 py-2 rounded-xl text-xs font-semibold border inline-flex items-center gap-1.5 transition ${
                      ev.isFeatured
                        ? 'bg-amber-50 text-amber-700 border-amber-300'
                        : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    <Star className={`w-3.5 h-3.5 ${ev.isFeatured ? 'fill-amber-400 text-amber-500' : ''}`} />
                    {ev.isFeatured ? 'Featured' : 'Feature'}
                  </button>
                )}
                {ev.status !== 'PUBLISHED' && (
                  <button
                    onClick={() => handleApprove(ev._id)}
                    className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold inline-flex items-center gap-1.5 transition"
                  >
                    <CheckCircle2 className="w-4 h-4" /> Approve
                  </button>
                )}
                {ev.status !== 'REJECTED' && (
                  <button
                    onClick={() => {
                      setRejectTarget(ev);
                      setRejectReason('');
                    }}
                    className="px-4 py-2 rounded-xl border border-rose-200 hover:bg-rose-50 text-rose-600 text-xs font-semibold inline-flex items-center gap-1.5 transition"
                  >
                    <XCircle className="w-4 h-4" /> Reject
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Reject Reason Modal */}
      {rejectTarget && (
        <div className="fixed inset-0 z-50 bg-navy-950/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4">
            <h3 className="text-lg font-bold text-slate-900">Reject Event</h3>
            <p className="text-xs text-slate-500">
              Provide a reason for rejecting <strong>{rejectTarget.title}</strong>:
            </p>
            <form onSubmit={handleRejectSubmit} className="space-y-4">
              <textarea
                rows={3}
                required
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
                placeholder="e.g. Missing venue verification or incomplete ticket details"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-rose-500"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setRejectTarget(null)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-sm font-medium text-slate-600"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-sm font-semibold"
                >
                  Confirm Rejection
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
