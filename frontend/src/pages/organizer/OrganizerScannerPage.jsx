import { useEffect, useRef, useState, useCallback } from 'react';
import { Html5Qrcode } from 'html5-qrcode';
import { QrCode, Camera, CameraOff, CheckCircle2, AlertTriangle, XCircle, Search } from 'lucide-react';
import { ticketService } from '../../services/ticketService';
import { useToast } from '../../context/ToastContext';

export default function OrganizerScannerPage() {
  const toast = useToast();
  const [scanning, setScanning] = useState(false);
  const [manualCode, setManualCode] = useState('');
  const [verifying, setVerifying] = useState(false);
  const [result, setResult] = useState(null);
  const [checkIns, setCheckIns] = useState([]);
  const scannerRef = useRef(null);

  const loadCheckIns = useCallback(async () => {
    try {
      const res = await ticketService.getRecentCheckIns();
      setCheckIns(res.data.checkIns || []);
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    loadCheckIns();
    return () => {
      if (scannerRef.current) {
        scannerRef.current.stop().catch(() => {});
      }
    };
  }, [loadCheckIns]);

  const verifyPayload = async (payload) => {
    if (verifying) return;
    setVerifying(true);
    try {
      const res = await ticketService.verifyTicket(payload);
      setResult(res);
      if (res.verificationStatus === 'VALID') {
        toast.success(res.message);
        loadCheckIns();
      } else {
        toast.error(res.message);
      }
    } catch (err) {
      const errData = err.response?.data;
      setResult({
        verificationStatus: errData?.verificationStatus || 'INVALID',
        message: errData?.message || 'Verification failed',
        data: errData?.data,
      });
      toast.error(errData?.message || 'Verification failed');
    } finally {
      setVerifying(false);
    }
  };

  const startCamera = async () => {
    try {
      const html5Qr = new Html5Qrcode('qr-reader');
      scannerRef.current = html5Qr;
      setScanning(true);
      await html5Qr.start(
        { facingMode: 'environment' },
        { fps: 10, qrbox: { width: 240, height: 240 } },
        async (decodedText) => {
          await html5Qr.stop();
          setScanning(false);
          verifyPayload(decodedText);
        },
        () => {}
      );
    } catch (err) {
      setScanning(false);
      toast.error('Could not access camera. Use manual ticket code entry below.');
    }
  };

  const stopCamera = async () => {
    if (scannerRef.current) {
      await scannerRef.current.stop().catch(() => {});
      setScanning(false);
    }
  };

  const handleManualSubmit = (e) => {
    e.preventDefault();
    if (!manualCode.trim()) return;
    verifyPayload(manualCode.trim());
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-extrabold text-slate-900">QR Ticket Entry Scanner</h2>
        <p className="text-sm text-slate-500 mt-1">
          Scan attendee QR codes or enter ticket codes to verify entry and prevent duplicate check-ins.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Left: Scanner + Manual Input */}
        <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-sm space-y-5">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <QrCode className="w-5 h-5 text-violet-600" /> Camera Scanner
            </h3>
            {!scanning ? (
              <button
                type="button"
                onClick={startCamera}
                className="px-4 py-2 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 text-white text-xs font-semibold inline-flex items-center gap-1.5"
              >
                <Camera className="w-4 h-4" /> Start Camera
              </button>
            ) : (
              <button
                type="button"
                onClick={stopCamera}
                className="px-4 py-2 rounded-xl bg-rose-600 text-white text-xs font-semibold inline-flex items-center gap-1.5"
              >
                <CameraOff className="w-4 h-4" /> Stop Camera
              </button>
            )}
          </div>

          <div
            id="qr-reader"
            className="w-full min-h-[240px] rounded-2xl bg-navy-950/5 border border-dashed border-slate-300 overflow-hidden flex items-center justify-center"
          >
            {!scanning && (
              <p className="text-xs text-slate-400">Click &quot;Start Camera&quot; to scan a QR ticket</p>
            )}
          </div>

          <form onSubmit={handleManualSubmit} className="pt-2 border-t border-slate-100 space-y-2">
            <label className="block text-xs font-semibold uppercase text-slate-500">
              Manual Ticket Code / QR Payload
            </label>
            <div className="flex gap-2">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={manualCode}
                  onChange={(e) => setManualCode(e.target.value)}
                  placeholder="e.g. TCK-A1B2C3D4"
                  className="w-full pl-10 pr-3 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500"
                />
              </div>
              <button
                type="submit"
                disabled={verifying}
                className="px-5 py-2.5 rounded-xl bg-navy-900 hover:bg-violet-600 text-white text-sm font-semibold transition"
              >
                {verifying ? 'Checking...' : 'Verify'}
              </button>
            </div>
          </form>
        </div>

        {/* Right: Verification Result */}
        <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-sm flex flex-col justify-center">
          {!result ? (
            <div className="text-center py-12 text-slate-400">
              <QrCode className="w-12 h-12 mx-auto mb-3 opacity-40" />
              <p className="text-sm font-medium">Scan or enter a ticket code to see verification status</p>
            </div>
          ) : (
            <div
              className={`p-6 rounded-2xl border-2 space-y-3 ${
                result.verificationStatus === 'VALID'
                  ? 'bg-emerald-50 border-emerald-300 text-emerald-900'
                  : result.verificationStatus === 'ALREADY_USED'
                  ? 'bg-amber-50 border-amber-300 text-amber-900'
                  : 'bg-rose-50 border-rose-300 text-rose-900'
              }`}
            >
              <div className="flex items-center gap-3">
                {result.verificationStatus === 'VALID' && <CheckCircle2 className="w-8 h-8 text-emerald-600" />}
                {result.verificationStatus === 'ALREADY_USED' && <AlertTriangle className="w-8 h-8 text-amber-600" />}
                {!['VALID', 'ALREADY_USED'].includes(result.verificationStatus) && (
                  <XCircle className="w-8 h-8 text-rose-600" />
                )}
                <div>
                  <span className="text-xs font-bold uppercase tracking-wider">{result.verificationStatus}</span>
                  <h3 className="text-lg font-extrabold">{result.message}</h3>
                </div>
              </div>

              {result.data?.ticket && (
                <div className="pt-3 border-t border-black/10 text-sm space-y-1">
                  <p><strong>Attendee:</strong> {result.data.ticket.user?.name} ({result.data.ticket.user?.email})</p>
                  <p><strong>Event:</strong> {result.data.ticket.event?.title}</p>
                  <p>
                    <strong>Tier:</strong> {result.data.ticket.tierName}
                    {result.data.ticket.seatLabel ? ` • Seat ${result.data.ticket.seatLabel}` : ''}
                  </p>
                  <p><strong>Ticket Code:</strong> <span className="font-mono">{result.data.ticket.ticketCode}</span></p>
                  {result.data.ticket.checkedInAt && (
                    <p>
                      <strong>Check-in Time:</strong> {new Date(result.data.ticket.checkedInAt).toLocaleString('en-IN')}
                    </p>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Recent Check-ins */}
      <div className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden shadow-sm">
        <div className="px-6 py-4 border-b border-slate-100">
          <h3 className="text-base font-bold text-slate-900">Recent Entry Check-Ins</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-slate-500 text-xs uppercase">
              <tr>
                <th className="px-6 py-3 font-semibold">Ticket Code</th>
                <th className="px-6 py-3 font-semibold">Attendee</th>
                <th className="px-6 py-3 font-semibold">Event</th>
                <th className="px-6 py-3 font-semibold">Tier / Seat</th>
                <th className="px-6 py-3 font-semibold">Checked In At</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {checkIns.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-6 py-8 text-center text-slate-500">
                    No check-ins recorded yet.
                  </td>
                </tr>
              ) : (
                checkIns.map((c) => (
                  <tr key={c._id}>
                    <td className="px-6 py-3.5 font-mono font-semibold text-slate-900">{c.ticketCode}</td>
                    <td className="px-6 py-3.5 text-slate-700">{c.user?.name}</td>
                    <td className="px-6 py-3.5 text-slate-700">{c.event?.title}</td>
                    <td className="px-6 py-3.5 text-slate-600">
                      {c.tierName}{c.seatLabel ? ` (${c.seatLabel})` : ''}
                    </td>
                    <td className="px-6 py-3.5 text-slate-500 text-xs">
                      {new Date(c.checkedInAt).toLocaleString('en-IN')}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
