import type { ButtonHTMLAttributes, ReactNode } from 'react';

export type ButtonVariant = 'primary' | 'gold' | 'secondary' | 'ghost' | 'danger';
export type ButtonSize = 'sm' | 'md' | 'lg';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  isLoading?: boolean;
  leftIcon?: ReactNode;
  rightIcon?: ReactNode;
  fullWidth?: boolean;
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    'bg-[#2845BA] text-white border border-transparent hover:bg-[#1F3799] focus-visible:ring-[#2845BA]',
  gold: 'bg-[#FFE15A] text-[#14204A] border border-[#E6C739] hover:bg-[#F5D442] focus-visible:ring-[#14204A]',
  secondary:
    'bg-white text-[#14204A] border border-[#DCE2F2] hover:bg-[#EEF2FA] focus-visible:ring-[#2845BA]',
  ghost:
    'bg-transparent text-[#14204A] border border-transparent hover:bg-[#E8EDF8] focus-visible:ring-[#2845BA]',
  danger:
    'bg-[#FF5A3C] text-white border border-transparent hover:bg-[#E0482C] focus-visible:ring-[#FF5A3C]',
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: 'min-h-[38px] px-3.5 py-1.5 text-sm rounded-xl',
  md: 'min-h-[44px] px-4.5 py-2.5 text-sm rounded-xl',
  lg: 'min-h-[50px] px-6 py-3 text-base rounded-2xl',
};

export function Button({
  variant = 'primary',
  size = 'md',
  isLoading = false,
  leftIcon,
  rightIcon,
  fullWidth = false,
  disabled,
  className = '',
  type = 'button',
  children,
  ...rest
}: ButtonProps) {
  const isDisabled = disabled || isLoading;

  return (
    <button
      type={type}
      disabled={isDisabled}
      aria-busy={isLoading || undefined}
      className={[
        'eq-pressable inline-flex items-center justify-center gap-2 font-semibold select-none cursor-pointer',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2',
        'disabled:opacity-55 disabled:cursor-not-allowed',
        VARIANT_CLASSES[variant],
        SIZE_CLASSES[size],
        fullWidth ? 'w-full' : '',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
      {...rest}
    >
      {isLoading ? (
        <span
          aria-hidden="true"
          className="inline-block h-4 w-4 rounded-full border-2 border-current border-t-transparent animate-spin"
        />
      ) : (
        leftIcon
      )}
      <span>{children}</span>
      {!isLoading && rightIcon}
    </button>
  );
}
