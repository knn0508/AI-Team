import { useState, type InputHTMLAttributes } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { Input } from './Input';

export interface PasswordInputProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> {
  label: string;
  hint?: string;
  error?: string;
}

export function PasswordInput({ label, hint, error, ...rest }: PasswordInputProps) {
  const [visible, setVisible] = useState(false);

  return (
    <Input
      {...rest}
      label={label}
      hint={hint}
      error={error}
      type={visible ? 'text' : 'password'}
      rightSlot={
        <button
          type="button"
          onClick={() => setVisible((prev) => !prev)}
          aria-label={visible ? 'Şifrəni gizlət' : 'Şifrəni göstər'}
          className="eq-pressable inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#526080] hover:bg-[#EEF2FA] hover:text-[#14204A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2845BA]"
        >
          {visible ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
        </button>
      }
    />
  );
}
