import type { ReactNode } from 'react';

export interface EmptyStateProps {
  icon: ReactNode;
  titleAz: string;
  descriptionAz: string;
  action?: ReactNode;
}

export function EmptyState({ icon, titleAz, descriptionAz, action }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[#C7D1EA] bg-white px-6 py-12 text-center">
      <div className="mb-4 inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-[#EEF2FA] text-[#2845BA]">
        {icon}
      </div>
      <h3 className="text-base font-bold text-[#14204A]">{titleAz}</h3>
      <p className="mt-1.5 max-w-md text-sm text-[#526080]">{descriptionAz}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
