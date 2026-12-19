import { useState } from 'react';
import { ZoomIn, ZoomOut } from 'lucide-react';

const TIER_STYLES = {
  VIP: {
    pill: 'text-violet-700 bg-violet-50 border-violet-200',
    dot: 'border-violet-500 bg-violet-50',
    avail: 'bg-white text-violet-700 border-violet-500 hover:bg-violet-50',
  },
  Gold: {
    pill: 'text-amber-700 bg-amber-50 border-amber-200',
    dot: 'border-amber-500 bg-amber-50',
    avail: 'bg-white text-amber-700 border-amber-500 hover:bg-amber-50',
  },
  Silver: {
    pill: 'text-sky-700 bg-sky-50 border-sky-200',
    dot: 'border-sky-500 bg-sky-50',
    avail: 'bg-white text-sky-700 border-sky-500 hover:bg-sky-50',
  },
  General: {
    pill: 'text-emerald-700 bg-emerald-50 border-emerald-200',
    dot: 'border-emerald-500 bg-emerald-50',
    avail: 'bg-white text-emerald-700 border-emerald-500 hover:bg-emerald-50',
  },
};

export default function SeatMap({ seats = [], selectedSeatIds = [], onToggleSeat }) {
  const [zoom, setZoom] = useState(1);

  // Order tiers from farthest/highest or cheapest-to-stage: General/Silver at back, Gold/VIP closer to stage at bottom
  const tierOrder = ['General', 'Silver', 'Gold', 'VIP'];
  const seatsByTier = tierOrder
    .map((tierName) => {
      const tierSeats = seats.filter((s) => s.tierName === tierName);
      if (tierSeats.length === 0) return null;
      const rows = tierSeats.reduce((acc, s) => {
        acc[s.row] = acc[s.row] || [];
        acc[s.row].push(s);
        return acc;
      }, {});
      return {
        tierName,
        price: tierSeats[0].price,
        rows,
      };
    })
    .filter(Boolean);

  return (
    <div className="relative space-y-5">
      {/* Top Tier Color Legend */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
        <div className="flex flex-wrap items-center gap-2">
          {seatsByTier.map((t) => {
            const st = TIER_STYLES[t.tierName] || TIER_STYLES.General;
            return (
              <span
                key={t.tierName}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-[11px] font-bold ${st.pill}`}
              >
                <span className={`w-2.5 h-2.5 rounded-sm border-2 ${st.dot}`} />
                {t.tierName} • ₹{t.price.toLocaleString('en-IN')}
              </span>
            );
          })}
        </div>

        {/* Zoom Controls */}
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setZoom((z) => Math.max(0.8, Number((z - 0.1).toFixed(1))))}
            className="w-8 h-8 rounded-full border border-slate-200 bg-white hover:bg-slate-50 flex items-center justify-center text-slate-600 shadow-sm"
            title="Zoom out"
          >
            <ZoomOut className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setZoom((z) => Math.min(1.2, Number((z + 0.1).toFixed(1))))}
            className="w-8 h-8 rounded-full border border-slate-200 bg-white hover:bg-slate-50 flex items-center justify-center text-slate-600 shadow-sm"
            title="Zoom in"
          >
            <ZoomIn className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Seat Grid Area */}
      <div className="overflow-x-auto pb-2">
        <div
          className="space-y-6 min-w-[460px] transition-transform origin-top"
          style={{ transform: `scale(${zoom})` }}
        >
          {seatsByTier.map((tier) => {
            const tierStyle = TIER_STYLES[tier.tierName] || TIER_STYLES.General;
            return (
              <div key={tier.tierName} className="space-y-2">
                {/* Centered Price Divider Line */}
                <div className="flex items-center gap-3 py-1">
                  <div className="flex-1 h-px bg-slate-200" />
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    ₹{tier.price.toLocaleString('en-IN')} {tier.tierName}
                  </span>
                  <div className="flex-1 h-px bg-slate-200" />
                </div>

                {/* Rows */}
                <div className="space-y-1.5">
                  {Object.entries(tier.rows).map(([rowLetter, rowSeats]) => {
                    // Split into 3 blocks (Left | Center | Right) like BookMyShow
                    const leftBlock = rowSeats.slice(0, 2);
                    const centerBlock = rowSeats.slice(2, 8);
                    const rightBlock = rowSeats.slice(8);

                    const renderSeat = (seat) => {
                      const isSelected = selectedSeatIds.includes(seat._id);
                      const cls = isSelected
                        ? 'bg-emerald-600 text-white border-emerald-600 shadow-sm'
                        : seat.status === 'AVAILABLE'
                        ? tierStyle.avail
                        : seat.status === 'RESERVED'
                        ? 'bg-amber-50 text-amber-400 border-amber-300 cursor-not-allowed'
                        : 'bg-slate-200 text-slate-400 border-slate-200 cursor-not-allowed';

                      return (
                        <button
                          key={seat._id}
                          type="button"
                          disabled={seat.status !== 'AVAILABLE'}
                          onClick={() => onToggleSeat(seat)}
                          title={`${seat.label} • ${seat.tierName} (₹${seat.price})`}
                          className={`w-7 h-7 rounded-[5px] border text-[11px] font-semibold transition flex items-center justify-center ${cls}`}
                        >
                          {String(seat.number).padStart(2, '0')}
                        </button>
                      );
                    };

                    return (
                      <div key={rowLetter} className="flex items-center justify-center gap-2">
                        <span className="w-6 text-xs font-semibold text-slate-400 text-left shrink-0">
                          {rowLetter}
                        </span>
                        <div className="flex items-center gap-1.5">{leftBlock.map(renderSeat)}</div>
                        <div className="w-5" aria-hidden="true" />
                        <div className="flex items-center gap-1.5">{centerBlock.map(renderSeat)}</div>
                        <div className="w-5" aria-hidden="true" />
                        <div className="flex items-center gap-1.5">{rightBlock.map(renderSeat)}</div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* BookMyShow-Style Trapezoidal Screen / Stage at Bottom */}
      <div className="pt-3 flex flex-col items-center">
        <div
          className="w-64 sm:w-80 h-7 bg-gradient-to-b from-sky-100 to-sky-50 border-2 border-sky-200 shadow-sm"
          style={{ clipPath: 'polygon(8% 0%, 92% 0%, 100% 100%, 0% 100%)' }}
        />
        <span className="mt-1.5 text-[11px] font-medium text-slate-400">
          All eyes this way please! • Stage
        </span>
      </div>

      {/* Bottom Legend Bar */}
      <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-center gap-5 text-xs text-slate-600">
        <span className="inline-flex items-center gap-1.5">
          <span className="w-4 h-4 rounded-[4px] border border-emerald-500 bg-white" /> Available
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-4 h-4 rounded-[4px] bg-slate-200 border border-slate-200" /> Sold
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-4 h-4 rounded-[4px] border border-amber-400 bg-amber-50" /> Reserved
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-4 h-4 rounded-[4px] bg-emerald-600 border border-emerald-600" /> Selected
        </span>
      </div>
    </div>
  );
}
