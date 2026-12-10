import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  PlayCircle,
  Calendar,
  Users,
  Tag,
  Music,
  Cpu,
  Trophy,
  Theater,
  Utensils,
  Briefcase,
} from 'lucide-react';
import { eventService } from '../../services/eventService';
import EventCard from '../../components/common/EventCard';
import { EventCardSkeleton } from '../../components/common/LoadingSkeleton';
import EmptyState from '../../components/common/EmptyState';

const CATEGORY_STYLE = {
  'music-concerts': { icon: Music, bg: 'bg-rose-500/20 text-rose-400' },
  'tech-conferences': { icon: Cpu, bg: 'bg-blue-500/20 text-blue-400' },
  'sports-fitness': { icon: Trophy, bg: 'bg-amber-500/20 text-amber-400' },
  'arts-theater': { icon: Theater, bg: 'bg-violet-500/20 text-violet-400' },
  'food-festivals': { icon: Utensils, bg: 'bg-pink-500/20 text-pink-400' },
  'business-networking': { icon: Briefcase, bg: 'bg-emerald-500/20 text-emerald-400' },
};

export default function HomePage() {
  const [events, setEvents] = useState([]);
  const [categories, setCategories] = useState([]);
  const [stats, setStats] = useState({ publishedEvents: 0, totalUsers: 0, totalCategories: 0 });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchHomeData = async () => {
      try {
        const [eventsRes, catRes, statsRes] = await Promise.all([
          eventService.getEvents({ limit: 6, sort: 'date_asc' }),
          eventService.getCategories(),
          eventService.getPublicStats(),
        ]);
        setEvents(eventsRes.data.events || []);
        setCategories(catRes.data.categories || []);
        setStats(statsRes.data || { publishedEvents: 0, totalUsers: 0, totalCategories: 0 });
      } catch (err) {
        console.error('Failed to load homepage data:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchHomeData();
  }, []);

  const heroBanner = events.find((e) => e.bannerUrl)?.bannerUrl;

  return (
    <div>
      {/* Dark Atmospheric Hero + Popular Categories */}
      <section className="relative bg-navy-950 text-white overflow-hidden">
        {heroBanner && (
          <div
            className="absolute inset-0 bg-cover bg-center opacity-20"
            style={{ backgroundImage: `url('${heroBanner}')` }}
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-r from-navy-950 via-navy-950/90 to-violet-950/60" />

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-16 pb-14 lg:pt-24 lg:pb-16">
          <div className="max-w-2xl">
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight leading-[1.1]">
              Discover &amp; Book{' '}
              <span className="block text-transparent bg-clip-text bg-gradient-to-r from-violet-400 via-purple-300 to-indigo-400">
                Amazing Events
              </span>
            </h1>
            <p className="mt-5 text-base sm:text-lg text-slate-300 max-w-xl leading-relaxed">
              Concerts, Conferences, Workshops and more... Get your tickets now!
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-4">
              <Link
                to="/events"
                className="px-6 py-3.5 rounded-full bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 text-white font-semibold text-sm shadow-lg shadow-violet-600/30 transition inline-flex items-center gap-2"
              >
                Explore Events
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to="/events?featured=true"
                className="px-6 py-3.5 rounded-full bg-white/10 hover:bg-white/15 border border-white/15 text-white font-medium text-sm backdrop-blur-sm transition inline-flex items-center gap-2"
              >
                <PlayCircle className="w-4 h-4 text-violet-300" />
                Featured Shows
              </Link>
            </div>

            {/* Live Database Stats */}
            <div className="mt-10 flex flex-wrap items-center gap-8 pt-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-rose-500/20 text-rose-400 flex items-center justify-center">
                  <Calendar className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-lg font-extrabold leading-none">{stats.publishedEvents}</p>
                  <p className="text-xs text-slate-400 mt-1">Live Events</p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-violet-500/20 text-violet-400 flex items-center justify-center">
                  <Users className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-lg font-extrabold leading-none">{stats.totalUsers}</p>
                  <p className="text-xs text-slate-400 mt-1">Registered Users</p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-amber-500/20 text-amber-400 flex items-center justify-center">
                  <Tag className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-lg font-extrabold leading-none">{stats.totalCategories}</p>
                  <p className="text-xs text-slate-400 mt-1">Categories</p>
                </div>
              </div>
            </div>
          </div>

          {/* Popular Categories Strip */}
          <div className="mt-14 pt-8 border-t border-white/10">
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-lg sm:text-xl font-bold text-white">Popular Categories</h2>
              <Link
                to="/events"
                className="text-sm font-medium text-violet-300 hover:text-white inline-flex items-center gap-1 transition"
              >
                View All <ArrowRight className="w-4 h-4" />
              </Link>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3.5">
              {categories.map((cat) => {
                const style = CATEGORY_STYLE[cat.slug] || {
                  icon: Calendar,
                  bg: 'bg-indigo-500/20 text-indigo-400',
                };
                const Icon = style.icon;
                return (
                  <Link
                    key={cat._id}
                    to={`/events?category=${cat.slug}`}
                    className="group bg-navy-900/80 hover:bg-navy-800 border border-white/10 hover:border-violet-500/50 rounded-2xl p-4 flex flex-col items-center text-center transition"
                  >
                    <div className={`w-11 h-11 rounded-xl flex items-center justify-center mb-3 ${style.bg}`}>
                      <Icon className="w-5 h-5" />
                    </div>
                    <span className="text-xs sm:text-sm font-semibold text-slate-200 group-hover:text-white">
                      {cat.name}
                    </span>
                  </Link>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Upcoming Events Grid */}
      <section className="bg-canvas py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-end justify-between mb-8">
            <div>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900">Upcoming Events</h2>
              <p className="text-sm text-slate-500 mt-1">Handpicked live experiences happening near you</p>
            </div>
            <Link
              to="/events"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-violet-600 hover:text-violet-500"
            >
              View all events <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {[...Array(6)].map((_, i) => (
                <EventCardSkeleton key={i} />
              ))}
            </div>
          ) : events.length === 0 ? (
            <EmptyState
              title="No published events yet"
              description="Publish an event from an Organizer account to see it listed here."
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {events.map((event) => (
                <EventCard key={event._id} event={event} />
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
