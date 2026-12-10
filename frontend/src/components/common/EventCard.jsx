import { useState } from 'react';
import { Link } from 'react-router-dom';
import { MapPin, Clock, Heart, Ticket } from 'lucide-react';

export default function EventCard({ event }) {
  const [liked, setLiked] = useState(false);

  const start = new Date(event.startDate);
  const end = new Date(event.endDate);
  const month = start.toLocaleDateString('en-IN', { month: 'short' }).toUpperCase();
  const day = start.toLocaleDateString('en-IN', { day: '2-digit' });
  const timeRange = `${start.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' })} – ${end.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' })}`;
  const remaining = Math.max(0, (event.totalCapacity || 0) - (event.ticketsSold || 0));

  return (
    <Link
      to={`/events/${event.slug || event._id}`}
      className="group bg-white rounded-2xl border border-slate-200/70 overflow-hidden shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-300 flex flex-col"
    >
      <div className="relative h-44 overflow-hidden bg-gradient-to-br from-navy-900 via-indigo-950 to-violet-900">
        {event.bannerUrl && (
          <img
            src={event.bannerUrl}
            alt={event.title}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-navy-950/60 via-transparent to-transparent" />

        {/* Date Pill */}
        <div className="absolute bottom-3 left-3 bg-white rounded-xl px-2.5 py-1.5 text-center shadow-md leading-tight min-w-[46px]">
          <span className="block text-[10px] font-bold text-violet-600 uppercase">{month}</span>
          <span className="block text-base font-extrabold text-slate-900">{day}</span>
        </div>

        {/* Favorite Heart */}
        <button
          type="button"
          onClick={(e) => {
            e.preventDefault();
            setLiked(!liked);
          }}
          className="absolute top-3 right-3 w-8 h-8 rounded-full bg-white/90 hover:bg-white flex items-center justify-center shadow transition"
          aria-label="Save event"
        >
          <Heart className={`w-4 h-4 ${liked ? 'fill-rose-500 text-rose-500' : 'text-slate-600'}`} />
        </button>

        {/* Category Pill */}
        <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-navy-950/75 text-white backdrop-blur-sm">
          {event.category?.name || 'Event'}
        </span>
      </div>

      <div className="p-4 flex-1 flex flex-col">
        <h3 className="text-base font-bold text-slate-900 group-hover:text-violet-600 transition-colors line-clamp-1">
          {event.title}
        </h3>

        <div className="mt-2 space-y-1 text-xs text-slate-500">
          <div className="flex items-center gap-1.5">
            <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <span className="truncate">
              {event.venue?.city}, {event.venue?.country || 'India'}
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <span className="truncate">{timeRange}</span>
          </div>
        </div>

        <div className="mt-auto pt-3 border-t border-slate-100 flex items-center justify-between">
          <p className="text-sm font-extrabold text-slate-900">
            {event.minPrice === 0 ? 'Free' : `₹${event.minPrice?.toLocaleString('en-IN')}`}{' '}
            <span className="text-xs font-medium text-slate-400">onwards</span>
          </p>
          <div className="flex items-center gap-1 text-xs font-semibold text-slate-500">
            <Ticket className="w-3.5 h-3.5 text-violet-500" />
            <span>{remaining} left</span>
          </div>
        </div>
      </div>
    </Link>
  );
}
