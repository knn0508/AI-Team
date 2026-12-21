import type { HTMLAttributes, ReactNode } from 'react';

export type CardTone = 'default' | 'navy' | 'boss' | 'subtle';

export interface CardProps extends HTMLAttributes<HTMLDivElement> {
  tone?: CardTone;
  interactive?: boolean;
  header?: ReactNode;
  footer?: ReactNode;
}

const TONE_CLASSES: Record<CardTone, string> = {
  default: 'bg-white border-[#DCE2F2] text-[#14204A]',
  navy: 'bg-[#14204A] border-[#263B7A] text-white',
  boss: 'bg-[#FFF5F2] border-[#FFC2B5] text-[#14204A]',
  subtle: 'bg-[#EEF2FA] border-[#DCE2F2] text-[#14204A]',
};

export function Card({
  tone = 'default',
  interactive = false,
  header,
  footer,
  className = '',
  children,
  ...rest
}: CardProps) {
  return (
    <div
      className={[
        'rounded-2xl border p-5 shadow-xs',
        TONE_CLASSES[tone],
        interactive ? 'eq-pressable eq-hover-lift' : '',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
      {...rest}
    >
      {header && <div className="mb-4">{header}</div>}
      <div>{children}</div>
      {footer && <div className="mt-4 border-t border-current/10 pt-3.5">{footer}</div>}
    </div>
  );
}
