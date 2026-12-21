export interface LoadingSkeletonProps {
  lines?: number;
  className?: string;
}

export function LoadingSkeleton({ lines = 3, className = '' }: LoadingSkeletonProps) {
  return (
    <div
      role="status"
      aria-label="Məlumatlar yüklənir..."
      className={['rounded-2xl border border-[#DCE2F2] bg-white p-5', className]
        .filter(Boolean)
        .join(' ')}
    >
      <div className="eq-skeleton-sheen relative mb-4 h-5 w-2/5 overflow-hidden rounded-lg bg-[#E4E9F6]" />
      <div className="flex flex-col gap-2.5">
        {Array.from({ length: lines }).map((_, idx) => (
          <div
            key={idx}
            className={[
              'eq-skeleton-sheen relative h-3.5 overflow-hidden rounded-lg bg-[#EBF0FA]',
              idx === lines - 1 ? 'w-3/4' : 'w-full',
            ].join(' ')}
          />
        ))}
      </div>
      <span className="sr-only">Məlumatlar yüklənir...</span>
    </div>
  );
}
