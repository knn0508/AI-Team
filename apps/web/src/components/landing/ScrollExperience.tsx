import { Globe2, Sparkles } from 'lucide-react';
import { FeatureShowcase } from './FeatureShowcase';
import { GameShowcase } from './GameShowcase';
import { LearningJourney } from './LearningJourney';
import { ParentTeacherShowcase } from './ParentTeacherShowcase';

export interface ScrollExperienceProps {
  activeGameIndex: number;
  onSelectGame: (index: number) => void;
  activeCheckpointCount: number;
  prefersReducedMotion: boolean;
}

export function ScrollExperience({
  activeGameIndex,
  onSelectGame,
  activeCheckpointCount,
  prefersReducedMotion,
}: ScrollExperienceProps) {
  return (
    <div id="sagirdler-ucun" className="relative z-20">
      {/* Scene 2: Enter the Learning World */}
      <FeatureShowcase />

      {/* Scene 3: The Game Universe */}
      <GameShowcase
        activeIndex={activeGameIndex}
        onSelectGame={onSelectGame}
        prefersReducedMotion={prefersReducedMotion}
      />

      {/* Scene 4: Personal Learning Journey */}
      <LearningJourney activeCheckpointCount={activeCheckpointCount} />

      {/* Scene 5: For Teachers and Parents */}
      <ParentTeacherShowcase />

      {/* Scene 6: The Future of Learning (Panoramic Pullback) */}
      <section
        data-chapter="scene-6"
        className="relative mx-auto max-w-6xl px-4 py-28 text-center sm:px-6 lg:py-44"
      >
        <div data-chapter-header className="mx-auto max-w-3xl">
          <span className="font-mono-tabular inline-flex items-center gap-1.5 rounded-full border border-[#FFE15A]/35 bg-[#111E4D]/85 px-3.5 py-1 text-xs font-bold text-[#FFE15A]">
            <Globe2 className="h-3.5 w-3.5" />
            SƏHNƏ 06 · BÜTÖV TƏHSİL KAİNATI
          </span>

          <h2 className="mt-5 text-4xl leading-tight font-bold tracking-tight text-white sm:text-6xl">
            Bir dərsdən daha artığı.
          </h2>

          <p className="mt-5 text-base leading-relaxed text-[#CBD7F4] sm:text-xl">
            Oyun dünyaları, fərdi inkişaf marşrutu, müəllim analitikası və valideyn dəstəyi tək bir
            ekosistemdə birləşir — şagirdin 5-ci sinifdən 11-ci sinfə qədər yanında olan
            uzunmüddətli öyrənmə yoldaşı.
          </p>
        </div>

        <div className="mx-auto mt-12 grid max-w-4xl gap-4 sm:grid-cols-4">
          {[
            { label: 'Oyun Kainatı', detail: '4 interaktiv təkrar mühiti' },
            { label: 'Fərdi Yol Xəritəsi', detail: 'Zəif mövzulara fokuslanan plan' },
            { label: 'Müəllim Nəzarəti', detail: 'Təsdiqlənmiş kurikulum sualları' },
            { label: 'Ailə Bağlantısı', detail: 'Təhlükəsiz kodla qoşulma' },
          ].map((pillar) => (
            <div
              key={pillar.label}
              data-chapter-card
              className="rounded-2xl border border-white/12 bg-[#0B153B]/80 p-4 backdrop-blur-md"
            >
              <Sparkles className="mx-auto h-4 w-4 text-[#FFE15A]" />
              <p className="mt-2 text-sm font-bold text-white">{pillar.label}</p>
              <p className="mt-1 text-xs text-[#AFC0E9]">{pillar.detail}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
