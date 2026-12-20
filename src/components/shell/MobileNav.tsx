import React, { useState } from 'react';
import { NavLink } from 'react-router-dom';
import {
  Home,
  Inbox,
  Calendar,
  ShoppingCart,
  MoreHorizontal,
  Package,
  BookOpen,
  Settings,
  Megaphone,
  Clock,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

interface MobileNavProps {
  workCount?: number;
}

export const MobileNav: React.FC<MobileNavProps> = ({ workCount = 4 }) => {
  const [moreOpen, setMoreOpen] = useState(false);
  const { profile } = useAuth();
  const isAdmin = profile?.role === 'admin';

  const navItemClass = ({ isActive }: { isActive: boolean }) =>
    `flex-1 h-full flex flex-col items-center justify-center gap-1 text-[12px] font-medium transition-colors select-none ${
      isActive ? 'text-[var(--color-primary)] font-semibold' : 'text-[var(--color-text-muted)] hover:text-[var(--color-text)]'
    }`;

  return (
    <>
      <nav
        aria-label="Mobile navigation"
        className="md:hidden fixed bottom-0 inset-x-0 h-16 bg-[var(--color-surface)] border-t border-[var(--color-line)] z-40 flex items-center justify-around px-2 shadow-lg select-none"
      >
        <NavLink to="/" end className={navItemClass}>
          <Home className="w-[18px] h-[18px]" />
          <span>Home</span>
        </NavLink>

        <NavLink to="/work" className={navItemClass}>
          <div className="relative">
            <Inbox className="w-[18px] h-[18px]" />
            {workCount > 0 && (
              <span className="absolute -top-1 -right-1 w-2 h-2 rounded-full bg-[var(--color-primary)]" />
            )}
          </div>
          <span>My work</span>
        </NavLink>

        <NavLink to="/calendar" className={navItemClass}>
          <Calendar className="w-[18px] h-[18px]" />
          <span>Calendar</span>
        </NavLink>

        <NavLink to="/studio" end className={navItemClass}>
          <ShoppingCart className="w-[18px] h-[18px]" />
          <span>Studio</span>
        </NavLink>

        <button
          type="button"
          onClick={() => setMoreOpen(!moreOpen)}
          aria-label="More navigation"
          className={`flex-1 h-full flex flex-col items-center justify-center gap-1 text-[12px] font-medium transition-colors cursor-pointer ${
            moreOpen ? 'text-[var(--color-primary)] font-semibold' : 'text-[var(--color-text-muted)] hover:text-[var(--color-text)]'
          }`}
        >
          <MoreHorizontal className="w-[18px] h-[18px]" />
          <span>More</span>
        </button>
      </nav>

      {moreOpen && (
        <div role="dialog" aria-modal="true" aria-label="More navigation" className="md:hidden fixed inset-0 z-50 flex flex-col justify-end">
          <div
            className="fixed inset-0 bg-[var(--color-sidebar)]/40 backdrop-blur-xs"
            onClick={() => setMoreOpen(false)}
          />
          <div className="relative bg-[var(--color-surface)] rounded-t-[20px] border-t border-[var(--color-line)] p-4 pb-20 shadow-2xl z-10 flex flex-col gap-3">
            <div className="flex items-center justify-between pb-3 border-b border-[var(--color-line)]">
              <span className="text-[15px] font-heading font-bold text-[var(--color-text)]">More</span>
              <button
                type="button"
                aria-label="Close menu"
                onClick={() => setMoreOpen(false)}
                className="w-11 h-11 flex items-center justify-center text-[var(--color-text-muted)] hover:text-[var(--color-text)] rounded-full cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <NavLink
                to="/studio/social"
                onClick={() => setMoreOpen(false)}
                className="min-h-[44px] p-3 rounded-[12px] bg-[var(--color-bg)] border border-[var(--color-line)] flex items-center gap-2.5 text-[13px] font-semibold text-[var(--color-text)]"
              >
                <Megaphone className="w-[18px] h-[18px] text-[var(--color-text-muted)]" />
                <span>Social media</span>
              </NavLink>

              <NavLink
                to="/products"
                onClick={() => setMoreOpen(false)}
                className="min-h-[44px] p-3 rounded-[12px] bg-[var(--color-bg)] border border-[var(--color-line)] flex items-center gap-2.5 text-[13px] font-semibold text-[var(--color-text)]"
              >
                <Package className="w-[18px] h-[18px] text-[var(--color-text-muted)]" />
                <span>Products</span>
              </NavLink>

              <NavLink
                to="/library/brand"
                onClick={() => setMoreOpen(false)}
                className="min-h-[44px] p-3 rounded-[12px] bg-[var(--color-bg)] border border-[var(--color-line)] flex items-center gap-2.5 text-[13px] font-semibold text-[var(--color-text)]"
              >
                <BookOpen className="w-[18px] h-[18px] text-[var(--color-text-muted)]" />
                <span>Brand library</span>
              </NavLink>

              <NavLink
                to="/history"
                onClick={() => setMoreOpen(false)}
                className="min-h-[44px] p-3 rounded-[12px] bg-[var(--color-bg)] border border-[var(--color-line)] flex items-center gap-2.5 text-[13px] font-semibold text-[var(--color-text)]"
              >
                <Clock className="w-[18px] h-[18px] text-[var(--color-text-muted)]" />
                <span>History</span>
              </NavLink>

              {isAdmin && (
                <NavLink
                  to="/admin/users"
                  onClick={() => setMoreOpen(false)}
                  className="min-h-[44px] p-3 rounded-[12px] bg-[var(--color-bg)] border border-[var(--color-line)] flex items-center gap-2.5 text-[13px] font-semibold text-[var(--color-text)] col-span-2"
                >
                  <Settings className="w-[18px] h-[18px] text-[var(--color-text-muted)]" />
                  <span>Settings</span>
                </NavLink>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
};
