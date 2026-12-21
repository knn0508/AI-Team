import { useEffect, useRef } from 'react';
import { ArrowRight, Compass, ShieldCheck, Sparkles, Trophy } from 'lucide-react';
import { runHeroIntroAnimation } from '../../animations/heroAnimations';
import { Button } from '../ui';

export interface HeroSceneProps {
  onPrimaryAction: () => void;
  onExploreAction: () => void;
  prefersReducedMotion: boolean;
  primaryLabelAz?: string;
}

export function HeroScene({
  onPrimaryAction,
  onExploreAction,
  prefersReducedMotion,
  primaryLabelAz = 'Öyrənməyə başla',
}: HeroSceneProps) {
  const sectionRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!sectionRef.current) return;
    const ctx = runHeroIntroAnimation(sectionRef.current, prefersReducedMotion);
    return () => ctx.revert();
  }, [prefersReducedMotion]);

  return (
    <section
      id="haqqimizda"
      ref={sectionRef}
      data-scene="hero-section"
      className="relative flex min-h-[calc(100vh-4.5rem)] items-center px-4 py-16 sm:px-6 lg:py-24"
    >
      <div
        data-scene="hero-content"
        className="mx-auto flex w-full max-w-6xl flex-col items-center text-center"
      >
        <div
          data-hero-eyebrow
          className="mb-6 inline-flex flex-wrap items-center justify-center gap-2 rounded-full border border-[#38BDF8]/30 bg-[#0D1A45]/80 px-4 py-1.5 text-xs font-semibold text-[#BAE6FD] shadow-[0_0_30px_rgba(56,189,248,0.18)]"
        >
          <Sparkles className="h-3.5 w-3.5 text-[#FFE15A]" />
          <span className="font-mono-tabular tracking-wide">
            SİNİFLƏR 5–11 · AZƏRBAYCAN TƏHSİL KAİNATI
          </span>
        </div>

        <h1 className="max-w-4xl text-4xl leading-[1.08] font-bold tracking-tight text-white sm:text-6xl lg:text-7xl">
          <span data-hero-line className="block">
            Öyrənmək artıq
          </span>
          <span
            data-hero-line
            className="mt-1 block bg-gradient-to-r from-[#FFE15A] via-[#FDE68A] to-[#7DD3FC] bg-clip-text text-transparent"
          >
            bir oyundur.
          </span>
        </h1>

        <p
          data-hero-sub
          className="mt-6 max-w-2xl text-base leading-relaxed text-[#CBD7F4] sm:text-xl"
        >
          EduQuest ilə hər gün öyrən, oyunlarla inkişaf et və öz uğur yolunu qur.
        </p>

        <div className="mt-9 flex flex-wrap items-center justify-center gap-3.5">
          <div data-hero-cta>
            <Button
              variant="gold"
              size="lg"
              rightIcon={<ArrowRight className="h-5 w-5" />}
              onClick={onPrimaryAction}
              className="shadow-[0_10px_34px_rgba(255,225,90,0.28)]"
            >
              {primaryLabelAz}
            </Button>
          </div>

          <div data-hero-cta>
            <Button
              variant="ghost"
              size="lg"
              leftIcon={<Compass className="h-5 w-5 text-[#7DD3FC]" />}
              onClick={onExploreAction}
              className="border border-white/20 bg-[#0F1E4D]/70 text-white hover:bg-[#1A2F70]"
            >
              EduQuest-i kəşf et
            </Button>
          </div>
        </div>

        {/* Depth HUD Pillars */}
        <div className="mt-14 grid w-full max-w-4xl gap-3.5 text-left sm:grid-cols-3">
          <div
            data-hero-pill
            className="rounded-2xl border border-white/10 bg-[#0B1538]/75 p-4 backdrop-blur-sm"
          >
            <div className="flex items-center gap-2 text-xs font-bold text-[#FFE15A]">
              <Trophy className="h-4 w-4" />
              <span>ŞAGİRDLƏR ÜÇÜN</span>
            </div>
            <p className="mt-1.5 text-sm text-[#D6E0FA]">
              Şagirdlər oynayaraq təkrarlayır, Boss döyüşləri ilə zəif mövzuları möhkəmləndirir.
            </p>
          </div>

          <div
            data-hero-pill
            className="rounded-2xl border border-white/10 bg-[#0B1538]/75 p-4 backdrop-blur-sm"
          >
            <div className="flex items-center gap-2 text-xs font-bold text-[#7DD3FC]">
              <Sparkles className="h-4 w-4" />
              <span>MÜƏLLİMLƏR ÜÇÜN</span>
            </div>
            <p className="mt-1.5 text-sm text-[#D6E0FA]">
              Müəllimlər hazırlamağa yox, süni intellekt qaralamalarını təsdiqləməyə vaxt ayırır.
            </p>
          </div>

          <div
            data-hero-pill
            className="rounded-2xl border border-white/10 bg-[#0B1538]/75 p-4 backdrop-blur-sm"
          >
            <div className="flex items-center gap-2 text-xs font-bold text-[#86EFAC]">
              <ShieldCheck className="h-4 w-4" />
              <span>VALİDEYNLƏR ÜÇÜN</span>
            </div>
            <p className="mt-1.5 text-sm text-[#D6E0FA]">
              Üç rol — vahid təhlükəsiz ekosistem və sadə Azərbaycan dilində aydın inkişaf xülasəsi.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
