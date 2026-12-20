import React, { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import {
  Search,
  Bell,
  LogOut,
  Shield,
  Palette,
  ExternalLink,
} from 'lucide-react';
import { Avatar } from '../ui/Avatar';
import { Badge } from '../ui/Badge';

interface TopBarProps {
  title?: React.ReactNode;
  breadcrumbs?: { label: string; href?: string }[];
  runningJobsCount?: number;
  unreadNotificationsCount?: number;
  onOpenCommandMenu: () => void;
  onOpenJobsTray: () => void;
  onOpenNotifications: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({
  title = 'Sanford AI Studio',
  breadcrumbs,
  runningJobsCount = 0,
  unreadNotificationsCount = 3,
  onOpenCommandMenu,
  onOpenJobsTray,
  onOpenNotifications,
}) => {
  const { user, profile, signOut } = useAuth();
  const navigate = useNavigate();
  const [avatarMenuOpen, setAvatarMenuOpen] = useState(false);
  const avatarMenuRef = useRef<HTMLDivElement>(null);

  const userName = profile?.full_name || user?.email?.split('@')[0] || 'Staff User';
  const userEmail = user?.email || '';
  const isAdmin = profile?.role === 'admin';

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (avatarMenuRef.current && !avatarMenuRef.current.contains(e.target as Node)) {
        setAvatarMenuOpen(false);
      }
    };
    if (avatarMenuOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [avatarMenuOpen]);

  const handleSignOut = async () => {
    setAvatarMenuOpen(false);
    await signOut();
    navigate('/signin', { replace: true });
  };

  return (
    <header className="h-16 min-h-[64px] px-4 sm:px-6 bg-[var(--color-surface)] border-b border-[var(--color-line)] flex items-center justify-between gap-4 sticky top-0 z-30 select-none">
      {/* Left: Breadcrumbs or Title */}
      <div className="flex items-center gap-2 min-w-0 flex-1 sm:flex-initial">
        {breadcrumbs && breadcrumbs.length > 0 ? (
          <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-[14px] truncate">
            {breadcrumbs.map((b, i) => (
              <React.Fragment key={b.label}>
                {i > 0 && <span className="text-[var(--color-text-muted)]">/</span>}
                {b.href ? (
                  <button
                    type="button"
                    onClick={() => navigate(b.href!)}
                    className="text-[var(--color-text-muted)] hover:text-[var(--color-text)] font-medium truncate cursor-pointer min-h-[44px] inline-flex items-center"
                  >
                    {b.label}
                  </button>
                ) : (
                  <strong className="text-[var(--color-text)] font-semibold truncate">{b.label}</strong>
                )}
              </React.Fragment>
            ))}
          </nav>
        ) : (
          <span className="text-[15px] font-semibold text-[var(--color-text)] truncate">
            {title}
          </span>
        )}
      </div>

      {/* Center: Search Trigger (Cmd+K) */}
      <button
        type="button"
        onClick={onOpenCommandMenu}
        aria-label="Search SKUs, projects, people (Command K)"
        className="hidden md:flex flex-1 max-w-md min-h-[44px] h-11 px-4 rounded-[12px] border border-[var(--color-line-strong)] bg-[var(--color-bg)] text-[var(--color-text-muted)] hover:text-[var(--color-text)] hover:border-[var(--color-sidebar)]/40 text-[14px] items-center gap-2.5 transition-all text-left cursor-pointer"
      >
        <Search className="w-[18px] h-[18px] shrink-0 text-[var(--color-text-muted)]" aria-hidden="true" />
        <span className="flex-1 truncate text-[13px]">
          Search SKUs, projects, people…
        </span>
        <kbd className="text-[12px] font-semibold px-2 py-0.5 rounded-[6px] bg-[var(--color-surface)] border border-[var(--color-line)] text-[var(--color-text)] shrink-0">
          ⌘K
        </kbd>
      </button>

      {/* Right Tools: Live Jobs Label + Bell + Avatar */}
      <div className="flex items-center gap-2 shrink-0">
        <button
          type="button"
          onClick={onOpenCommandMenu}
          aria-label="Search SKUs, projects, people"
          className="md:hidden w-11 h-11 rounded-full border border-[var(--color-line-strong)] bg-[var(--color-surface)] text-[var(--color-text)] flex items-center justify-center hover:bg-[var(--color-surface-alt)] cursor-pointer"
        >
          <Search className="w-[18px] h-[18px]" aria-hidden="true" />
        </button>

        {/* Live Jobs Status Label */}
        <button
          type="button"
          onClick={onOpenJobsTray}
          aria-label={`${runningJobsCount} jobs running`}
          className="min-h-[44px] h-11 px-3.5 rounded-full border border-[var(--color-line)] bg-[var(--color-surface)] text-[var(--color-text)] hover:bg-[var(--color-surface-alt)] font-medium text-[13px] flex items-center gap-2 transition-colors cursor-pointer"
        >
          <span
            aria-hidden="true"
            className={`w-2 h-2 rounded-full shrink-0 ${
              runningJobsCount > 0 ? 'bg-[var(--color-progress-done)] animate-pulse' : 'bg-[#A1A1AA]'
            }`}
          />
          <span className="hidden sm:inline whitespace-nowrap">
            {runningJobsCount} {runningJobsCount === 1 ? 'job' : 'jobs'} running
          </span>
        </button>

        {/* Notifications Bell (44px) */}
        <button
          type="button"
          onClick={onOpenNotifications}
          aria-label={`Notifications, ${unreadNotificationsCount} unread`}
          className="relative w-11 h-11 rounded-full border border-[var(--color-line)] bg-[var(--color-surface)] text-[var(--color-text)] hover:bg-[var(--color-surface-alt)] flex items-center justify-center transition-colors cursor-pointer"
        >
          <Bell className="w-[18px] h-[18px]" aria-hidden="true" />
          {unreadNotificationsCount > 0 && (
            <span className="absolute top-2.5 right-2.5 w-2 h-2 rounded-full bg-[var(--color-primary)]" />
          )}
        </button>

        {/* User Avatar Menu (44px) */}
        <div className="relative" ref={avatarMenuRef}>
          <button
            type="button"
            onClick={() => setAvatarMenuOpen(!avatarMenuOpen)}
            aria-label="Account menu"
            aria-expanded={avatarMenuOpen}
            className="w-11 h-11 rounded-full overflow-hidden border-2 border-transparent hover:border-[var(--color-sidebar)] transition-colors cursor-pointer flex items-center justify-center"
          >
            <Avatar name={userName} size="md" />
          </button>

          {avatarMenuOpen && (
            <div className="absolute right-0 mt-2 w-64 bg-[var(--color-surface)] border border-[var(--color-line)] rounded-[16px] shadow-xl p-2 z-50 flex flex-col gap-1">
              <div className="p-3 border-b border-[var(--color-line)] flex flex-col gap-1">
                <span className="text-[14px] font-semibold text-[var(--color-text)] truncate leading-tight">
                  {userName}
                </span>
                <span className="text-[12px] text-[var(--color-text-muted)] truncate">
                  {userEmail}
                </span>
                <div className="mt-1 flex items-center gap-2">
                  <Badge variant={isAdmin ? 'dark' : 'neutral'} size="sm">
                    {isAdmin ? 'Admin' : 'Staff'}
                  </Badge>
                  <span className="text-[12px] text-[var(--color-text-muted)]">Sanford AI Studio</span>
                </div>
              </div>

              {isAdmin && (
                <button
                  type="button"
                  onClick={() => {
                    setAvatarMenuOpen(false);
                    navigate('/admin/users');
                  }}
                  className="w-full min-h-[44px] h-11 px-3 rounded-[10px] text-[13px] font-medium text-[var(--color-text)] hover:bg-[var(--color-surface-alt)] flex items-center gap-2.5 cursor-pointer text-left"
                >
                  <Shield className="w-[18px] h-[18px] text-[var(--color-text-muted)]" />
                  <span>Admin Settings</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => {
                  setAvatarMenuOpen(false);
                  navigate('/dev/components');
                }}
                className="w-full min-h-[44px] h-11 px-3 rounded-[10px] text-[13px] font-medium text-[var(--color-text)] hover:bg-[var(--color-surface-alt)] flex items-center gap-2.5 cursor-pointer text-left"
              >
                <Palette className="w-[18px] h-[18px] text-[var(--color-text-muted)]" />
                <span>Component Kit</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setAvatarMenuOpen(false);
                  navigate('/history');
                }}
                className="w-full min-h-[44px] h-11 px-3 rounded-[10px] text-[13px] font-medium text-[var(--color-text)] hover:bg-[var(--color-surface-alt)] flex items-center gap-2.5 cursor-pointer text-left"
              >
                <ExternalLink className="w-[18px] h-[18px] text-[var(--color-text-muted)]" />
                <span>Project History</span>
              </button>

              <div className="h-px bg-[var(--color-line)] my-1" />

              <button
                type="button"
                onClick={handleSignOut}
                className="w-full min-h-[44px] h-11 px-3 rounded-[10px] text-[13px] font-semibold text-[var(--color-primary)] hover:bg-[var(--color-primary-tint)] flex items-center gap-2.5 cursor-pointer text-left transition-colors"
              >
                <LogOut className="w-[18px] h-[18px] text-[var(--color-primary)]" />
                <span>Sign Out</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
