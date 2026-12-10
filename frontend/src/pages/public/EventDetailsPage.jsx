import { useEffect, useState } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import { Calendar, Clock, MapPin, Building2, Ticket, ArrowLeft, CheckCircle2, BellPlus } from 'lucide-react';
import { eventService } from '../../services/eventService';
import { phase5Service } from '../../services/phase5Service';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';

export default function EventDetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  const toast = useToast();
  const [event, setEvent] = useState(null);
  const [ticketTypes, setTicketTypes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchDetails = async () => {
      setLoading(true);
      setError('');
      try {
        const res = await eventService.getEventById(id);
        setEvent(res.data.event);
        setTicketTypes(res.data.ticketTypes || []);
      } catch (err) {
        setError(err.response?.data?.message || 'Event not found');
      } finally {
        setLoading(false);
      }
    };
    fetchDetails();
  }, [id]);

  if (loading) {
    return (
      <div className="max-w-6xl mx-auto px-4 py-12 animate-pulse space-y-6">
        <div className="h-80 bg-slate-200 rounded-3xl" />
        <div className="h-10 w-1/2 bg-slate-200 rounded" />
        <div className="h-32 bg-slate-200 rounded-2xl" />
      </div>
    );
  }

  if (error || !event) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-20 text-center">
        <h2 className="text-2xl font-bold text-slate-900">{error || 'Event not found'}</h2>
        <Link
          to="/events"
          className="inline-flex items-center gap-2 mt-6 px-5 py-2.5 rounded-xl bg-indigo-600 text-white text-sm font-semibold"
        >
          <ArrowLeft className="w-4 h-4" /> Back to Events
        </Link>
      </div>
    );
  }

  const start = new Date(event.startDate);
  const end = new Date(event.endDate);

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <Link
        to="/events"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-indigo-600 mb-6"
      >
        <ArrowLeft className="w-4 h-4" /> Back to Events
      </Link>

      {/* Banner */}
      <div className="relative h-72 sm:h-96 rounded-3xl overflow-hidden bg-navy-900 shadow-xl">
        <img src={event.bannerUrl} alt={event.title} className="w-full h-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-navy-950/90 via-navy-950/30 to-transparent" />
        <div className="absolute bottom-6 left-6 right-6 text-white">
          <span className="px-3 py-1 rounded-full text-xs font-semibold bg-indigo-600 text-white">
            {event.category?.name}
          </span>
          <h1 className="mt-3 text-2xl sm:text-4xl font-extrabold">{event.title}</h1>
        </div>
      </div>

      <div className="mt-8 grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left Details */}
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white rounded-2xl border border-slate-200 p-6 grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div className="flex items-start gap-3">
              <Calendar className="w-5 h-5 text-indigo-600 mt-0.5" />
              <div>
                <p className="text-xs font-semibold uppercase text-slate-400">Date</p>
                <p className="text-sm font-semibold text-slate-900">
                  {start.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'long', year: 'numeric' })}
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Clock className="w-5 h-5 text-indigo-600 mt-0.5" />
              <div>
                <p className="text-xs font-semibold uppercase text-slate-400">Time</p>
                <p className="text-sm font-semibold text-slate-900">
                  {start.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })} –{' '}
                  {end.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <MapPin className="w-5 h-5 text-indigo-600 mt-0.5" />
              <div>
                <p className="text-xs font-semibold uppercase text-slate-400">Venue</p>
                <p className="text-sm font-semibold text-slate-900">{event.venue?.name}</p>
                <p className="text-xs text-slate-500">
                  {event.venue?.address}, {event.venue?.city}, {event.venue?.state}
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Building2 className="w-5 h-5 text-indigo-600 mt-0.5" />
              <div>
                <p className="text-xs font-semibold uppercase text-slate-400">Organizer</p>
                <p className="text-sm font-semibold text-slate-900">
                  {event.organizer?.organizationName || event.organizer?.name}
                </p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-6">
            <h2 className="text-xl font-bold text-slate-900 mb-3">About this Event</h2>
            <p className="text-slate-600 leading-relaxed whitespace-pre-line">{event.description}</p>
          </div>
        </div>

        {/* Right Ticket Tiers */}
        <div className="space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200 p-6 sticky top-24">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                <Ticket className="w-5 h-5 text-indigo-600" />
                Available Tickets
              </h2>
              <span className="text-xs font-medium px-2.5 py-1 rounded-lg bg-slate-100 text-slate-600">
                {event.seatingType === 'RESERVED_SEATING' ? 'Reserved Seating' : 'General Admission'}
              </span>
            </div>

            <div className="space-y-3">
              {ticketTypes.map((tt) => (
                <div
                  key={tt._id}
                  className="p-4 rounded-xl border border-slate-200 hover:border-indigo-400 transition"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-slate-900">{tt.name}</span>
                    <span className="text-lg font-extrabold text-indigo-600">
                      ₹{tt.price.toLocaleString('en-IN')}
                    </span>
                  </div>
                  {tt.description && <p className="text-xs text-slate-500 mt-1">{tt.description}</p>}
                  {tt.perks?.length > 0 && (
                    <ul className="mt-2.5 space-y-1">
                      {tt.perks.map((perk) => (
                        <li key={perk} className="flex items-center gap-1.5 text-xs text-slate-600">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                          {perk}
                        </li>
                      ))}
                    </ul>
                  )}
                  <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center justify-between text-xs">
                    <span className="text-slate-500">{tt.availableQuantity} left</span>
                    {tt.availableQuantity > 0 ? (
                      <button
                        onClick={() => navigate(`/events/${event._id}/book`)}
                        className="px-4 py-1.5 rounded-lg bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 text-white font-semibold transition"
                      >
                        Book Now
                      </button>
                    ) : (
                      <button
                        onClick={async () => {
                          if (!isAuthenticated) return navigate('/login');
                          try {
                            const res = await phase5Service.joinWaitlist(event._id);
                            toast.success(res.message);
                          } catch (err) {
                            toast.error(err.response?.data?.message || 'Could not join waitlist');
                          }
                        }}
                        className="px-3.5 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-navy-950 font-semibold inline-flex items-center gap-1 transition"
                      >
                        <BellPlus className="w-3.5 h-3.5" /> Join Waitlist
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
