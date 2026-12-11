import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search, SlidersHorizontal } from 'lucide-react';
import { eventService } from '../../services/eventService';
import EventCard from '../../components/common/EventCard';
import { EventCardSkeleton } from '../../components/common/LoadingSkeleton';
import EmptyState from '../../components/common/EmptyState';

export default function EventsPage() {
  const [searchParams, setSearchParams] = useSearchParams();

  const [events, setEvents] = useState([]);
  const [categories, setCategories] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('all');
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const [filters, setFilters] = useState({
    search: searchParams.get('search') || '',
    category: searchParams.get('category') || 'all',
    location: searchParams.get('location') || '',
    maxPrice: searchParams.get('maxPrice') || '',
    sort: searchParams.get('sort') || 'date_asc',
    page: Number(searchParams.get('page')) || 1,
  });

  useEffect(() => {
    eventService.getCategories().then((res) => {
      setCategories(res.data.categories || []);
    });
  }, []);

  useEffect(() => {
    const fetchEvents = async () => {
      setLoading(true);
      try {
        const params = {};
        if (filters.search) params.search = filters.search;
        if (filters.category && filters.category !== 'all') params.category = filters.category;
        if (filters.location) params.location = filters.location;
        if (filters.maxPrice) params.maxPrice = filters.maxPrice;
        if (filters.sort) params.sort = filters.sort;
        if (activeTab === 'upcoming') {
          params.dateFrom = new Date().toISOString();
        } else if (activeTab === 'past') {
          params.dateTo = new Date().toISOString();
        }
        params.page = filters.page;
        params.limit = 9;

        const res = await eventService.getEvents(params);
        setEvents(res.data.events || []);
        setPagination(res.data.pagination || { page: 1, pages: 1, total: 0 });
      } catch (err) {
        console.error('Error fetching events:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchEvents();
  }, [filters, activeTab]);

  const updateFilter = (key, value) => {
    const next = { ...filters, [key]: value, page: key === 'page' ? value : 1 };
    setFilters(next);

    const urlParams = new URLSearchParams();
    Object.entries(next).forEach(([k, v]) => {
      if (v && v !== 'all' && !(k === 'page' && v === 1)) {
        urlParams.set(k, v);
      }
    });
    setSearchParams(urlParams, { replace: true });
  };

  const resetFilters = () => {
    const clean = { search: '', category: 'all', location: '', maxPrice: '', sort: 'date_asc', page: 1 };
    setFilters(clean);
    setActiveTab('all');
    setSearchParams({}, { replace: true });
  };

  return (
    <div className="bg-canvas min-h-screen">
      {/* Dark Atmospheric Banner + Unified Search Bar */}
      <section className="relative bg-navy-950 text-white py-12 px-4 sm:px-6 lg:px-8 overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-violet-900/40 via-navy-950 to-navy-950" />

        <div className="relative max-w-5xl mx-auto text-center">
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight">Find Your Next Event</h1>
          <p className="text-slate-300 text-sm sm:text-base mt-2">
            Explore thousands of events near you
          </p>

          <div className="mt-7 bg-white rounded-2xl p-2 shadow-2xl flex flex-col md:flex-row items-stretch md:items-center gap-2 text-slate-900">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={filters.search}
                onChange={(e) => updateFilter('search', e.target.value)}
                placeholder="Search events..."
                className="w-full pl-10 pr-3 py-2.5 rounded-xl text-sm focus:outline-none"
              />
            </div>

            <div className="h-6 w-px bg-slate-200 hidden md:block" />

            <select
              value={filters.category}
              onChange={(e) => updateFilter('category', e.target.value)}
              className="px-3 py-2.5 rounded-xl text-sm bg-transparent focus:outline-none text-slate-700"
            >
              <option value="all">All Categories</option>
              {categories.map((cat) => (
                <option key={cat._id} value={cat.slug}>
                  {cat.name}
                </option>
              ))}
            </select>

            <div className="h-6 w-px bg-slate-200 hidden md:block" />

            <input
              type="text"
              value={filters.location}
              onChange={(e) => updateFilter('location', e.target.value)}
              placeholder="All Locations"
              className="px-3 py-2.5 rounded-xl text-sm focus:outline-none md:w-44"
            />

            <button
              type="button"
              onClick={() => updateFilter('page', 1)}
              className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 text-white text-sm font-semibold transition"
            >
              Search
            </button>
          </div>
        </div>
      </section>

      {/* Main Content: Left Filter Sidebar + Right Grid */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 lg:py-10">
        <div className="lg:hidden mb-4 flex justify-end">
          <button
            type="button"
            onClick={() => setMobileFiltersOpen(!mobileFiltersOpen)}
            className="px-4 py-2 rounded-xl bg-white border border-slate-200 text-slate-700 text-xs font-semibold inline-flex items-center gap-2 shadow-sm"
          >
            <SlidersHorizontal className="w-4 h-4 text-violet-600" />
            {mobileFiltersOpen ? 'Hide Filters' : 'Filter Events'}
          </button>
        </div>

        <div className="flex flex-col lg:flex-row gap-8">
          {/* Left Filter Sidebar */}
          <aside className={`lg:w-64 shrink-0 ${mobileFiltersOpen ? 'block' : 'hidden lg:block'}`}>
            <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm sticky top-24 space-y-6">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-bold text-slate-900">Filter Events</h2>
                <button
                  onClick={resetFilters}
                  className="text-xs font-semibold text-violet-600 hover:text-violet-500"
                >
                  Clear All
                </button>
              </div>

              {/* Category List */}
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2.5">Category</p>
                <div className="space-y-2">
                  <label className="flex items-center gap-2.5 text-sm text-slate-700 cursor-pointer">
                    <input
                      type="radio"
                      name="category"
                      checked={filters.category === 'all'}
                      onChange={() => updateFilter('category', 'all')}
                      className="accent-violet-600"
                    />
                    <span>All Categories</span>
                  </label>
                  {categories.map((cat) => (
                    <label key={cat._id} className="flex items-center gap-2.5 text-sm text-slate-700 cursor-pointer">
                      <input
                        type="radio"
                        name="category"
                        checked={filters.category === cat.slug}
                        onChange={() => updateFilter('category', cat.slug)}
                        className="accent-violet-600"
                      />
                      <span>{cat.name}</span>
                    </label>
                  ))}
                </div>
              </div>

              {/* Location */}
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">Location</p>
                <input
                  type="text"
                  value={filters.location}
                  onChange={(e) => updateFilter('location', e.target.value)}
                  placeholder="City (e.g. Mumbai)"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500"
                />
              </div>

              {/* Price Range */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <p className="text-xs font-bold uppercase tracking-wider text-slate-400">Max Price</p>
                  <span className="text-xs font-semibold text-violet-600">
                    {filters.maxPrice ? `₹${Number(filters.maxPrice).toLocaleString('en-IN')}` : 'Any'}
                  </span>
                </div>
                <input
                  type="range"
                  min="500"
                  max="10000"
                  step="500"
                  value={filters.maxPrice || 10000}
                  onChange={(e) => updateFilter('maxPrice', e.target.value)}
                  className="w-full accent-violet-600"
                />
              </div>

              {/* Sort */}
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">Sort By</p>
                <select
                  value={filters.sort}
                  onChange={(e) => updateFilter('sort', e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-violet-500"
                >
                  <option value="date_asc">Date: Soonest</option>
                  <option value="date_desc">Date: Latest</option>
                  <option value="price_asc">Price: Low to High</option>
                  <option value="price_desc">Price: High to Low</option>
                </select>
              </div>
            </div>
          </aside>

          {/* Right Events Area */}
          <div className="flex-1 min-w-0">
            {/* Tabs */}
            <div className="flex items-center gap-6 border-b border-slate-200 mb-6">
              {[
                { id: 'all', label: `All Events (${pagination.total})` },
                { id: 'upcoming', label: 'Upcoming' },
                { id: 'past', label: 'Past' },
              ].map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`pb-3 text-sm font-semibold border-b-2 transition ${
                    activeTab === tab.id
                      ? 'border-violet-600 text-violet-600'
                      : 'border-transparent text-slate-500 hover:text-slate-900'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {loading ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6">
                {[...Array(6)].map((_, i) => (
                  <EventCardSkeleton key={i} />
                ))}
              </div>
            ) : events.length === 0 ? (
              <EmptyState
                title="No events match your filters"
                description="Try clearing your search or selecting a different category or city."
                action={
                  <button
                    onClick={resetFilters}
                    className="px-5 py-2.5 rounded-xl bg-violet-600 text-white text-sm font-semibold hover:bg-violet-500 transition"
                  >
                    Reset All Filters
                  </button>
                }
              />
            ) : (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6">
                  {events.map((event) => (
                    <EventCard key={event._id} event={event} />
                  ))}
                </div>

                {pagination.pages > 1 && (
                  <div className="mt-10 flex justify-center gap-2">
                    {[...Array(pagination.pages)].map((_, idx) => {
                      const p = idx + 1;
                      return (
                        <button
                          key={p}
                          onClick={() => updateFilter('page', p)}
                          className={`w-10 h-10 rounded-xl text-sm font-semibold transition ${
                            p === pagination.page
                              ? 'bg-violet-600 text-white shadow'
                              : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-100'
                          }`}
                        >
                          {p}
                        </button>
                      );
                    })}
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
