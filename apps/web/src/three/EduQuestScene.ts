import * as THREE from 'three';
import { createCameraController } from './CameraController';
import { createSceneLighting } from './Lighting';
import { createEduQuestMaterials } from './Materials';
import { buildUniverseObjects, type DeviceQualityTier } from './SceneObjects';

export interface EduQuestSceneHandle {
  setScrollProgress: (progress: number) => void;
  setActiveGameIndex: (index: number) => void;
  setPointerNormalized: (nx: number, ny: number) => void;
  setPaused: (paused: boolean) => void;
  dispose: () => void;
}

export function isWebGLAvailable(): boolean {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return false;
  }
  try {
    const testCanvas = document.createElement('canvas');
    const gl =
      testCanvas.getContext('webgl2') ||
      testCanvas.getContext('webgl') ||
      testCanvas.getContext('experimental-webgl');
    return Boolean(gl);
  } catch {
    return false;
  }
}

function detectQualityTier(width: number): DeviceQualityTier {
  if (width < 768) return 'mobile';
  if (width < 1100) return 'tablet';
  return 'desktop';
}

export function createEduQuestScene(canvas: HTMLCanvasElement): EduQuestSceneHandle {
  const width = window.innerWidth || 1280;
  const height = window.innerHeight || 720;
  const tier = detectQualityTier(width);
  const isMobile = tier === 'mobile';

  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: !isMobile,
    alpha: true,
    powerPreference: 'high-performance',
  });

  const maxDpr = isMobile ? 1.35 : tier === 'tablet' ? 1.65 : 2;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, maxDpr));
  renderer.setSize(width, height, false);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;

  const scene = new THREE.Scene();
  const materials = createEduQuestMaterials();
  const lighting = createSceneLighting(scene);
  const cameraCtrl = createCameraController(width, height, isMobile);
  const universe = buildUniverseObjects(scene, materials, tier);

  let scrollProgress = 0;
  let activeGameIndex = 1;
  let externallyPaused = false;
  let tabHidden = document.visibilityState === 'hidden';
  let disposed = false;
  let rafId = 0;
  let lastTimeMs = performance.now();
  const startTimeMs = lastTimeMs;

  const tick = (nowMs: number) => {
    if (disposed) return;

    const deltaSec = Math.min((nowMs - lastTimeMs) / 1000, 0.05);
    lastTimeMs = nowMs;
    const elapsedSec = (nowMs - startTimeMs) / 1000;

    if (!externallyPaused && !tabHidden) {
      cameraCtrl.update(deltaSec);
      lighting.updateForProgress(scrollProgress, elapsedSec);
      universe.update(elapsedSec, scrollProgress, activeGameIndex);
      renderer.render(scene, cameraCtrl.camera);
    }

    rafId = window.requestAnimationFrame(tick);
  };

  const handleResize = () => {
    if (disposed) return;
    const nextW = window.innerWidth || 1280;
    const nextH = window.innerHeight || 720;
    cameraCtrl.resize(nextW, nextH);
    renderer.setSize(nextW, nextH, false);
  };

  const handleVisibility = () => {
    tabHidden = document.visibilityState === 'hidden';
    if (!tabHidden) {
      lastTimeMs = performance.now();
    }
  };

  window.addEventListener('resize', handleResize, { passive: true });
  document.addEventListener('visibilitychange', handleVisibility);

  // Render initial frame immediately so first paint is never blank
  cameraCtrl.update(0.016);
  lighting.updateForProgress(0, 0);
  universe.update(0, 0, activeGameIndex);
  renderer.render(scene, cameraCtrl.camera);
  rafId = window.requestAnimationFrame(tick);

  return {
    setScrollProgress(progress: number) {
      scrollProgress = Math.min(Math.max(progress, 0), 1);
      cameraCtrl.setTargetScrollProgress(scrollProgress);
    },
    setActiveGameIndex(index: number) {
      activeGameIndex = Math.min(3, Math.max(0, index));
    },
    setPointerNormalized(nx: number, ny: number) {
      cameraCtrl.setPointerNormalized(nx, ny);
    },
    setPaused(paused: boolean) {
      externallyPaused = paused;
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', handleResize);
      document.removeEventListener('visibilitychange', handleVisibility);
      universe.dispose();
      materials.dispose();
      renderer.dispose();
    },
  };
}
