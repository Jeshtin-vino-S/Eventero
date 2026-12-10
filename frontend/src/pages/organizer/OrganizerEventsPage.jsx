import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Edit3, Trash2, Send, Calendar, MapPin, AlertTriangle } from 'lucide-react';
import { organizerService } from '../../services/organizerService';
import { useToast } from '../../context/ToastContext';
import EmptyState from '../../components/common/EmptyState';

const STATUS_BADGE = {
  PUBLISHED: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  PENDING_APPROVAL: 'bg-amber-50 text-amber-700 border-amber-200',
  REJECTED: 'bg-rose-50 text-rose-700 border-rose-200',
  DRAFT: 'bg-slate-100 text-slate-700 border-slate-200',
};

export default function OrganizerEventsPage() {
  const toast = useToast();
  const [events, setEvents] = useState([]);
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [loading, setLoading] = useState(true);

  const fetchEvents = useCallback(async () => {
    setLoading(true);
    try {
      const res = await organizerService.getMyEvents(statusFilter);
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

  const handleDelete = async (event) => {
    if (!window.confirm(`Delete "${event.title}"? This action cannot be undone.`)) return;
    try {
      await organizerService.deleteEvent(event._id);
      toast.success('Event deleted');
      fetchEvents();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not delete event');
    }
  };

  const handleSubmitForApproval = async (event) => {
    try {
      await organizerService.submitEvent(event._id);
      toast.success('Event submitted for admin approval');
      fetchEvents();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to submit event');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-extrabold text-slate-900">My Events</h2>
          <p className="text-sm text-slate-500 mt-1">Create, manage, and submit your events for approval.</p>
        </div>
        <Link
          to="/organizer/events/new"
          className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 text-white text-sm font-semibold shadow-md shadow-violet-600/20 inline-flex items-center gap-2 transition"
        >
          <Plus className="w-4 h-4" /> Create Event
        </Link>
      </div>

      {/* Status Filter Tabs */}
      <div className="flex flex-wrap gap-2">
        {['ALL', 'PUBLISHED', 'PENDING_APPROVAL', 'DRAFT', 'REJECTED'].map((st) => (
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
            <div key={i} className="h-32 bg-white rounded-2xl border border-slate-200 animate-pulse" />
          ))}
        </div>
      ) : events.length === 0 ? (
        <EmptyState
          title="No events found"
          description="Create your first event to start selling tickets on EVENTORA."
          action={
            <Link
              to="/organizer/events/new"
              className="px-5 py-2.5 rounded-xl bg-violet-600 text-white text-sm font-semibold"
            >
              + Create Event
            </Link>
          }
        />
      ) : (
        <div className="space-y-4">
          {events.map((ev) => (
            <div
              key={ev._id}
              className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-5"
            >
              <div className="flex flex-col sm:flex-row gap-4 min-w-0">
                <img
                  src={ev.bannerUrl}
                  alt={ev.title}
                  className="w-full sm:w-36 h-24 rounded-xl object-cover shrink-0 bg-navy-900"
                />
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2 mb-1">
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${
                        STATUS_BADGE[ev.status] || STATUS_BADGE.DRAFT
                      }`}
                    >
                      {ev.status.replace('_', ' ')}
                    </span>
                    <span className="text-xs font-medium text-slate-500">{ev.category?.name}</span>
                  </div>
                  <h3 className="text-lg font-bold text-slate-900 truncate">{ev.title}</h3>
                  <div className="mt-1 flex flex-wrap items-center gap-4 text-xs text-slate-500">
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5" />
                      {new Date(ev.startDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5" />
                      {ev.venue?.city}
                    </span>
                    <span>
                      Tickets: <strong>{ev.ticketsSold}</strong> / {ev.totalCapacity}
                    </span>
                    <span>
                      Price: <strong>₹{ev.minPrice} – ₹{ev.maxPrice}</strong>
                    </span>
                  </div>

                  {ev.status === 'REJECTED' && ev.rejectionReason && (
                    <div className="mt-2 inline-flex items-center gap-1.5 text-xs text-rose-700 bg-rose-50 px-3 py-1 rounded-lg border border-rose-200">
                      <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                      <span>Reason: {ev.rejectionReason}</span>
                    </div>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                {(ev.status === 'DRAFT' || ev.status === 'REJECTED') && (
                  <button
                    onClick={() => handleSubmitForApproval(ev)}
                    className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold inline-flex items-center gap-1.5 transition"
                  >
                    <Send className="w-3.5 h-3.5" /> Submit
                  </button>
                )}
                <Link
                  to={`/organizer/events/${ev._id}/edit`}
                  className="px-3.5 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold inline-flex items-center gap-1.5 transition"
                >
                  <Edit3 className="w-3.5 h-3.5" /> Edit
                </Link>
                <button
                  onClick={() => handleDelete(ev)}
                  className="px-3.5 py-2 rounded-xl border border-rose-200 hover:bg-rose-50 text-rose-600 text-xs font-semibold inline-flex items-center gap-1.5 transition"
                >
                  <Trash2 className="w-3.5 h-3.5" /> Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
