import * as THREE from 'three';
import { WorldDistrictDefinition } from './types';
import { ObstacleCollider, WalkableZone } from '../core/Physics';
import {
  createBench,
  createDoldamWall,
  createKoreanStorefront,
  createPavedDeck,
  createStreetLamp,
  createStylizedTree,
} from '../graphics/ArchitectureKit';
import { createLightCone, createZoneParticles } from '../graphics/Shaders';

export const goblinDistrict: WorldDistrictDefinition = {
  id: 'goblin',
  name: 'Goblin (Dokkaebi)',
  dramaLabel: 'Ruelle d’Automne & Côte',
  subtitle: 'Doldam-gil aux Érables & Jetée de Jumunjin',
  accentColor: '#f59c42',
  center: [66, 2],
  influenceRadius: 44,
  spawnPosition: [36, 0, 2],
  spawnYaw: -Math.PI / 2,
  atmosphere: {
    skyTopColor: '#121229',
    skyHorizonColor: '#5c322e',
    skyBottomColor: '#140f1c',
    skyGlowColor: '#ffa961',
    fogColor: '#2c1e29',
    fogNear: 40,
    fogFar: 180,
    ambientColor: '#d4a07a',
    ambientIntensity: 0.68,
    hemiSkyColor: '#ffb97a',
    hemiGroundColor: '#291a18',
    hemiIntensity: 0.85,
    dirColor: '#ffd194',
    dirIntensity: 1.78,
    waterDeepColor: '#0c1f34',
    waterGlowColor: '#f5a96b',
    bloomStrength: 0.43,
  },
  build: ({ textures }) => {
    const group = new THREE.Group();
    group.name = 'District_Goblin';

    const walkableZones: WalkableZone[] = [
      { type: 'box', minX: 24, maxX: 76.5, minZ: -14.5, maxZ: 18.5, y: 0 },
      { type: 'box', minX: 76, maxX: 106, minZ: -3.5, maxZ: 7.5, y: 0 },
    ];
    const obstacles: ObstacleCollider[] = [];

    const cobbleMat = new THREE.MeshPhysicalMaterial({
      map: textures.cobblestone.map,
      bumpMap: textures.cobblestone.bumpMap,
      bumpScale: 0.08,
      roughnessMap: textures.cobblestone.roughnessMap,
      color: '#c7aa93',
      roughness: 0.86,
      metalness: 0.0,
      clearcoat: 0.35,
      clearcoatRoughnessMap: textures.cobblestone.roughnessMap,
    });
    const pierStoneMat = new THREE.MeshPhysicalMaterial({
      map: textures.plazaStone.map,
      bumpMap: textures.plazaStone.bumpMap,
      bumpScale: 0.07,
      roughnessMap: textures.plazaStone.roughnessMap,
      color: '#9fa5b5',
      roughness: 0.85,
      metalness: 0.0,
      clearcoat: 0.48,
      clearcoatRoughnessMap: textures.plazaStone.roughnessMap,
    });
    const seawallMat = new THREE.MeshStandardMaterial({
      map: textures.seawallColor,
      color: '#6b6a70',
      roughness: 0.82,
      metalness: 0.0,
    });
    const copingMat = new THREE.MeshStandardMaterial({
      color: '#9c9aa3',
      roughness: 0.6,
      metalness: 0.0,
    });
    const brushedGoldMat = new THREE.MeshStandardMaterial({
      color: '#f5cc74',
      metalness: 0.9,
      roughness: 0.2,
      bumpMap: textures.brushedMetalBump,
      bumpScale: 0.012,
    });

    const streetDeck = createPavedDeck(53, 2.6, 33, cobbleMat, seawallMat);
    streetDeck.position.set(50.25, -1.3, 2);
    group.add(streetDeck);

    const copingBeam = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.08, 11.4), copingMat);
    copingBeam.position.set(76.4, 0.02, 2);
    group.add(copingBeam);

    const northWall1 = createDoldamWall(textures, 20, 1.75);
    northWall1.position.set(35, 0, -13.8);
    const northWall2 = createDoldamWall(textures, 19, 1.75);
    northWall2.position.set(66, 0, -13.8);
    const southWall = createDoldamWall(textures, 24, 1.75);
    southWall.position.set(64, 0, 17.8);
    group.add(northWall1, northWall2, southWall);
    obstacles.push(
      { type: 'box', minX: 25, maxX: 45, minZ: -14.4, maxZ: -13.2 },
      { type: 'box', minX: 56.5, maxX: 75.5, minZ: -14.4, maxZ: -13.2 },
      { type: 'box', minX: 52, maxX: 76, minZ: 17.2, maxZ: 18.4 }
    );

    const goblinBooks = createKoreanStorefront(textures, {
      mainText: '도깨비 책방',
      subText: 'GOBLIN BOOKS',
      accentColor: '#f5a142',
      wallColor: '#4a352c',
      awningColor: '#8c2d23',
      width: 11,
      depth: 6.4,
      height: 6.2,
      includePatio: true,
    });
    goblinBooks.position.set(36, 0, 14.5);
    goblinBooks.rotation.y = Math.PI;
    group.add(goblinBooks);
    obstacles.push({ type: 'box', minX: 30, maxX: 42, minZ: 10.5, maxZ: 18.2 });

    const buckwheatTea = createKoreanStorefront(textures, {
      mainText: '메밀꽃 찻집',
      subText: 'BUCKWHEAT TEA',
      accentColor: '#ffcb7a',
      wallColor: '#42342f',
      awningColor: '#4e5d3a',
      width: 10.5,
      depth: 6.2,
      height: 5.8,
      includePatio: true,
    });
    buckwheatTea.position.set(65, 0, -9.8);
    group.add(buckwheatTea);
    obstacles.push({ type: 'box', minX: 59.5, maxX: 70.5, minZ: -13.4, maxZ: -5.8 });

    // Porte Rouge de Goblin
    const redDoorGroup = new THREE.Group();
    redDoorGroup.position.set(50.5, 0, -11.5);

    const archMat = new THREE.MeshStandardMaterial({
      map: textures.stoneWallColor,
      bumpMap: textures.stoneWallBump,
      bumpScale: 0.07,
      color: '#a3998b',
      roughness: 0.78,
      metalness: 0.0,
    });
    const redDoorMat = new THREE.MeshStandardMaterial({
      color: '#b02026',
      emissive: '#6e0d12',
      emissiveIntensity: 0.32,
      roughness: 0.36,
      metalness: 0.08,
    });

    const frameLeft = new THREE.Mesh(new THREE.BoxGeometry(0.9, 4.4, 1.1), archMat);
    frameLeft.position.set(-1.65, 2.2, 0);
    frameLeft.castShadow = true;
    const frameRight = new THREE.Mesh(new THREE.BoxGeometry(0.9, 4.4, 1.1), archMat);
    frameRight.position.set(1.65, 2.2, 0);
    frameRight.castShadow = true;
    const frameTop = new THREE.Mesh(new THREE.BoxGeometry(4.5, 0.85, 1.25), archMat);
    frameTop.position.set(0, 4.55, 0);
    frameTop.castShadow = true;

    const doorPanel = new THREE.Mesh(new THREE.BoxGeometry(2.4, 3.9, 0.24), redDoorMat);
    doorPanel.position.set(0, 1.98, 0);
    doorPanel.castShadow = true;

    const handle = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 10), brushedGoldMat);
    handle.position.set(0.82, 1.75, 0.18);

    const doorGlowRing = new THREE.Mesh(
      new THREE.RingGeometry(1.75, 1.95, 40),
      new THREE.MeshBasicMaterial({
        color: '#ffbe66',
        transparent: true,
        opacity: 0.42,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    doorGlowRing.rotation.x = -Math.PI / 2;
    doorGlowRing.position.set(0, 0.03, 0.9);

    const doorSpot = new THREE.PointLight('#ffaa4c', 3.8, 16, 1.4);
    doorSpot.position.set(0, 3.6, 1.5);

    redDoorGroup.add(
      frameLeft,
      frameRight,
      frameTop,
      doorPanel,
      handle,
      doorGlowRing,
      doorSpot
    );
    group.add(redDoorGroup);
    obstacles.push({ type: 'box', minX: 48.2, maxX: 52.8, minZ: -12.4, maxZ: -10.6 });

    // Érables d'automne organiques (écorce PBR + branches courbes + feuilles d'érable peintes)
    const maplePositions: Array<[number, number, number]> = [
      [30, -9.8, 1.18],
      [41, -10.2, 1.25],
      [56.5, -10.5, 1.14],
      [72, -10.2, 1.2],
      [29.5, 9.8, 1.12],
      [47, 13.2, 1.24],
      [58, 13.8, 1.18],
      [70, 13.5, 1.22],
    ];
    maplePositions.forEach(([mx, mz, sc], idx) => {
      const maple = createStylizedTree(textures, 'maple', sc, idx + 73);
      maple.position.set(mx, 0, mz);
      group.add(maple);
      obstacles.push({ type: 'cylinder', x: mx, z: mz, radius: 0.56 });
    });

    const vintageLamps: Array<[number, number, boolean]> = [
      [34, -5.8, true],
      [48, -5.8, false],
      [62, -5.8, true],
      [40, 8.8, false],
      [55, 8.8, true],
      [70, 8.8, false],
    ];
    for (const [lx, lz, withLight] of vintageLamps) {
      const lamp = createStreetLamp(textures, {
        color: '#ffc675',
        height: 4.8,
        withLight,
        lightIntensity: 3.2,
        style: 'vintage',
      });
      lamp.position.set(lx, 0, lz);
      group.add(lamp);
      obstacles.push({ type: 'cylinder', x: lx, z: lz, radius: 0.32 });
    }

    for (const bx of [44, 62]) {
      const bench = createBench(textures);
      bench.position.set(bx, 0, 11.2);
      bench.rotation.y = Math.PI;
      group.add(bench);
    }

    // Jetée de Jumunjin donnant sur la mer ouverte et ses reflets
    const pierDeck = createPavedDeck(30.5, 2.5, 11, pierStoneMat, seawallMat);
    pierDeck.position.set(91, -1.25, 2);
    group.add(pierDeck);

    for (const bz of [-3.35, 7.35]) {
      const curb = new THREE.Mesh(new THREE.BoxGeometry(30.5, 0.14, 0.35), copingMat);
      curb.position.set(91, 0.05, bz);
      group.add(curb);
    }

    const bollardMat = new THREE.MeshStandardMaterial({
      color: '#323745',
      roughness: 0.4,
      metalness: 0.72,
    });
    for (let px = 80; px <= 98; px += 6) {
      for (const pz of [-3.1, 7.1]) {
        const bollard = new THREE.Mesh(
          new THREE.CylinderGeometry(0.22, 0.28, 0.66, 10),
          bollardMat
        );
        bollard.position.set(px, 0.33, pz);
        bollard.castShadow = true;
        group.add(bollard);
      }
    }

    const lighthouseGroup = new THREE.Group();
    lighthouseGroup.position.set(103.5, 0, 2);

    const lhWhiteMat = new THREE.MeshStandardMaterial({ color: '#e8e2d8', roughness: 0.55 });
    const lhRedMat = new THREE.MeshStandardMaterial({ color: '#b82a2a', roughness: 0.5 });

    const lhBase = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.85, 3.6, 16), lhWhiteMat);
    lhBase.position.y = 1.8;
    lhBase.castShadow = true;
    const lhBand = new THREE.Mesh(new THREE.CylinderGeometry(1.18, 1.4, 2.4, 16), lhRedMat);
    lhBand.position.y = 4.8;
    lhBand.castShadow = true;
    const lhTop = new THREE.Mesh(new THREE.CylinderGeometry(1.02, 1.18, 2.2, 16), lhWhiteMat);
    lhTop.position.y = 7.1;

    const lanternGlass = new THREE.Mesh(
      new THREE.CylinderGeometry(0.82, 0.82, 1.35, 14),
      new THREE.MeshStandardMaterial({
        color: '#fff6d6',
        emissive: '#ffcb6b',
        emissiveIntensity: 2.3,
      })
    );
    lanternGlass.position.y = 8.85;

    const lhDome = new THREE.Mesh(new THREE.ConeGeometry(1.15, 1.25, 14), lhRedMat);
    lhDome.position.y = 10.1;

    const beamPivot = new THREE.Group();
    beamPivot.position.y = 8.85;
    const beam1 = createLightCone(3.4, 24, '#ffd98e', 0.11);
    beam1.rotation.z = Math.PI / 2;
    const beam2 = createLightCone(3.4, 24, '#ffd98e', 0.11);
    beam2.rotation.z = -Math.PI / 2;
    beamPivot.add(beam1, beam2);

    const lhLight = new THREE.PointLight('#ffd285', 4.4, 26, 1.4);
    lhLight.position.y = 8.85;

    lighthouseGroup.add(lhBase, lhBand, lhTop, lanternGlass, lhDome, beamPivot, lhLight);
    group.add(lighthouseGroup);
    obstacles.push({ type: 'cylinder', x: 103.5, z: 2, radius: 1.95 });

    const leaves = createZoneParticles({
      count: 175,
      centerX: 54,
      centerZ: 2,
      spreadX: 30,
      spreadZ: 20,
      minY: 0.25,
      maxY: 11.5,
      color: '#ff9642',
      size: 0.36,
      velocityY: -0.56,
      driftStrength: 1.05,
      spriteMap: textures.petalSprite,
      additive: false,
    });
    group.add(leaves.points);

    return {
      group,
      walkableZones,
      obstacles,
      update: (dt, elapsed) => {
        beamPivot.rotation.y = elapsed * 0.55;
        doorGlowRing.scale.setScalar(1 + Math.sin(elapsed * 2.2) * 0.05);
        leaves.update(dt, elapsed);
      },
    };
  },
};
