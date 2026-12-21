import { ArrowRight, Mail } from 'lucide-react';
import { Button } from '../ui';

export interface FinalCTAProps {
  onDiscoverAction: () => void;
  onNavigateSection: (sectionId: string) => void;
}

const FOOTER_LINKS: { labelAz: string; targetId: string }[] = [
  { labelAz: 'Haqqımızda', targetId: 'haqqimizda' },
  { labelAz: 'Necə işləyir?', targetId: 'kesf-et' },
  { labelAz: 'Şagirdlər üçün', targetId: 'oyun-kainati' },
  { labelAz: 'Müəllimlər üçün', targetId: 'muellimler-ucun' },
  { labelAz: 'Valideynlər üçün', targetId: 'valideynler-ucun' },
  { labelAz: 'Əlaqə', targetId: 'elaqe' },
];

export function FinalCTA({ onDiscoverAction, onNavigateSection }: FinalCTAProps) {
  return (
    <footer
      id="elaqe"
      className="relative z-20 border-t border-white/10 bg-[#050919]/85 backdrop-blur-md"
    >
      {/* Scene 7: Final Call To Action */}
      <div
        data-chapter="scene-7"
        className="mx-auto max-w-5xl px-4 py-24 text-center sm:px-6 lg:py-32"
      >
        <div data-chapter-header>
          <span className="font-mono-tabular inline-block rounded-full border border-[#38BDF8]/30 bg-[#0E1E4E]/80 px-3.5 py-1 text-xs font-bold text-[#7DD3FC]">
            SƏHNƏ 07 · SƏYAHƏTƏ BAŞLA
          </span>

          <h2 className="mt-5 text-3xl leading-tight font-bold tracking-tight text-white sm:text-5xl lg:text-6xl">
            Öyrənmə macərasına qoşul!
          </h2>

          <p className="mx-auto mt-4 max-w-2xl text-base leading-relaxed text-[#CBD7F4] sm:text-xl">
            EduQuest ilə öyrənməyi daha maraqlı və mənalı et.
          </p>

          <div className="mt-9 flex flex-wrap items-center justify-center gap-4">
            <Button
              variant="gold"
              size="lg"
              rightIcon={<ArrowRight className="h-5 w-5" />}
              onClick={onDiscoverAction}
              className="shadow-[0_10px_34px_rgba(255,225,90,0.28)]"
            >
              İndi kəşf et
            </Button>

            <a
              href="mailto:elaqe@eduquest.az"
              className="eq-pressable inline-flex min-h-[50px] items-center justify-center gap-2 rounded-2xl border border-white/20 bg-white/5 px-6 py-3 text-base font-semibold text-white hover:bg-white/12 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFE15A]"
            >
              <Mail className="h-4 w-4 text-[#7DD3FC]" />
              <span>Bizimlə əlaqə saxla</span>
            </a>
          </div>
        </div>
      </div>

      {/* Footer Navigation */}
      <div className="border-t border-white/10">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-6 px-4 py-8 sm:px-6 md:flex-row">
          <div className="flex items-center gap-2.5">
            <span className="font-mono-tabular inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[#FFE15A] text-xs font-bold text-[#0A122E]">
              EQ
            </span>
            <span className="text-sm font-bold text-white">EduQuest Azərbaycan</span>
          </div>

          <nav
            aria-label="Alt menyu"
            className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2"
          >
            {FOOTER_LINKS.map((link) => (
              <button
                key={link.labelAz}
                type="button"
                onClick={() => onNavigateSection(link.targetId)}
                className="cursor-pointer text-sm font-medium text-[#B8C7EC] hover:text-[#FFE15A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFE15A]"
              >
                {link.labelAz}
              </button>
            ))}
          </nav>

          <p className="font-mono-tabular text-xs text-[#7E90BC]">© 2026 EduQuest</p>
        </div>
      </div>
    </footer>
  );
}
