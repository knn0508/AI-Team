import { CheckCircle2, Flag, Lock, Swords } from 'lucide-react';

export interface LearningJourneyProps {
  activeCheckpointCount: number;
}

interface JourneyStep {
  levelCode: string;
  titleAz: string;
  detailAz: string;
  isBoss?: boolean;
}

const JOURNEY_STEPS: JourneyStep[] = [
  {
    levelCode: 'MƏRHƏLƏ 01',
    titleAz: 'Başlanğıc diaqnostika və təməl anlayışlar',
    detailAz: 'Adi kəsrlərin müqayisəsi və ədəd oxunda təsviri üzrə ilkin səviyyə müəyyən edilir.',
  },
  {
    levelCode: 'MƏRHƏLƏ 02',
    titleAz: 'Mövzu yoxlama nöqtəsi: Ortaq məxrəc',
    detailAz: 'Ardıcıl məşqlərlə hesablama dəqiqliyi möhkəmlənir və növbəti pillə açılır.',
  },
  {
    levelCode: 'MƏRHƏLƏ 03',
    titleAz: 'Zəif mövzunun aşkarlanması və fərdi məşq',
    detailAz:
      'Minimum cəhd həddi tamamlandıqda sistem çətinlik yaradan alt-mövzunu avtomatik yol xəritəsinə salır.',
  },
  {
    levelCode: 'MƏRHƏLƏ 04',
    titleAz: 'Nisbət, tənasüb və faiz tətbiqləri',
    detailAz: 'Gündəlik həyat məsələləri üzərində qurulmuş tapşırıqlarla mənimsəmə dərinləşir.',
  },
  {
    levelCode: 'BOSS SINAĞI',
    titleAz: 'Fəsil sonu Boss çağırışı və nailiyyət nişanı',
    detailAz: 'Əvvəlki səhvlərin tam təmizləndiyini təsdiqləyən yekun təkrar mərhələsi.',
    isBoss: true,
  },
];

export function LearningJourney({ activeCheckpointCount }: LearningJourneyProps) {
  return (
    <section
      id="inkisaf-yolu"
      data-chapter="scene-4"
      data-learning-journey
      className="relative mx-auto max-w-6xl px-4 py-28 sm:px-6 lg:py-40"
    >
      <div data-chapter-header className="max-w-3xl">
        <span className="font-mono-tabular inline-block rounded-full border border-[#86EFAC]/35 bg-[#0D233A]/85 px-3.5 py-1 text-xs font-bold text-[#86EFAC]">
          SƏHNƏ 04 · FƏRDİ ÖYRƏNMƏ YOLU
        </span>
        <h2 className="mt-4 text-3xl leading-tight font-bold tracking-tight text-white sm:text-5xl">
          Hər şagirdin öz inkişaf yolu var.
        </h2>
        <p className="mt-4 text-base leading-relaxed text-[#C9D5F2] sm:text-lg">
          EduQuest bütün şagirdlərə eyni şablonu təkrarlatmır. Hər cavabdan sonra zəif qalan
          mövzular müəyyən edilir və şagird üçün addım-addım fərdi məşq marşrutu qurulur.
        </p>
      </div>

      <div className="relative mt-12 flex flex-col gap-5">
        {JOURNEY_STEPS.map((step, idx) => {
          const isLit = idx < activeCheckpointCount;
          return (
            <div
              key={step.levelCode}
              data-chapter-card
              className={[
                'flex flex-col gap-4 rounded-2xl border p-5 backdrop-blur-md sm:flex-row sm:items-center sm:justify-between',
                step.isBoss
                  ? isLit
                    ? 'border-[#FF5A3C]/70 bg-[#2A1221]/85 shadow-[0_0_28px_rgba(255,90,60,0.22)]'
                    : 'border-[#FF5A3C]/30 bg-[#1A0E1B]/75'
                  : isLit
                    ? 'border-[#38BDF8]/55 bg-[#0E1E4E]/88 shadow-[0_0_26px_rgba(56,189,248,0.16)]'
                    : 'border-white/10 bg-[#091230]/75',
              ].join(' ')}
            >
              <div className="flex items-start gap-4">
                <div
                  className={[
                    'inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border',
                    step.isBoss
                      ? 'border-[#FF5A3C]/50 bg-[#FF5A3C]/20 text-[#FF8A75]'
                      : isLit
                        ? 'border-[#FFE15A]/60 bg-[#FFE15A]/15 text-[#FFE15A]'
                        : 'border-white/15 bg-white/5 text-[#8FA2CC]',
                  ].join(' ')}
                >
                  {step.isBoss ? (
                    <Swords className="h-5 w-5" />
                  ) : isLit ? (
                    <CheckCircle2 className="h-5 w-5" />
                  ) : (
                    <Lock className="h-5 w-5" />
                  )}
                </div>

                <div>
                  <span className="font-mono-tabular text-xs font-bold text-[#93C5FD]">
                    {step.levelCode}
                  </span>
                  <h3 className="mt-0.5 text-lg font-bold text-white">{step.titleAz}</h3>
                  <p className="mt-1 text-sm text-[#BFD0F5]">{step.detailAz}</p>
                </div>
              </div>

              <div className="flex items-center gap-2 self-start sm:self-center">
                <span
                  className={[
                    'font-mono-tabular inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold',
                    isLit ? 'bg-[#22C55E]/20 text-[#86EFAC]' : 'bg-white/8 text-[#94A3C8]',
                  ].join(' ')}
                >
                  <Flag className="h-3.5 w-3.5" />
                  {isLit ? 'Aktivləşdi' : 'Növbəti hədəf'}
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
