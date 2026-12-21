export type ProgressTone = 'indigo' | 'gold' | 'emerald' | 'coral';

export interface ProgressBarProps {
  value: number;
  max?: number;
  label?: string;
  showValueLabel?: boolean;
  tone?: ProgressTone;
  size?: 'sm' | 'md';
}

const FILL_CLASSES: Record<ProgressTone, string> = {
  indigo: 'bg-[#2845BA]',
  gold: 'bg-[#F5C418]',
  emerald: 'bg-[#16A34A]',
  coral: 'bg-[#FF5A3C]',
};

export function ProgressBar({
  value,
  max = 100,
  label,
  showValueLabel = true,
  tone = 'indigo',
  size = 'md',
}: ProgressBarProps) {
  const safeMax = max > 0 ? max : 100;
  const clamped = Math.min(Math.max(value, 0), safeMax);
  const ratio = clamped / safeMax;
  const percent = Math.round(ratio * 100);

  return (
    <div className="w-full">
      {(label || showValueLabel) && (
        <div className="mb-1.5 flex items-center justify-between gap-2 text-xs font-semibold">
          {label && <span className="text-[#14204A]">{label}</span>}
          {showValueLabel && <span className="font-mono-tabular text-[#526080]">{percent}%</span>}
        </div>
      )}
      <div
        role="progressbar"
        aria-label={label ?? 'İrəliləyiş göstəricisi'}
        aria-valuemin={0}
        aria-valuemax={safeMax}
        aria-valuenow={clamped}
        className={[
          'w-full overflow-hidden rounded-full bg-[#E3E8F5]',
          size === 'sm' ? 'h-2' : 'h-3',
        ].join(' ')}
      >
        <div
          style={{ transform: `scaleX(${ratio})` }}
          className={['eq-progress-fill h-full w-full rounded-full', FILL_CLASSES[tone]].join(' ')}
        />
      </div>
    </div>
  );
}
