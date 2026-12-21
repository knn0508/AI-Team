import * as THREE from 'three';

export interface CameraController {
  camera: THREE.PerspectiveCamera;
  setTargetScrollProgress: (progress: number) => void;
  setPointerNormalized: (nx: number, ny: number) => void;
  resize: (width: number, height: number) => void;
  update: (deltaSec: number) => void;
}

// Continuous spatial camera spline travelling through all 7 EduQuest scenes
const CAMERA_WAYPOINTS = [
  new THREE.Vector3(0, 0.7, 13.5), // Scene 1: Hero — Framing Knowledge Astrolabe
  new THREE.Vector3(0, 0.5, 5.2), // Scene 1->2: Approaching & entering Portal Arch
  new THREE.Vector3(-0.6, 1.0, -14.5), // Scene 2: Inside the Learning Corridor
  new THREE.Vector3(-2.1, 1.3, -27.5), // Scene 3a: Sürət yarışı & Qala müdafiəsi
  new THREE.Vector3(1.9, 1.5, -40.5), // Scene 3b: Səhvlər bankı/Boss & Komanda yürüşü
  new THREE.Vector3(0.4, 2.2, -58.0), // Scene 4: Following the 3D Personal Learning Path
  new THREE.Vector3(0, 2.4, -75.0), // Scene 5: Teacher & Parent Analytics Constellation
  new THREE.Vector3(0, 11.5, -24.0), // Scene 6: Panoramic Pullback — Entire Universe Visible
  new THREE.Vector3(0, 8.8, -14.0), // Scene 7: Serene Final CTA Horizon
];

const LOOK_AT_WAYPOINTS = [
  new THREE.Vector3(0, 0.2, 0), // Scene 1: Center of Astrolabe
  new THREE.Vector3(0, 0.2, -16), // Scene 1->2: Portal Arch ahead
  new THREE.Vector3(0, 0.4, -30), // Scene 2: Looking toward Game Islands
  new THREE.Vector3(0.4, 0.5, -37), // Scene 3a: Focusing Game Dioramas
  new THREE.Vector3(-0.4, 0.6, -49), // Scene 3b: Focusing Boss & Co-op Dioramas
  new THREE.Vector3(0, 1.1, -69), // Scene 4: Learning Checkpoints
  new THREE.Vector3(0, 1.8, -84), // Scene 5: Floating Analytics Slates
  new THREE.Vector3(0, 0.0, -52), // Scene 6: Wide Panoramic Look across all zones
  new THREE.Vector3(0, 0.6, -46), // Scene 7: Final CTA Vista
];

export function createCameraController(
  initialWidth: number,
  initialHeight: number,
  isMobile: boolean
): CameraController {
  const fov = isMobile ? 58 : 48;
  const camera = new THREE.PerspectiveCamera(
    fov,
    Math.max(initialWidth, 1) / Math.max(initialHeight, 1),
    0.1,
    190
  );

  const positionCurve = new THREE.CatmullRomCurve3(CAMERA_WAYPOINTS, false, 'catmullrom', 0.45);
  const lookAtCurve = new THREE.CatmullRomCurve3(LOOK_AT_WAYPOINTS, false, 'catmullrom', 0.45);

  let targetProgress = 0;
  let currentProgress = 0;
  let targetPointerX = 0;
  let targetPointerY = 0;
  let smoothPointerX = 0;
  let smoothPointerY = 0;

  const tempPos = new THREE.Vector3();
  const tempLook = new THREE.Vector3();

  camera.position.copy(CAMERA_WAYPOINTS[0] as THREE.Vector3);
  camera.lookAt(LOOK_AT_WAYPOINTS[0] as THREE.Vector3);

  return {
    camera,
    setTargetScrollProgress(progress: number) {
      targetProgress = Math.min(Math.max(progress, 0), 1);
    },
    setPointerNormalized(nx: number, ny: number) {
      targetPointerX = Math.min(Math.max(nx, -1), 1);
      targetPointerY = Math.min(Math.max(ny, -1), 1);
    },
    resize(width: number, height: number) {
      camera.aspect = Math.max(width, 1) / Math.max(height, 1);
      camera.fov = width < 768 ? 58 : 48;
      camera.updateProjectionMatrix();
    },
    update(deltaSec: number) {
      // Frame-rate independent exponential smoothing so camera stays tightly locked yet silky
      const scrollLerp = 1 - Math.exp(-deltaSec * 10.5);
      const pointerLerp = 1 - Math.exp(-deltaSec * 5.5);

      currentProgress += (targetProgress - currentProgress) * scrollLerp;
      smoothPointerX += (targetPointerX - smoothPointerX) * pointerLerp;
      smoothPointerY += (targetPointerY - smoothPointerY) * pointerLerp;

      const clampedU = Math.min(Math.max(currentProgress, 0), 1);
      positionCurve.getPointAt(clampedU, tempPos);
      lookAtCurve.getPointAt(clampedU, tempLook);

      const parallaxScale = isMobile ? 0.12 : 0.42;
      camera.position.set(
        tempPos.x + smoothPointerX * parallaxScale,
        tempPos.y + smoothPointerY * parallaxScale * 0.65,
        tempPos.z
      );

      camera.lookAt(tempLook.x + smoothPointerX * 0.18, tempLook.y, tempLook.z);
    },
  };
}
