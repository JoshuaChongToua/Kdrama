import * as THREE from 'three';
import { WorldDistrictDefinition } from './types';
import { ObstacleCollider, WalkableZone } from '../core/Physics';
import {
  createBench,
  createKoreanStorefront,
  createPavedDeck,
  createStreetLamp,
  createStylizedTree,
  createWayfinderPost,
} from '../graphics/ArchitectureKit';
import { createZoneParticles } from '../graphics/Shaders';

export const seoulCentralDistrict: WorldDistrictDefinition = {
  id: 'seoul-central',
  name: 'Place de Séoul',
  dramaLabel: 'Carrefour des Dramas',
  subtitle: 'Promenade des Cerisiers • Centre-Ville',
  accentColor: '#f5b8c8',
  center: [0, 4],
  influenceRadius: 34,
  spawnPosition: [0, 0, 14.5],
  spawnYaw: 0,
  atmosphere: {
    skyTopColor: '#0b1029',
    skyHorizonColor: '#362757',
    skyBottomColor: '#0c1022',
    skyGlowColor: '#f5a3b5',
    fogColor: '#1f1b38',
    fogNear: 46,
    fogFar: 195,
    ambientColor: '#a89cd6',
    ambientIntensity: 0.68,
    hemiSkyColor: '#d7b0e8',
    hemiGroundColor: '#251c33',
    hemiIntensity: 0.88,
    dirColor: '#ffe3c4',
    dirIntensity: 1.85,
    waterDeepColor: '#0a1e34',
    waterGlowColor: '#f7c2b0',
    bloomStrength: 0.44,
  },
  build: ({ textures }) => {
    const group = new THREE.Group();
    group.name = 'District_SeoulCentral';

    const walkableZones: WalkableZone[] = [
      { type: 'box', minX: -24.5, maxX: 24.5, minZ: -16.5, maxZ: 27.5, y: 0 },
    ];
    const obstacles: ObstacleCollider[] = [];

    // Pavés de pierre gris/violet PBR avec léger effet humide (diélectrique + clearcoat dirigé par roughnessMap)
    const plazaStoneMat = new THREE.MeshPhysicalMaterial({
      map: textures.plazaStone.map,
      bumpMap: textures.plazaStone.bumpMap,
      bumpScale: 0.08,
      roughnessMap: textures.plazaStone.roughnessMap,
      roughness: 0.92,
      metalness: 0.0,
      clearcoat: 0.58,
      clearcoatRoughness: 0.72,
      clearcoatRoughnessMap: textures.plazaStone.roughnessMap,
    });
    const seawallMat = new THREE.MeshStandardMaterial({
      map: textures.seawallColor,
      color: '#6b7080',
      roughness: 0.8,
      metalness: 0.0,
    });
    const quayWallMat = new THREE.MeshStandardMaterial({
      map: textures.stoneWallColor,
      bumpMap: textures.stoneWallBump,
      bumpScale: 0.07,
      roughness: 0.78,
      metalness: 0.0,
    });

    const plazaDeck = createPavedDeck(49, 2.6, 44, plazaStoneMat, seawallMat);
    plazaDeck.position.set(0, -1.3, 5.5);
    group.add(plazaDeck);

    // Bordures de quai au nord (de part et d'autre du pont Daeho)
    for (const side of [-1, 1]) {
      const parapet = new THREE.Mesh(new THREE.BoxGeometry(19, 0.78, 0.55), quayWallMat);
      parapet.position.set(side * 15, 0.39, -16.15);
      parapet.castShadow = true;
      parapet.receiveShadow = true;
      group.add(parapet);
      obstacles.push({
        type: 'box',
        minX: side === -1 ? -24.5 : 5.5,
        maxX: side === -1 ? -5.5 : 24.5,
        minZ: -16.5,
        maxZ: -15.8,
      });
    }

    const southParapet = new THREE.Mesh(new THREE.BoxGeometry(49, 0.85, 0.6), quayWallMat);
    southParapet.position.set(0, 0.42, 27.2);
    southParapet.castShadow = true;
    southParapet.receiveShadow = true;
    group.add(southParapet);
    obstacles.push({ type: 'box', minX: -24.5, maxX: 24.5, minZ: 26.8, maxZ: 27.6 });

    // Fontaine monumentale : Or brossé (metalness 0.9, roughness 0.2) + Cristal lumineux sculpté
    const fountainGroup = new THREE.Group();
    fountainGroup.position.set(0, 0, 2);

    const marbleMat = new THREE.MeshPhysicalMaterial({
      color: '#34384c',
      roughness: 0.28,
      metalness: 0.05,
      clearcoat: 0.45,
      clearcoatRoughness: 0.25,
    });

    // Or brossé PBR : metalness 0.9, roughness 0.2 + stries brossées reflétant notre IBL
    const brushedGoldMat = new THREE.MeshStandardMaterial({
      color: '#f5cb74',
      metalness: 0.9,
      roughness: 0.2,
      bumpMap: textures.brushedMetalBump,
      bumpScale: 0.015,
      roughnessMap: textures.brushedMetalRoughness,
    });

    // Cristal lumineux émissif + facettes translucides
    const crystalCoreMat = new THREE.MeshPhysicalMaterial({
      color: '#e8fcff',
      emissive: new THREE.Color('#6ee2ff'),
      emissiveIntensity: 2.1,
      roughness: 0.08,
      metalness: 0.05,
      clearcoat: 1.0,
      clearcoatRoughness: 0.06,
      flatShading: true,
    });

    const fountainRim = new THREE.Mesh(
      new THREE.CylinderGeometry(4.4, 4.75, 0.56, 48),
      marbleMat
    );
    fountainRim.position.y = 0.28;
    fountainRim.castShadow = true;
    fountainRim.receiveShadow = true;

    const rimGoldTrim = new THREE.Mesh(
      new THREE.TorusGeometry(4.48, 0.075, 12, 64),
      brushedGoldMat
    );
    rimGoldTrim.rotation.x = Math.PI / 2;
    rimGoldTrim.position.y = 0.56;

    const fountainWater = new THREE.Mesh(
      new THREE.CircleGeometry(4.1, 40),
      new THREE.MeshPhysicalMaterial({
        color: '#113a58',
        emissive: '#1d698f',
        emissiveIntensity: 0.35,
        roughness: 0.06,
        metalness: 0.12,
        clearcoat: 1.0,
        clearcoatRoughness: 0.04,
      })
    );
    fountainWater.rotation.x = -Math.PI / 2;
    fountainWater.position.y = 0.54;

    const rippleRing1 = new THREE.Mesh(
      new THREE.RingGeometry(1.4, 1.52, 48),
      new THREE.MeshBasicMaterial({
        color: '#a8eeff',
        transparent: true,
        opacity: 0.42,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    rippleRing1.rotation.x = -Math.PI / 2;
    rippleRing1.position.y = 0.555;

    const rippleRing2 = new THREE.Mesh(
      new THREE.RingGeometry(2.6, 2.7, 48),
      new THREE.MeshBasicMaterial({
        color: '#a8eeff',
        transparent: true,
        opacity: 0.3,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    rippleRing2.rotation.x = -Math.PI / 2;
    rippleRing2.position.y = 0.555;

    const centerPedestal = new THREE.Mesh(
      new THREE.CylinderGeometry(0.55, 0.95, 1.45, 16),
      marbleMat
    );
    centerPedestal.position.y = 0.9;
    centerPedestal.castShadow = true;

    const pedestalCollar = new THREE.Mesh(
      new THREE.TorusGeometry(0.62, 0.06, 12, 32),
      brushedGoldMat
    );
    pedestalCollar.rotation.x = Math.PI / 2;
    pedestalCollar.position.y = 1.58;

    // Double gyroscope en or brossé autour du cristal
    const outerGoldRing = new THREE.Mesh(
      new THREE.TorusGeometry(1.52, 0.065, 16, 64),
      brushedGoldMat
    );
    outerGoldRing.position.y = 2.65;
    outerGoldRing.castShadow = true;

    const innerGoldRing = new THREE.Mesh(
      new THREE.TorusGeometry(1.16, 0.042, 14, 56),
      brushedGoldMat
    );
    innerGoldRing.position.y = 2.65;

    // Grappe de cristal sculptée (aiguille principale bipyramidale + 4 éclats latéraux)
    const crystalCluster = new THREE.Group();
    crystalCluster.position.y = 2.65;

    const mainShardTop = new THREE.Mesh(
      new THREE.ConeGeometry(0.36, 0.85, 6),
      crystalCoreMat
    );
    mainShardTop.position.y = 0.425;
    const mainShardBottom = new THREE.Mesh(
      new THREE.ConeGeometry(0.36, 0.72, 6),
      crystalCoreMat
    );
    mainShardBottom.rotation.x = Math.PI;
    mainShardBottom.position.y = -0.36;
    crystalCluster.add(mainShardTop, mainShardBottom);

    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
      const sideShard = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.24, 0),
        crystalCoreMat
      );
      sideShard.scale.set(0.65, 1.65, 0.65);
      sideShard.position.set(Math.cos(a) * 0.42, -0.05, Math.sin(a) * 0.42);
      sideShard.rotation.z = -Math.cos(a) * 0.35;
      sideShard.rotation.x = Math.sin(a) * 0.35;
      crystalCluster.add(sideShard);
    }

    const fountainLight = new THREE.PointLight('#8ee6ff', 4.5, 22, 1.4);
    fountainLight.position.y = 2.75;

    const warmBounceLight = new THREE.PointLight('#ffd699', 2.4, 16, 1.5);
    warmBounceLight.position.y = 1.85;

    fountainGroup.add(
      fountainRim,
      rimGoldTrim,
      fountainWater,
      rippleRing1,
      rippleRing2,
      centerPedestal,
      pedestalCollar,
      outerGoldRing,
      innerGoldRing,
      crystalCluster,
      fountainLight,
      warmBounceLight
    );
    group.add(fountainGroup);
    obstacles.push({ type: 'cylinder', x: 0, z: 2, radius: 4.55 });

    // Anneau incrusté en or brossé autour de la place centrale
    const plazaGoldRing = new THREE.Mesh(
      new THREE.RingGeometry(8.45, 8.75, 72),
      brushedGoldMat
    );
    plazaGoldRing.rotation.x = -Math.PI / 2;
    plazaGoldRing.position.set(0, 0.02, 2);
    plazaGoldRing.receiveShadow = true;
    group.add(plazaGoldRing);

    // Commerces coréens au sud
    const dalbitCafe = createKoreanStorefront(textures, {
      mainText: '달빛 카페',
      subText: 'DALBIT CAFE',
      accentColor: '#f7b5c8',
      wallColor: '#363042',
      awningColor: '#7a2b46',
      width: 10.2,
      depth: 6.2,
      height: 5.8,
      includePatio: true,
    });
    dalbitCafe.position.set(-13.5, 0, 22.8);
    dalbitCafe.rotation.y = Math.PI;
    group.add(dalbitCafe);
    obstacles.push({ type: 'box', minX: -19, maxX: -8, minZ: 18.4, maxZ: 26.5 });

    const seoulPocha = createKoreanStorefront(textures, {
      mainText: '서울 포차',
      subText: 'SEOUL POCHA',
      accentColor: '#ffbe66',
      wallColor: '#382f34',
      awningColor: '#9e3824',
      width: 10.2,
      depth: 6.2,
      height: 5.6,
      includePatio: true,
    });
    seoulPocha.position.set(13.5, 0, 22.8);
    seoulPocha.rotation.y = Math.PI;
    group.add(seoulPocha);
    obstacles.push({ type: 'box', minX: 8, maxX: 19, minZ: 18.4, maxZ: 26.5 });

    const wayfinder = createWayfinderPost(textures, [
      { title: '← MY DEMON', subtitle: 'Avenue Gangnam • Ouest', accent: '#ff3b5c', angleY: Math.PI },
      { title: '↑ ALCHEMY OF SOULS', subtitle: 'Pont de Daeho • Nord', accent: '#2ee3c2', angleY: Math.PI / 2 },
      { title: '→ GOBLIN', subtitle: 'Ruelle d’Automne • Est', accent: '#f5a142', angleY: 0 },
    ]);
    wayfinder.position.set(-7.2, 0, 8.2);
    group.add(wayfinder);
    obstacles.push({ type: 'cylinder', x: -7.2, z: 8.2, radius: 0.45 });

    // Cerisiers en fleurs organiques (écorce PBR + branches courbes + fleurs peintes)
    const cherryPositions: Array<[number, number, number]> = [
      [-17.5, -10.5, 1.15],
      [-11.4, -12.5, 1.05],
      [11.4, -12.5, 1.08],
      [17.5, -10.5, 1.15],
      [-18.8, 13.5, 1.08],
      [18.8, 13.5, 1.12],
    ];
    cherryPositions.forEach(([tx, tz, sc], idx) => {
      const tree = createStylizedTree(textures, 'cherry', sc, idx + 11);
      tree.position.set(tx, 0, tz);
      group.add(tree);
      obstacles.push({ type: 'cylinder', x: tx, z: tz, radius: 0.55 });
    });

    const lampSpecs: Array<[number, number, number, boolean]> = [
      [-10.2, -9.8, 0.7, true],
      [10.2, -9.8, 2.4, true],
      [-10.2, 12.2, -0.7, false],
      [10.2, 12.2, -2.4, false],
      [-21.5, -6.5, 0, true],
      [21.5, -6.5, Math.PI, true],
    ];
    for (const [lx, lz, rotY, withLight] of lampSpecs) {
      const lamp = createStreetLamp(textures, {
        color: '#ffd6a6',
        height: 5.5,
        withLight,
        lightIntensity: 3.4,
        style: 'modern',
      });
      lamp.position.set(lx, 0, lz);
      lamp.rotation.y = rotY;
      group.add(lamp);
      obstacles.push({ type: 'cylinder', x: lx, z: lz, radius: 0.32 });
    }

    const benchSpecs: Array<[number, number, number]> = [
      [-12.8, 2.2, Math.PI / 2],
      [12.8, 2.2, -Math.PI / 2],
      [-6.5, -13.6, 0],
      [6.5, -13.6, 0],
    ];
    for (const [bx, bz, rotY] of benchSpecs) {
      const bench = createBench(textures);
      bench.position.set(bx, 0, bz);
      bench.rotation.y = rotY;
      group.add(bench);
      obstacles.push({ type: 'cylinder', x: bx, z: bz, radius: 0.95 });
    }

    // Pétales de cerisier translucides flottant dans la brise
    const petals = createZoneParticles({
      count: 180,
      centerX: 0,
      centerZ: 3,
      spreadX: 26,
      spreadZ: 23,
      minY: 0.3,
      maxY: 11.5,
      color: '#ffd4e6',
      size: 0.34,
      velocityY: -0.46,
      driftStrength: 0.92,
      spriteMap: textures.petalSprite,
      additive: false,
    });
    group.add(petals.points);

    return {
      group,
      walkableZones,
      obstacles,
      update: (dt, elapsed) => {
        outerGoldRing.rotation.y = elapsed * 0.55;
        outerGoldRing.rotation.x = Math.sin(elapsed * 0.65) * 0.38;
        innerGoldRing.rotation.y = -elapsed * 0.85;
        innerGoldRing.rotation.z = elapsed * 0.42;

        crystalCluster.rotation.y = -elapsed * 0.75;
        crystalCluster.position.y = 2.65 + Math.sin(elapsed * 2.0) * 0.14;
        fountainLight.intensity = 4.2 + Math.sin(elapsed * 2.4) * 0.6;

        const r1 = (elapsed * 0.34) % 1;
        rippleRing1.scale.setScalar(0.95 + r1 * 0.7);
        (rippleRing1.material as THREE.MeshBasicMaterial).opacity = 0.42 * (1 - r1);

        const r2 = (elapsed * 0.34 + 0.5) % 1;
        rippleRing2.scale.setScalar(0.75 + r2 * 0.7);
        (rippleRing2.material as THREE.MeshBasicMaterial).opacity = 0.36 * (1 - r2);

        petals.update(dt, elapsed);
      },
    };
  },
};
