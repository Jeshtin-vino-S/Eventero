import { Link } from 'react-router-dom';
import { Ticket } from 'lucide-react';

export default function Footer() {
  return (
    <footer className="bg-navy-950 text-slate-400 border-t border-navy-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          <div className="md:col-span-2">
            <Link to="/" className="flex items-center gap-2.5 text-white font-bold text-xl">
              <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-indigo-500 to-cyan-400 flex items-center justify-center">
                <Ticket className="w-4 h-4 text-white" />
              </div>
              <span>EVENTORA</span>
            </Link>
            <p className="mt-3 text-sm text-slate-400 max-w-md">
              Discover live concerts, tech conferences, sports tournaments, and cultural festivals. Book verified digital QR tickets in seconds.
            </p>
          </div>
          <div>
            <h4 className="text-white font-semibold text-sm mb-3">Platform</h4>
            <ul className="space-y-2 text-sm">
              <li><Link to="/events" className="hover:text-white transition">Browse Events</Link></li>
              <li><Link to="/register" className="hover:text-white transition">Become an Organizer</Link></li>
              <li><Link to="/login" className="hover:text-white transition">Sign In</Link></li>
            </ul>
          </div>
          <div>
            <h4 className="text-white font-semibold text-sm mb-3">Support</h4>
            <ul className="space-y-2 text-sm">
              <li><span>support@eventora.com</span></li>
              <li><span>+91 800 123 4567</span></li>
              <li><span>Mon – Sat, 9 AM – 7 PM IST</span></li>
            </ul>
          </div>
        </div>
        <div className="mt-10 pt-6 border-t border-navy-800 flex flex-col sm:flex-row justify-between items-center text-xs text-slate-500 gap-2">
          <p>© {new Date().getFullYear()} EVENTORA. All rights reserved.</p>
        </div>
      </div>
    </footer>
  );
}
