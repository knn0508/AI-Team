import * as THREE from 'three';

export interface EduQuestMaterialPalette {
  navyCore: THREE.MeshStandardMaterial;
  slateSurface: THREE.MeshStandardMaterial;
  goldEmissive: THREE.MeshStandardMaterial;
  cyanCrystal: THREE.MeshPhysicalMaterial;
  violetAccent: THREE.MeshStandardMaterial;
  coralBoss: THREE.MeshStandardMaterial;
  emeraldMastery: THREE.MeshStandardMaterial;
  wireframeHalo: THREE.MeshBasicMaterial;
  dispose: () => void;
}

export function createEduQuestMaterials(): EduQuestMaterialPalette {
  const navyCore = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#13214E'),
    roughness: 0.35,
    metalness: 0.65,
    emissive: new THREE.Color('#0B1536'),
    emissiveIntensity: 0.45,
  });

  const slateSurface = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#1B2D6B'),
    roughness: 0.28,
    metalness: 0.5,
    transparent: true,
    opacity: 0.88,
  });

  const goldEmissive = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#FFE15A'),
    emissive: new THREE.Color('#F5B82E'),
    emissiveIntensity: 0.85,
    roughness: 0.22,
    metalness: 0.4,
  });

  const cyanCrystal = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#38BDF8'),
    emissive: new THREE.Color('#0EA5E9'),
    emissiveIntensity: 0.55,
    roughness: 0.15,
    metalness: 0.2,
    clearcoat: 0.9,
    clearcoatRoughness: 0.15,
  });

  const violetAccent = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#8B5CF6'),
    emissive: new THREE.Color('#6D28D9'),
    emissiveIntensity: 0.6,
    roughness: 0.3,
    metalness: 0.45,
  });

  const coralBoss = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#FF5A3C'),
    emissive: new THREE.Color('#E03E20'),
    emissiveIntensity: 0.8,
    roughness: 0.26,
    metalness: 0.38,
  });

  const emeraldMastery = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#22C55E'),
    emissive: new THREE.Color('#15803D'),
    emissiveIntensity: 0.7,
    roughness: 0.25,
    metalness: 0.3,
  });

  const wireframeHalo = new THREE.MeshBasicMaterial({
    color: new THREE.Color('#7DD3FC'),
    wireframe: true,
    transparent: true,
    opacity: 0.24,
  });

  const all = [
    navyCore,
    slateSurface,
    goldEmissive,
    cyanCrystal,
    violetAccent,
    coralBoss,
    emeraldMastery,
    wireframeHalo,
  ];

  return {
    navyCore,
    slateSurface,
    goldEmissive,
    cyanCrystal,
    violetAccent,
    coralBoss,
    emeraldMastery,
    wireframeHalo,
    dispose() {
      for (const mat of all) {
        mat.dispose();
      }
    },
  };
}
