import React from 'react';
import { Check, AlertTriangle, X, Clock } from 'lucide-react';

export type LifecycleStatus = 'draft' | 'in_review' | 'approved' | 'delivered' | 'generating' | 'scheduled' | 'blocked';
export type CheckStatus = 'pass' | 'warning' | 'fail';
export type ChannelStatus = 'connected' | 'disconnected';

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: 'neutral' | 'ok' | 'warn' | 'fail' | 'blocked' | 'scheduled' | 'dark' | 'gold';
  lifecycle?: LifecycleStatus;
  check?: CheckStatus;
  channel?: ChannelStatus;
  size?: 'sm' | 'md';
  icon?: React.ReactNode;
}

export const Badge: React.FC<BadgeProps> = ({
  variant,
  lifecycle,
  check,
  channel,
  size = 'md',
  icon,
  children,
  className = '',
  ...props
}) => {
  let resolvedVariant = variant || 'neutral';
  let resolvedIcon = icon;
  let defaultLabel: React.ReactNode = children;

  if (lifecycle) {
    switch (lifecycle) {
      case 'draft':
        resolvedVariant = 'neutral';
        defaultLabel = defaultLabel || 'Draft';
        break;
      case 'in_review':
        resolvedVariant = 'warn';
        defaultLabel = defaultLabel || 'In review';
        break;
      case 'approved':
        resolvedVariant = 'ok';
        defaultLabel = defaultLabel || 'Approved';
        break;
      case 'scheduled':
        resolvedVariant = 'scheduled';
        resolvedIcon = resolvedIcon || <Clock className="w-3 h-3 stroke-[2.5]" aria-hidden="true" />;
        defaultLabel = defaultLabel || 'Scheduled';
        break;
      case 'blocked':
        resolvedVariant = 'blocked';
        defaultLabel = defaultLabel || 'Blocked';
        break;
      case 'delivered':
        resolvedVariant = 'dark';
        defaultLabel = defaultLabel || 'Delivered';
        break;
      case 'generating':
        resolvedVariant = 'warn';
        defaultLabel = defaultLabel || 'Generating';
        break;
    }
  } else if (check) {
    switch (check) {
      case 'pass':
        resolvedVariant = 'ok';
        resolvedIcon = resolvedIcon || <Check className="w-3 h-3 stroke-[3]" aria-hidden="true" />;
        defaultLabel = defaultLabel || 'Pass';
        break;
      case 'warning':
        resolvedVariant = 'warn';
        resolvedIcon = resolvedIcon || <AlertTriangle className="w-3 h-3 stroke-[2.5]" aria-hidden="true" />;
        defaultLabel = defaultLabel || 'Due';
        break;
      case 'fail':
        resolvedVariant = 'blocked';
        resolvedIcon = resolvedIcon || <X className="w-3 h-3 stroke-[3]" aria-hidden="true" />;
        defaultLabel = defaultLabel || 'Blocked';
        break;
    }
  } else if (channel) {
    switch (channel) {
      case 'connected':
        resolvedVariant = 'ok';
        resolvedIcon = (
          <span className="w-1.5 h-1.5 rounded-full bg-[var(--color-ok-text)] shrink-0" aria-hidden="true" />
        );
        defaultLabel = defaultLabel || 'Connected';
        break;
      case 'disconnected':
        resolvedVariant = 'blocked';
        resolvedIcon = (
          <span className="w-1.5 h-1.5 rounded-full bg-[var(--color-blocked-text)] shrink-0" aria-hidden="true" />
        );
        defaultLabel = defaultLabel || 'Not connected';
        break;
    }
  }

  const variantStyles: Record<string, string> = {
    neutral: 'bg-[var(--color-draft-bg)] text-[var(--color-draft-text)]',
    ok: 'bg-[var(--color-ok-bg)] text-[var(--color-ok-text)]',
    warn: 'bg-[var(--color-warn-bg)] text-[var(--color-warn-text)]',
    fail: 'bg-[var(--color-blocked-bg)] text-[var(--color-blocked-text)]',
    blocked: 'bg-[var(--color-blocked-bg)] text-[var(--color-blocked-text)]',
    scheduled: 'bg-[var(--color-scheduled-bg)] text-[var(--color-scheduled-text)]',
    gold: 'bg-[var(--color-accent)] text-[var(--color-accent-text)]',
    dark: 'bg-[var(--color-sidebar)] text-white',
  };

  const sizeStyles = {
    sm: 'h-6 px-2.5 text-[12px] gap-1',
    md: 'h-7 px-3 text-[12px] gap-1.5',
  }[size];

  return (
    <span
      className={`inline-flex items-center justify-center font-semibold rounded-full select-none shrink-0 whitespace-nowrap ${variantStyles[resolvedVariant] || variantStyles.neutral} ${sizeStyles} ${className}`.trim()}
      {...props}
    >
      {resolvedIcon && <span className="shrink-0 flex items-center justify-center">{resolvedIcon}</span>}
      <span>{defaultLabel}</span>
    </span>
  );
};
