import * as THREE from 'three';
import { WorldDistrictDefinition } from './types';
import { ObstacleCollider, WalkableZone } from '../core/Physics';
import {
  createBench,
  createParkedSedan,
  createPavedDeck,
  createSkyscraper,
  createStreetLamp,
} from '../graphics/ArchitectureKit';
import { createLightCone, createZoneParticles } from '../graphics/Shaders';

export const myDemonDistrict: WorldDistrictDefinition = {
  id: 'my-demon',
  name: 'My Demon',
  dramaLabel: 'Quartier Gangnam Nocturne',
  subtitle: 'Avenue Mirae & L’Horloge du Pacte',
  accentColor: '#ff3355',
  center: [-66, 2],
  influenceRadius: 44,
  spawnPosition: [-36, 0, 2],
  spawnYaw: Math.PI / 2,
  atmosphere: {
    skyTopColor: '#090512',
    skyHorizonColor: '#360d1f',
    skyBottomColor: '#08040c',
    skyGlowColor: '#ff355a',
    fogColor: '#1f0b17',
    fogNear: 34,
    fogFar: 155,
    ambientColor: '#ad677d',
    ambientIntensity: 0.62,
    hemiSkyColor: '#e05a78',
    hemiGroundColor: '#1e121a',
    hemiIntensity: 0.8,
    dirColor: '#ffd4ab',
    dirIntensity: 1.65,
    waterDeepColor: '#140b1a',
    waterGlowColor: '#ff4264',
    bloomStrength: 0.48,
  },
  build: ({ textures }) => {
    const group = new THREE.Group();
    group.name = 'District_MyDemon';

    const walkableZones: WalkableZone[] = [
      { type: 'box', minX: -76, maxX: -24, minZ: -17, maxZ: 21, y: 0 },
      { type: 'box', minX: -102, maxX: -74, minZ: -24, maxZ: 28, y: 0 },
    ];
    const obstacles: ObstacleCollider[] = [];

    // Asphalte humide PBR diélectrique (metalness 0 + clearcoat sur flaques)
    const asphaltMat = new THREE.MeshPhysicalMaterial({
      map: textures.asphalt.map,
      bumpMap: textures.asphalt.bumpMap,
      bumpScale: 0.04,
      roughnessMap: textures.asphalt.roughnessMap,
      roughness: 0.88,
      metalness: 0.0,
      clearcoat: 0.72,
      clearcoatRoughness: 0.68,
      clearcoatRoughnessMap: textures.asphalt.roughnessMap,
    });
    const sidewalkMat = new THREE.MeshPhysicalMaterial({
      map: textures.plazaStone.map,
      bumpMap: textures.plazaStone.bumpMap,
      bumpScale: 0.06,
      roughnessMap: textures.plazaStone.roughnessMap,
      color: '#7c7e92',
      roughness: 0.88,
      metalness: 0.0,
      clearcoat: 0.45,
      clearcoatRoughnessMap: textures.plazaStone.roughnessMap,
    });
    const seawallMat = new THREE.MeshStandardMaterial({
      map: textures.seawallColor,
      color: '#4e5263',
      roughness: 0.82,
      metalness: 0.0,
    });
    const crimsonNeonMat = new THREE.MeshStandardMaterial({
      color: '#ff2b4d',
      emissive: '#ff183f',
      emissiveIntensity: 2.1,
      roughness: 0.15,
    });
    const brushedGoldMat = new THREE.MeshStandardMaterial({
      color: '#f5cc74',
      metalness: 0.9,
      roughness: 0.2,
      bumpMap: textures.brushedMetalBump,
      bumpScale: 0.014,
      roughnessMap: textures.brushedMetalRoughness,
      emissive: '#946218',
      emissiveIntensity: 0.35,
    });
    const roadPaintMat = new THREE.MeshBasicMaterial({
      color: '#ede0bc',
      transparent: true,
      opacity: 0.78,
    });

    const roadDeck = createPavedDeck(52, 2.6, 20, asphaltMat, seawallMat);
    roadDeck.position.set(-50, -1.3, 2);
    group.add(roadDeck);

    for (const side of [-1, 1]) {
      const sz = side === -1 ? -12.5 : 16.5;
      const walk = createPavedDeck(52, 2.66, 9, sidewalkMat, seawallMat);
      walk.position.set(-50, -1.3, sz);
      group.add(walk);

      const curbGlow = new THREE.Mesh(
        new THREE.BoxGeometry(51, 0.07, 0.12),
        crimsonNeonMat
      );
      curbGlow.position.set(-50, 0.04, side === -1 ? -8.05 : 12.05);
      group.add(curbGlow);
    }

    for (const lz of [1.7, 2.3]) {
      const centerLine = new THREE.Mesh(new THREE.PlaneGeometry(46, 0.16), brushedGoldMat);
      centerLine.rotation.x = -Math.PI / 2;
      centerLine.position.set(-50, 0.02, lz);
      group.add(centerLine);
    }

    for (const crossX of [-29, -71]) {
      for (let s = -7; s <= 7; s += 2) {
        const stripe = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 0.85), roadPaintMat);
        stripe.rotation.x = -Math.PI / 2;
        stripe.position.set(crossX, 0.025, 2 + s);
        group.add(stripe);
      }
    }

    const plazaDeck = createPavedDeck(28, 2.6, 52, asphaltMat, seawallMat);
    plazaDeck.position.set(-88, -1.3, 2);
    group.add(plazaDeck);

    const floorSealOuter = new THREE.Mesh(
      new THREE.RingGeometry(8.8, 9.15, 64),
      brushedGoldMat
    );
    floorSealOuter.rotation.x = -Math.PI / 2;
    floorSealOuter.position.set(-86, 0.03, 2);
    const floorSealInner = new THREE.Mesh(
      new THREE.RingGeometry(5.2, 5.45, 48),
      crimsonNeonMat
    );
    floorSealInner.rotation.x = -Math.PI / 2;
    floorSealInner.position.set(-86, 0.035, 2);
    group.add(floorSealOuter, floorSealInner);

    const skyscraperSpecs: Array<{
      x: number;
      z: number;
      w: number;
      d: number;
      h: number;
      variant: 'warm' | 'crimson';
      accent: string;
      sign?: {
        mainText: string;
        subText?: string;
        borderColor: string;
        textColor: string;
        projectToward: 'south' | 'north';
      };
    }> = [
      {
        x: -36,
        z: -16.5,
        w: 11,
        d: 10,
        h: 28,
        variant: 'crimson',
        accent: '#ff2b4d',
        sign: {
          mainText: '악마의밤',
          subText: 'DEMON',
          borderColor: '#ff2b4d',
          textColor: '#ffd9e0',
          projectToward: 'south',
        },
      },
      {
        x: -56,
        z: -17.5,
        w: 13,
        d: 11,
        h: 36,
        variant: 'warm',
        accent: '#f5c76b',
        sign: {
          mainText: '미래그룹',
          subText: 'MIRAE',
          borderColor: '#f5c76b',
          textColor: '#fff2cf',
          projectToward: 'south',
        },
      },
      {
        x: -38,
        z: 20.8,
        w: 11,
        d: 10,
        h: 25,
        variant: 'warm',
        accent: '#ff4268',
        sign: {
          mainText: '서울나이트',
          subText: 'SEOUL',
          borderColor: '#ff4268',
          textColor: '#ffe0e8',
          projectToward: 'north',
        },
      },
      {
        x: -58,
        z: 21.5,
        w: 13,
        d: 11,
        h: 33,
        variant: 'crimson',
        accent: '#f5c76b',
        sign: {
          mainText: '계약의방',
          subText: 'PACT',
          borderColor: '#f5c76b',
          textColor: '#fff1cc',
          projectToward: 'north',
        },
      },
      {
        x: -104,
        z: -16,
        w: 12,
        d: 12,
        h: 40,
        variant: 'crimson',
        accent: '#ff2b4d',
      },
      {
        x: -106,
        z: 2,
        w: 13,
        d: 14,
        h: 48,
        variant: 'crimson',
        accent: '#f5c76b',
      },
      {
        x: -104,
        z: 20,
        w: 12,
        d: 12,
        h: 38,
        variant: 'warm',
        accent: '#ff2b4d',
      },
    ];

    for (const spec of skyscraperSpecs) {
      const tower = createSkyscraper(textures, {
        width: spec.w,
        depth: spec.d,
        height: spec.h,
        variant: spec.variant,
        accentColor: spec.accent,
        neonSign: spec.sign,
      });
      tower.position.set(spec.x, 0, spec.z);
      group.add(tower);
      obstacles.push({
        type: 'box',
        minX: spec.x - spec.w / 2 - 0.3,
        maxX: spec.x + spec.w / 2 + 0.3,
        minZ: spec.z - spec.d / 2 - 0.3,
        maxZ: spec.z + spec.d / 2 + 0.3,
      });
    }

    const car1 = createParkedSedan('#39445e');
    car1.position.set(-43, 0, -5.8);
    car1.rotation.y = Math.PI / 2;
    group.add(car1);
    obstacles.push({ type: 'box', minX: -45.5, maxX: -40.5, minZ: -7, maxZ: -4.6 });

    const car2 = createParkedSedan('#59293a');
    car2.position.set(-60, 0, 9.8);
    car2.rotation.y = -Math.PI / 2;
    group.add(car2);
    obstacles.push({ type: 'box', minX: -62.5, maxX: -57.5, minZ: 8.6, maxZ: 11 });

    const avenueLamps: Array<[number, number, number, string, boolean]> = [
      [-34, -8.8, -Math.PI / 2, '#ff6884', true],
      [-48, -8.8, -Math.PI / 2, '#ffd08a', true],
      [-62, -8.8, -Math.PI / 2, '#ff6884', true],
      [-34, 12.8, Math.PI / 2, '#ffd08a', false],
      [-48, 12.8, Math.PI / 2, '#ff6884', true],
      [-62, 12.8, Math.PI / 2, '#ffd08a', false],
    ];
    for (const [lx, lz, rotY, color, withLight] of avenueLamps) {
      const lamp = createStreetLamp(textures, {
        color,
        height: 5.8,
        withLight,
        lightIntensity: 4.0,
        style: 'modern',
      });
      lamp.position.set(lx, 0, lz);
      lamp.rotation.y = rotY;
      group.add(lamp);
      obstacles.push({ type: 'cylinder', x: lx, z: lz, radius: 0.32 });
    }

    for (const bx of [-41, -55]) {
      const bench = createBench(textures);
      bench.position.set(bx, 0, -10.2);
      group.add(bench);
    }

    // Horloge du Pacte en or brossé + néon cramoisi
    const pactGroup = new THREE.Group();
    pactGroup.position.set(-94.5, 6.7, 2);
    pactGroup.rotation.y = Math.PI / 2;
    pactGroup.scale.setScalar(0.86);

    const outerRing = new THREE.Mesh(
      new THREE.TorusGeometry(5.3, 0.17, 16, 72),
      brushedGoldMat
    );
    const midRing = new THREE.Mesh(
      new THREE.TorusGeometry(4.2, 0.095, 14, 64),
      crimsonNeonMat
    );
    const innerRing = new THREE.Mesh(
      new THREE.TorusGeometry(2.55, 0.08, 12, 48),
      brushedGoldMat
    );

    const ticksGroup = new THREE.Group();
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const major = i % 3 === 0;
      const tick = new THREE.Mesh(
        new THREE.BoxGeometry(major ? 0.2 : 0.11, major ? 0.85 : 0.48, 0.1),
        major ? brushedGoldMat : crimsonNeonMat
      );
      tick.position.set(Math.sin(a) * 4.7, Math.cos(a) * 4.7, 0);
      tick.rotation.z = -a;
      ticksGroup.add(tick);
    }

    const sigilGroup = new THREE.Group();
    const sq1 = new THREE.Mesh(new THREE.TorusGeometry(3.0, 0.07, 8, 4), crimsonNeonMat);
    const sq2 = new THREE.Mesh(new THREE.TorusGeometry(3.0, 0.07, 8, 4), brushedGoldMat);
    sq2.rotation.z = Math.PI / 4;
    sigilGroup.add(sq1, sq2);

    const hourPivot = new THREE.Group();
    const hourHand = new THREE.Mesh(new THREE.BoxGeometry(0.18, 2.5, 0.1), brushedGoldMat);
    hourHand.position.y = 1.15;
    hourPivot.add(hourHand);

    const minPivot = new THREE.Group();
    const minHand = new THREE.Mesh(new THREE.BoxGeometry(0.12, 3.85, 0.1), crimsonNeonMat);
    minHand.position.y = 1.8;
    minPivot.add(minHand);

    const pactCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.58, 0), crimsonNeonMat);
    const pactBeam = createLightCone(5.8, 9.2, '#ff264a', 0.09);
    pactBeam.position.set(0, 1.2, 0);

    const pactLight = new THREE.PointLight('#ff3658', 6.8, 36, 1.35);
    pactLight.position.set(0, 0, 4.5);

    pactGroup.add(
      outerRing,
      midRing,
      innerRing,
      ticksGroup,
      sigilGroup,
      hourPivot,
      minPivot,
      pactCore,
      pactBeam,
      pactLight
    );
    group.add(pactGroup);

    const embers = createZoneParticles({
      count: 150,
      centerX: -68,
      centerZ: 2,
      spreadX: 34,
      spreadZ: 24,
      minY: 0.3,
      maxY: 14,
      color: '#ff4264',
      size: 0.28,
      velocityY: 0.68,
      driftStrength: 0.65,
      spriteMap: textures.softGlowSprite,
    });
    group.add(embers.points);

    return {
      group,
      walkableZones,
      obstacles,
      update: (dt, elapsed) => {
        pactGroup.position.y = 6.7 + Math.sin(elapsed * 0.9) * 0.28;
        sigilGroup.rotation.z = elapsed * 0.2;
        innerRing.rotation.z = -elapsed * 0.38;
        minPivot.rotation.z = -elapsed * 0.58;
        hourPivot.rotation.z = -elapsed * 0.12;
        pactCore.rotation.y = elapsed * 1.4;
        pactLight.intensity = 6.0 + Math.sin(elapsed * 2.4) * 1.0;
        embers.update(dt, elapsed);
      },
    };
  },
};
