import { useEffect, useState, useCallback } from 'react';
import { Plus, Tag } from 'lucide-react';
import { phase5Service } from '../../services/phase5Service';
import { useToast } from '../../context/ToastContext';

export default function CouponsPage() {
  const toast = useToast();
  const [coupons, setCoupons] = useState([]);
  const [form, setForm] = useState({
    code: '',
    discountType: 'PERCENTAGE',
    discountValue: 15,
    maxDiscount: 500,
    minOrderAmount: 500,
    usageLimit: 100,
    expiresAt: '',
  });
  const [submitting, setSubmitting] = useState(false);

  const loadCoupons = useCallback(async () => {
    try {
      const res = await phase5Service.getCoupons();
      setCoupons(res.data.coupons || []);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to load coupons');
    }
  }, [toast]);

  useEffect(() => {
    loadCoupons();
  }, [loadCoupons]);

  const handleCreate = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await phase5Service.createCoupon({
        ...form,
        expiresAt: new Date(form.expiresAt).toISOString(),
      });
      toast.success('Coupon created');
      setForm({ ...form, code: '' });
      loadCoupons();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to create coupon');
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggle = async (id) => {
    try {
      const res = await phase5Service.toggleCoupon(id);
      toast.success(res.message);
      loadCoupons();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Update failed');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-extrabold text-slate-900">Promo Coupons</h2>
        <p className="text-sm text-slate-500 mt-1">Create discount codes for ticket checkout.</p>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-sm">
        <h3 className="text-base font-bold text-slate-900 mb-4">Create Coupon</h3>
        <form onSubmit={handleCreate} className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-6 gap-3 items-end">
          <div>
            <label className="block text-xs font-semibold text-slate-500 mb-1">Code</label>
            <input
              type="text"
              required
              value={form.code}
              onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })}
              placeholder="SAVE20"
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm uppercase"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-500 mb-1">Type</label>
            <select
              value={form.discountType}
              onChange={(e) => setForm({ ...form, discountType: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white"
            >
              <option value="PERCENTAGE">Percentage (%)</option>
              <option value="FLAT">Flat (₹)</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-500 mb-1">Value</label>
            <input
              type="number"
              min="1"
              required
              value={form.discountValue}
              onChange={(e) => setForm({ ...form, discountValue: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-500 mb-1">Min Order (₹)</label>
            <input
              type="number"
              min="0"
              value={form.minOrderAmount}
              onChange={(e) => setForm({ ...form, minOrderAmount: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-500 mb-1">Expires At</label>
            <input
              type="date"
              required
              value={form.expiresAt}
              onChange={(e) => setForm({ ...form, expiresAt: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
            />
          </div>
          <button
            type="submit"
            disabled={submitting}
            className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 text-white text-sm font-semibold inline-flex items-center justify-center gap-1.5"
          >
            <Plus className="w-4 h-4" /> Create
          </button>
        </form>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {coupons.map((c) => (
          <div key={c._id} className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm space-y-3">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 font-mono font-extrabold text-violet-700 text-base">
                <Tag className="w-4 h-4" /> {c.code}
              </span>
              <span
                className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                  c.isActive ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'
                }`}
              >
                {c.isActive ? 'Active' : 'Disabled'}
              </span>
            </div>
            <p className="text-sm font-semibold text-slate-900">
              {c.discountType === 'PERCENTAGE' ? `${c.discountValue}% OFF` : `₹${c.discountValue} OFF`}
            </p>
            <p className="text-xs text-slate-500">
              Used: {c.usedCount} / {c.usageLimit} • Expires {new Date(c.expiresAt).toLocaleDateString('en-IN')}
            </p>
            <button
              onClick={() => handleToggle(c._id)}
              className="w-full py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-700"
            >
              {c.isActive ? 'Disable Coupon' : 'Enable Coupon'}
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
