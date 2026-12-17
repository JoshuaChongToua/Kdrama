import * as THREE from 'three';
import {
  DynamicSkyHandle,
  RealisticWaterHandle,
  createDynamicSkyDome,
  createReflectiveWater,
} from '../graphics/Shaders';
import { ProceduralTexturePack } from '../graphics/Textures';

export interface WorldBackdropHandle {
  group: THREE.Group;
  sky: DynamicSkyHandle;
  water: RealisticWaterHandle;
  update: (dt: number, elapsed: number) => void;
}

/**
 * Chaîne de montagnes organique texturée avec notre set PBR roche sombre
 * (map + bumpMap + roughnessMap), ouverte sur la mer à l'Est derrière Jumunjin.
 */
function createOrganicMountainRing(
  textures: ProceduralTexturePack,
  radius: number,
  maxHeight: number,
  tintColor: string,
  seedOffset: number
): THREE.Mesh {
  const segments = 148;
  const geo = new THREE.CylinderGeometry(radius, radius + 18, 1, segments, 8, true);
  const pos = geo.getAttribute('position') as THREE.BufferAttribute;

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const angle = Math.atan2(z, x);

    // Ouverture maritime naturelle vers l'Est (+X)
    const eastGap = THREE.MathUtils.smoothstep(Math.abs(angle), 0.42, 1.05);

    const ridge =
      0.46 +
      0.24 * Math.sin(angle * 5 + seedOffset) +
      0.16 * Math.cos(angle * 9 - seedOffset * 1.4) +
      0.1 * Math.sin(angle * 17 + seedOffset * 2.1) +
      0.04 * Math.cos(angle * 29 + seedOffset);

    const h = Math.max(0.2, ridge * maxHeight * eastGap);
    const heightT = y + 0.5;
    const finalY = -3.8 + heightT * h;

    const radialWarp = 1 + 0.048 * Math.sin(angle * 7 + seedOffset);
    pos.setXYZ(i, x * radialWarp, finalY, z * radialWarp);
  }

  geo.computeVertexNormals();

  const mat = new THREE.MeshStandardMaterial({
    color: tintColor,
    map: textures.mountainRock.map,
    bumpMap: textures.mountainRock.bumpMap,
    bumpScale: 0.45,
    roughnessMap: textures.mountainRock.roughnessMap,
    roughness: 0.94,
    metalness: 0.04,
    side: THREE.DoubleSide,
  });

  return new THREE.Mesh(geo, mat);
}

/**
 * Toile de fond 360° de la ville ouverte :
 * - Ciel dynamique + pleine lune + étoiles
 * - Plan d'eau réaliste à reflets temps réel (`Three.js Water`)
 * - Montagnes organiques texturées en roche sombre PBR
 * - Mont Namsan + N Seoul Tower illuminée et skyline lointaine
 */
export function createWorldBackdrop(
  textures: ProceduralTexturePack
): WorldBackdropHandle {
  const group = new THREE.Group();
  group.name = 'WorldBackdrop';

  const sky = createDynamicSkyDome();
  group.add(sky.mesh, sky.stars, sky.moon);

  const water = createReflectiveWater(textures.waterNormals, 580, 580, -1.55);
  group.add(water.mesh);

  // Deux chaînes montagneuses PBR en roche sombre stratifiée
  const midMountains = createOrganicMountainRing(textures, 155, 30, '#8d99ba', 0.8);
  const farMountains = createOrganicMountainRing(textures, 190, 43, '#5c698a', 2.4);
  group.add(midMountains, farMountains);

  // Mont Namsan texturé en roche sombre + N Seoul Tower illuminée
  const namsanGroup = new THREE.Group();
  namsanGroup.position.set(14, -2.5, 114);

  const hillGeo = new THREE.SphereGeometry(38, 28, 16, 0, Math.PI * 2, 0, Math.PI * 0.52);
  const namsanHill = new THREE.Mesh(
    hillGeo,
    new THREE.MeshStandardMaterial({
      color: '#7682a3',
      map: textures.mountainRock.map,
      bumpMap: textures.mountainRock.bumpMap,
      bumpScale: 0.35,
      roughnessMap: textures.mountainRock.roughnessMap,
      roughness: 0.92,
      metalness: 0.04,
    })
  );
  namsanHill.scale.set(1.45, 0.68, 1.05);
  namsanGroup.add(namsanHill);

  const towerConcreteMat = new THREE.MeshStandardMaterial({
    color: '#343b4d',
    roughness: 0.5,
    metalness: 0.35,
  });
  const towerGlowRingMat = new THREE.MeshStandardMaterial({
    color: '#ffd899',
    emissive: '#ff9671',
    emissiveIntensity: 1.9,
  });
  const towerAccentMat = new THREE.MeshStandardMaterial({
    color: '#63e2ff',
    emissive: '#3cc8ff',
    emissiveIntensity: 1.8,
  });

  const shaft = new THREE.Mesh(
    new THREE.CylinderGeometry(1.1, 1.45, 32, 14),
    towerConcreteMat
  );
  shaft.position.y = 37;
  namsanGroup.add(shaft);

  const podLower = new THREE.Mesh(
    new THREE.CylinderGeometry(3.8, 2.4, 2.8, 16),
    towerConcreteMat
  );
  podLower.position.y = 50.5;
  const podGlow = new THREE.Mesh(
    new THREE.CylinderGeometry(4.05, 4.05, 1.5, 16),
    towerGlowRingMat
  );
  podGlow.position.y = 52.6;
  const podUpper = new THREE.Mesh(
    new THREE.CylinderGeometry(2.6, 3.8, 2.4, 16),
    towerConcreteMat
  );
  podUpper.position.y = 54.5;
  const spireRing = new THREE.Mesh(
    new THREE.TorusGeometry(2.2, 0.16, 10, 28),
    towerAccentMat
  );
  spireRing.rotation.x = Math.PI / 2;
  spireRing.position.y = 56.4;

  const antenna = new THREE.Mesh(
    new THREE.CylinderGeometry(0.14, 0.45, 14, 10),
    towerConcreteMat
  );
  antenna.position.y = 62.5;
  const topBeacon = new THREE.Mesh(
    new THREE.SphereGeometry(0.55, 10, 10),
    new THREE.MeshStandardMaterial({
      color: '#ff425b',
      emissive: '#ff1f42',
      emissiveIntensity: 2.6,
    })
  );
  topBeacon.position.y = 69.6;

  namsanGroup.add(podLower, podGlow, podUpper, spireRing, antenna, topBeacon);
  group.add(namsanGroup);

  // Skyline lointaine côté ouest/sud-ouest
  const distantTowerMat = new THREE.MeshStandardMaterial({
    color: '#171d30',
    roughness: 0.7,
    metalness: 0.35,
  });
  const distantWindowMat = new THREE.MeshStandardMaterial({
    color: '#ffd996',
    emissive: '#ffba66',
    emissiveIntensity: 1.35,
  });

  const distantSpecs: Array<[number, number, number, number]> = [
    [-98, 72, 9, 44],
    [-76, 86, 11, 56],
    [-55, 92, 8, 38],
    [-124, 42, 10, 48],
    [-122, -42, 11, 52],
    [-96, -78, 9, 36],
  ];

  for (const [dx, dz, dw, dh] of distantSpecs) {
    const b = new THREE.Mesh(new THREE.BoxGeometry(dw, dh, dw), distantTowerMat);
    b.position.set(dx, dh / 2 - 2, dz);
    group.add(b);

    const roofBand = new THREE.Mesh(
      new THREE.BoxGeometry(dw + 0.3, 0.4, dw + 0.3),
      distantWindowMat
    );
    roofBand.position.set(dx, dh - 2.6, dz);
    group.add(roofBand);
  }

  return {
    group,
    sky,
    water,
    update: (dt, elapsed) => {
      sky.update(elapsed);
      water.update(dt);
      topBeacon.scale.setScalar(1 + Math.sin(elapsed * 3.2) * 0.16);
    },
  };
}
