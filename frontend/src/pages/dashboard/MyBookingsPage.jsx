import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Ticket, Calendar, MapPin, XCircle, QrCode } from 'lucide-react';
import { bookingService } from '../../services/bookingService';
import { useToast } from '../../context/ToastContext';
import EmptyState from '../../components/common/EmptyState';

const STATUS_BADGE = {
  CONFIRMED: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  PENDING: 'bg-amber-50 text-amber-700 border-amber-200',
  CANCELLED: 'bg-slate-100 text-slate-600 border-slate-200',
  FAILED: 'bg-rose-50 text-rose-700 border-rose-200',
  EXPIRED: 'bg-rose-50 text-rose-700 border-rose-200',
};

export default function MyBookingsPage() {
  const toast = useToast();
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchBookings = useCallback(async () => {
    setLoading(true);
    try {
      const res = await bookingService.getMyBookings();
      setBookings(res.data.bookings || []);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to load bookings');
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    fetchBookings();
  }, [fetchBookings]);

  const handleCancel = async (b) => {
    if (!window.confirm(`Cancel booking ${b.bookingRef}? Seats will be released.`)) return;
    try {
      await bookingService.cancelBooking(b._id, 'User requested cancellation');
      toast.success('Booking cancelled');
      fetchBookings();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not cancel booking');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-extrabold text-slate-900">My Bookings</h2>
        <p className="text-sm text-slate-500 mt-1">View your ticket reservations, payment history, and cancellations.</p>
      </div>

      {loading ? (
        <div className="space-y-4">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="h-28 bg-white rounded-2xl border border-slate-200 animate-pulse" />
          ))}
        </div>
      ) : bookings.length === 0 ? (
        <EmptyState
          title="No bookings yet"
          description="Explore upcoming events and book your first ticket!"
          action={
            <Link to="/events" className="px-5 py-2.5 rounded-xl bg-violet-600 text-white text-sm font-semibold">
              Explore Events
            </Link>
          }
        />
      ) : (
        <div className="space-y-4">
          {bookings.map((b) => {
            const canCancel =
              b.status === 'CONFIRMED' && b.event?.startDate && new Date(b.event.startDate) > new Date();
            return (
              <div
                key={b._id}
                className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-4"
              >
                <div className="flex flex-col sm:flex-row gap-4 min-w-0">
                  {b.event?.bannerUrl && (
                    <img src={b.event.bannerUrl} alt={b.event.title} className="w-full sm:w-28 h-20 rounded-xl object-cover shrink-0" />
                  )}
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2 mb-1">
                      <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${STATUS_BADGE[b.status]}`}>
                        {b.status}
                      </span>
                      <span className="text-xs font-mono font-semibold text-slate-500">{b.bookingRef}</span>
                    </div>
                    <h3 className="text-base font-bold text-slate-900 truncate">{b.event?.title}</h3>
                    <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-slate-500">
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="w-3.5 h-3.5" />
                        {b.event?.startDate &&
                          new Date(b.event.startDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5" /> {b.event?.venue?.city}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Ticket className="w-3.5 h-3.5 text-violet-500" />
                        {b.items.map((i) => `${i.quantity}× ${i.name}`).join(', ')}
                      </span>
                      {b.seatLabels?.length > 0 && (
                        <span className="font-semibold text-violet-600">Seats: {b.seatLabels.join(', ')}</span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  <div className="text-right">
                    <p className="text-xs text-slate-400">Total Paid</p>
                    <p className="text-lg font-extrabold text-slate-900">₹{b.totalAmount.toLocaleString('en-IN')}</p>
                  </div>
                  {b.status === 'CONFIRMED' && (
                    <Link
                      to={`/dashboard/tickets?bookingId=${b._id}`}
                      className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 text-white text-xs font-semibold inline-flex items-center gap-1.5 transition"
                    >
                      <QrCode className="w-4 h-4" /> QR Ticket
                    </Link>
                  )}
                  {canCancel && (
                    <button
                      onClick={() => handleCancel(b)}
                      className="px-3.5 py-2 rounded-xl border border-rose-200 hover:bg-rose-50 text-rose-600 text-xs font-semibold inline-flex items-center gap-1.5 transition"
                    >
                      <XCircle className="w-4 h-4" /> Cancel
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
