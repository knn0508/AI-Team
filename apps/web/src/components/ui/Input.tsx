import { useId, type InputHTMLAttributes, type ReactNode } from 'react';

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  hint?: string;
  error?: string;
  mono?: boolean;
  rightSlot?: ReactNode;
}

export function Input({
  label,
  hint,
  error,
  mono = false,
  rightSlot,
  id,
  className = '',
  ...rest
}: InputProps) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const errorId = `${inputId}-error`;
  const hintId = `${inputId}-hint`;

  const describedBy = [error ? errorId : null, hint ? hintId : null].filter(Boolean).join(' ');

  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={inputId} className="text-sm font-semibold text-[#14204A]">
        {label}
      </label>
      <div className="relative flex items-center">
        <input
          id={inputId}
          aria-invalid={Boolean(error) || undefined}
          aria-describedby={describedBy || undefined}
          className={[
            // text-base (16px) prevents iOS mobile browser zoom on input focus
            'w-full min-h-[46px] rounded-xl bg-white px-3.5 py-2.5 text-base text-[#14204A] placeholder:text-[#7B88A8]',
            'border focus:outline-none focus:ring-2',
            error
              ? 'border-[#E0482C] focus:border-[#E0482C] focus:ring-[#FF5A3C]/25'
              : 'border-[#DCE2F2] focus:border-[#2845BA] focus:ring-[#2845BA]/20',
            mono ? 'font-mono-tabular tracking-wider uppercase' : '',
            rightSlot ? 'pr-12' : '',
            className,
          ]
            .filter(Boolean)
            .join(' ')}
          {...rest}
        />
        {rightSlot && <div className="absolute right-3 flex items-center">{rightSlot}</div>}
      </div>
      {error ? (
        <p id={errorId} role="alert" className="text-xs font-medium text-[#D0381E]">
          {error}
        </p>
      ) : hint ? (
        <p id={hintId} className="text-xs text-[#526080]">
          {hint}
        </p>
      ) : null}
    </div>
  );
}
