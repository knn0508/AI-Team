import type { ReactNode } from 'react';

export type BadgeVariant = 'gold' | 'indigo' | 'emerald' | 'amber' | 'coral' | 'neutral';

export interface BadgeProps {
  variant?: BadgeVariant;
  mono?: boolean;
  children: ReactNode;
  className?: string;
}

const BADGE_CLASSES: Record<BadgeVariant, string> = {
  gold: 'bg-[#FFE15A] text-[#14204A] border-[#E6C739]',
  indigo: 'bg-[#E7ECFF] text-[#1F3799] border-[#C8D4FF]',
  emerald: 'bg-[#DCFCE7] text-[#146C34] border-[#BBF7D0]',
  amber: 'bg-[#FEF3C7] text-[#92400E] border-[#FDE68A]',
  coral: 'bg-[#FFE4DE] text-[#B8321A] border-[#FFC2B5]',
  neutral: 'bg-[#EEF2FA] text-[#455373] border-[#DCE2F2]',
};

export function Badge({ variant = 'neutral', mono = false, children, className = '' }: BadgeProps) {
  return (
    <span
      className={[
        'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold',
        BADGE_CLASSES[variant],
        mono ? 'font-mono-tabular' : '',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
    >
      {children}
    </span>
  );
}
