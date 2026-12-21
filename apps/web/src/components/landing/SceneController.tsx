import { useEffect, useRef, useState } from 'react';
import type { EduQuestSceneHandle } from '../../three/EduQuestScene';

export interface SceneControllerProps {
  scrollProgress: number;
  activeGameIndex: number;
  prefersReducedMotion: boolean;
}

export function SceneController({
  scrollProgress,
  activeGameIndex,
  prefersReducedMotion,
}: SceneControllerProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const handleRef = useRef<EduQuestSceneHandle | null>(null);
  const [webglSupported, setWebglSupported] = useState<boolean>(true);
  const [sceneReady, setSceneReady] = useState<boolean>(false);

  useEffect(() => {
    if (prefersReducedMotion) {
      return;
    }

    let cancelled = false;

    // Lazy-load Three.js universe only on the landing page so authenticated app routes stay ultra-light
    import('../../three/EduQuestScene')
      .then((mod) => {
        if (cancelled) return;
        if (!mod.isWebGLAvailable() || !canvasRef.current) {
          setWebglSupported(false);
          return;
        }
        const instance = mod.createEduQuestScene(canvasRef.current);
        handleRef.current = instance;
        setSceneReady(true);
      })
      .catch(() => {
        if (!cancelled) {
          setWebglSupported(false);
        }
      });

    return () => {
      cancelled = true;
      handleRef.current?.dispose();
      handleRef.current = null;
    };
  }, [prefersReducedMotion]);

  useEffect(() => {
    handleRef.current?.setScrollProgress(scrollProgress);
  }, [scrollProgress]);

  useEffect(() => {
    handleRef.current?.setActiveGameIndex(activeGameIndex);
  }, [activeGameIndex]);

  useEffect(() => {
    if (prefersReducedMotion || typeof window.matchMedia !== 'function') return;

    const mediaFinePointer = window.matchMedia('(hover: hover) and (pointer: fine)');
    if (!mediaFinePointer.matches) return;

    const onPointerMove = (event: PointerEvent) => {
      const nx = (event.clientX / Math.max(window.innerWidth, 1)) * 2 - 1;
      const ny = -((event.clientY / Math.max(window.innerHeight, 1)) * 2 - 1);
      handleRef.current?.setPointerNormalized(nx, ny);
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    return () => {
      window.removeEventListener('pointermove', onPointerMove);
    };
  }, [prefersReducedMotion]);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden bg-[#060B1E]"
    >
      {/* Multi-layered deep midnight atmospheric backdrop (also serves as graceful WebGL / Reduced-Motion fallback) */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 50% 24%, rgba(46, 79, 196, 0.34) 0%, rgba(18, 30, 78, 0.52) 42%, rgba(6, 11, 30, 0.98) 85%)',
        }}
      />
      <div
        className="absolute -top-32 left-1/2 h-[520px] w-[780px] -translate-x-1/2 rounded-full opacity-35 blur-3xl"
        style={{
          background:
            'radial-gradient(circle, rgba(56, 189, 248, 0.32) 0%, rgba(139, 92, 246, 0.18) 55%, transparent 78%)',
        }}
      />

      {/* Fallback geometric horizon rings when WebGL is disabled or prefers-reduced-motion is active */}
      {(!webglSupported || prefersReducedMotion) && (
        <div className="absolute inset-0 flex items-center justify-center opacity-35">
          <div className="h-[340px] w-[340px] rounded-full border border-[#38BDF8]/30 sm:h-[520px] sm:w-[520px]" />
          <div className="absolute h-[240px] w-[240px] rotate-45 rounded-3xl border border-[#FFE15A]/30 sm:h-[360px] sm:w-[360px]" />
        </div>
      )}

      {!prefersReducedMotion && webglSupported && (
        <canvas
          ref={canvasRef}
          className={[
            'h-full w-full transition-opacity duration-500',
            sceneReady ? 'opacity-100' : 'opacity-0',
          ].join(' ')}
        />
      )}

      {/* Subtle vignette to preserve high typographic contrast across every scroll scene */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'linear-gradient(180deg, rgba(6,11,30,0.52) 0%, rgba(6,11,30,0.18) 32%, rgba(6,11,30,0.42) 74%, rgba(6,11,30,0.82) 100%)',
        }}
      />
    </div>
  );
}
