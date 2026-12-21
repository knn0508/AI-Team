import * as THREE from 'three';
import type { EduQuestMaterialPalette } from './Materials';

export type DeviceQualityTier = 'desktop' | 'tablet' | 'mobile';

export interface BuiltUniverseObjects {
  root: THREE.Group;
  update: (elapsedSec: number, scrollProgress: number, activeGameIndex: number) => void;
  dispose: () => void;
}

export function buildUniverseObjects(
  scene: THREE.Scene,
  materials: EduQuestMaterialPalette,
  tier: DeviceQualityTier
): BuiltUniverseObjects {
  const root = new THREE.Group();
  scene.add(root);

  const geometries: THREE.BufferGeometry[] = [];
  const customMaterials: THREE.Material[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(geo: T): T => {
    geometries.push(geo);
    return geo;
  };

  // ---------------------------------------------------------------------------
  // 1. MULTI-LAYER DEPTH PARTICLES (Background, Midground, Foreground)
  // ---------------------------------------------------------------------------
  const particleCount = tier === 'desktop' ? 720 : tier === 'tablet' ? 380 : 180;
  const positions = new Float32Array(particleCount * 3);
  const colors = new Float32Array(particleCount * 3);

  const paletteColors = [
    new THREE.Color('#FFE15A'),
    new THREE.Color('#38BDF8'),
    new THREE.Color('#A78BFA'),
    new THREE.Color('#E2E8F0'),
  ];

  for (let i = 0; i < particleCount; i++) {
    const i3 = i * 3;
    positions[i3] = (Math.random() - 0.5) * 44;
    positions[i3 + 1] = (Math.random() - 0.42) * 24;
    positions[i3 + 2] = 12 - Math.random() * 112; // Spans Z = +12 down to -100

    const picked = paletteColors[i % paletteColors.length] as THREE.Color;
    colors[i3] = picked.r;
    colors[i3 + 1] = picked.g;
    colors[i3 + 2] = picked.b;
  }

  const particleGeo = trackGeo(new THREE.BufferGeometry());
  particleGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  particleGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

  const particleMat = new THREE.PointsMaterial({
    size: tier === 'mobile' ? 0.14 : 0.11,
    vertexColors: true,
    transparent: true,
    opacity: 0.78,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  customMaterials.push(particleMat);

  const particleField = new THREE.Points(particleGeo, particleMat);
  root.add(particleField);

  // ---------------------------------------------------------------------------
  // 2. ZONE 1 (Z = 0): HERO ASTROLABE & KNOWLEDGE CRYSTAL CORE
  // ---------------------------------------------------------------------------
  const heroGroup = new THREE.Group();
  heroGroup.position.set(0, 0.2, 0);
  root.add(heroGroup);

  const crystalCore = new THREE.Mesh(
    trackGeo(new THREE.OctahedronGeometry(1.35, 0)),
    materials.goldEmissive
  );
  const innerWire = new THREE.Mesh(
    trackGeo(new THREE.IcosahedronGeometry(1.9, 1)),
    materials.wireframeHalo
  );
  const ringOuter = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(2.85, 0.055, 16, tier === 'mobile' ? 48 : 84)),
    materials.cyanCrystal
  );
  const ringMiddle = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(2.25, 0.045, 16, tier === 'mobile' ? 40 : 72)),
    materials.violetAccent
  );
  ringMiddle.rotation.x = Math.PI * 0.35;
  const ringInner = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(3.45, 0.03, 12, tier === 'mobile' ? 48 : 84)),
    materials.goldEmissive
  );
  ringInner.rotation.y = Math.PI * 0.25;

  heroGroup.add(crystalCore, innerWire, ringOuter, ringMiddle, ringInner);

  // Orbiting geometric knowledge satellites around Hero & Entry Corridor
  const satellites: {
    mesh: THREE.Mesh;
    radius: number;
    speed: number;
    yOffset: number;
    zBase: number;
  }[] = [];
  const satGeos = [
    trackGeo(new THREE.TetrahedronGeometry(0.32)),
    trackGeo(new THREE.DodecahedronGeometry(0.28)),
    trackGeo(new THREE.OctahedronGeometry(0.26)),
  ];
  const satMats = [materials.cyanCrystal, materials.goldEmissive, materials.violetAccent];
  const satCount = tier === 'mobile' ? 6 : 12;

  for (let i = 0; i < satCount; i++) {
    const mesh = new THREE.Mesh(
      satGeos[i % satGeos.length] as THREE.BufferGeometry,
      satMats[i % satMats.length] as THREE.Material
    );
    const zBase = -i * 1.9 + 2;
    const radius = 3.2 + (i % 3) * 1.15;
    root.add(mesh);
    satellites.push({
      mesh,
      radius,
      speed: 0.35 + (i % 4) * 0.12,
      yOffset: (i % 2 === 0 ? 1 : -1) * (0.6 + (i % 3) * 0.4),
      zBase,
    });
  }

  // ---------------------------------------------------------------------------
  // 3. ZONE 2 (Z = -18): LEARNING PORTAL ARCHWAY
  // ---------------------------------------------------------------------------
  const portalGroup = new THREE.Group();
  portalGroup.position.set(0, 0.3, -18);
  root.add(portalGroup);

  const portalHexRing = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(4.2, 0.11, 12, 6)),
    materials.cyanCrystal
  );
  const portalEchoRing = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(5.1, 0.05, 10, 6)),
    materials.violetAccent
  );
  portalEchoRing.position.z = -3.2;
  portalGroup.add(portalHexRing, portalEchoRing);

  // ---------------------------------------------------------------------------
  // 4. ZONE 3 (Z = -34 to -52): THE 4 GAME UNIVERSE MINIATURE ENVIRONMENTS
  // ---------------------------------------------------------------------------
  const gameIslands: THREE.Group[] = [];

  // Island 1: Sürət yarışı (Velocity Rings & Chrono Prism)
  const speedIsland = new THREE.Group();
  speedIsland.position.set(-3.4, 0.2, -34);
  const speedBase = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(1.7, 1.2, 0.35, 6)),
    materials.navyCore
  );
  const speedGate1 = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(1.05, 0.07, 12, 36)),
    materials.cyanCrystal
  );
  speedGate1.position.set(0, 1.15, 0.3);
  const speedGate2 = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.78, 0.06, 12, 36)),
    materials.goldEmissive
  );
  speedGate2.position.set(0, 1.15, -0.45);
  const speedDart = new THREE.Mesh(
    trackGeo(new THREE.ConeGeometry(0.32, 1.1, 4)),
    materials.goldEmissive
  );
  speedDart.rotation.x = -Math.PI / 2;
  speedDart.position.set(0, 1.15, 0);
  speedIsland.add(speedBase, speedGate1, speedGate2, speedDart);
  root.add(speedIsland);
  gameIslands.push(speedIsland);

  // Island 2: Qala müdafiəsi (Hexagonal Fortress Bastion & Energy Tower)
  const fortressIsland = new THREE.Group();
  fortressIsland.position.set(3.4, 0.3, -40);
  const fortBase = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(1.85, 1.35, 0.45, 6)),
    materials.navyCore
  );
  const fortKeep = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.55, 0.72, 1.45, 6)),
    materials.slateSurface
  );
  fortKeep.position.y = 0.9;
  const fortCrystal = new THREE.Mesh(
    trackGeo(new THREE.OctahedronGeometry(0.42, 0)),
    materials.goldEmissive
  );
  fortCrystal.position.y = 1.95;
  const fortShield = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(1.55, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.55)),
    materials.wireframeHalo
  );
  fortShield.position.y = 0.2;
  fortressIsland.add(fortBase, fortKeep, fortCrystal, fortShield);
  root.add(fortressIsland);
  gameIslands.push(fortressIsland);

  // Island 3: Səhvlər bankı və Boss döyüşü (Coral Boss Citadel & Orbiting Shards)
  const bossIsland = new THREE.Group();
  bossIsland.position.set(-3.2, 0.4, -46);
  const bossBase = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(1.75, 1.15, 0.4, 6)),
    materials.navyCore
  );
  const bossCore = new THREE.Mesh(
    trackGeo(new THREE.DodecahedronGeometry(0.88, 0)),
    materials.coralBoss
  );
  bossCore.position.y = 1.25;
  const bossHalo = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(1.35, 0.05, 12, 42)),
    materials.coralBoss
  );
  bossHalo.position.y = 1.25;
  bossHalo.rotation.x = Math.PI * 0.4;
  bossIsland.add(bossBase, bossCore, bossHalo);
  root.add(bossIsland);
  gameIslands.push(bossIsland);

  // Island 4: Komanda yürüşü (4 Cooperative Linked Crystals)
  const teamIsland = new THREE.Group();
  teamIsland.position.set(3.2, 0.3, -52);
  const teamBase = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(1.8, 1.25, 0.38, 8)),
    materials.navyCore
  );
  const teamBeacon = new THREE.Mesh(
    trackGeo(new THREE.OctahedronGeometry(0.55, 0)),
    materials.emeraldMastery
  );
  teamBeacon.position.y = 1.3;
  const teamRing = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(1.15, 0.04, 12, 40)),
    materials.cyanCrystal
  );
  teamRing.rotation.x = Math.PI / 2;
  teamRing.position.y = 0.95;
  teamIsland.add(teamBase, teamBeacon, teamRing);
  const memberGeo = trackGeo(new THREE.OctahedronGeometry(0.24, 0));
  for (let m = 0; m < 4; m++) {
    const angle = (m / 4) * Math.PI * 2;
    const node = new THREE.Mesh(memberGeo, materials.goldEmissive);
    node.position.set(Math.cos(angle) * 1.15, 0.95, Math.sin(angle) * 1.15);
    teamIsland.add(node);
  }
  root.add(teamIsland);
  gameIslands.push(teamIsland);

  // ---------------------------------------------------------------------------
  // 5. ZONE 4 (Z = -60 to -74): PERSONAL LEARNING JOURNEY SPLINE & CHECKPOINTS
  // ---------------------------------------------------------------------------
  const pathPoints = [
    new THREE.Vector3(-2.6, -0.4, -59),
    new THREE.Vector3(-0.9, 0.2, -62.5),
    new THREE.Vector3(1.4, 0.7, -66),
    new THREE.Vector3(-0.8, 1.25, -69.5),
    new THREE.Vector3(0.2, 1.9, -73.5),
  ];
  const pathCurve = new THREE.CatmullRomCurve3(pathPoints);
  const pathTube = new THREE.Mesh(
    trackGeo(new THREE.TubeGeometry(pathCurve, tier === 'mobile' ? 32 : 64, 0.075, 10, false)),
    materials.cyanCrystal
  );
  root.add(pathTube);

  const checkpointNodes: THREE.Mesh[] = [];
  const checkpointGeo = trackGeo(new THREE.SphereGeometry(0.36, 20, 20));
  const checkpointRingGeo = trackGeo(new THREE.TorusGeometry(0.62, 0.035, 10, 32));

  pathPoints.forEach((pt, idx) => {
    const isBossMilestone = idx === pathPoints.length - 1;
    const mat = isBossMilestone ? materials.coralBoss.clone() : materials.emeraldMastery.clone();
    customMaterials.push(mat);

    const sphere = new THREE.Mesh(checkpointGeo, mat);
    sphere.position.copy(pt);
    const halo = new THREE.Mesh(
      checkpointRingGeo,
      isBossMilestone ? materials.coralBoss : materials.goldEmissive
    );
    halo.position.copy(pt);
    halo.rotation.x = Math.PI / 2;
    root.add(sphere, halo);
    checkpointNodes.push(sphere);
  });

  // ---------------------------------------------------------------------------
  // 6. ZONE 5 (Z = -84): TEACHER & PARENT ANALYTICS HOLOGRAPHIC SLATES
  // ---------------------------------------------------------------------------
  const analyticsGroup = new THREE.Group();
  analyticsGroup.position.set(0, 1.7, -84);
  root.add(analyticsGroup);

  const slatePositions: [number, number, number, number][] = [
    [-3.3, 0.5, 0.8, 0.24],
    [0, 0.9, 0, 0],
    [3.3, 0.5, 0.8, -0.24],
  ];
  const slateGeo = trackGeo(new THREE.BoxGeometry(2.5, 1.55, 0.08));
  const barGeo = trackGeo(new THREE.BoxGeometry(0.24, 1, 0.12));

  slatePositions.forEach(([x, y, z, rotY], sIdx) => {
    const panel = new THREE.Group();
    panel.position.set(x, y, z);
    panel.rotation.y = rotY;

    const frame = new THREE.Mesh(slateGeo, materials.slateSurface);
    panel.add(frame);

    for (let b = 0; b < 4; b++) {
      const h = 0.35 + ((b + sIdx) % 4) * 0.22;
      const bar = new THREE.Mesh(
        barGeo,
        b === 3
          ? materials.goldEmissive
          : b === 2
            ? materials.emeraldMastery
            : materials.cyanCrystal
      );
      bar.scale.y = h;
      bar.position.set(-0.65 + b * 0.44, -0.45 + h * 0.5, 0.09);
      panel.add(bar);
    }

    analyticsGroup.add(panel);
  });

  return {
    root,
    update(elapsedSec: number, scrollProgress: number, activeGameIndex: number) {
      // Idle + scroll-coordinated Hero Astrolabe motion
      crystalCore.rotation.y = elapsedSec * 0.55 + scrollProgress * 4.0;
      crystalCore.rotation.x = Math.sin(elapsedSec * 0.7) * 0.22;
      innerWire.rotation.y = -elapsedSec * 0.3;
      ringOuter.rotation.z = elapsedSec * 0.28 + scrollProgress * 3.2;
      ringMiddle.rotation.y = -elapsedSec * 0.42;
      ringInner.rotation.x = elapsedSec * 0.24;

      const heroExpand = 1 + Math.min(scrollProgress * 2.2, 0.65);
      heroGroup.scale.setScalar(heroExpand);

      // Orbiting satellites
      for (const sat of satellites) {
        const angle = elapsedSec * sat.speed + sat.zBase;
        sat.mesh.position.set(
          Math.cos(angle) * sat.radius,
          sat.yOffset + Math.sin(elapsedSec * 1.1 + sat.zBase) * 0.28,
          sat.zBase
        );
        sat.mesh.rotation.x = elapsedSec * 0.8;
        sat.mesh.rotation.y = elapsedSec * 0.6;
      }

      // Portal gentle counter-rotation
      portalHexRing.rotation.z = elapsedSec * 0.18;
      portalEchoRing.rotation.z = -elapsedSec * 0.14;

      // 4 Game Universe Islands float & active focal scale
      gameIslands.forEach((island, idx) => {
        const isFocused = idx === activeGameIndex;
        const targetScale = isFocused ? 1.18 : 0.92;
        island.scale.lerp(new THREE.Vector3(targetScale, targetScale, targetScale), 0.1);
        island.position.y =
          (isFocused ? 0.52 : 0.22) + Math.sin(elapsedSec * 1.3 + idx * 1.4) * 0.14;
        island.rotation.y = isFocused
          ? elapsedSec * 0.45
          : Math.sin(elapsedSec * 0.35 + idx) * 0.18;
      });
      fortCrystal.rotation.y = elapsedSec * 1.4;
      bossCore.rotation.y = -elapsedSec * 0.9;
      bossCore.rotation.z = Math.sin(elapsedSec * 1.5) * 0.2;
      teamBeacon.rotation.y = elapsedSec * 1.1;

      // Sequential Learning Journey Checkpoint illumination (Scene 4: progress 0.48 -> 0.72)
      const journeyLocal = Math.min(Math.max((scrollProgress - 0.45) / 0.24, 0), 1);
      checkpointNodes.forEach((node, idx) => {
        const threshold = idx / checkpointNodes.length;
        const activeFactor = journeyLocal >= threshold ? 1.25 : 0.45;
        const mat = node.material as THREE.MeshStandardMaterial;
        mat.emissiveIntensity = activeFactor;
        const pulse =
          journeyLocal >= threshold ? 1.12 + Math.sin(elapsedSec * 2.5 + idx) * 0.06 : 0.88;
        node.scale.setScalar(pulse);
      });

      // Analytics Constellation gentle hover
      analyticsGroup.position.y = 1.7 + Math.sin(elapsedSec * 0.9) * 0.1;

      // Subtle particle drift
      particleField.rotation.z = elapsedSec * 0.015;
    },
    dispose() {
      scene.remove(root);
      for (const geo of geometries) {
        geo.dispose();
      }
      for (const mat of customMaterials) {
        mat.dispose();
      }
    },
  };
}
