import { useEffect, useState } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import { ArrowLeft, Upload, Plus, Trash2, Save, Send } from 'lucide-react';
import { organizerService } from '../../services/organizerService';
import { eventService } from '../../services/eventService';
import { useToast } from '../../context/ToastContext';

const TIER_NAMES = ['VIP', 'Gold', 'Silver', 'General'];

const toLocalDatetimeInput = (isoString) => {
  if (!isoString) return '';
  const d = new Date(isoString);
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

export default function EventFormPage() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const toast = useToast();

  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(isEdit);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    title: '',
    description: '',
    category: '',
    bannerUrl: '',
    seatingType: 'GENERAL_ADMISSION',
    startDate: '',
    endDate: '',
    venue: { name: '', address: '', city: '', state: '', country: 'India' },
  });

  const [ticketTypes, setTicketTypes] = useState([
    { name: 'General', price: 499, totalQuantity: 100, description: 'Standard admission', perks: 'General Entry' },
  ]);

  useEffect(() => {
    eventService.getCategories().then((res) => {
      const cats = res.data.categories || [];
      setCategories(cats);
      if (!isEdit && cats.length > 0) {
        setForm((prev) => ({ ...prev, category: cats[0]._id }));
      }
    });

    if (isEdit) {
      organizerService
        .getMyEventById(id)
        .then((res) => {
          const ev = res.data.event;
          const tts = res.data.ticketTypes || [];
          setForm({
            title: ev.title,
            description: ev.description,
            category: ev.category?._id || ev.category,
            bannerUrl: ev.bannerUrl,
            seatingType: ev.seatingType,
            startDate: toLocalDatetimeInput(ev.startDate),
            endDate: toLocalDatetimeInput(ev.endDate),
            venue: {
              name: ev.venue?.name || '',
              address: ev.venue?.address || '',
              city: ev.venue?.city || '',
              state: ev.venue?.state || '',
              country: ev.venue?.country || 'India',
            },
          });
          if (tts.length > 0) {
            setTicketTypes(
              tts.map((t) => ({
                name: t.name,
                price: t.price,
                totalQuantity: t.totalQuantity,
                description: t.description || '',
                perks: (t.perks || []).join(', '),
              }))
            );
          }
        })
        .catch((err) => {
          toast.error(err.response?.data?.message || 'Failed to load event');
          navigate('/organizer/events');
        })
        .finally(() => setLoading(false));
    }
  }, [id, isEdit, navigate, toast]);

  const handleBannerUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const res = await organizerService.uploadBanner(file);
      setForm((prev) => ({ ...prev, bannerUrl: res.data.url }));
      toast.success(`Banner uploaded (${res.data.storage})`);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to upload banner');
    } finally {
      setUploading(false);
    }
  };

  const addTicketTier = () => {
    const used = new Set(ticketTypes.map((t) => t.name));
    const available = TIER_NAMES.find((n) => !used.has(n));
    if (!available) {
      toast.info('All 4 ticket categories (VIP, Gold, Silver, General) are already added.');
      return;
    }
    setTicketTypes([
      ...ticketTypes,
      { name: available, price: 999, totalQuantity: 50, description: '', perks: '' },
    ]);
  };

  const updateTier = (index, key, value) => {
    const next = [...ticketTypes];
    next[index] = { ...next[index], [key]: value };
    setTicketTypes(next);
  };

  const removeTier = (index) => {
    if (ticketTypes.length === 1) {
      toast.error('At least one ticket category is required.');
      return;
    }
    setTicketTypes(ticketTypes.filter((_, i) => i !== index));
  };

  const handleSubmit = async (submitForApproval) => {
    setSaving(true);
    try {
      const payload = {
        ...form,
        startDate: new Date(form.startDate).toISOString(),
        endDate: new Date(form.endDate).toISOString(),
        submitForApproval,
        ticketTypes: ticketTypes.map((t) => ({
          name: t.name,
          price: Number(t.price),
          totalQuantity: Number(t.totalQuantity),
          description: t.description,
          perks: t.perks
            ? t.perks
                .split(',')
                .map((p) => p.trim())
                .filter(Boolean)
            : [],
        })),
      };

      if (isEdit) {
        await organizerService.updateEvent(id, payload);
        toast.success(submitForApproval ? 'Event updated & submitted for approval' : 'Event updated');
      } else {
        await organizerService.createEvent(payload);
        toast.success(submitForApproval ? 'Event created & submitted for approval' : 'Event saved as draft');
      }
      navigate('/organizer/events');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save event');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <div className="h-96 bg-white rounded-2xl border border-slate-200 animate-pulse" />;
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <Link to="/organizer/events" className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-violet-600 mb-2">
            <ArrowLeft className="w-4 h-4" /> Back to My Events
          </Link>
          <h2 className="text-2xl font-extrabold text-slate-900">
            {isEdit ? 'Edit Event' : 'Create New Event'}
          </h2>
        </div>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          handleSubmit(true);
        }}
        className="space-y-6"
      >
        {/* Banner Upload */}
        <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-sm space-y-4">
          <h3 className="text-base font-bold text-slate-900">Event Banner</h3>
          {form.bannerUrl && (
            <img src={form.bannerUrl} alt="Banner preview" className="w-full h-52 object-cover rounded-xl bg-navy-900" />
          )}
          <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center">
            <label className="px-4 py-2.5 rounded-xl bg-violet-50 hover:bg-violet-100 text-violet-700 border border-violet-200 text-sm font-semibold cursor-pointer inline-flex items-center justify-center gap-2 transition">
              <Upload className="w-4 h-4" />
              {uploading ? 'Uploading...' : 'Upload Banner Image'}
              <input type="file" accept="image/jpeg,image/png,image/webp" onChange={handleBannerUpload} className="hidden" />
            </label>
            <input
              type="url"
              value={form.bannerUrl}
              onChange={(e) => setForm({ ...form, bannerUrl: e.target.value })}
              placeholder="Or paste an image URL..."
              className="flex-1 px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500"
            />
          </div>
        </div>

        {/* Basic Info */}
        <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-sm space-y-4">
          <h3 className="text-base font-bold text-slate-900">Event Details</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold uppercase text-slate-500 mb-1">Event Title</label>
              <input
                type="text"
                required
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder="e.g. Sunburn Arena Tour 2026"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase text-slate-500 mb-1">Category</label>
              <select
                required
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-violet-500"
              >
                {categories.map((c) => (
                  <option key={c._id} value={c._id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase text-slate-500 mb-1">Seating Type</label>
              <select
                value={form.seatingType}
                onChange={(e) => setForm({ ...form, seatingType: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-violet-500"
              >
                <option value="GENERAL_ADMISSION">General Admission</option>
                <option value="RESERVED_SEATING">Reserved Seating</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase text-slate-500 mb-1">Start Date &amp; Time</label>
              <input
                type="datetime-local"
                required
                value={form.startDate}
                onChange={(e) => setForm({ ...form, startDate: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase text-slate-500 mb-1">End Date &amp; Time</label>
              <input
                type="datetime-local"
                required
                value={form.endDate}
                onChange={(e) => setForm({ ...form, endDate: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold uppercase text-slate-500 mb-1">Description</label>
              <textarea
                rows={4}
                required
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                placeholder="Describe your event, lineup, schedule, and highlights..."
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500"
              />
            </div>
          </div>
        </div>

        {/* Venue */}
        <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-sm space-y-4">
          <h3 className="text-base font-bold text-slate-900">Venue Information</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold uppercase text-slate-500 mb-1">Venue Name</label>
              <input
                type="text"
                required
                value={form.venue.name}
                onChange={(e) => setForm({ ...form, venue: { ...form.venue, name: e.target.value } })}
                placeholder="e.g. Nehru Indoor Stadium"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase text-slate-500 mb-1">Street Address</label>
              <input
                type="text"
                required
                value={form.venue.address}
                onChange={(e) => setForm({ ...form, venue: { ...form.venue, address: e.target.value } })}
                placeholder="e.g. Periamet"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase text-slate-500 mb-1">City</label>
              <input
                type="text"
                required
                value={form.venue.city}
                onChange={(e) => setForm({ ...form, venue: { ...form.venue, city: e.target.value } })}
                placeholder="e.g. Chennai"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase text-slate-500 mb-1">State</label>
              <input
                type="text"
                value={form.venue.state}
                onChange={(e) => setForm({ ...form, venue: { ...form.venue, state: e.target.value } })}
                placeholder="e.g. Tamil Nadu"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
              />
            </div>
          </div>
        </div>

        {/* Ticket Categories */}
        <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-bold text-slate-900">Ticket Categories</h3>
              <p className="text-xs text-slate-500">Configure VIP, Gold, Silver, or General tiers</p>
            </div>
            <button
              type="button"
              onClick={addTicketTier}
              className="px-3.5 py-2 rounded-xl bg-violet-50 hover:bg-violet-100 text-violet-700 text-xs font-semibold inline-flex items-center gap-1.5"
            >
              <Plus className="w-4 h-4" /> Add Tier
            </button>
          </div>

          <div className="space-y-4">
            {ticketTypes.map((tier, idx) => (
              <div key={idx} className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 items-end">
                  <div>
                    <label className="block text-xs font-semibold text-slate-500 mb-1">Category</label>
                    <select
                      value={tier.name}
                      onChange={(e) => updateTier(idx, 'name', e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white"
                    >
                      {TIER_NAMES.map((n) => (
                        <option key={n} value={n}>
                          {n}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-500 mb-1">Price (₹)</label>
                    <input
                      type="number"
                      min="0"
                      required
                      value={tier.price}
                      onChange={(e) => updateTier(idx, 'price', e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-500 mb-1">Quantity</label>
                    <input
                      type="number"
                      min="1"
                      required
                      value={tier.totalQuantity}
                      onChange={(e) => updateTier(idx, 'totalQuantity', e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white"
                    />
                  </div>
                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={() => removeTier(idx)}
                      className="px-3 py-2 rounded-xl text-rose-600 hover:bg-rose-50 text-xs font-semibold inline-flex items-center gap-1"
                    >
                      <Trash2 className="w-4 h-4" /> Remove
                    </button>
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    type="text"
                    value={tier.description}
                    onChange={(e) => updateTier(idx, 'description', e.target.value)}
                    placeholder="Short description..."
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white"
                  />
                  <input
                    type="text"
                    value={tier.perks}
                    onChange={(e) => updateTier(idx, 'perks', e.target.value)}
                    placeholder="Perks (comma separated, e.g. VIP Lounge, Priority Entry)"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white"
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Actions */}
        <div className="flex flex-wrap justify-end gap-3">
          <button
            type="button"
            disabled={saving}
            onClick={() => handleSubmit(false)}
            className="px-5 py-3 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-sm font-semibold inline-flex items-center gap-2 transition"
          >
            <Save className="w-4 h-4" /> Save as Draft
          </button>
          <button
            type="submit"
            disabled={saving}
            className="px-6 py-3 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 text-white text-sm font-semibold shadow-lg shadow-violet-600/25 inline-flex items-center gap-2 transition"
          >
            <Send className="w-4 h-4" /> {saving ? 'Submitting...' : 'Submit for Approval'}
          </button>
        </div>
      </form>
    </div>
  );
}
