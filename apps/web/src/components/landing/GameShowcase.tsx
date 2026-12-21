import { useEffect, useRef } from 'react';
import { Flame, Gauge, Shield, Users } from 'lucide-react';
import { animateGameStageFocus } from '../../animations/transitionAnimations';

export interface GameShowcaseProps {
  activeIndex: number;
  onSelectGame: (index: number) => void;
  prefersReducedMotion: boolean;
}

interface GameWorldItem {
  id: string;
  code: string;
  titleAz: string;
  subtitleAz: string;
  descriptionAz: string;
  accentHex: string;
  badgeAz: string;
}

const GAME_WORLDS: GameWorldItem[] = [
  {
    id: 'suret-yarisi',
    code: 'REJİM 01',
    titleAz: 'Sürət yarışı',
    subtitleAz: 'Çevik hesablama və zaman portalları',
    descriptionAz:
      'Şagirdlər ardıcıl sual qapılarından keçərək həm dəqiqliyi, həm də riyazi çevikliyi inkişaf etdirirlər. Hər doğru cavab növbəti sürət halqasını işıqlandırır.',
    accentHex: '#38BDF8',
    badgeAz: 'Çevik təkrar',
  },
  {
    id: 'qala-mudafiesi',
    code: 'REJİM 02',
    titleAz: 'Qala müdafiəsi',
    subtitleAz: 'Bilik enerjisi ilə strateji müdafiə',
    descriptionAz:
      'Hər düzgün həll edilən tapşırıq qala enerjisi qazandırır. Şagirdlər qüllələri yerləşdirir, dalğaları dəf edir və strategiya ilə riyazi biliyi birləşdirirlər.',
    accentHex: '#FFE15A',
    badgeAz: 'Əsas MVP rejimi',
  },
  {
    id: 'boss-doyusu',
    code: 'REJİM 03',
    titleAz: 'Səhvlər bankı və Boss döyüşü',
    subtitleAz: 'Səhvləri güclü tərəfə çevirən sınaq',
    descriptionAz:
      'Əvvəlki dərslərdə səhv cavablandırılmış suallar şəxsi Səhvlər bankında toplanır və həlledici Boss döyüşündə yenidən qarşıya çıxaraq boşluqları tam bağlayır.',
    accentHex: '#FF5A3C',
    badgeAz: 'Aralıqlı təkrar',
  },
  {
    id: 'komanda-yurusu',
    code: 'REJİM 04',
    titleAz: 'Komanda yürüşü',
    subtitleAz: 'Siniflə birgə hədəfə doğru',
    descriptionAz:
      'Bütün sinif eyni canlı otaqda birləşir. Hər şagirdin öz səviyyəsinə uyğun doğru cavabı ümumi komanda hədəfinə töhfə verir — heç kim kənarda qalmır.',
    accentHex: '#22C55E',
    badgeAz: 'Sinif əməkdaşlığı',
  },
];

function GameIcon({ index }: { index: number }) {
  if (index === 0) return <Gauge className="h-6 w-6 text-[#38BDF8]" />;
  if (index === 1) return <Shield className="h-6 w-6 text-[#FFE15A]" />;
  if (index === 2) return <Flame className="h-6 w-6 text-[#FF5A3C]" />;
  return <Users className="h-6 w-6 text-[#4ADE80]" />;
}

export function GameShowcase({
  activeIndex,
  onSelectGame,
  prefersReducedMotion,
}: GameShowcaseProps) {
  const focusStageRef = useRef<HTMLDivElement | null>(null);
  const current = GAME_WORLDS[activeIndex] ?? (GAME_WORLDS[0] as GameWorldItem);

  useEffect(() => {
    animateGameStageFocus(focusStageRef.current, prefersReducedMotion);
  }, [activeIndex, prefersReducedMotion]);

  return (
    <section
      id="oyun-kainati"
      data-chapter="scene-3"
      data-game-universe
      className="relative mx-auto max-w-6xl px-4 py-28 sm:px-6 lg:py-40"
    >
      <div data-chapter-header className="mx-auto max-w-3xl text-center">
        <span className="font-mono-tabular inline-block rounded-full border border-[#FFE15A]/35 bg-[#121F4D]/85 px-3.5 py-1 text-xs font-bold text-[#FFE15A]">
          SƏHNƏ 03 · EDUQUEST OYUN KAİNATI
        </span>
        <h2 className="mt-4 text-3xl leading-tight font-bold tracking-tight text-white sm:text-5xl">
          Eyni təsdiqlənmiş sual bazası — dörd fərqli oyun dünyası.
        </h2>
        <p className="mt-4 text-base text-[#C9D5F2] sm:text-lg">
          Müəllim mövzunu bir dəfə seçir, şagirdlər isə müxtəlif oyun mühitlərində sıxılmadan təkrar
          edirlər.
        </p>
      </div>

      {/* Focal Active Environment Panel + 4 Interactive Diorama Selectors */}
      <div className="mt-12 grid items-stretch gap-6 lg:grid-cols-12">
        <div className="flex flex-col gap-3 lg:col-span-5">
          {GAME_WORLDS.map((world, idx) => {
            const isSelected = idx === activeIndex;
            return (
              <button
                key={world.id}
                type="button"
                data-chapter-card
                onClick={() => onSelectGame(idx)}
                aria-pressed={isSelected}
                className={[
                  'eq-pressable cursor-pointer rounded-2xl border p-4 text-left backdrop-blur-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFE15A]',
                  isSelected
                    ? 'border-[#FFE15A]/70 bg-[#122258]/90 shadow-[0_0_32px_rgba(56,189,248,0.18)]'
                    : 'border-white/10 bg-[#0A1334]/75 hover:border-white/25 hover:bg-[#0F1B46]/85',
                ].join(' ')}
              >
                <div className="flex items-center justify-between gap-3">
                  <span className="font-mono-tabular text-xs font-bold text-[#93C5FD]">
                    {world.code}
                  </span>
                  <span className="rounded-full border border-white/15 bg-white/5 px-2.5 py-0.5 text-[11px] font-semibold text-[#E2E8F8]">
                    {world.badgeAz}
                  </span>
                </div>
                <h3 className="mt-1.5 text-lg font-bold text-white">{world.titleAz}</h3>
                <p className="mt-0.5 text-xs text-[#AFC0E9]">{world.subtitleAz}</p>
              </button>
            );
          })}
        </div>

        <div className="lg:col-span-7">
          <div
            ref={focusStageRef}
            className="flex h-full flex-col justify-between rounded-3xl border border-white/15 bg-gradient-to-br from-[#101F52]/90 via-[#0B153A]/90 to-[#080F2B]/95 p-6 shadow-2xl backdrop-blur-md sm:p-8"
          >
            <div>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="inline-flex h-13 w-13 items-center justify-center rounded-2xl border border-white/15 bg-white/5">
                  <GameIcon index={activeIndex} />
                </div>
                <span
                  style={{ borderColor: `${current.accentHex}66`, color: current.accentHex }}
                  className="font-mono-tabular rounded-full border bg-black/25 px-3 py-1 text-xs font-bold"
                >
                  {current.code} · MƏHSUL NÜMAYİŞİ
                </span>
              </div>

              <h3 className="mt-6 text-2xl font-bold text-white sm:text-3xl">{current.titleAz}</h3>
              <p className="mt-2 text-sm font-semibold text-[#93C5FD]">{current.subtitleAz}</p>
              <p className="mt-4 text-base leading-relaxed text-[#D3DDF7]">
                {current.descriptionAz}
              </p>
            </div>

            {/* Visual Diorama Telemetry Preview (Illustrative UI Frame, Not Fake Gameplay) */}
            <div className="mt-8 rounded-2xl border border-white/10 bg-[#060C24]/80 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#9FB0DA]">
                <span>3D Səhnə Fokus Mühiti</span>
                <span className="font-mono-tabular text-[#FFE15A]">
                  Mövzu: Adi və onluq kəsrlər
                </span>
              </div>
              <div className="mt-3 grid grid-cols-3 gap-2.5 text-center">
                <div className="rounded-xl border border-white/8 bg-white/[0.03] p-2.5">
                  <p className="text-[11px] text-[#94A3C8]">Rejim tipi</p>
                  <p className="mt-0.5 text-xs font-bold text-white">{current.badgeAz}</p>
                </div>
                <div className="rounded-xl border border-white/8 bg-white/[0.03] p-2.5">
                  <p className="text-[11px] text-[#94A3C8]">Sual mənbəyi</p>
                  <p className="mt-0.5 text-xs font-bold text-white">Müəllim təsdiqli</p>
                </div>
                <div className="rounded-xl border border-white/8 bg-white/[0.03] p-2.5">
                  <p className="text-[11px] text-[#94A3C8]">Cihaz dəstəyi</p>
                  <p className="mt-0.5 text-xs font-bold text-white">Telefon və Lövhə</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
