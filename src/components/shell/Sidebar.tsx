import React, { useEffect, useState } from 'react';
import { NavLink, Link } from 'react-router-dom';
import {
  Home,
  Inbox,
  Calendar,
  Package,
  ShoppingCart,
  Megaphone,
  Box,
  FileText,
  BookOpen,
  Settings,
  Clock,
  ChevronLeft,
  ChevronRight,
  Sparkles,
} from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../context/AuthContext';

interface SidebarProps {
  collapsed: boolean;
  onToggleCollapse: () => void;
  workCount?: number;
}

const MONTHLY_CREDIT_LIMIT = 500;

export const Sidebar: React.FC<SidebarProps> = ({
  collapsed,
  onToggleCollapse,
  workCount = 4,
}) => {
  const { user } = useAuth();
  const [creditsUsed, setCreditsUsed] = useState<number>(0);

  useEffect(() => {
    let active = true;
    async function loadCredits() {
      if (!user?.id) return;
      try {
        const startOfMonth = new Date();
        startOfMonth.setDate(1);
        startOfMonth.setHours(0, 0, 0, 0);
        const { count, error } = await supabase
          .from('generations')
          .select('*', { count: 'exact', head: true })
          .eq('user_id', user.id)
          .gte('created_at', startOfMonth.toISOString());
        if (!error && active && typeof count === 'number') {
          setCreditsUsed(count);
        }
      } catch {
        // Leave default 0 gracefully
      }
    }
    loadCredits();
    return () => {
      active = false;
    };
  }, [user?.id]);

  const creditsPct = Math.min(100, Math.round((creditsUsed / MONTHLY_CREDIT_LIMIT) * 100));

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `min-h-[44px] h-11 px-3 rounded-[12px] flex items-center gap-3 text-[14px] transition-colors select-none ${
      collapsed ? 'justify-center px-0 w-11 mx-auto' : ''
    } ${
      isActive
        ? 'bg-[var(--color-sidebar-active)] text-white font-semibold'
        : 'text-[var(--color-sidebar-text)] hover:bg-[var(--color-sidebar-active)]/70 hover:text-white font-medium'
    }`;

  return (
    <aside
      className={`h-screen sticky top-0 shrink-0 bg-[var(--color-sidebar)] border-r border-[var(--color-sidebar-line)] p-3 flex flex-col gap-1 transition-all duration-200 z-30 select-none ${
        collapsed ? 'w-[72px]' : 'w-[240px]'
      }`}
    >
      {/* Brand Logo Header */}
      <div className={`py-2.5 px-2 mb-2 flex items-center ${collapsed ? 'justify-center' : 'justify-between'}`}>
        <Link to="/" className="flex items-center gap-2.5 no-underline">
          <span
            aria-hidden="true"
            className="w-8 h-8 rounded-[10px] bg-[var(--color-primary)] text-white font-heading font-bold text-[16px] flex items-center justify-center shrink-0"
          >
            S
          </span>
          {!collapsed && (
            <span className="text-[20px] font-heading font-bold tracking-tight text-white">
              sanford<span className="text-[var(--color-logo-ai)]">Ai</span>
            </span>
          )}
        </Link>
      </div>

      {/* Main Navigation */}
      <nav aria-label="Main" className="flex flex-col gap-1 flex-1 overflow-y-auto">
        <NavLink to="/" end className={navLinkClass} title={collapsed ? 'Home' : undefined}>
          <Home className="w-[18px] h-[18px] shrink-0" />
          {!collapsed && <span>Home</span>}
        </NavLink>

        <NavLink to="/work" className={navLinkClass} title={collapsed ? 'My work' : undefined}>
          <div className="relative flex items-center">
            <Inbox className="w-[18px] h-[18px] shrink-0" />
            {collapsed && workCount > 0 && (
              <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-[var(--color-primary)]" />
            )}
          </div>
          {!collapsed && (
            <>
              <span className="flex-1">My work</span>
              {workCount > 0 && (
                <span className="min-w-[22px] h-[22px] px-1.5 rounded-full bg-[var(--color-primary)] text-white text-[12px] font-bold flex items-center justify-center">
                  {workCount}
                </span>
              )}
            </>
          )}
        </NavLink>

        <NavLink to="/calendar" className={navLinkClass} title={collapsed ? 'Calendar' : undefined}>
          <Calendar className="w-[18px] h-[18px] shrink-0" />
          {!collapsed && <span>Calendar</span>}
        </NavLink>

        <NavLink to="/products" className={navLinkClass} title={collapsed ? 'Products' : undefined}>
          <Package className="w-[18px] h-[18px] shrink-0" />
          {!collapsed && <span>Products</span>}
        </NavLink>

        {/* Studios Section */}
        <div className="my-2">
          {!collapsed ? (
            <p className="px-3 pt-3 pb-1.5 text-[12px] font-semibold text-[var(--color-sidebar-muted)] m-0 uppercase tracking-wider">
              Studios
            </p>
          ) : (
            <div className="h-px bg-[var(--color-sidebar-line)] my-2" />
          )}

          <div className="flex flex-col gap-1">
            <NavLink to="/studio" end className={navLinkClass} title={collapsed ? 'E-commerce' : undefined}>
              <ShoppingCart className="w-[18px] h-[18px] shrink-0" />
              {!collapsed && (
                <>
                  <span className="flex-1">E-commerce</span>
                  <span aria-hidden="true" className="w-2 h-2 rounded-full bg-[var(--color-primary)] shrink-0" />
                </>
              )}
            </NavLink>

            <NavLink to="/studio/social" className={navLinkClass} title={collapsed ? 'Social media' : undefined}>
              <Megaphone className="w-[18px] h-[18px] shrink-0" />
              {!collapsed && (
                <>
                  <span className="flex-1">Social media</span>
                  <span aria-hidden="true" className="w-2 h-2 rounded-full bg-[var(--color-accent)] shrink-0" />
                </>
              )}
            </NavLink>

            <div
              aria-disabled="true"
              className={`min-h-[44px] h-11 px-3 rounded-[12px] flex items-center gap-3 text-[14px] text-[var(--color-sidebar-muted)] opacity-70 cursor-not-allowed select-none ${
                collapsed ? 'justify-center px-0 w-11 mx-auto' : ''
              }`}
            >
              <Box className="w-[18px] h-[18px] shrink-0" />
              {!collapsed && (
                <>
                  <span className="flex-1 font-medium">Packaging</span>
                  <span className="text-[11px] font-bold uppercase tracking-wide px-1.5 py-0.5 rounded-full bg-[var(--color-sidebar-active)] text-[var(--color-sidebar-muted)]">
                    SOON
                  </span>
                </>
              )}
            </div>

            <div
              aria-disabled="true"
              className={`min-h-[44px] h-11 px-3 rounded-[12px] flex items-center gap-3 text-[14px] text-[var(--color-sidebar-muted)] opacity-70 cursor-not-allowed select-none ${
                collapsed ? 'justify-center px-0 w-11 mx-auto' : ''
              }`}
            >
              <FileText className="w-[18px] h-[18px] shrink-0" />
              {!collapsed && (
                <>
                  <span className="flex-1 font-medium">Retail flyers</span>
                  <span className="text-[11px] font-bold uppercase tracking-wide px-1.5 py-0.5 rounded-full bg-[var(--color-sidebar-active)] text-[var(--color-sidebar-muted)]">
                    SOON
                  </span>
                </>
              )}
            </div>
          </div>
        </div>

        <div className="h-px bg-[var(--color-sidebar-line)] my-1 mx-2" />

        {/* History, Brand Library & Settings */}
        <NavLink to="/history" className={navLinkClass} title={collapsed ? 'History' : undefined}>
          <Clock className="w-[18px] h-[18px] shrink-0" />
          {!collapsed && <span>History</span>}
        </NavLink>

        <NavLink to="/library/brand" className={navLinkClass} title={collapsed ? 'Brand library' : undefined}>
          <BookOpen className="w-[18px] h-[18px] shrink-0" />
          {!collapsed && <span>Brand library</span>}
        </NavLink>

        <NavLink to="/admin/users" className={navLinkClass} title={collapsed ? 'Settings' : undefined}>
          <Settings className="w-[18px] h-[18px] shrink-0" />
          {!collapsed && <span>Settings</span>}
        </NavLink>
      </nav>

      {/* AI Credits This Month */}
      {!collapsed && (
        <div className="p-3 rounded-[12px] bg-[var(--color-sidebar-active)] border border-[var(--color-sidebar-line)] flex flex-col gap-2 my-1">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[12px] font-semibold text-white flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-[var(--color-accent)]" aria-hidden="true" />
              AI credits this month
            </span>
          </div>
          <div
            aria-label={`${creditsUsed} of ${MONTHLY_CREDIT_LIMIT} credits used`}
            className="w-full h-2 rounded-full bg-[var(--color-sidebar)] overflow-hidden"
          >
            <div
              className="h-full rounded-full bg-[var(--color-accent)] transition-all duration-300"
              style={{ width: `${Math.max(creditsUsed > 0 ? 4 : 0, creditsPct)}%` }}
            />
          </div>
          <div className="flex items-center justify-between text-[12px] text-[var(--color-sidebar-muted)]">
            <span className="font-semibold text-white">{creditsUsed}</span>
            <span>of {MONTHLY_CREDIT_LIMIT} images</span>
          </div>
        </div>
      )}

      {/* Collapse Toggle Button */}
      <button
        type="button"
        onClick={onToggleCollapse}
        aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        className={`min-h-[44px] h-11 px-3 rounded-[12px] text-[13px] font-medium text-[var(--color-sidebar-muted)] hover:text-white hover:bg-[var(--color-sidebar-active)] flex items-center gap-3 transition-colors cursor-pointer ${
          collapsed ? 'justify-center px-0 w-11 mx-auto' : ''
        }`}
      >
        {collapsed ? (
          <ChevronRight className="w-[18px] h-[18px] shrink-0" />
        ) : (
          <>
            <ChevronLeft className="w-[18px] h-[18px] shrink-0" />
            <span>Collapse</span>
          </>
        )}
      </button>
    </aside>
  );
};
