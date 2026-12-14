import {
  Clock,
  Info,
  LayoutDashboard,
  Leaf,
  MessageSquareText,
  Scale,
  ScanLine,
  X,
} from 'lucide-react';
import { NavLink } from 'react-router-dom';

interface SidebarProps {
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

const NAV_ITEMS = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/analyze', label: 'Analyze Food', icon: ScanLine },
  { to: '/compare', label: 'Compare Products', icon: Scale },
  { to: '/chat', label: 'AI Assistant', icon: MessageSquareText },
  { to: '/history', label: 'History', icon: Clock },
  { to: '/about', label: 'About', icon: Info },
];

export default function Sidebar({ mobileOpen, onCloseMobile }: SidebarProps) {
  const sidebarContent = (
    <div className="flex h-full flex-col justify-between bg-[#0B4F24] text-white px-4 py-6 select-none">
      <div>
        <div className="flex items-center justify-between px-2 pb-4 border-b border-white/10">
          <NavLink
            to="/"
            onClick={onCloseMobile}
            className="flex items-center gap-2.5 group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300 rounded-lg"
          >
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-400/20 text-emerald-200 border border-emerald-300/20">
              <Leaf className="h-5 w-5" />
            </div>
            <span className="font-display text-xl font-bold tracking-tight whitespace-nowrap text-white">
              FoodLens AI
            </span>
          </NavLink>
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close navigation menu"
            className="lg:hidden rounded-lg p-2 text-emerald-100 hover:bg-white/10 transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <p className="px-2 pt-3 pb-5 text-xs leading-relaxed text-emerald-100/80">
          Scan It. Understand It. Choose Smarter.
        </p>

        <nav aria-label="Primary Navigation" className="space-y-1.5">
          {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              onClick={onCloseMobile}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300 ${
                  isActive
                    ? 'bg-white/15 text-white shadow-sm'
                    : 'text-emerald-100/80 hover:bg-white/10 hover:text-white'
                }`
              }
            >
              <Icon className="h-4.5 w-4.5 shrink-0" />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>
      </div>

      <div className="mt-6 rounded-2xl bg-[#11632F] p-4 border border-white/10">
        <div className="flex items-center gap-2 text-emerald-200 mb-1.5">
          <Leaf className="h-4 w-4 shrink-0" />
          <span className="font-display text-sm font-semibold text-white">
            Eat Smart, Live Healthy
          </span>
        </div>
        <p className="text-xs leading-relaxed text-emerald-100/80 mb-3">
          Read ingredient lists, INS additive codes, and per-100g nutrition before you decide.
        </p>
        <NavLink
          to="/analyze"
          onClick={onCloseMobile}
          className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-white px-3 py-2 text-xs font-semibold text-[#0B4F24] hover:bg-emerald-50 transition-colors whitespace-nowrap"
        >
          <ScanLine className="h-3.5 w-3.5" />
          <span>Scan a Label</span>
        </NavLink>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden lg:block lg:w-64 lg:shrink-0 lg:sticky lg:top-0 lg:h-screen">
        {sidebarContent}
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/50 transition-opacity"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div className="relative z-10 w-68 max-w-[85vw] h-full shadow-2xl">
            {sidebarContent}
          </div>
        </div>
      )}
    </>
  );
}
