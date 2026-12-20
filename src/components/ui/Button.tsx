import React, { forwardRef } from 'react';
import { Loader2 } from 'lucide-react';

export type ButtonVariant = 'primary' | 'accent' | 'secondary' | 'dark' | 'ghost' | 'destructive';
export type ButtonSize = 'sm' | 'md' | 'lg';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  icon?: React.ReactNode;
  iconPosition?: 'left' | 'right';
  fullWidth?: boolean;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(({
  variant = 'secondary',
  size = 'md',
  loading = false,
  icon,
  iconPosition = 'left',
  fullWidth = false,
  disabled,
  children,
  className = '',
  ...props
}, ref) => {
  const baseClasses =
    'inline-flex items-center justify-center font-semibold tracking-tight rounded-button transition-all duration-150 focus-visible:outline-2 focus-visible:outline-[var(--color-primary)] focus-visible:outline-offset-2 disabled:opacity-50 disabled:cursor-not-allowed select-none cursor-pointer active:scale-[0.99]';

  // Ensure accessible tap targets (44px min for md/lg)
  const sizeClasses = {
    sm: 'min-h-[36px] h-9 px-3 text-[13px] gap-1.5',
    md: 'min-h-[44px] h-11 px-4 text-[14px] gap-2',
    lg: 'min-h-[48px] h-12 px-6 text-[15px] gap-2.5',
  }[size];

  const variantClasses = {
    primary:
      'bg-[var(--color-primary)] text-white hover:bg-[var(--color-primary-hover)] shadow-xs border border-transparent',
    accent:
      'bg-[var(--color-accent)] text-[var(--color-accent-text)] hover:bg-[var(--color-accent-hover)] border border-transparent font-bold',
    dark:
      'bg-[var(--color-sidebar)] text-white hover:bg-[var(--color-sidebar-active)] border border-transparent',
    secondary:
      'bg-[var(--color-surface)] text-[var(--color-text)] border border-[var(--color-line-strong)] hover:bg-[var(--color-surface-alt)]',
    ghost:
      'bg-transparent text-[var(--color-text)] hover:bg-[var(--color-surface-alt)] border border-transparent',
    destructive:
      'bg-[var(--color-surface)] text-[var(--color-primary)] border border-[var(--color-line-strong)] hover:border-[var(--color-primary)] hover:bg-[var(--color-primary-tint)]',
  }[variant];

  const widthClass = fullWidth ? 'w-full' : '';

  return (
    <button
      ref={ref}
      disabled={disabled || loading}
      className={`${baseClasses} ${sizeClasses} ${variantClasses} ${widthClass} ${className}`.trim()}
      {...props}
    >
      {loading ? (
        <Loader2 className="w-[18px] h-[18px] animate-spin shrink-0" aria-hidden="true" />
      ) : icon && iconPosition === 'left' ? (
        <span className="shrink-0 inline-flex items-center" aria-hidden="true">{icon}</span>
      ) : null}
      {children && <span>{children}</span>}
      {!loading && icon && iconPosition === 'right' ? (
        <span className="shrink-0 inline-flex items-center" aria-hidden="true">{icon}</span>
      ) : null}
    </button>
  );
});

Button.displayName = 'Button';
