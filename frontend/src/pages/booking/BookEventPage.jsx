import { useEffect, useState } from 'react';
import { Link, useParams, useNavigate, useLocation } from 'react-router-dom';
import {
  ArrowLeft,
  Calendar,
  MapPin,
  CheckCircle2,
  ShieldCheck,
  CreditCard,
  AlertTriangle,
  Minus,
  Plus,
} from 'lucide-react';
import { bookingService } from '../../services/bookingService';
import { phase5Service } from '../../services/phase5Service';
import { useAuth } from '../../context/AuthContext';
import { useSocket } from '../../context/SocketContext';
import { useToast } from '../../context/ToastContext';
import SeatMap from '../../components/booking/SeatMap';

const loadRazorpayScript = () =>
  new Promise((resolve) => {
    if (window.Razorpay) return resolve(true);
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });

export default function BookEventPage() {
  const { id } = useParams();
  const location = useLocation();
  const { user } = useAuth();
  const { socket } = useSocket();
  const toast = useToast();
  const navigate = useNavigate();

  const [step, setStep] = useState(2); // 2: Select Seats/Tickets, 3: Payment, 4: Confirmation
  const [loading, setLoading] = useState(true);
  const [event, setEvent] = useState(null);
  const [ticketTypes, setTicketTypes] = useState([]);
  const [seats, setSeats] = useState([]);

  // Selection state (supports preselected seats from EventDetailsPage)
  const [selectedSeatIds, setSelectedSeatIds] = useState(location.state?.preselectedSeatIds || []);
  const [quantities, setQuantities] = useState({});
  const [couponInput, setCouponInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState(null);

  // Order / Payment state
  const [booking, setBooking] = useState(null);
  const [paymentOrder, setPaymentOrder] = useState(null);
  const [processing, setProcessing] = useState(false);

  useEffect(() => {
    bookingService
      .getEventSeats(id)
      .then((res) => {
        setEvent(res.data.event);
        setTicketTypes(res.data.ticketTypes || []);
        setSeats(res.data.seats || []);
      })
      .catch((err) => {
        toast.error(err.response?.data?.message || 'Failed to load event booking');
        navigate('/events');
      })
      .finally(() => setLoading(false));
  }, [id, navigate, toast]);

  useEffect(() => {
    if (!socket || !event?._id) return;
    socket.emit('event:join', event._id);
    const onAvailability = (payload) => {
      if (payload?.eventId === event._id) {
        bookingService.getEventSeats(event._id).then((res) => {
          setTicketTypes(res.data.ticketTypes || []);
          setSeats(res.data.seats || []);
        });
      }
    };
    socket.on('ticket:availability', onAvailability);
    return () => {
      socket.emit('event:leave', event._id);
      socket.off('ticket:availability', onAvailability);
    };
  }, [socket, event?._id]);

  const toggleSeat = (seat) => {
    if (seat.status !== 'AVAILABLE') return;
    setSelectedSeatIds((prev) => {
      if (prev.includes(seat._id)) return prev.filter((sid) => sid !== seat._id);
      if (prev.length >= 10) {
        toast.info('Maximum 10 seats allowed per booking');
        return prev;
      }
      return [...prev, seat._id];
    });
  };

  const adjustQuantity = (tierId, delta, maxAvail) => {
    setQuantities((prev) => {
      const current = prev[tierId] || 0;
      const next = Math.max(0, Math.min(10, Math.min(maxAvail, current + delta)));
      return { ...prev, [tierId]: next };
    });
  };

  const selectedSeatsList = seats.filter((s) => selectedSeatIds.includes(s._id));
  const subtotal =
    event?.seatingType === 'RESERVED_SEATING'
      ? selectedSeatsList.reduce((sum, s) => sum + s.price, 0)
      : ticketTypes.reduce((sum, t) => sum + (quantities[t._id] || 0) * t.price, 0);

  const convenienceFee = subtotal > 0 ? Math.round(subtotal * 0.025) : 0;
  const discountAmount = appliedCoupon?.discountAmount || 0;
  const totalAmount = Math.max(0, subtotal + convenienceFee - discountAmount);
  const totalSelectedCount =
    event?.seatingType === 'RESERVED_SEATING'
      ? selectedSeatIds.length
      : Object.values(quantities).reduce((a, b) => a + b, 0);

  const handleApplyCoupon = async () => {
    if (!couponInput.trim()) return;
    try {
      const res = await phase5Service.validateCoupon({
        code: couponInput.trim(),
        eventId: event._id,
        subtotal,
      });
      setAppliedCoupon(res.data);
      toast.success(res.message);
    } catch (err) {
      setAppliedCoupon(null);
      toast.error(err.response?.data?.message || 'Invalid coupon');
    }
  };

  const handleProceedToCheckout = async () => {
    if (totalSelectedCount === 0) {
      toast.error('Please select at least one ticket or seat');
      return;
    }
    setProcessing(true);
    try {
      const payload =
        event.seatingType === 'RESERVED_SEATING'
          ? { eventId: event._id, seatIds: selectedSeatIds, couponCode: appliedCoupon?.code || '' }
          : {
              eventId: event._id,
              couponCode: appliedCoupon?.code || '',
              items: Object.entries(quantities)
                .filter(([, q]) => q > 0)
                .map(([ticketTypeId, quantity]) => ({ ticketTypeId, quantity })),
            };

      const res = await bookingService.createOrder(payload);
      setBooking(res.data.booking);
      setPaymentOrder(res.data.payment);
      setStep(3);
      toast.info('Seats reserved for 10 minutes. Complete payment to confirm.');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not reserve tickets');
      // Refresh seats in case another user grabbed them
      bookingService.getEventSeats(id).then((r) => setSeats(r.data.seats || []));
    } finally {
      setProcessing(false);
    }
  };

  const handleRazorpayPay = async () => {
    setProcessing(true);
    const loaded = await loadRazorpayScript();
    if (!loaded) {
      toast.error('Failed to load Razorpay SDK');
      setProcessing(false);
      return;
    }

    const options = {
      key: paymentOrder.keyId,
      amount: paymentOrder.amount * 100,
      currency: paymentOrder.currency,
      name: 'EVENTORA',
      description: event.title,
      order_id: paymentOrder.orderId,
      prefill: { name: user?.name, email: user?.email, contact: user?.phone },
      theme: { color: '#6D28D9' },
      handler: async (response) => {
        try {
          const res = await bookingService.verifyPayment({
            bookingId: booking._id,
            orderId: response.razorpay_order_id,
            paymentId: response.razorpay_payment_id,
            signature: response.razorpay_signature,
          });
          setBooking(res.data.booking);
          setStep(4);
          toast.success('Booking confirmed!');
        } catch (err) {
          toast.error(err.response?.data?.message || 'Payment verification failed');
        } finally {
          setProcessing(false);
        }
      },
      modal: {
        ondismiss: async () => {
          await bookingService.failPayment(booking._id, 'Payment modal closed by user');
          toast.info('Payment cancelled. Reserved seats released.');
          setStep(2);
          setProcessing(false);
        },
      },
    };

    const rzp = new window.Razorpay(options);
    rzp.open();
  };

  const handleMockPay = async () => {
    setProcessing(true);
    try {
      const res = await bookingService.verifyPayment({
        bookingId: booking._id,
        orderId: paymentOrder.orderId,
        paymentId: `mock_pay_${Date.now()}`,
        signature: 'mock_dev_signature',
      });
      setBooking(res.data.booking);
      setStep(4);
      toast.success('Mock payment verified & booking confirmed!');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Payment failed');
    } finally {
      setProcessing(false);
    }
  };

  const handleCancelOrder = async () => {
    if (!booking) return;
    setProcessing(true);
    try {
      await bookingService.failPayment(booking._id, 'Cancelled at checkout');
      toast.info('Reservation released');
      setBooking(null);
      setPaymentOrder(null);
      setStep(2);
      const res = await bookingService.getEventSeats(id);
      setSeats(res.data.seats || []);
    } finally {
      setProcessing(false);
    }
  };

  if (loading) {
    return <div className="max-w-6xl mx-auto px-4 py-12 h-96 bg-white rounded-3xl animate-pulse" />;
  }

  return (
    <div className="bg-canvas min-h-screen py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Top Stepper */}
        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 flex flex-wrap items-center justify-between gap-4 shadow-sm">
          <Link to={`/events/${event.slug || event._id}`} className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-violet-600">
            <ArrowLeft className="w-4 h-4" /> Back to Event
          </Link>
          <div className="flex items-center gap-3 sm:gap-6 text-xs sm:text-sm font-semibold">
            {[
              { num: 1, label: 'Event Details' },
              { num: 2, label: event.seatingType === 'RESERVED_SEATING' ? 'Select Seats' : 'Select Tickets' },
              { num: 3, label: 'Payment' },
              { num: 4, label: 'Confirmation' },
            ].map((s) => (
              <div key={s.num} className={`flex items-center gap-2 ${step >= s.num ? 'text-violet-600' : 'text-slate-400'}`}>
                <span
                  className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold ${
                    step >= s.num ? 'bg-violet-600 text-white' : 'bg-slate-200 text-slate-600'
                  }`}
                >
                  {s.num}
                </span>
                <span className="hidden sm:inline">{s.label}</span>
              </div>
            ))}
          </div>
        </div>

        {/* STEP 2: SELECT SEATS OR TICKETS */}
        {step === 2 && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Left Summary + Ticket Types */}
            <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-sm space-y-5">
              <div className="flex gap-3.5 items-center pb-4 border-b border-slate-100">
                {event.bannerUrl && (
                  <img src={event.bannerUrl} alt={event.title} className="w-16 h-16 rounded-xl object-cover shrink-0" />
                )}
                <div className="min-w-0">
                  <h2 className="font-bold text-slate-900 truncate">{event.title}</h2>
                  <p className="text-xs text-slate-500 mt-0.5 flex items-center gap-1">
                    <Calendar className="w-3.5 h-3.5" />
                    {new Date(event.startDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                  </p>
                  <p className="text-xs text-slate-500 flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5" /> {event.venue?.city}
                  </p>
                </div>
              </div>

              <div>
                <h3 className="text-sm font-bold text-slate-900 mb-3">Ticket Types</h3>
                <div className="space-y-3">
                  {ticketTypes.map((tt) => (
                    <div key={tt._id} className="p-3.5 rounded-xl border border-slate-200 flex items-center justify-between gap-2">
                      <div>
                        <p className="font-bold text-sm text-slate-900">{tt.name}</p>
                        <p className="text-xs text-violet-600 font-bold">₹{tt.price.toLocaleString('en-IN')}</p>
                        <p className="text-[11px] text-slate-400">{tt.availableQuantity} available</p>
                      </div>

                      {event.seatingType === 'GENERAL_ADMISSION' && (
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => adjustQuantity(tt._id, -1, tt.availableQuantity)}
                            className="w-7 h-7 rounded-lg border border-slate-200 flex items-center justify-center hover:bg-slate-100"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="w-6 text-center text-sm font-bold">{quantities[tt._id] || 0}</span>
                          <button
                            type="button"
                            onClick={() => adjustQuantity(tt._id, 1, tt.availableQuantity)}
                            className="w-7 h-7 rounded-lg border border-slate-200 flex items-center justify-center hover:bg-slate-100"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              {/* Promo Coupon */}
              <div className="pt-3 border-t border-slate-100">
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={couponInput}
                    onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                    placeholder="Promo code"
                    className="flex-1 px-3 py-2 rounded-xl border border-slate-200 text-xs uppercase focus:outline-none focus:ring-2 focus:ring-violet-500"
                  />
                  <button
                    type="button"
                    disabled={subtotal === 0}
                    onClick={handleApplyCoupon}
                    className="px-3.5 py-2 rounded-xl bg-navy-900 hover:bg-violet-600 disabled:opacity-50 text-white text-xs font-semibold transition"
                  >
                    Apply
                  </button>
                </div>
              </div>

              {/* Totals */}
              <div className="pt-4 border-t border-slate-100 space-y-2 text-sm">
                {event.seatingType === 'RESERVED_SEATING' && selectedSeatsList.length > 0 && (
                  <p className="text-xs text-slate-600">
                    Selected Seats: <strong>{selectedSeatsList.map((s) => s.label).join(', ')}</strong>
                  </p>
                )}
                <div className="flex justify-between text-slate-600">
                  <span>Subtotal ({totalSelectedCount} tickets)</span>
                  <span>₹{subtotal.toLocaleString('en-IN')}</span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>Convenience Fee (2.5%)</span>
                  <span>₹{convenienceFee.toLocaleString('en-IN')}</span>
                </div>
                {discountAmount > 0 && (
                  <div className="flex justify-between text-emerald-600 font-semibold">
                    <span>Discount ({appliedCoupon?.code})</span>
                    <span>-₹{discountAmount.toLocaleString('en-IN')}</span>
                  </div>
                )}
                <div className="flex justify-between font-extrabold text-base text-slate-900 pt-2 border-t border-slate-100">
                  <span>Total</span>
                  <span>₹{totalAmount.toLocaleString('en-IN')}</span>
                </div>
              </div>

              <button
                type="button"
                disabled={processing || totalSelectedCount === 0}
                onClick={handleProceedToCheckout}
                className="w-full py-3 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 disabled:opacity-50 text-white font-semibold text-sm shadow-lg shadow-violet-600/25 transition"
              >
                {processing ? 'Reserving...' : 'Proceed to Checkout'}
              </button>
            </div>

            {/* Right Interactive Seat Map (or GA Zone Map) */}
            <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200/80 p-6 shadow-sm">
              {event.seatingType === 'RESERVED_SEATING' ? (
                <SeatMap seats={seats} selectedSeatIds={selectedSeatIds} onToggleSeat={toggleSeat} />
              ) : (
                <div className="space-y-6">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h3 className="text-lg font-bold text-slate-900">Select Your Zone</h3>
                      <p className="text-xs text-slate-500">
                        Click a zone below or use the +/- buttons on the left to add passes
                      </p>
                    </div>
                    <span className="px-3 py-1 rounded-full text-xs font-semibold bg-violet-50 text-violet-700 border border-violet-200">
                      General Admission
                    </span>
                  </div>

                  {/* Curved Stage */}
                  <div className="pt-1 pb-2 flex flex-col items-center">
                    <div className="w-4/5 max-w-md h-3 rounded-t-full bg-gradient-to-r from-violet-500 via-indigo-500 to-cyan-400 shadow-[0_8px_24px_rgba(109,40,217,0.35)]" />
                    <span className="mt-2 text-[10px] font-bold tracking-[0.25em] text-slate-400 uppercase">
                      All Eyes This Way • Main Stage
                    </span>
                  </div>

                  {/* Interactive Zone Blocks */}
                  <div className="space-y-3 max-w-xl mx-auto">
                    {[...ticketTypes]
                      .sort((a, b) => b.price - a.price)
                      .map((tt) => {
                        const qty = quantities[tt._id] || 0;
                        const soldOut = tt.availableQuantity === 0;
                        return (
                          <button
                            key={tt._id}
                            type="button"
                            disabled={soldOut}
                            onClick={() => adjustQuantity(tt._id, 1, tt.availableQuantity)}
                            className={`w-full p-4 rounded-2xl border-2 text-left transition flex items-center justify-between gap-4 ${
                              qty > 0
                                ? 'border-violet-600 bg-violet-50/70 shadow-md shadow-violet-600/10'
                                : soldOut
                                ? 'border-slate-200 bg-slate-100 opacity-50 cursor-not-allowed'
                                : 'border-emerald-300 bg-emerald-50/40 hover:bg-emerald-50 hover:border-emerald-500'
                            }`}
                          >
                            <div>
                              <div className="flex items-center gap-2">
                                <span className="font-extrabold text-sm text-slate-900">{tt.name} Zone</span>
                                {qty > 0 && (
                                  <span className="px-2 py-0.5 rounded-full bg-violet-600 text-white text-[11px] font-bold">
                                    {qty} selected
                                  </span>
                                )}
                              </div>
                              <p className="text-xs text-slate-500 mt-0.5">
                                {tt.description || 'Standing / Open Seating Zone'} • {tt.availableQuantity} left
                              </p>
                            </div>
                            <div className="text-right shrink-0">
                              <p className="text-base font-extrabold text-violet-700">
                                ₹{tt.price.toLocaleString('en-IN')}
                              </p>
                              <p className="text-[11px] font-semibold text-emerald-700">
                                {soldOut ? 'Sold Out' : '+ Tap to add'}
                              </p>
                            </div>
                          </button>
                        );
                      })}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* STEP 3: CHECKOUT */}
        {step === 3 && booking && paymentOrder && (
          <div className="max-w-xl mx-auto bg-white rounded-3xl border border-slate-200/80 p-8 shadow-xl space-y-6">
            <div>
              <h2 className="text-2xl font-extrabold text-slate-900">Checkout</h2>
              <p className="text-xs text-slate-500 mt-1">
                Booking Reference: <strong>{booking.bookingRef}</strong> • Reserved for 10 minutes
              </p>
            </div>

            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-2.5 text-sm">
              <p className="font-bold text-slate-900">{event.title}</p>
              {booking.seatLabels?.length > 0 && (
                <p className="text-xs text-slate-600">Seats: {booking.seatLabels.join(', ')}</p>
              )}
              {booking.items.map((item, i) => (
                <div key={i} className="flex justify-between text-slate-600">
                  <span>{item.quantity} × {item.name} Ticket</span>
                  <span>₹{(item.quantity * item.unitPrice).toLocaleString('en-IN')}</span>
                </div>
              ))}
              <div className="flex justify-between text-slate-600">
                <span>Convenience Fee</span>
                <span>₹{booking.convenienceFee.toLocaleString('en-IN')}</span>
              </div>
              <div className="flex justify-between font-extrabold text-base text-slate-900 pt-2 border-t border-slate-200">
                <span>Total Amount</span>
                <span>₹{booking.totalAmount.toLocaleString('en-IN')}</span>
              </div>
            </div>

            {paymentOrder.provider === 'MOCK' && (
              <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs flex items-start gap-2.5">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                <div>
                  <strong>Local Development Mock Payment Mode</strong>
                  <p className="mt-0.5">
                    Razorpay credentials are not configured in <code>backend/.env</code>. Use the mock payment button below to test order verification.
                  </p>
                </div>
              </div>
            )}

            <div className="space-y-3">
              <button
                type="button"
                disabled={processing}
                onClick={paymentOrder.provider === 'RAZORPAY' ? handleRazorpayPay : handleMockPay}
                className="w-full py-3.5 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 disabled:opacity-60 text-white font-semibold text-sm shadow-lg shadow-violet-600/25 flex items-center justify-center gap-2 transition"
              >
                <CreditCard className="w-4 h-4" />
                {processing
                  ? 'Processing...'
                  : paymentOrder.provider === 'RAZORPAY'
                  ? `Pay Securely ₹${booking.totalAmount.toLocaleString('en-IN')} (Razorpay)`
                  : `Complete Mock Payment ₹${booking.totalAmount.toLocaleString('en-IN')}`}
              </button>

              <button
                type="button"
                disabled={processing}
                onClick={handleCancelOrder}
                className="w-full py-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-600 text-xs font-semibold transition"
              >
                Cancel &amp; Release Reservation
              </button>
            </div>
          </div>
        )}

        {/* STEP 4: BOOKING CONFIRMED */}
        {step === 4 && booking && (
          <div className="max-w-lg mx-auto bg-white rounded-3xl border border-slate-200/80 p-10 shadow-xl text-center space-y-5">
            <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-9 h-9" />
            </div>
            <h2 className="text-2xl font-extrabold text-slate-900">Booking Confirmed!</h2>
            <p className="text-sm text-slate-500">
              Your booking reference is <strong className="text-slate-900">{booking.bookingRef}</strong>
            </p>
            {booking.seatLabels?.length > 0 && (
              <p className="text-xs font-semibold text-violet-600">
                Seats: {booking.seatLabels.join(', ')}
              </p>
            )}
            <div className="pt-2 flex flex-col sm:flex-row gap-3 justify-center">
              <Link
                to={`/dashboard/tickets?bookingId=${booking._id}`}
                className="px-6 py-3 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 text-white text-sm font-semibold shadow-lg shadow-violet-600/25"
              >
                View &amp; Download QR Ticket
              </Link>
              <Link
                to="/dashboard/bookings"
                className="px-6 py-3 rounded-xl border border-slate-200 text-slate-700 text-sm font-semibold"
              >
                View My Bookings
              </Link>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
