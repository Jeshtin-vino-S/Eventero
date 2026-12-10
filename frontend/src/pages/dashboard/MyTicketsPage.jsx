import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ticketService } from '../../services/ticketService';
import { useToast } from '../../context/ToastContext';
import DigitalTicketCard from '../../components/tickets/DigitalTicketCard';
import EmptyState from '../../components/common/EmptyState';

export default function MyTicketsPage() {
  const [searchParams] = useSearchParams();
  const bookingId = searchParams.get('bookingId');
  const toast = useToast();

  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    ticketService
      .getMyTickets(bookingId)
      .then((res) => setTickets(res.data.tickets || []))
      .catch((err) => toast.error(err.response?.data?.message || 'Failed to load QR tickets'))
      .finally(() => setLoading(false));
  }, [bookingId, toast]);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-extrabold text-slate-900">My QR Tickets</h2>
          <p className="text-sm text-slate-500 mt-1">
            Download your digital passes or present the QR code at venue check-in.
          </p>
        </div>
        {bookingId && (
          <Link to="/dashboard/tickets" className="text-sm font-semibold text-violet-600 hover:text-violet-500">
            Show All Tickets
          </Link>
        )}
      </div>

      {loading ? (
        <div className="space-y-4">
          {[...Array(2)].map((_, i) => (
            <div key={i} className="h-44 bg-white rounded-3xl border border-slate-200 animate-pulse" />
          ))}
        </div>
      ) : tickets.length === 0 ? (
        <EmptyState
          title="No QR tickets yet"
          description="Confirm a booking to generate your digital QR tickets."
          action={
            <Link to="/events" className="px-5 py-2.5 rounded-xl bg-violet-600 text-white text-sm font-semibold">
              Explore Events
            </Link>
          }
        />
      ) : (
        <div className="space-y-4">
          {tickets.map((t) => (
            <DigitalTicketCard key={t._id} ticket={t} />
          ))}
        </div>
      )}
    </div>
  );
}
