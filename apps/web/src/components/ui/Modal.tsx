import { useEffect, useId, type ReactNode } from 'react';
import { X } from 'lucide-react';

export interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: ReactNode;
  footer?: ReactNode;
}

export function Modal({ isOpen, onClose, title, description, children, footer }: ModalProps) {
  const titleId = useId();
  const descId = useId();

  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="eq-modal-backdrop fixed inset-0 z-50 flex items-center justify-center bg-[#0E1738]/60 p-4 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={description ? descId : undefined}
        onClick={(e) => e.stopPropagation()}
        className="eq-modal-panel w-full max-w-lg rounded-2xl border border-[#DCE2F2] bg-white p-6 shadow-xl"
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 id={titleId} className="text-lg font-bold text-[#14204A]">
              {title}
            </h2>
            {description && (
              <p id={descId} className="mt-1 text-sm text-[#526080]">
                {description}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Pəncərəni bağla"
            className="eq-pressable inline-flex h-9 w-9 items-center justify-center rounded-xl text-[#526080] hover:bg-[#EEF2FA] hover:text-[#14204A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2845BA]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-5">{children}</div>

        {footer && (
          <div className="mt-6 flex flex-wrap items-center justify-end gap-2.5 border-t border-[#EAEEF8] pt-4">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}
