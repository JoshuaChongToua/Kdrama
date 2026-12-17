import * as THREE from 'three';
import {
  ProceduralTexturePack,
  createNeonSignTexture,
  createWayfinderTexture,
} from './Textures';

/**
 * Crée une plateforme/quai pavé avec des matériaux séparés pour la surface supérieure
 * et les murs verticaux de quai (évite tout étirement de texture sur les tranches).
 */
export function createPavedDeck(
  width: number,
  height: number,
  depth: number,
  topMat: THREE.Material,
  sideMat: THREE.Material
): THREE.Mesh {
  const materials = [sideMat, sideMat, topMat, sideMat, sideMat, sideMat];
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(width, height, depth), materials);
  mesh.receiveShadow = true;
  return mesh;
}

export interface SkyscraperOptions {
  width: number;
  depth: number;
  height: number;
  variant: 'warm' | 'crimson';
  accentColor: string;
  neonSign?: {
    mainText: string;
    subText?: string;
    borderColor: string;
    textColor: string;
    projectToward: 'south' | 'north';
    heightOffset?: number;
  };
}

export function createSkyscraper(
  textures: ProceduralTexturePack,
  opts: SkyscraperOptions
): THREE.Group {
  const group = new THREE.Group();
  const { width, depth, height, variant, accentColor } = opts;

  const colorTex =
    variant === 'crimson'
      ? textures.skyscraperCrimsonColor.clone()
      : textures.skyscraperWarmColor.clone();
  const emissiveTex =
    variant === 'crimson'
      ? textures.skyscraperCrimsonEmissive.clone()
      : textures.skyscraperWarmEmissive.clone();

  const repeatX = Math.max(1, Math.round(width / 5.5));
  const repeatY = Math.max(2, Math.round(height / 7.5));
  colorTex.repeat.set(repeatX, repeatY);
  emissiveTex.repeat.set(repeatX, repeatY);
  colorTex.needsUpdate = true;
  emissiveTex.needsUpdate = true;

  const facadeMat = new THREE.MeshStandardMaterial({
    map: colorTex,
    emissive: new THREE.Color('#ffffff'),
    emissiveMap: emissiveTex,
    emissiveIntensity: 0.78,
    roughness: 0.24,
    metalness: 0.65,
  });

  const frameMat = new THREE.MeshStandardMaterial({
    color: '#1b2030',
    roughness: 0.42,
    metalness: 0.65,
  });

  const accentMat = new THREE.MeshStandardMaterial({
    color: accentColor,
    emissive: accentColor,
    emissiveIntensity: 1.7,
    roughness: 0.2,
  });

  const lobbyH = 3.8;
  // Fondation ancrée jusqu'au fond de l'eau (évite tout surplomb visible en bord de quai)
  const foundation = new THREE.Mesh(
    new THREE.BoxGeometry(width + 0.5, 2.8, depth + 0.5),
    frameMat
  );
  foundation.position.y = -1.4;
  group.add(foundation);

  const lobby = new THREE.Mesh(
    new THREE.BoxGeometry(width + 0.3, lobbyH, depth + 0.3),
    frameMat
  );
  lobby.position.y = lobbyH / 2;
  lobby.castShadow = true;
  lobby.receiveShadow = true;
  group.add(lobby);

  const lobbyGlassMat = new THREE.MeshStandardMaterial({
    map: textures.storefrontWindowColor,
    emissive: new THREE.Color(variant === 'crimson' ? '#ff9d8f' : '#ffd29e'),
    emissiveMap: textures.storefrontWindowEmissive,
    emissiveIntensity: 0.55,
    roughness: 0.18,
    metalness: 0.15,
  });
  const lobbyGlass = new THREE.Mesh(
    new THREE.BoxGeometry(width - 0.8, lobbyH - 0.9, depth + 0.38),
    lobbyGlassMat
  );
  lobbyGlass.position.y = lobbyH / 2 - 0.1;
  group.add(lobbyGlass);

  const towerH = height - lobbyH;
  const tower = new THREE.Mesh(
    new THREE.BoxGeometry(width, towerH, depth),
    facadeMat
  );
  tower.position.y = lobbyH + towerH / 2;
  tower.castShadow = true;
  tower.receiveShadow = true;
  group.add(tower);

  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const corner = new THREE.Mesh(
        new THREE.BoxGeometry(0.45, height, 0.45),
        frameMat
      );
      corner.position.set(sx * (width / 2), height / 2, sz * (depth / 2));
      group.add(corner);
    }
  }

  const crown = new THREE.Mesh(
    new THREE.BoxGeometry(width + 0.25, 0.3, depth + 0.25),
    accentMat
  );
  crown.position.y = height - 0.25;
  group.add(crown);

  const roofBox = new THREE.Mesh(
    new THREE.BoxGeometry(width * 0.55, 1.8, depth * 0.55),
    frameMat
  );
  roofBox.position.y = height + 0.9;
  group.add(roofBox);

  const spire = new THREE.Mesh(
    new THREE.CylinderGeometry(0.06, 0.12, 4.2, 8),
    frameMat
  );
  spire.position.y = height + 3.6;
  group.add(spire);

  const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 10), accentMat);
  beacon.position.y = height + 5.8;
  group.add(beacon);

  if (opts.neonSign) {
    const signTex = createNeonSignTexture({
      mainText: opts.neonSign.mainText,
      subText: opts.neonSign.subText,
      borderColor: opts.neonSign.borderColor,
      textColor: opts.neonSign.textColor,
      vertical: true,
    });
    const signMat = new THREE.MeshStandardMaterial({
      map: signTex,
      emissiveMap: signTex,
      emissive: new THREE.Color('#ffffff'),
      emissiveIntensity: 1.05,
      roughness: 0.25,
    });

    const dir = opts.neonSign.projectToward === 'south' ? 1 : -1;
    const zEdge = dir * (depth / 2);
    const yPos = opts.neonSign.heightOffset ?? Math.min(height * 0.42, 9.6);

    for (const dy of [-1.8, 1.8]) {
      const bracket = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 1.5), frameMat);
      bracket.position.set(width * 0.22, yPos + dy, zEdge + dir * 0.75);
      group.add(bracket);
    }

    const signBoard = new THREE.Mesh(new THREE.BoxGeometry(0.24, 5.4, 1.85), signMat);
    signBoard.position.set(width * 0.22, yPos, zEdge + dir * 1.6);
    group.add(signBoard);
  }

  return group;
}

export function createKoreanStorefront(
  textures: ProceduralTexturePack,
  options: {
    mainText: string;
    subText: string;
    accentColor: string;
    wallColor?: string;
    awningColor?: string;
    width?: number;
    depth?: number;
    height?: number;
    includePatio?: boolean;
  }
): THREE.Group {
  const group = new THREE.Group();
  const w = options.width ?? 9.5;
  const d = options.depth ?? 6.4;
  const h = options.height ?? 5.6;

  const wallMat = new THREE.MeshStandardMaterial({
    color: options.wallColor ?? '#342f3d',
    map: textures.stoneWallColor,
    bumpMap: textures.stoneWallBump,
    bumpScale: 0.05,
    roughness: 0.76,
    metalness: 0.0,
  });
  const woodMat = new THREE.MeshStandardMaterial({
    map: textures.woodPlank.map,
    bumpMap: textures.woodPlank.bumpMap,
    bumpScale: 0.05,
    roughnessMap: textures.woodPlank.roughnessMap,
    roughness: 0.72,
    metalness: 0.0,
  });
  const interiorWindowMat = new THREE.MeshStandardMaterial({
    map: textures.storefrontWindowColor,
    emissive: new THREE.Color('#ffcb85'),
    emissiveMap: textures.storefrontWindowEmissive,
    emissiveIntensity: 0.65,
    roughness: 0.16,
  });
  const upperWindowMat = new THREE.MeshStandardMaterial({
    map: textures.storefrontWindowColor,
    emissive: new THREE.Color('#f5be76'),
    emissiveMap: textures.storefrontWindowEmissive,
    emissiveIntensity: 0.48,
    roughness: 0.18,
  });
  const awningMat = new THREE.MeshStandardMaterial({
    color: options.awningColor ?? '#7d2838',
    roughness: 0.82,
    metalness: 0.0,
  });

  const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), wallMat);
  body.position.y = h / 2;
  body.castShadow = true;
  body.receiveShadow = true;
  group.add(body);

  const cornice = new THREE.Mesh(
    new THREE.BoxGeometry(w + 0.45, 0.36, d + 0.45),
    new THREE.MeshStandardMaterial({ color: '#1b1c26', roughness: 0.5 })
  );
  cornice.position.y = h + 0.16;
  group.add(cornice);

  const glassBay = new THREE.Mesh(
    new THREE.BoxGeometry(w * 0.78, 2.45, 0.14),
    interiorWindowMat
  );
  glassBay.position.set(0, 1.48, d / 2 + 0.04);
  group.add(glassBay);

  for (let i = -2; i <= 2; i++) {
    const mullion = new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.58, 0.24), woodMat);
    mullion.position.set(i * (w * 0.195), 1.48, d / 2 + 0.08);
    group.add(mullion);
  }

  for (const fx of [-w * 0.26, 0, w * 0.26]) {
    const winFrame = new THREE.Mesh(new THREE.BoxGeometry(1.56, 1.46, 0.12), woodMat);
    winFrame.position.set(fx, h - 1.32, d / 2 + 0.03);
    const upperWin = new THREE.Mesh(
      new THREE.BoxGeometry(1.36, 1.26, 0.15),
      upperWindowMat
    );
    upperWin.position.set(fx, h - 1.32, d / 2 + 0.05);
    group.add(winFrame, upperWin);
  }

  const awning = new THREE.Mesh(new THREE.BoxGeometry(w * 0.84, 0.14, 1.3), awningMat);
  awning.position.set(0, 2.95, d / 2 + 0.58);
  awning.rotation.x = 0.28;
  awning.castShadow = true;
  group.add(awning);

  const signTex = createNeonSignTexture({
    mainText: options.mainText,
    subText: options.subText,
    bgColor: '#17141f',
    borderColor: options.accentColor,
    textColor: '#ffefcf',
    vertical: false,
  });
  const signMat = new THREE.MeshStandardMaterial({
    map: signTex,
    emissiveMap: signTex,
    emissive: new THREE.Color('#ffffff'),
    emissiveIntensity: 0.78,
    roughness: 0.25,
  });
  const sign = new THREE.Mesh(new THREE.BoxGeometry(w * 0.66, 1.22, 0.22), signMat);
  sign.position.set(0, 3.74, d / 2 + 0.22);
  group.add(sign);

  if (options.includePatio ?? true) {
    const candleMat = new THREE.MeshStandardMaterial({
      color: '#ffefbd',
      emissive: '#ffb84d',
      emissiveIntensity: 2.0,
    });
    for (const tx of [-w * 0.24, w * 0.24]) {
      const tableTop = new THREE.Mesh(
        new THREE.CylinderGeometry(0.55, 0.55, 0.07, 16),
        woodMat
      );
      tableTop.position.set(tx, 0.78, d / 2 + 1.85);
      tableTop.castShadow = true;

      const leg = new THREE.Mesh(
        new THREE.CylinderGeometry(0.06, 0.12, 0.76, 8),
        new THREE.MeshStandardMaterial({ color: '#21222c', metalness: 0.8, roughness: 0.35 })
      );
      leg.position.set(tx, 0.38, d / 2 + 1.85);

      const candle = new THREE.Mesh(
        new THREE.CylinderGeometry(0.055, 0.055, 0.14, 8),
        candleMat
      );
      candle.position.set(tx, 0.88, d / 2 + 1.85);

      group.add(tableTop, leg, candle);
    }
  }

  return group;
}

function createKoreanGableRoof(
  width: number,
  depth: number,
  height: number,
  tileMat: THREE.Material,
  goldMat: THREE.Material
): THREE.Group {
  const roof = new THREE.Group();

  const shape = new THREE.Shape();
  const halfD = depth / 2;
  shape.moveTo(-halfD, 0);
  shape.quadraticCurveTo(-halfD * 0.55, height * 0.35, -0.25, height);
  shape.lineTo(0.25, height);
  shape.quadraticCurveTo(halfD * 0.55, height * 0.35, halfD, 0);
  shape.closePath();

  const extrudeGeo = new THREE.ExtrudeGeometry(shape, {
    depth: width,
    bevelEnabled: false,
    curveSegments: 8,
  });
  extrudeGeo.translate(0, 0, -width / 2);
  extrudeGeo.rotateY(Math.PI / 2);

  const roofMesh = new THREE.Mesh(extrudeGeo, tileMat);
  roofMesh.castShadow = true;
  roofMesh.receiveShadow = true;
  roof.add(roofMesh);

  const ridge = new THREE.Mesh(new THREE.BoxGeometry(width + 0.4, 0.28, 0.38), tileMat);
  ridge.position.y = height + 0.08;
  roof.add(ridge);

  for (const side of [-1, 1]) {
    const chimi = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.52, 6), goldMat);
    chimi.position.set(side * (width / 2 + 0.12), height + 0.35, 0);
    chimi.rotation.z = -side * 0.28;
    roof.add(chimi);
  }

  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const eave = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.16, 1.15), tileMat);
      eave.position.set(sx * (width / 2 + 0.35), 0.14, sz * (halfD - 0.12));
      eave.rotation.z = sx * 0.24;
      eave.rotation.x = -sz * 0.2;
      roof.add(eave);
    }
  }

  return roof;
}

export function createHanokPavilion(
  textures: ProceduralTexturePack,
  options: { width?: number; depth?: number; height?: number; scale?: number } = {}
): THREE.Group {
  const group = new THREE.Group();
  const w = options.width ?? 10.5;
  const d = options.depth ?? 7.2;
  const h = options.height ?? 3.6;

  const stoneMat = new THREE.MeshStandardMaterial({
    map: textures.stoneWallColor,
    bumpMap: textures.stoneWallBump,
    bumpScale: 0.06,
    roughness: 0.82,
    metalness: 0.0,
  });
  const woodMat = new THREE.MeshStandardMaterial({
    color: '#5c3a2c',
    map: textures.woodPlank.map,
    bumpMap: textures.woodPlank.bumpMap,
    bumpScale: 0.06,
    roughnessMap: textures.woodPlank.roughnessMap,
    roughness: 0.7,
    metalness: 0.0,
  });
  const facadeMat = new THREE.MeshStandardMaterial({
    map: textures.hanokFacadeColor,
    emissive: new THREE.Color('#ffca7a'),
    emissiveMap: textures.hanokFacadeEmissive,
    emissiveIntensity: 0.78,
    roughness: 0.65,
  });
  const tileMat = new THREE.MeshStandardMaterial({
    map: textures.hanokTileColor,
    bumpMap: textures.hanokTileBump,
    bumpScale: 0.12,
    roughness: 0.42,
    metalness: 0.2,
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: '#f2ca74',
    metalness: 0.9,
    roughness: 0.22,
    bumpMap: textures.brushedMetalBump,
    bumpScale: 0.01,
  });
  const lanternMat = new THREE.MeshStandardMaterial({
    color: '#ffe9b8',
    emissive: '#ffaf42',
    emissiveIntensity: 2.0,
    roughness: 0.25,
  });

  const base = new THREE.Mesh(new THREE.BoxGeometry(w + 1.4, 0.75, d + 1.4), stoneMat);
  base.position.y = 0.375;
  base.receiveShadow = true;
  base.castShadow = true;
  group.add(base);

  const porch = new THREE.Mesh(new THREE.BoxGeometry(w + 0.8, 0.18, d + 1.0), woodMat);
  porch.position.y = 0.82;
  porch.receiveShadow = true;
  group.add(porch);

  const walls = new THREE.Mesh(new THREE.BoxGeometry(w - 0.6, h, d - 0.8), facadeMat);
  walls.position.y = 0.9 + h / 2;
  walls.castShadow = true;
  walls.receiveShadow = true;
  group.add(walls);

  const colPositions: Array<[number, number]> = [
    [-w / 2, -d / 2],
    [0, -d / 2],
    [w / 2, -d / 2],
    [-w / 2, d / 2],
    [0, d / 2],
    [w / 2, d / 2],
  ];
  for (const [cx, cz] of colPositions) {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.18, h, 10), woodMat);
    col.position.set(cx, 0.9 + h / 2, cz);
    col.castShadow = true;
    group.add(col);
  }

  const roof = createKoreanGableRoof(w + 1.6, d + 2.2, 2.4, tileMat, goldMat);
  roof.position.y = 0.9 + h - 0.05;
  group.add(roof);

  for (const sx of [-1, 1]) {
    const lantern = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18, 0.15, 0.42, 8),
      lanternMat
    );
    lantern.position.set(sx * (w * 0.42), 0.9 + h - 0.55, d * 0.5 + 0.2);
    group.add(lantern);
  }

  if (options.scale) {
    group.scale.setScalar(options.scale);
  }
  return group;
}

export function createDaehoGrandGate(textures: ProceduralTexturePack): THREE.Group {
  const group = new THREE.Group();

  const stoneMat = new THREE.MeshStandardMaterial({
    map: textures.stoneWallColor,
    bumpMap: textures.stoneWallBump,
    bumpScale: 0.08,
    roughness: 0.78,
    metalness: 0.0,
  });
  const redPillarMat = new THREE.MeshStandardMaterial({
    color: '#752024',
    roughness: 0.42,
    metalness: 0.08,
  });
  const tileMat = new THREE.MeshStandardMaterial({
    map: textures.hanokTileColor,
    bumpMap: textures.hanokTileBump,
    bumpScale: 0.14,
    roughness: 0.42,
    metalness: 0.2,
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: '#f2ca74',
    metalness: 0.9,
    roughness: 0.22,
    bumpMap: textures.brushedMetalBump,
    bumpScale: 0.01,
  });
  const lanternMat = new THREE.MeshStandardMaterial({
    color: '#ffedc2',
    emissive: '#ffae3d',
    emissiveIntensity: 2.1,
  });

  for (const side of [-1, 1]) {
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(2.8, 2.2, 3.2), stoneMat);
    plinth.position.set(side * 5.2, 1.1, 0);
    plinth.castShadow = true;
    plinth.receiveShadow = true;
    group.add(plinth);

    for (const cz of [-0.9, 0.9]) {
      const col = new THREE.Mesh(
        new THREE.CylinderGeometry(0.28, 0.34, 5.4, 12),
        redPillarMat
      );
      col.position.set(side * 4.8, 4.8, cz);
      col.castShadow = true;
      group.add(col);
    }

    const lantern = new THREE.Mesh(new THREE.SphereGeometry(0.3, 12, 12), lanternMat);
    lantern.scale.set(0.85, 1.3, 0.85);
    lantern.position.set(side * 3.1, 5.2, 0);
    group.add(lantern);
  }

  const mainBeam = new THREE.Mesh(new THREE.BoxGeometry(12.2, 0.65, 2.6), redPillarMat);
  mainBeam.position.set(0, 6.8, 0);
  mainBeam.castShadow = true;
  group.add(mainBeam);

  const goldFrieze = new THREE.Mesh(new THREE.BoxGeometry(11.8, 0.16, 2.75), goldMat);
  goldFrieze.position.set(0, 6.45, 0);
  group.add(goldFrieze);

  const lowerRoof = createKoreanGableRoof(14.2, 4.8, 1.7, tileMat, goldMat);
  lowerRoof.position.y = 7.1;
  group.add(lowerRoof);

  const upperHall = new THREE.Mesh(new THREE.BoxGeometry(9.0, 2.0, 2.6), redPillarMat);
  upperHall.position.set(0, 9.2, 0);
  group.add(upperHall);

  const upperTrim = new THREE.Mesh(new THREE.BoxGeometry(9.2, 0.15, 2.72), goldMat);
  upperTrim.position.set(0, 10.1, 0);
  group.add(upperTrim);

  const upperRoof = createKoreanGableRoof(10.8, 4.2, 2.1, tileMat, goldMat);
  upperRoof.position.y = 10.15;
  group.add(upperRoof);

  const plaqueTex = createNeonSignTexture({
    mainText: '대호성',
    subText: 'DAEHO',
    bgColor: '#1f1210',
    borderColor: '#f0c874',
    textColor: '#ffefc2',
  });
  const plaque = new THREE.Mesh(
    new THREE.BoxGeometry(3.2, 1.32, 0.18),
    new THREE.MeshStandardMaterial({
      map: plaqueTex,
      emissiveMap: plaqueTex,
      emissive: new THREE.Color('#ffdca0'),
      emissiveIntensity: 0.78,
      roughness: 0.3,
    })
  );
  plaque.position.set(0, 7.05, 1.42);
  group.add(plaque);

  const gateLight = new THREE.PointLight('#ffbe66', 4.4, 24, 1.4);
  gateLight.position.set(0, 5.2, 0.6);
  group.add(gateLight);

  return group;
}

export type TreeSpecies = 'cherry' | 'maple' | 'willow' | 'pine';

/**
 * Arbres organiques et naturels :
 * - Tronc sculpté courbe avec empattement de racines et branches maîtresses courbes (TubeGeometry)
 *   texturés avec notre écorce PBR détaillée (map + bumpMap + roughnessMap)
 * - Couronne de feuillage botanique organique : cœur volumique doux + 28 cartes alpha-cutout
 *   peintes de fleurs de cerisier / feuilles d'érable / frondes de saule / aiguilles de pin
 *   (zéro amas cubiques ou sphères plastiques).
 */
export function createStylizedTree(
  textures: ProceduralTexturePack,
  species: TreeSpecies,
  scale = 1,
  seed = 1
): THREE.Group {
  const group = new THREE.Group();

  let s = (seed * 16807) % 2147483647;
  const rand = () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };

  // Matériau d'écorce PBR réaliste (map + bump + roughness)
  const barkTint =
    species === 'cherry'
      ? '#c8aba8'
      : species === 'maple'
        ? '#b89f8d'
        : '#9c8c80';
  const barkMat = new THREE.MeshStandardMaterial({
    color: barkTint,
    map: textures.cherryBark.map,
    bumpMap: textures.cherryBark.bumpMap,
    bumpScale: 0.12,
    roughnessMap: textures.cherryBark.roughnessMap,
    roughness: 0.9,
    metalness: 0.0,
  });

  // Tronc principal organique courbe avec racines évasées
  const trunkH = species === 'pine' ? 4.4 : 3.3;
  const leanX = (rand() - 0.5) * 0.45;
  const leanZ = (rand() - 0.5) * 0.45;

  const rootFlare = new THREE.Mesh(
    new THREE.CylinderGeometry(0.24, 0.48, 0.85, 10),
    barkMat
  );
  rootFlare.position.y = 0.4;
  rootFlare.castShadow = true;
  rootFlare.receiveShadow = true;
  group.add(rootFlare);

  const trunkCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.1, 0),
    new THREE.Vector3(leanX * 0.4, trunkH * 0.38, leanZ * 0.4),
    new THREE.Vector3(leanX * 0.9, trunkH * 0.72, leanZ * 0.8),
    new THREE.Vector3(leanX, trunkH, leanZ),
  ]);
  const trunkGeo = createTaperedTubeGeometry(trunkCurve, 12, 0.29, 0.15, 8);
  const trunkMesh = new THREE.Mesh(trunkGeo, barkMat);
  trunkMesh.castShadow = true;
  trunkMesh.receiveShadow = true;
  group.add(trunkMesh);

  // Texture de feuillage botanique & teintes d'intérieur de canopée
  const foliageConfig: Record<
    TreeSpecies,
    { map: THREE.Texture; coreColor: string; cardTint: string; emissive: string; emInt: number }
  > = {
    cherry: {
      map: textures.cherryFoliage,
      coreColor: '#d988ad',
      cardTint: '#ffeef5',
      emissive: '#f59fc4',
      emInt: 0.18,
    },
    maple: {
      map: textures.mapleFoliage,
      coreColor: '#b83c1c',
      cardTint: '#ffeed9',
      emissive: '#e05c22',
      emInt: 0.18,
    },
    willow: {
      map: textures.willowFoliage,
      coreColor: '#1f5954',
      cardTint: '#d8faf2',
      emissive: '#22877a',
      emInt: 0.14,
    },
    pine: {
      map: textures.pineFoliage,
      coreColor: '#163830',
      cardTint: '#d6f2e8',
      emissive: '#112e28',
      emInt: 0.08,
    },
  };

  const fc = foliageConfig[species];

  // Matériau des grappes botaniques alpha-cutout (per threejs-materials-lighting : alphaTest + DoubleSide)
  const cardMat = new THREE.MeshStandardMaterial({
    color: fc.cardTint,
    map: fc.map,
    alphaTest: 0.28,
    transparent: false,
    side: THREE.DoubleSide,
    roughness: 0.82,
    metalness: 0.0,
    emissive: new THREE.Color(fc.emissive),
    emissiveIntensity: fc.emInt,
  });

  const cardGeo = new THREE.PlaneGeometry(2.05, 2.05);

  const branchCount = 5;
  for (let b = 0; b < branchCount; b++) {
    const angle = (b / branchCount) * Math.PI * 2 + rand() * 0.5;
    const reach = 1.45 + rand() * 0.85;
    const midX = leanX + Math.cos(angle) * reach * 0.55;
    const midZ = leanZ + Math.sin(angle) * reach * 0.55;
    const tipX = leanX + Math.cos(angle) * reach;
    const tipZ = leanZ + Math.sin(angle) * reach;
    const tipY = trunkH + 0.55 + rand() * 0.95;

    // Branche courbe naturelle
    const branchCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(leanX * 0.85, trunkH - 0.35, leanZ * 0.85),
      new THREE.Vector3(midX, trunkH + 0.28 + rand() * 0.25, midZ),
      new THREE.Vector3(tipX, tipY, tipZ),
    ]);
    const branchMesh = new THREE.Mesh(
      createTaperedTubeGeometry(branchCurve, 8, 0.13, 0.045, 6),
      barkMat
    );
    branchMesh.castShadow = true;
    group.add(branchMesh);

    // 7 cartes botaniques croisées en volume autour de chaque branche (100% organique, zéro sphère plastique)
    for (let k = 0; k < 7; k++) {
      const ca = (k / 7) * Math.PI * 2 + rand() * 0.5;
      const dist = k < 2 ? 0.14 : 0.32 + rand() * 0.82;
      const card = new THREE.Mesh(cardGeo, cardMat);
      const cScale = k < 2 ? 1.05 + rand() * 0.35 : 0.78 + rand() * 0.54;
      if (species === 'willow') {
        card.scale.set(cScale * 0.88, cScale * 1.48, 1);
        card.position.set(
          tipX + Math.cos(ca) * dist,
          tipY - 0.18 - k * 0.18,
          tipZ + Math.sin(ca) * dist
        );
      } else if (species === 'pine') {
        card.scale.set(cScale * 1.28, cScale * 0.78, 1);
        card.position.set(
          tipX + Math.cos(ca) * dist,
          tipY + (rand() - 0.35) * 0.65,
          tipZ + Math.sin(ca) * dist
        );
      } else {
        card.scale.setScalar(cScale);
        card.position.set(
          tipX + Math.cos(ca) * dist,
          tipY + (rand() - 0.35) * 0.78,
          tipZ + Math.sin(ca) * dist
        );
      }
      card.rotation.set(
        (rand() - 0.5) * 0.95,
        ca + (rand() - 0.5) * 0.6,
        (rand() - 0.5) * 0.6
      );
      card.castShadow = true;
      group.add(card);
    }
  }

  // Couronne sommitale vaporeuse (9 cartes botaniques croisées en dôme naturel)
  for (let t = 0; t < 9; t++) {
    const ta = (t / 9) * Math.PI * 2;
    const rad = t < 3 ? 0.18 : 0.62;
    const card = new THREE.Mesh(cardGeo, cardMat);
    const cScale = 0.95 + rand() * 0.45;
    card.scale.setScalar(cScale);
    card.position.set(
      leanX + Math.cos(ta) * rad,
      trunkH + 1.32 + (rand() - 0.35) * 0.65,
      leanZ + Math.sin(ta) * rad
    );
    card.rotation.set((rand() - 0.5) * 0.9, ta + 0.5, (rand() - 0.5) * 0.5);
    card.castShadow = true;
    group.add(card);
  }

  group.scale.setScalar(scale);
  return group;
}

/**
 * Construit un tube courbe effilé (diamètre plus large à la base qu'au sommet) pour troncs et branches.
 */
function createTaperedTubeGeometry(
  curve: THREE.CatmullRomCurve3,
  tubularSegments: number,
  radiusStart: number,
  radiusEnd: number,
  radialSegments: number
): THREE.BufferGeometry {
  const geo = new THREE.TubeGeometry(curve, tubularSegments, 1, radialSegments, false);
  const pos = geo.getAttribute('position') as THREE.BufferAttribute;
  const center = new THREE.Vector3();
  const v = new THREE.Vector3();

  for (let i = 0; i <= tubularSegments; i++) {
    const t = i / tubularSegments;
    const radius = THREE.MathUtils.lerp(radiusStart, radiusEnd, t);
    curve.getPointAt(t, center);

    for (let j = 0; j <= radialSegments; j++) {
      const idx = i * (radialSegments + 1) + j;
      v.fromBufferAttribute(pos, idx);
      v.sub(center).multiplyScalar(radius).add(center);
      pos.setXYZ(idx, v.x, v.y, v.z);
    }
  }

  geo.computeVertexNormals();
  return geo;
}

export function createStreetLamp(
  textures: ProceduralTexturePack,
  options: {
    color?: string;
    height?: number;
    withLight?: boolean;
    lightIntensity?: number;
    style?: 'modern' | 'vintage';
  }
): THREE.Group {
  const {
    color = '#ffd599',
    height = 5.4,
    withLight = false,
    lightIntensity = 3.2,
    style = 'modern',
  } = options;

  const group = new THREE.Group();
  const metalMat = new THREE.MeshStandardMaterial({
    color: '#1e2230',
    roughness: 0.34,
    metalness: 0.82,
  });
  const bulbMat = new THREE.MeshStandardMaterial({
    color: '#ffffff',
    emissive: new THREE.Color(color),
    emissiveIntensity: 2.5,
  });

  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.26, 0.65, 10), metalMat);
  base.position.y = 0.325;
  group.add(base);

  const pole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.07, 0.11, height, 10),
    metalMat
  );
  pole.position.y = height / 2;
  pole.castShadow = true;
  group.add(pole);

  const bulbPos = new THREE.Vector3(0, height + 0.15, 0);
  if (style === 'modern') {
    const arm = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.08, 0.1), metalMat);
    arm.position.set(0.52, height - 0.1, 0);
    group.add(arm);

    const head = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.1, 0.28), metalMat);
    head.position.set(0.95, height - 0.12, 0);
    group.add(head);

    const bulb = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.08, 0.22), bulbMat);
    bulb.position.set(0.95, height - 0.18, 0);
    group.add(bulb);
    bulbPos.set(0.95, height - 0.22, 0);
  } else {
    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.38, 0.3, 6), metalMat);
    cap.position.y = height + 0.45;
    const globe = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.16, 0.42, 6), bulbMat);
    globe.position.y = height + 0.14;
    group.add(cap, globe);
    bulbPos.set(0, height + 0.12, 0);
  }

  const haloSprite = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: textures.softGlowSprite,
      color,
      transparent: true,
      opacity: 0.5,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  haloSprite.position.copy(bulbPos);
  haloSprite.scale.set(2.4, 2.4, 1);
  group.add(haloSprite);

  if (withLight) {
    const pt = new THREE.PointLight(color, lightIntensity, 22, 1.45);
    pt.position.copy(bulbPos).add(new THREE.Vector3(0, -0.35, 0));
    group.add(pt);
  }

  return group;
}

export function createParkedSedan(bodyColor = '#343c52'): THREE.Group {
  const group = new THREE.Group();

  // Vernis automobile réaliste (MeshPhysicalMaterial clearcoat + IBL)
  const paintMat = new THREE.MeshPhysicalMaterial({
    color: bodyColor,
    roughness: 0.26,
    metalness: 0.65,
    clearcoat: 0.9,
    clearcoatRoughness: 0.12,
  });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: '#1b283d',
    roughness: 0.08,
    metalness: 0.2,
    clearcoat: 1.0,
  });
  const chromeMat = new THREE.MeshStandardMaterial({
    color: '#dce3f0',
    roughness: 0.15,
    metalness: 0.95,
  });
  const wheelMat = new THREE.MeshStandardMaterial({ color: '#14161c', roughness: 0.85 });
  const headlightMat = new THREE.MeshStandardMaterial({
    color: '#fff9e6',
    emissive: '#ffe7b3',
    emissiveIntensity: 2.3,
  });
  const taillightMat = new THREE.MeshStandardMaterial({
    color: '#ff2b46',
    emissive: '#ff1f3d',
    emissiveIntensity: 2.3,
  });

  const chassis = new THREE.Mesh(new THREE.BoxGeometry(1.92, 0.66, 4.4), paintMat);
  chassis.position.y = 0.62;
  chassis.castShadow = true;
  chassis.receiveShadow = true;
  group.add(chassis);

  const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.64, 0.56, 2.25), glassMat);
  cabin.position.set(0, 1.18, -0.12);
  cabin.castShadow = true;
  group.add(cabin);

  const roof = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.08, 1.85), paintMat);
  roof.position.set(0, 1.48, -0.14);
  const trim = new THREE.Mesh(new THREE.BoxGeometry(1.96, 0.06, 4.2), chromeMat);
  trim.position.set(0, 0.94, 0);
  group.add(roof, trim);

  const wheelGeo = new THREE.CylinderGeometry(0.34, 0.34, 0.26, 14);
  wheelGeo.rotateZ(Math.PI / 2);
  const rimGeo = new THREE.CylinderGeometry(0.2, 0.2, 0.28, 10);
  rimGeo.rotateZ(Math.PI / 2);
  for (const wx of [-0.95, 0.95]) {
    for (const wz of [-1.32, 1.32]) {
      const wheel = new THREE.Mesh(wheelGeo, wheelMat);
      wheel.position.set(wx, 0.34, wz);
      const rim = new THREE.Mesh(rimGeo, chromeMat);
      rim.position.set(wx, 0.34, wz);
      group.add(wheel, rim);
    }
  }

  for (const lx of [-0.62, 0.62]) {
    const frontLight = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.14, 0.08), headlightMat);
    frontLight.position.set(lx, 0.68, 2.22);
    const rearLight = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.12, 0.08), taillightMat);
    rearLight.position.set(lx, 0.7, -2.22);
    group.add(frontLight, rearLight);
  }

  return group;
}

export function createDoldamWall(
  textures: ProceduralTexturePack,
  length: number,
  height = 1.65
): THREE.Group {
  const group = new THREE.Group();

  const wallMat = new THREE.MeshStandardMaterial({
    map: textures.stoneWallColor,
    bumpMap: textures.stoneWallBump,
    bumpScale: 0.07,
    roughness: 0.85,
    metalness: 0.0,
  });
  const tileMat = new THREE.MeshStandardMaterial({
    map: textures.hanokTileColor,
    bumpMap: textures.hanokTileBump,
    bumpScale: 0.1,
    roughness: 0.45,
    metalness: 0.18,
  });

  const wall = new THREE.Mesh(new THREE.BoxGeometry(length, height, 0.62), wallMat);
  wall.position.y = height / 2;
  wall.castShadow = true;
  wall.receiveShadow = true;
  group.add(wall);

  const cap = new THREE.Mesh(new THREE.BoxGeometry(length + 0.16, 0.24, 0.92), tileMat);
  cap.position.y = height + 0.1;
  cap.castShadow = true;
  group.add(cap);

  return group;
}

export function createBench(textures: ProceduralTexturePack): THREE.Group {
  const group = new THREE.Group();
  const woodMat = new THREE.MeshStandardMaterial({
    map: textures.woodPlank.map,
    bumpMap: textures.woodPlank.bumpMap,
    bumpScale: 0.06,
    roughnessMap: textures.woodPlank.roughnessMap,
    roughness: 0.72,
    metalness: 0.0,
  });
  const ironMat = new THREE.MeshStandardMaterial({
    color: '#202330',
    roughness: 0.35,
    metalness: 0.82,
  });

  const seat = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.1, 0.56), woodMat);
  seat.position.y = 0.48;
  seat.castShadow = true;
  seat.receiveShadow = true;
  const backrest = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.45, 0.08), woodMat);
  backrest.position.set(0, 0.8, -0.26);
  backrest.rotation.x = -0.18;
  backrest.castShadow = true;
  group.add(seat, backrest);

  for (const sx of [-0.85, 0.85]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.48, 0.52), ironMat);
    leg.position.set(sx, 0.24, 0);
    leg.castShadow = true;
    group.add(leg);
  }

  return group;
}

export function createStoneLantern(withLight = false): THREE.Group {
  const g = new THREE.Group();
  const stoneMat = new THREE.MeshStandardMaterial({
    color: '#576070',
    roughness: 0.84,
    metalness: 0.0,
  });
  const glowMat = new THREE.MeshStandardMaterial({
    color: '#fff1c9',
    emissive: '#ffbb52',
    emissiveIntensity: 2.1,
  });

  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.5, 0.4, 6), stoneMat);
  base.position.y = 0.2;
  base.castShadow = true;
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 1.35, 6), stoneMat);
  shaft.position.y = 1.08;
  shaft.castShadow = true;
  const lanternBox = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.46, 6), glowMat);
  lanternBox.position.y = 1.98;
  const roof = new THREE.Mesh(new THREE.ConeGeometry(0.65, 0.4, 6), stoneMat);
  roof.position.y = 2.4;
  roof.castShadow = true;
  g.add(base, shaft, lanternBox, roof);

  if (withLight) {
    const pt = new THREE.PointLight('#ffbf62', 2.6, 13, 1.55);
    pt.position.y = 2.0;
    g.add(pt);
  }
  return g;
}

export function createWayfinderPost(
  textures: ProceduralTexturePack,
  signs: Array<{ title: string; subtitle: string; accent: string; angleY: number }>
): THREE.Group {
  const group = new THREE.Group();
  const poleMat = new THREE.MeshStandardMaterial({
    color: '#1b1f2e',
    roughness: 0.32,
    metalness: 0.85,
  });

  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.11, 3.6, 10), poleMat);
  pole.position.y = 1.8;
  pole.castShadow = true;
  group.add(pole);

  const finial = new THREE.Mesh(
    new THREE.SphereGeometry(0.14, 12, 12),
    new THREE.MeshStandardMaterial({
      color: '#f5cb74',
      metalness: 0.9,
      roughness: 0.2,
      bumpMap: textures.brushedMetalBump,
      bumpScale: 0.01,
    })
  );
  finial.position.y = 3.68;
  group.add(finial);

  signs.forEach((sign, idx) => {
    const tex = createWayfinderTexture(sign.title, sign.subtitle, sign.accent);
    const mat = new THREE.MeshStandardMaterial({
      map: tex,
      emissiveMap: tex,
      emissive: new THREE.Color('#ffffff'),
      emissiveIntensity: 0.58,
      roughness: 0.35,
    });
    const board = new THREE.Mesh(new THREE.BoxGeometry(2.05, 0.56, 0.08), mat);
    const holder = new THREE.Group();
    holder.position.y = 3.15 - idx * 0.64;
    holder.rotation.y = sign.angleY;
    board.position.x = 1.1;
    holder.add(board);
    group.add(holder);
  });

  return group;
}
