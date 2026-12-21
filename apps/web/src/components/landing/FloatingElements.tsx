export interface FloatingElementsProps {
  scrollProgress: number;
}

const CHAPTER_LABELS_AZ = [
  '01 · Başlanğıc',
  '02 · Kəşf Dünyası',
  '03 · Oyun Kainatı',
  '04 · İnkişaf Yolu',
  '05 · Analitika',
  '06 · Bütöv Ekosistem',
  '07 · Qoşul',
];

export function FloatingElements({ scrollProgress }: FloatingElementsProps) {
  const chapterIndex = Math.min(
    CHAPTER_LABELS_AZ.length - 1,
    Math.max(0, Math.floor(scrollProgress * CHAPTER_LABELS_AZ.length))
  );

  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-10 overflow-hidden">
      {/* Subtle Architectural Coordinate Grid Lines */}
      <div className="absolute top-0 bottom-0 left-6 hidden w-px bg-white/[0.05] xl:block" />
      <div className="absolute top-0 right-6 bottom-0 hidden w-px bg-white/[0.05] xl:block" />

      {/* Right-Edge Cinematic Journey Progress Indicator (Desktop) */}
      <div className="fixed top-1/2 right-7 hidden -translate-y-1/2 flex-col items-end gap-2.5 xl:flex">
        <span className="font-mono-tabular rounded-full border border-white/10 bg-[#0B1433]/80 px-2.5 py-1 text-[11px] font-bold text-[#FFE15A]">
          {CHAPTER_LABELS_AZ[chapterIndex]}
        </span>
        <div className="h-36 w-1 overflow-hidden rounded-full bg-white/10">
          <div
            style={{ transform: `scaleY(${Math.max(0.04, scrollProgress)})` }}
            className="h-full w-full origin-top rounded-full bg-[#FFE15A]"
          />
        </div>
      </div>
    </div>
  );
}
