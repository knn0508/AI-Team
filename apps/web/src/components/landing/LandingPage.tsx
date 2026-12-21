import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ROLE_DEFAULT_ROUTES } from '@eduquest/shared';
import { createMasterScrollAnimations } from '../../animations/scrollAnimations';
import { scrollToSectionId } from '../../animations/transitionAnimations';
import { useApiHealth } from '../../hooks/useApiHealth';
import { useAuth } from '../../state/auth-context';
import { FinalCTA } from './FinalCTA';
import { FloatingElements } from './FloatingElements';
import { HeroScene } from './HeroScene';
import { LandingNavigation } from './LandingNavigation';
import { SceneController } from './SceneController';
import { ScrollExperience } from './ScrollExperience';

function usePrefersReducedMotion(): boolean {
  const [reduced, setReduced] = useState<boolean>(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return false;
    }
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return;
    }
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = (event: MediaQueryListEvent) => setReduced(event.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  return reduced;
}

export function LandingPage() {
  const { session, signOut } = useAuth();
  const apiHealthy = useApiHealth();
  const navigate = useNavigate();
  const prefersReducedMotion = usePrefersReducedMotion();

  const rootRef = useRef<HTMLDivElement | null>(null);
  const [scrollProgress, setScrollProgress] = useState(0);
  const [activeGameIndex, setActiveGameIndex] = useState(1); // Qala müdafiəsi highlighted initially
  const [activeCheckpointCount, setActiveCheckpointCount] = useState(2);

  useEffect(() => {
    if (!rootRef.current) return;

    const ctx = createMasterScrollAnimations(rootRef.current, prefersReducedMotion, {
      onUniverseProgress: (progress) => setScrollProgress(progress),
      onActiveGameChange: (idx) => setActiveGameIndex(idx),
      onActiveCheckpointChange: (count) => setActiveCheckpointCount(count),
    });

    return () => ctx.revert();
  }, [prefersReducedMotion]);

  const handlePrimaryStart = useCallback(() => {
    if (session) {
      navigate(ROLE_DEFAULT_ROUTES[session.role]);
      return;
    }
    navigate('/login');
  }, [navigate, session]);

  const handleNavigateSection = useCallback(
    (sectionId: string) => {
      scrollToSectionId(sectionId, prefersReducedMotion);
    },
    [prefersReducedMotion]
  );

  return (
    <div
      ref={rootRef}
      className="relative min-h-screen bg-[#060B1E] text-white selection:bg-[#FFE15A] selection:text-[#0A122E]"
    >
      {/* Decorative 3D Universe Stage (aria-hidden, WebGL + CSS fallback) */}
      <SceneController
        scrollProgress={scrollProgress}
        activeGameIndex={activeGameIndex}
        prefersReducedMotion={prefersReducedMotion}
      />

      {/* Ambient Depth Frame & Chapter Progress HUD */}
      <FloatingElements scrollProgress={scrollProgress} />

      {/* Top Sticky Navigation */}
      <LandingNavigation
        session={session}
        apiHealthy={apiHealthy}
        onSignOut={() => void signOut()}
        onNavigateSection={handleNavigateSection}
      />

      {/* Continuous Scroll Story (Scenes 1 through 6) */}
      <main className="relative z-20">
        <HeroScene
          onPrimaryAction={handlePrimaryStart}
          onExploreAction={() => handleNavigateSection('kesf-et')}
          prefersReducedMotion={prefersReducedMotion}
        />

        <ScrollExperience
          activeGameIndex={activeGameIndex}
          onSelectGame={setActiveGameIndex}
          activeCheckpointCount={activeCheckpointCount}
          prefersReducedMotion={prefersReducedMotion}
        />
      </main>

      {/* Scene 7 & Footer */}
      <FinalCTA onDiscoverAction={handlePrimaryStart} onNavigateSection={handleNavigateSection} />
    </div>
  );
}
