import { LogOut, Menu, ScanLine, Search, User } from 'lucide-react';
import { type FormEvent, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

interface NavbarProps {
  onOpenMobileMenu: () => void;
  pageTitle?: string;
}

export default function Navbar({ onOpenMobileMenu, pageTitle }: NavbarProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const navigate = useNavigate();
  const { user, isAuthenticated, logout } = useAuth();

  const handleSearch = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = searchTerm.trim();
    if (trimmed) {
      navigate(`/history?q=${encodeURIComponent(trimmed)}`);
    } else {
      navigate('/history');
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <header className="sticky top-0 z-30 border-b border-emerald-950/10 bg-white/95 backdrop-blur-sm">
      <div className="mx-auto flex max-w-[1280px] items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:px-8">
        <div className="flex items-center gap-3 flex-1 min-w-0">
          <button
            type="button"
            onClick={onOpenMobileMenu}
            aria-label="Open navigation menu"
            className="lg:hidden rounded-lg p-2 text-emerald-950 hover:bg-emerald-50 transition-colors shrink-0"
          >
            <Menu className="h-5 w-5" />
          </button>

          <form onSubmit={handleSearch} className="relative w-full max-w-md">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-emerald-900/45" />
            <input
              type="search"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search past analyses, ingredients, or brands..."
              aria-label="Search past analyses"
              className="w-full rounded-xl border border-emerald-950/10 bg-[#F4F8F4] py-2 pl-10 pr-4 text-sm text-[#0F2417] placeholder:text-emerald-900/45 focus:border-[#0B4F24] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0B4F24]/15 transition-colors"
            />
          </form>

          {pageTitle && (
            <span className="hidden xl:inline-block text-xs font-medium text-emerald-900/60 whitespace-nowrap truncate">
              {pageTitle}
            </span>
          )}
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          {isAuthenticated && user ? (
            <>
              <span className="hidden sm:inline-flex items-center gap-1.5 text-xs font-semibold text-[#0F2417] max-w-[140px] truncate">
                <User className="h-3.5 w-3.5 text-[#0B4F24] shrink-0" />
                <span className="truncate">@{user.username}</span>
              </span>
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-950/15 bg-white px-3 py-2 text-xs font-semibold text-[#0F2417] hover:bg-emerald-50 transition-colors whitespace-nowrap shrink-0"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span>Sign Out</span>
              </button>
            </>
          ) : (
            <>
              <Link
                to="/login"
                className="px-2.5 py-2 text-xs font-semibold text-[#0F2417] hover:text-[#0B4F24] transition-colors whitespace-nowrap shrink-0"
              >
                Login
              </Link>
              <Link
                to="/signup"
                className="hidden sm:inline-flex items-center rounded-xl border border-emerald-950/15 bg-white px-3 py-2 text-xs font-semibold text-[#0F2417] hover:bg-emerald-50 transition-colors whitespace-nowrap shrink-0"
              >
                Sign Up
              </Link>
            </>
          )}

          <Link
            to="/analyze"
            className="inline-flex items-center gap-2 rounded-xl bg-[#0B4F24] px-4 py-2 text-sm font-semibold text-white hover:bg-[#083D1B] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B4F24]"
          >
            <ScanLine className="h-4 w-4" />
            <span>Quick Scan</span>
          </Link>
        </div>
      </div>
    </header>
  );
}
