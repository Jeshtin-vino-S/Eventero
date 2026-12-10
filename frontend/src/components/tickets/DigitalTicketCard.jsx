import { Download, Calendar, MapPin, Ticket as TicketIcon } from 'lucide-react';

export default function DigitalTicketCard({ ticket }) {
  const event = ticket.event || {};
  const bookingRef = ticket.booking?.bookingRef || '';

  const handleDownload = () => {
    const canvas = document.createElement('canvas');
    canvas.width = 720;
    canvas.height = 420;
    const ctx = canvas.getContext('2d');

    // Background
    ctx.fillStyle = '#0D1226';
    ctx.fillRect(0, 0, 720, 420);

    // White ticket body
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(24, 24, 672, 372);

    // Left accent bar
    ctx.fillStyle = '#6D28D9';
    ctx.fillRect(24, 24, 14, 372);

    // Header
    ctx.fillStyle = '#0D1226';
    ctx.font = 'bold 24px sans-serif';
    ctx.fillText('EVENTORA DIGITAL TICKET', 60, 72);

    ctx.fillStyle = '#6D28D9';
    ctx.font = 'bold 20px sans-serif';
    ctx.fillText(event.title || 'Event Ticket', 60, 118);

    ctx.fillStyle = '#475569';
    ctx.font = '15px sans-serif';
    const dateStr = event.startDate
      ? new Date(event.startDate).toLocaleString('en-IN', {
          day: 'numeric',
          month: 'short',
          year: 'numeric',
          hour: '2-digit',
          minute: '2-digit',
        })
      : '';
    ctx.fillText(`Date: ${dateStr}`, 60, 155);
    ctx.fillText(`Venue: ${event.venue?.name || ''}, ${event.venue?.city || ''}`, 60, 185);

    ctx.fillStyle = '#0D1226';
    ctx.font = 'bold 16px sans-serif';
    ctx.fillText(`Tier: ${ticket.tierName}${ticket.seatLabel ? `  |  Seat: ${ticket.seatLabel}` : ''}`, 60, 232);

    ctx.fillStyle = '#475569';
    ctx.font = '14px monospace';
    ctx.fillText(`Ticket Code: ${ticket.ticketCode}`, 60, 270);
    if (bookingRef) {
      ctx.fillText(`Booking Ref: ${bookingRef}`, 60, 296);
    }
    ctx.fillText(`Status: ${ticket.status}`, 60, 324);

    // Draw QR code
    const qrImg = new Image();
    qrImg.onload = () => {
      ctx.drawImage(qrImg, 470, 95, 195, 195);
      ctx.fillStyle = '#0D1226';
      ctx.font = 'bold 12px monospace';
      ctx.fillText(ticket.ticketCode, 515, 315);

      const link = document.createElement('a');
      link.download = `EVENTORA-${ticket.ticketCode}.png`;
      link.href = canvas.toDataURL('image/png');
      link.click();
    };
    qrImg.src = ticket.qrDataUrl;
  };

  const statusConfig = {
    VALID: { label: 'Valid Ticket', cls: 'bg-emerald-100 text-emerald-700' },
    USED: { label: 'Checked In', cls: 'bg-amber-100 text-amber-700' },
    CANCELLED: { label: 'Cancelled', cls: 'bg-rose-100 text-rose-700' },
  };
  const st = statusConfig[ticket.status] || statusConfig.VALID;

  return (
    <div className="bg-white rounded-3xl border border-slate-200/80 shadow-md overflow-hidden flex flex-col sm:flex-row">
      {/* Left Event Strip */}
      <div className="sm:w-48 bg-navy-900 text-white p-5 flex flex-col justify-between relative overflow-hidden">
        {event.bannerUrl && (
          <img
            src={event.bannerUrl}
            alt={event.title}
            className="absolute inset-0 w-full h-full object-cover opacity-30"
          />
        )}
        <div className="relative z-10">
          <div className="flex items-center gap-2 font-extrabold text-sm">
            <TicketIcon className="w-4 h-4 text-violet-400" />
            <span>EVENTORA</span>
          </div>
          <span className="inline-block mt-3 px-2.5 py-0.5 rounded-md bg-violet-600/80 text-[11px] font-bold">
            {ticket.tierName}
          </span>
          {ticket.seatLabel && (
            <p className="mt-2 text-lg font-extrabold text-cyan-300">Seat {ticket.seatLabel}</p>
          )}
        </div>
        <div className="relative z-10 pt-4 text-[11px] text-slate-300 font-mono">
          {ticket.ticketCode}
        </div>
      </div>

      {/* Center Details */}
      <div className="flex-1 p-5 flex flex-col justify-between border-b sm:border-b-0 sm:border-r border-dashed border-slate-200">
        <div>
          <div className="flex items-center justify-between gap-2 mb-2">
            <span className={`px-3 py-1 rounded-full text-xs font-bold ${st.cls}`}>{st.label}</span>
            {bookingRef && <span className="text-xs font-mono text-slate-400">{bookingRef}</span>}
          </div>
          <h3 className="text-lg font-extrabold text-slate-900">{event.title}</h3>
          <div className="mt-2 space-y-1 text-xs text-slate-500">
            <p className="flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 text-violet-500" />
              {event.startDate &&
                new Date(event.startDate).toLocaleString('en-IN', {
                  day: 'numeric',
                  month: 'short',
                  year: 'numeric',
                  hour: '2-digit',
                  minute: '2-digit',
                })}
            </p>
            <p className="flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-violet-500" />
              {event.venue?.name}, {event.venue?.city}
            </p>
          </div>
        </div>

        <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between">
          <span className="text-[11px] text-slate-400">
            {ticket.checkedInAt
              ? `Checked in: ${new Date(ticket.checkedInAt).toLocaleString('en-IN')}`
              : 'Present QR code at venue entry'}
          </span>
          <button
            type="button"
            onClick={handleDownload}
            className="px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 text-white text-xs font-semibold inline-flex items-center gap-1.5 transition"
          >
            <Download className="w-3.5 h-3.5" /> Download Ticket
          </button>
        </div>
      </div>

      {/* Right QR Code */}
      <div className="p-5 flex flex-col items-center justify-center bg-slate-50/70 sm:w-48 shrink-0">
        <img src={ticket.qrDataUrl} alt={ticket.ticketCode} className="w-32 h-32 rounded-xl bg-white p-1.5 shadow-sm" />
        <span className="mt-2 text-[11px] font-mono font-bold text-slate-600">{ticket.ticketCode}</span>
      </div>
    </div>
  );
}
