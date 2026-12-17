import * as THREE from 'three';
import { WorldDistrictDefinition } from './types';
import { ObstacleCollider, WalkableZone } from '../core/Physics';
import {
  createDaehoGrandGate,
  createDoldamWall,
  createHanokPavilion,
  createPavedDeck,
  createStoneLantern,
  createStylizedTree,
} from '../graphics/ArchitectureKit';
import { createLightCone, createZoneParticles } from '../graphics/Shaders';

interface SkyLanternItem {
  group: THREE.Group;
  baseY: number;
  speed: number;
  phase: number;
}

export const alchemyOfSoulsDistrict: WorldDistrictDefinition = {
  id: 'alchemy-of-souls',
  name: 'Alchemy of Souls',
  dramaLabel: 'Royaume de Daeho',
  subtitle: 'Lac Gyeongcheondaeho & Sanctuaire Hanok',
  accentColor: '#2ee3c2',
  center: [0, -66],
  influenceRadius: 44,
  spawnPosition: [0, 0, -34],
  spawnYaw: 0,
  atmosphere: {
    skyTopColor: '#050e22',
    skyHorizonColor: '#164b63',
    skyBottomColor: '#051424',
    skyGlowColor: '#48e8d0',
    fogColor: '#0f2f44',
    fogNear: 38,
    fogFar: 175,
    ambientColor: '#72cbd4',
    ambientIntensity: 0.68,
    hemiSkyColor: '#66e6d6',
    hemiGroundColor: '#142f40',
    hemiIntensity: 0.85,
    dirColor: '#ffe3ad',
    dirIntensity: 1.72,
    waterDeepColor: '#072436',
    waterGlowColor: '#45e6ce',
    bloomStrength: 0.45,
  },
  build: ({ textures }) => {
    const group = new THREE.Group();
    group.name = 'District_AlchemyOfSouls';

    const walkableZones: WalkableZone[] = [
      { type: 'box', minX: -5.2, maxX: 5.2, minZ: -45.5, maxZ: -15.8, y: 0 },
      { type: 'box', minX: -34, maxX: 34, minZ: -92, maxZ: -44, y: 0 },
      { type: 'box', minX: -24, maxX: -12, minZ: -44.5, maxZ: -37.5, y: 0 },
      { type: 'box', minX: 12, maxX: 24, minZ: -44.5, maxZ: -37.5, y: 0 },
    ];
    const obstacles: ObstacleCollider[] = [];

    // Planches en bois sombre PBR complètes (pont & embarcadères)
    const woodMat = new THREE.MeshStandardMaterial({
      map: textures.woodPlank.map,
      bumpMap: textures.woodPlank.bumpMap,
      bumpScale: 0.08,
      roughnessMap: textures.woodPlank.roughnessMap,
      roughness: 0.72,
      metalness: 0.0,
    });
    const redLacquerMat = new THREE.MeshPhysicalMaterial({
      color: '#731f22',
      roughness: 0.36,
      metalness: 0.05,
      clearcoat: 0.55,
      clearcoatRoughness: 0.25,
    });
    const stoneDeckMat = new THREE.MeshPhysicalMaterial({
      map: textures.cobblestone.map,
      bumpMap: textures.cobblestone.bumpMap,
      bumpScale: 0.07,
      roughnessMap: textures.cobblestone.roughnessMap,
      color: '#9bb3c2',
      roughness: 0.84,
      metalness: 0.0,
      clearcoat: 0.35,
      clearcoatRoughnessMap: textures.cobblestone.roughnessMap,
    });
    const seawallMat = new THREE.MeshStandardMaterial({
      map: textures.seawallColor,
      color: '#576878',
      roughness: 0.82,
      metalness: 0.0,
    });
    const brushedGoldMat = new THREE.MeshStandardMaterial({
      color: '#f5cc74',
      metalness: 0.9,
      roughness: 0.2,
      bumpMap: textures.brushedMetalBump,
      bumpScale: 0.012,
      roughnessMap: textures.brushedMetalRoughness,
    });
    const jadeGlowMat = new THREE.MeshStandardMaterial({
      color: '#5cf5de',
      emissive: '#1bc2a8',
      emissiveIntensity: 1.35,
      roughness: 0.18,
    });
    const lanternMat = new THREE.MeshStandardMaterial({
      color: '#ffefc2',
      emissive: '#ffb647',
      emissiveIntensity: 2.1,
    });

    // 1. Grand Pont Cérémoniel en bois sombre PBR sur le Lac Gyeongcheondaeho
    const bridgeDeck = new THREE.Mesh(new THREE.BoxGeometry(10.6, 0.55, 30.2), woodMat);
    bridgeDeck.position.set(0, -0.28, -30.5);
    bridgeDeck.receiveShadow = true;
    bridgeDeck.castShadow = true;
    group.add(bridgeDeck);

    for (const pz of [-21, -30.5, -40]) {
      for (const sx of [-4.2, 4.2]) {
        const pier = new THREE.Mesh(
          new THREE.CylinderGeometry(0.45, 0.55, 3.2, 10),
          redLacquerMat
        );
        pier.position.set(sx, -1.7, pz);
        group.add(pier);
      }
    }

    for (const side of [-1, 1]) {
      const rx = side * 5.05;
      const topRail = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.16, 29.2), redLacquerMat);
      topRail.position.set(rx, 0.98, -30.5);
      topRail.castShadow = true;
      const midRail = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.1, 29.2), brushedGoldMat);
      midRail.position.set(rx, 0.52, -30.5);
      group.add(topRail, midRail);

      for (let z = -18; z >= -42; z -= 6) {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.28, 1.32, 0.28), redLacquerMat);
        post.position.set(rx, 0.62, z);
        post.castShadow = true;

        const lampOrb = new THREE.Mesh(new THREE.SphereGeometry(0.17, 10, 10), lanternMat);
        lampOrb.position.set(rx, 1.4, z);
        group.add(post, lampOrb);
      }

      obstacles.push({
        type: 'box',
        minX: rx - 0.25,
        maxX: rx + 0.25,
        minZ: -44.8,
        maxZ: -16.2,
      });
    }

    const bridgeLight = new THREE.PointLight('#ffca78', 3.6, 22, 1.5);
    bridgeLight.position.set(0, 3.5, -30.5);
    group.add(bridgeLight);

    // 2. Grande Porte Royale de Daeho
    const grandGate = createDaehoGrandGate(textures);
    grandGate.position.set(0, 0, -45);
    group.add(grandGate);
    obstacles.push(
      { type: 'box', minX: -6.7, maxX: -3.7, minZ: -46.7, maxZ: -43.3 },
      { type: 'box', minX: 3.7, maxX: 6.7, minZ: -46.7, maxZ: -43.3 }
    );

    // 3. Cour du Sanctuaire en pierre
    const sanctuaryDeck = createPavedDeck(68, 2.6, 48, stoneDeckMat, seawallMat);
    sanctuaryDeck.position.set(0, -1.3, -68);
    group.add(sanctuaryDeck);

    // Embarcadères en bois sombre PBR
    for (const side of [-1, 1]) {
      const dock = new THREE.Mesh(new THREE.BoxGeometry(12, 0.45, 7), woodMat);
      dock.position.set(side * 18, -0.22, -41);
      dock.receiveShadow = true;
      dock.castShadow = true;
      group.add(dock);

      for (const lx of [side * 13, side * 23]) {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.18, 2.8, 8), woodMat);
        post.position.set(lx, -0.1, -37.8);
        const orb = new THREE.Mesh(new THREE.SphereGeometry(0.17, 10, 10), lanternMat);
        orb.position.set(lx, 1.4, -37.8);
        group.add(post, orb);
      }
    }

    // 4. Trois Pavillons Hanok
    const mainPalace = createHanokPavilion(textures, {
      width: 18,
      depth: 9.5,
      height: 4.4,
    });
    mainPalace.position.set(0, 0, -84.5);
    group.add(mainPalace);
    obstacles.push({ type: 'box', minX: -9.8, maxX: 9.8, minZ: -90, maxZ: -79 });

    const westPavilion = createHanokPavilion(textures, {
      width: 13.5,
      depth: 8,
      height: 3.7,
    });
    westPavilion.position.set(-25.5, 0, -67);
    westPavilion.rotation.y = Math.PI / 2;
    group.add(westPavilion);
    obstacles.push({ type: 'box', minX: -30.5, maxX: -20.5, minZ: -74.5, maxZ: -59.5 });

    const eastPavilion = createHanokPavilion(textures, {
      width: 13.5,
      depth: 8,
      height: 3.7,
    });
    eastPavilion.position.set(25.5, 0, -67);
    eastPavilion.rotation.y = -Math.PI / 2;
    group.add(eastPavilion);
    obstacles.push({ type: 'box', minX: 20.5, maxX: 30.5, minZ: -74.5, maxZ: -59.5 });

    const backWallLeft = createDoldamWall(textures, 22, 1.8);
    backWallLeft.position.set(-22, 0, -91.4);
    const backWallRight = createDoldamWall(textures, 22, 1.8);
    backWallRight.position.set(22, 0, -91.4);
    group.add(backWallLeft, backWallRight);
    obstacles.push({ type: 'box', minX: -34, maxX: 34, minZ: -92, maxZ: -90.8 });

    // 5. Autel de la Pierre de Glace (or brossé + cristal facetté jade)
    const altarGroup = new THREE.Group();
    altarGroup.position.set(0, 0, -65.5);

    const basinWall = new THREE.Mesh(
      new THREE.CylinderGeometry(5.1, 5.5, 0.58, 36),
      stoneDeckMat
    );
    basinWall.position.y = 0.29;
    basinWall.castShadow = true;
    basinWall.receiveShadow = true;

    const basinJade = new THREE.Mesh(
      new THREE.CircleGeometry(4.7, 36),
      new THREE.MeshPhysicalMaterial({
        color: '#0d4a52',
        emissive: '#137d75',
        emissiveIntensity: 0.42,
        roughness: 0.08,
        metalness: 0.1,
        clearcoat: 1.0,
        clearcoatRoughness: 0.05,
      })
    );
    basinJade.rotation.x = -Math.PI / 2;
    basinJade.position.y = 0.6;

    const basinRuneRing = new THREE.Mesh(
      new THREE.RingGeometry(3.2, 3.38, 48),
      jadeGlowMat
    );
    basinRuneRing.rotation.x = -Math.PI / 2;
    basinRuneRing.position.y = 0.62;

    const orbGroup = new THREE.Group();
    orbGroup.position.y = 4.0;

    const iceStone = new THREE.Mesh(
      new THREE.IcosahedronGeometry(1.12, 0),
      new THREE.MeshPhysicalMaterial({
        color: '#96fff0',
        emissive: '#1fd6bc',
        emissiveIntensity: 1.4,
        roughness: 0.12,
        metalness: 0.1,
        clearcoat: 1.0,
        flatShading: true,
      })
    );
    const ringA = new THREE.Mesh(
      new THREE.TorusGeometry(2.05, 0.06, 14, 56),
      brushedGoldMat
    );
    const ringB = new THREE.Mesh(new THREE.TorusGeometry(2.5, 0.045, 12, 56), jadeGlowMat);
    ringB.rotation.x = Math.PI / 2.5;

    const orbBeam = createLightCone(3.8, 4.6, '#38e6cc', 0.08);
    orbBeam.position.y = 0.2;

    const orbLight = new THREE.PointLight('#38e6cc', 4.8, 28, 1.4);
    orbGroup.add(iceStone, ringA, ringB, orbBeam, orbLight);

    altarGroup.add(basinWall, basinJade, basinRuneRing, orbGroup);
    group.add(altarGroup);
    obstacles.push({ type: 'cylinder', x: 0, z: -65.5, radius: 5.35 });

    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
      const lx = Math.cos(a) * 10.2;
      const lz = -65.5 + Math.sin(a) * 10.2;
      const sl = createStoneLantern(i < 2);
      sl.position.set(lx, 0, lz);
      group.add(sl);
      obstacles.push({ type: 'cylinder', x: lx, z: lz, radius: 0.5 });
    }

    const treeSpecs: Array<['willow' | 'pine', number, number, number]> = [
      ['willow', -15.5, -49.5, 1.2],
      ['willow', 15.5, -49.5, 1.2],
      ['willow', -28.5, -51, 1.12],
      ['willow', 28.5, -51, 1.12],
      ['pine', -17.5, -83.5, 1.22],
      ['pine', 17.5, -83.5, 1.22],
      ['pine', -29.5, -85, 1.15],
      ['pine', 29.5, -85, 1.15],
    ];
    treeSpecs.forEach(([sp, tx, tz, sc], idx) => {
      const tree = createStylizedTree(textures, sp, sc, idx + 41);
      tree.position.set(tx, 0, tz);
      group.add(tree);
      obstacles.push({ type: 'cylinder', x: tx, z: tz, radius: 0.58 });
    });

    const skyLanterns: SkyLanternItem[] = [];
    const lanternBodyGeo = new THREE.CylinderGeometry(0.28, 0.21, 0.58, 8);
    const lanternRimGeo = new THREE.CylinderGeometry(0.31, 0.31, 0.06, 8);

    for (let i = 0; i < 48; i++) {
      const lg = new THREE.Group();
      const body = new THREE.Mesh(lanternBodyGeo, lanternMat);
      const topCap = new THREE.Mesh(lanternRimGeo, redLacquerMat);
      topCap.position.y = 0.31;
      const botCap = new THREE.Mesh(lanternRimGeo, redLacquerMat);
      botCap.position.y = -0.31;
      lg.add(body, topCap, botCap);

      const angle = (i / 48) * Math.PI * 2 + (i % 5) * 0.4;
      const radius = 12 + (i % 8) * 5.2;
      const lx = Math.cos(angle) * radius;
      const lz = -58 + Math.sin(angle) * radius * 0.85;
      const baseY = 4.5 + (i % 9) * 1.9;

      lg.position.set(lx, baseY, lz);
      group.add(lg);
      skyLanterns.push({
        group: lg,
        baseY,
        speed: 0.55 + (i % 5) * 0.16,
        phase: i * 1.37,
      });
    }

    const wisps = createZoneParticles({
      count: 150,
      centerX: 0,
      centerZ: -64,
      spreadX: 34,
      spreadZ: 28,
      minY: 0.3,
      maxY: 13,
      color: '#5cfce4',
      size: 0.3,
      velocityY: 0.4,
      driftStrength: 0.72,
      spriteMap: textures.softGlowSprite,
    });
    group.add(wisps.points);

    return {
      group,
      walkableZones,
      obstacles,
      update: (dt, elapsed) => {
        orbGroup.position.y = 4.0 + Math.sin(elapsed * 1.3) * 0.28;
        iceStone.rotation.y = elapsed * 0.65;
        iceStone.rotation.x = Math.sin(elapsed * 0.5) * 0.2;
        ringA.rotation.y = elapsed * 0.55;
        ringA.rotation.x = elapsed * 0.35;
        ringB.rotation.z = -elapsed * 0.45;
        basinRuneRing.rotation.z = -elapsed * 0.22;
        orbLight.intensity = 4.4 + Math.sin(elapsed * 2.1) * 0.65;

        for (const l of skyLanterns) {
          l.group.position.y = l.baseY + Math.sin(elapsed * l.speed + l.phase) * 0.6;
          l.group.rotation.y = elapsed * 0.25 + l.phase;
        }
        wisps.update(dt, elapsed);
      },
    };
  },
};
