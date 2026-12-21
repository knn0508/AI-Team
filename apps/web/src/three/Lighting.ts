import * as THREE from 'three';

export interface SceneLightingRig {
  ambient: THREE.AmbientLight;
  hemi: THREE.HemisphereLight;
  keyDirectional: THREE.DirectionalLight;
  heroGoldPoint: THREE.PointLight;
  portalCyanPoint: THREE.PointLight;
  bossCoralPoint: THREE.PointLight;
  analyticsVioletPoint: THREE.PointLight;
  updateForProgress: (progress: number, elapsedSec: number) => void;
}

export function createSceneLighting(scene: THREE.Scene): SceneLightingRig {
  // Atmospheric midnight fog creates natural aerial depth across Z = +14 to -96
  scene.fog = new THREE.FogExp2('#060B1E', 0.0145);

  const ambient = new THREE.AmbientLight('#1E326E', 1.15);
  const hemi = new THREE.HemisphereLight('#7DD3FC', '#090E24', 0.95);

  // Consistent upper-right rim/key direction throughout the entire universe
  const keyDirectional = new THREE.DirectionalLight('#E0F2FE', 1.85);
  keyDirectional.position.set(12, 18, 14);

  const heroGoldPoint = new THREE.PointLight('#FFE15A', 3.4, 34, 1.6);
  heroGoldPoint.position.set(0, 1.5, 2);

  const portalCyanPoint = new THREE.PointLight('#38BDF8', 2.8, 42, 1.5);
  portalCyanPoint.position.set(0, 2, -26);

  const bossCoralPoint = new THREE.PointLight('#FF5A3C', 2.6, 36, 1.6);
  bossCoralPoint.position.set(-3.5, 1.5, -46);

  const analyticsVioletPoint = new THREE.PointLight('#A78BFA', 2.9, 46, 1.5);
  analyticsVioletPoint.position.set(0, 3.2, -82);

  scene.add(
    ambient,
    hemi,
    keyDirectional,
    heroGoldPoint,
    portalCyanPoint,
    bossCoralPoint,
    analyticsVioletPoint
  );

  return {
    ambient,
    hemi,
    keyDirectional,
    heroGoldPoint,
    portalCyanPoint,
    bossCoralPoint,
    analyticsVioletPoint,
    updateForProgress(progress: number, elapsedSec: number) {
      const pulse = Math.sin(elapsedSec * 1.8) * 0.25;
      heroGoldPoint.intensity = 3.2 + pulse;
      bossCoralPoint.intensity = 2.4 + Math.cos(elapsedSec * 2.3) * 0.35;

      // Subtle atmospheric shift as user transitions from Game Universe to Analytics & Panorama
      if (progress > 0.62 && progress < 0.84) {
        analyticsVioletPoint.intensity = 3.6;
      } else {
        analyticsVioletPoint.intensity = 2.6;
      }
    },
  };
}
