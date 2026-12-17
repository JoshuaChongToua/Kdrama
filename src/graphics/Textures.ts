import * as THREE from 'three';

function configureRepeat(
  texture: THREE.CanvasTexture,
  repeatX: number,
  repeatY: number,
  isColor = true
): THREE.CanvasTexture {
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(repeatX, repeatY);
  texture.anisotropy = 8;
  texture.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  texture.needsUpdate = true;
  return texture;
}

export interface PbrTextureTriple {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
}

/**
 * Pack complet de textures procédurales PBR (map sRGB + bumpMap + roughnessMap linéaires)
 * ainsi que la normal map sans couture de l'eau, les feuillages botaniques et les enseignes Hangul.
 */
export interface ProceduralTexturePack {
  // Pavés de pierre humides de la place centrale (gris/violet + reflets humides)
  plazaStone: PbrTextureTriple;
  // Planches de bois sombre (ponts, bancs, embarcadères)
  woodPlank: PbrTextureTriple;
  // Écorce détaillée des cerisiers & arbres
  cherryBark: PbrTextureTriple;
  // Roche sombre stratifiée pour les montagnes du fond
  mountainRock: PbrTextureTriple;
  // Asphalte nocturne humide (My Demon)
  asphalt: PbrTextureTriple;
  // Pavés d'automne (Goblin) et cour Daeho
  cobblestone: PbrTextureTriple;
  // Métal doré brossé (anneaux centraux)
  brushedMetalBump: THREE.CanvasTexture;
  brushedMetalRoughness: THREE.CanvasTexture;
  // Normal map sans couture pour Three.js Water
  waterNormals: THREE.CanvasTexture;
  // Architecture coréenne
  hanokTileColor: THREE.CanvasTexture;
  hanokTileBump: THREE.CanvasTexture;
  stoneWallColor: THREE.CanvasTexture;
  stoneWallBump: THREE.CanvasTexture;
  seawallColor: THREE.CanvasTexture;
  hanokFacadeColor: THREE.CanvasTexture;
  hanokFacadeEmissive: THREE.CanvasTexture;
  storefrontWindowColor: THREE.CanvasTexture;
  storefrontWindowEmissive: THREE.CanvasTexture;
  skyscraperWarmColor: THREE.CanvasTexture;
  skyscraperWarmEmissive: THREE.CanvasTexture;
  skyscraperCrimsonColor: THREE.CanvasTexture;
  skyscraperCrimsonEmissive: THREE.CanvasTexture;
  // Feuillages organiques peints (alpha cutout) & sprites particules
  cherryFoliage: THREE.CanvasTexture;
  mapleFoliage: THREE.CanvasTexture;
  willowFoliage: THREE.CanvasTexture;
  pineFoliage: THREE.CanvasTexture;
  softGlowSprite: THREE.CanvasTexture;
  petalSprite: THREE.CanvasTexture;
  dispose: () => void;
}

export function createProceduralTexturePack(): ProceduralTexturePack {
  const allTextures: THREE.CanvasTexture[] = [];
  const track = (tex: THREE.CanvasTexture) => {
    allTextures.push(tex);
    return tex;
  };
  const trackTriple = (
    raw: { color: THREE.CanvasTexture; bump: THREE.CanvasTexture; roughness: THREE.CanvasTexture },
    rx: number,
    ry: number
  ): PbrTextureTriple => ({
    map: track(configureRepeat(raw.color, rx, ry, true)),
    bumpMap: track(configureRepeat(raw.bump, rx, ry, false)),
    roughnessMap: track(configureRepeat(raw.roughness, rx, ry, false)),
  });

  // 1. Pavés pierre gris/violet humides (Place de Séoul)
  const plazaStone = trackTriple(buildPlazaStonePbr(), 11, 11);

  // 2. Planches de bois sombre (Pont Daeho, bancs, embarcadères)
  const woodPlank = trackTriple(buildWoodPlankPbr(), 3, 9);

  // 3. Écorce des cerisiers (lenticelles horizontales + sillons)
  const cherryBark = trackTriple(buildCherryBarkPbr(), 2, 4);

  // 4. Roche sombre stratifiée (Montagnes du fond)
  const mountainRock = trackTriple(buildMountainRockPbr(), 14, 3);

  // 5. Asphalte humide (My Demon)
  const asphalt = trackTriple(buildAsphaltPbr(), 7, 12);

  // 6. Pavés de ruelle (Goblin & Daeho)
  const cobblestone = trackTriple(buildCobblestonePbr(), 12, 10);

  // 7. Métal brossé pour l'anneau doré central
  const brushed = buildBrushedMetalMaps();
  const brushedMetalBump = track(configureRepeat(brushed.bump, 6, 2, false));
  const brushedMetalRoughness = track(configureRepeat(brushed.roughness, 6, 2, false));

  // 8. Normal map périodique sans couture pour Three.js Water
  const waterNormals = track(configureRepeat(buildSeamlessWaterNormals(512), 1, 1, false));

  // 9. Architecture coréenne existante
  const hanokTileColor = track(configureRepeat(buildHanokRoofTileCanvas(false), 4, 3, true));
  const hanokTileBump = track(configureRepeat(buildHanokRoofTileCanvas(true), 4, 3, false));
  const stoneWallColor = track(configureRepeat(buildStoneWallCanvas(false), 4, 2, true));
  const stoneWallBump = track(configureRepeat(buildStoneWallCanvas(true), 4, 2, false));
  const seawallColor = track(configureRepeat(buildStoneWallCanvas(false), 14, 1, true));

  const hanokFacade = buildHanokFacadeTextures();
  const hanokFacadeColor = track(configureRepeat(hanokFacade.color, 2, 1, true));
  const hanokFacadeEmissive = track(configureRepeat(hanokFacade.emissive, 2, 1, true));

  const storefrontWin = buildStorefrontWindowTextures();
  const storefrontWindowColor = track(configureRepeat(storefrontWin.color, 1, 1, true));
  const storefrontWindowEmissive = track(configureRepeat(storefrontWin.emissive, 1, 1, true));

  const skyWarm = buildSkyscraperWindowTextures(['#ffd694', '#a8deff', '#ffe2b8']);
  const skyscraperWarmColor = track(configureRepeat(skyWarm.color, 2, 4, true));
  const skyscraperWarmEmissive = track(configureRepeat(skyWarm.emissive, 2, 4, true));

  const skyCrimson = buildSkyscraperWindowTextures(['#ffc470', '#ff4769', '#ffd499']);
  const skyscraperCrimsonColor = track(configureRepeat(skyCrimson.color, 2, 4, true));
  const skyscraperCrimsonEmissive = track(configureRepeat(skyCrimson.emissive, 2, 4, true));

  // 10. Feuillages botaniques & sprites
  const cherryFoliage = track(buildFoliageClusterTexture('cherry'));
  const mapleFoliage = track(buildFoliageClusterTexture('maple'));
  const willowFoliage = track(buildFoliageClusterTexture('willow'));
  const pineFoliage = track(buildFoliageClusterTexture('pine'));

  const softGlowSprite = track(buildSoftGlowSprite());
  const petalSprite = track(buildCherryPetalSprite());

  return {
    plazaStone,
    woodPlank,
    cherryBark,
    mountainRock,
    asphalt,
    cobblestone,
    brushedMetalBump,
    brushedMetalRoughness,
    waterNormals,
    hanokTileColor,
    hanokTileBump,
    stoneWallColor,
    stoneWallBump,
    seawallColor,
    hanokFacadeColor,
    hanokFacadeEmissive,
    storefrontWindowColor,
    storefrontWindowEmissive,
    skyscraperWarmColor,
    skyscraperWarmEmissive,
    skyscraperCrimsonColor,
    skyscraperCrimsonEmissive,
    cherryFoliage,
    mapleFoliage,
    willowFoliage,
    pineFoliage,
    softGlowSprite,
    petalSprite,
    dispose: () => {
      for (const tex of allTextures) {
        tex.dispose();
      }
    },
  };
}

/**
 * Pavés en pierre de la place (joints marqués, variations gris/violet ardoise,
 * zones humides lisses dans la roughnessMap pour refléter lampadaires et lanternes).
 */
function buildPlazaStonePbr(): {
  color: THREE.CanvasTexture;
  bump: THREE.CanvasTexture;
  roughness: THREE.CanvasTexture;
} {
  const size = 512;
  const cCanvas = document.createElement('canvas');
  const bCanvas = document.createElement('canvas');
  const rCanvas = document.createElement('canvas');
  cCanvas.width = bCanvas.width = rCanvas.width = size;
  cCanvas.height = bCanvas.height = rCanvas.height = size;

  const cCtx = cCanvas.getContext('2d')!;
  const bCtx = bCanvas.getContext('2d')!;
  const rCtx = rCanvas.getContext('2d')!;

  // Joints profonds et sombres entre les pierres
  cCtx.fillStyle = '#181624';
  cCtx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#141414';
  bCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = '#dcdcdc'; // Joints mats
  rCtx.fillRect(0, 0, size, size);

  let seed = 2026;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };

  const rows = 8;
  const cols = 6;
  const cellH = size / rows;
  const cellW = size / cols;

  for (let r = 0; r < rows; r++) {
    const offset = (r % 2) * (cellW * 0.5);
    for (let c = -1; c <= cols; c++) {
      const x = c * cellW + offset + 4;
      const y = r * cellH + 4;
      const w = cellW - 8;
      const h = cellH - 8;

      // Variations élégantes de gris ardoise et violet crépusculaire
      const lum = 56 + Math.floor(rand() * 28);
      const violetShift = Math.floor(rand() * 18);
      const red = lum + Math.floor(violetShift * 0.45);
      const green = lum + Math.floor(violetShift * 0.15);
      const blue = lum + 10 + violetShift;

      cCtx.fillStyle = `rgb(${red}, ${green}, ${blue})`;
      cCtx.beginPath();
      cCtx.roundRect(x, y, w, h, 5);
      cCtx.fill();

      // Chanfrein subtil de chaque pavé
      cCtx.strokeStyle = `rgba(${red + 26}, ${green + 24}, ${blue + 30}, 0.35)`;
      cCtx.lineWidth = 2;
      cCtx.stroke();

      // Bump : pierre surélevée avec légères variations de hauteur
      const bVal = 170 + Math.floor(rand() * 68);
      bCtx.fillStyle = `rgb(${bVal}, ${bVal}, ${bVal})`;
      bCtx.beginPath();
      bCtx.roundRect(x, y, w, h, 5);
      bCtx.fill();

      // Roughness de base par pavé (pierre légèrement satinée)
      const rVal = 128 + Math.floor(rand() * 56);
      rCtx.fillStyle = `rgb(${rVal}, ${rVal}, ${rVal})`;
      rCtx.beginPath();
      rCtx.roundRect(x, y, w, h, 5);
      rCtx.fill();
    }
  }

  // Micro-grain minéral
  for (let i = 0; i < 4000; i++) {
    const gx = rand() * size;
    const gy = rand() * size;
    const delta = rand() > 0.5 ? 255 : 0;
    cCtx.fillStyle = `rgba(${delta}, ${delta}, ${delta}, 0.045)`;
    cCtx.fillRect(gx, gy, 2, 2);
    bCtx.fillStyle = `rgba(${delta}, ${delta}, ${delta}, 0.09)`;
    bCtx.fillRect(gx, gy, 2, 2);
  }

  // Effet humide réaliste sans couture (enveloppé sur les 9 tuiles voisines)
  for (let p = 0; p < 16; p++) {
    const px = rand() * size;
    const py = rand() * size;
    const pr = 42 + rand() * 88;
    for (const ox of [-size, 0, size]) {
      for (const oy of [-size, 0, size]) {
        const cx = px + ox;
        const cy = py + oy;
        if (cx + pr < 0 || cx - pr > size || cy + pr < 0 || cy - pr > size) continue;

        const cGrad = cCtx.createRadialGradient(cx, cy, 6, cx, cy, pr);
        cGrad.addColorStop(0, 'rgba(14, 14, 28, 0.28)');
        cGrad.addColorStop(1, 'rgba(14, 14, 28, 0)');
        cCtx.fillStyle = cGrad;
        cCtx.beginPath();
        cCtx.arc(cx, cy, pr, 0, Math.PI * 2);
        cCtx.fill();

        const rGrad = rCtx.createRadialGradient(cx, cy, 6, cx, cy, pr);
        rGrad.addColorStop(0, 'rgba(20, 20, 20, 0.88)');
        rGrad.addColorStop(0.6, 'rgba(42, 42, 42, 0.5)');
        rGrad.addColorStop(1, 'rgba(140, 140, 140, 0)');
        rCtx.fillStyle = rGrad;
        rCtx.beginPath();
        rCtx.arc(cx, cy, pr, 0, Math.PI * 2);
        rCtx.fill();
      }
    }
  }

  return {
    color: new THREE.CanvasTexture(cCanvas),
    bump: new THREE.CanvasTexture(bCanvas),
    roughness: new THREE.CanvasTexture(rCanvas),
  };
}

/**
 * Planches en bois sombre du pont et des bancs (fibres, nœuds, joints et clous PBR).
 */
function buildWoodPlankPbr(): {
  color: THREE.CanvasTexture;
  bump: THREE.CanvasTexture;
  roughness: THREE.CanvasTexture;
} {
  const size = 512;
  const cCanvas = document.createElement('canvas');
  const bCanvas = document.createElement('canvas');
  const rCanvas = document.createElement('canvas');
  cCanvas.width = bCanvas.width = rCanvas.width = size;
  cCanvas.height = bCanvas.height = rCanvas.height = size;

  const cCtx = cCanvas.getContext('2d')!;
  const bCtx = bCanvas.getContext('2d')!;
  const rCtx = rCanvas.getContext('2d')!;

  cCtx.fillStyle = '#1f120d';
  cCtx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#161616';
  bCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = '#dcdcdc';
  rCtx.fillRect(0, 0, size, size);

  const planks = 8;
  const plankH = size / planks;
  let seed = 771;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };

  for (let i = 0; i < planks; i++) {
    const y = i * plankH;
    const r = 64 + Math.floor(rand() * 26);
    const g = 37 + Math.floor(rand() * 16);
    const b = 26 + Math.floor(rand() * 11);

    cCtx.fillStyle = `rgb(${r}, ${g}, ${b})`;
    cCtx.fillRect(0, y + 3, size, plankH - 6);

    const bBase = 168 + Math.floor(rand() * 35);
    bCtx.fillStyle = `rgb(${bBase}, ${bBase}, ${bBase})`;
    bCtx.fillRect(0, y + 3, size, plankH - 6);

    const rBase = 110 + Math.floor(rand() * 48);
    rCtx.fillStyle = `rgb(${rBase}, ${rBase}, ${rBase})`;
    rCtx.fillRect(0, y + 3, size, plankH - 6);

    // Veines organiques du bois (color + bump + roughness)
    for (let s = 0; s < 16; s++) {
      const sy = y + 6 + rand() * (plankH - 12);
      const amp = (rand() - 0.5) * 9;
      cCtx.strokeStyle =
        s % 3 === 0 ? 'rgba(130, 82, 54, 0.24)' : 'rgba(22, 11, 7, 0.34)';
      cCtx.lineWidth = 1 + rand() * 1.8;
      cCtx.beginPath();
      cCtx.moveTo(0, sy);
      cCtx.bezierCurveTo(size * 0.33, sy + amp, size * 0.66, sy - amp, size, sy);
      cCtx.stroke();

      bCtx.strokeStyle =
        s % 2 === 0 ? 'rgba(230, 230, 230, 0.22)' : 'rgba(40, 40, 40, 0.28)';
      bCtx.lineWidth = 1.4;
      bCtx.beginPath();
      bCtx.moveTo(0, sy);
      bCtx.bezierCurveTo(size * 0.33, sy + amp, size * 0.66, sy - amp, size, sy);
      bCtx.stroke();
    }

    // Coupe transversale et petits clous forgés
    const seamX = ((i * 173 + 90) % (size - 80)) + 40;
    cCtx.fillStyle = '#180e09';
    cCtx.fillRect(seamX, y + 3, 3, plankH - 6);
    bCtx.fillStyle = '#101010';
    bCtx.fillRect(seamX, y + 3, 3, plankH - 6);

    for (const nailOffset of [-12, 12]) {
      for (const ny of [y + 14, y + plankH - 14]) {
        cCtx.fillStyle = '#241b17';
        cCtx.beginPath();
        cCtx.arc(seamX + nailOffset, ny, 2.6, 0, Math.PI * 2);
        cCtx.fill();
        rCtx.fillStyle = '#555555';
        rCtx.beginPath();
        rCtx.arc(seamX + nailOffset, ny, 2.6, 0, Math.PI * 2);
        rCtx.fill();
      }
    }
  }

  return {
    color: new THREE.CanvasTexture(cCanvas),
    bump: new THREE.CanvasTexture(bCanvas),
    roughness: new THREE.CanvasTexture(rCanvas),
  };
}

/**
 * Écorce réaliste de cerisier (Prunus) : acajou sombre, fissures verticales
 * et lenticelles horizontales caractéristiques (map + bumpMap + roughnessMap).
 */
function buildCherryBarkPbr(): {
  color: THREE.CanvasTexture;
  bump: THREE.CanvasTexture;
  roughness: THREE.CanvasTexture;
} {
  const size = 512;
  const cCanvas = document.createElement('canvas');
  const bCanvas = document.createElement('canvas');
  const rCanvas = document.createElement('canvas');
  cCanvas.width = bCanvas.width = rCanvas.width = size;
  cCanvas.height = bCanvas.height = rCanvas.height = size;

  const cCtx = cCanvas.getContext('2d')!;
  const bCtx = bCanvas.getContext('2d')!;
  const rCtx = rCanvas.getContext('2d')!;

  cCtx.fillStyle = '#3b2422';
  cCtx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#8a8a8a';
  bCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = '#c8c8c8';
  rCtx.fillRect(0, 0, size, size);

  let seed = 889;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };

  // Variations verticales d'écorce sombre
  for (let i = 0; i < 120; i++) {
    const x = rand() * size;
    const w = 4 + rand() * 14;
    const dark = rand() > 0.45;
    cCtx.fillStyle = dark ? 'rgba(26, 14, 14, 0.42)' : 'rgba(92, 56, 48, 0.3)';
    cCtx.fillRect(x, 0, w, size);

    bCtx.fillStyle = dark ? 'rgba(40, 40, 40, 0.45)' : 'rgba(185, 185, 185, 0.35)';
    bCtx.fillRect(x, 0, w, size);
  }

  // Lenticelles horizontales typiques du cerisier japonais/coréen
  for (let i = 0; i < 240; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const w = 18 + rand() * 52;
    const h = 2 + rand() * 4;

    cCtx.fillStyle = `rgba(${132 + Math.floor(rand() * 38)}, ${88 + Math.floor(rand() * 26)}, ${78 + Math.floor(rand() * 22)}, 0.58)`;
    cCtx.beginPath();
    cCtx.roundRect(x, y, w, h, 2);
    cCtx.fill();

    bCtx.fillStyle = 'rgba(235, 235, 235, 0.65)';
    bCtx.fillRect(x, y, w, h);

    rCtx.fillStyle = 'rgba(105, 105, 105, 0.5)';
    rCtx.fillRect(x, y, w, h);
  }

  // Crevasses verticales profondes
  for (let i = 0; i < 38; i++) {
    let x = rand() * size;
    cCtx.strokeStyle = 'rgba(15, 8, 9, 0.72)';
    cCtx.lineWidth = 2 + rand() * 3;
    bCtx.strokeStyle = 'rgba(15, 15, 15, 0.85)';
    bCtx.lineWidth = cCtx.lineWidth + 1;

    cCtx.beginPath();
    bCtx.beginPath();
    cCtx.moveTo(x, 0);
    bCtx.moveTo(x, 0);
    for (let y = 32; y <= size; y += 32) {
      x += (rand() - 0.5) * 10;
      cCtx.lineTo(x, y);
      bCtx.lineTo(x, y);
    }
    cCtx.stroke();
    bCtx.stroke();
  }

  return {
    color: new THREE.CanvasTexture(cCanvas),
    bump: new THREE.CanvasTexture(bCanvas),
    roughness: new THREE.CanvasTexture(rCanvas),
  };
}

/**
 * Roche sombre stratifiée pour les montagnes du fond (basalte/granit nocturne + crêtes).
 */
function buildMountainRockPbr(): {
  color: THREE.CanvasTexture;
  bump: THREE.CanvasTexture;
  roughness: THREE.CanvasTexture;
} {
  const size = 512;
  const cCanvas = document.createElement('canvas');
  const bCanvas = document.createElement('canvas');
  const rCanvas = document.createElement('canvas');
  cCanvas.width = bCanvas.width = rCanvas.width = size;
  cCanvas.height = bCanvas.height = rCanvas.height = size;

  const cCtx = cCanvas.getContext('2d')!;
  const bCtx = bCanvas.getContext('2d')!;
  const rCtx = rCanvas.getContext('2d')!;

  cCtx.fillStyle = '#1b2236';
  cCtx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = '#d4d4d4';
  rCtx.fillRect(0, 0, size, size);

  let seed = 5521;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };

  // Strates géologiques obliques & facettes rocheuses
  for (let i = 0; i < 160; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const w = 36 + rand() * 110;
    const h = 14 + rand() * 44;
    const angle = (rand() - 0.5) * 0.55;

    const shade = 22 + Math.floor(rand() * 34);
    const bShade = 65 + Math.floor(rand() * 155);
    const rShade = 175 + Math.floor(rand() * 70);

    cCtx.save();
    cCtx.translate(x, y);
    cCtx.rotate(angle);
    cCtx.fillStyle = `rgba(${shade}, ${shade + 7}, ${shade + 22}, 0.65)`;
    cCtx.fillRect(-w / 2, -h / 2, w, h);
    cCtx.restore();

    bCtx.save();
    bCtx.translate(x, y);
    bCtx.rotate(angle);
    bCtx.fillStyle = `rgba(${bShade}, ${bShade}, ${bShade}, 0.65)`;
    bCtx.fillRect(-w / 2, -h / 2, w, h);
    bCtx.restore();

    rCtx.save();
    rCtx.translate(x, y);
    rCtx.rotate(angle);
    rCtx.fillStyle = `rgba(${rShade}, ${rShade}, ${rShade}, 0.5)`;
    rCtx.fillRect(-w / 2, -h / 2, w, h);
    rCtx.restore();
  }

  // Fissures rocheuses
  for (let i = 0; i < 65; i++) {
    let x = rand() * size;
    let y = rand() * size;
    cCtx.strokeStyle = 'rgba(8, 11, 20, 0.72)';
    cCtx.lineWidth = 2;
    bCtx.strokeStyle = 'rgba(18, 18, 18, 0.85)';
    bCtx.lineWidth = 3;
    cCtx.beginPath();
    bCtx.beginPath();
    cCtx.moveTo(x, y);
    bCtx.moveTo(x, y);
    for (let s = 0; s < 5; s++) {
      x += (rand() - 0.5) * 38;
      y += 14 + rand() * 26;
      cCtx.lineTo(x, y);
      bCtx.lineTo(x, y);
    }
    cCtx.stroke();
    bCtx.stroke();
  }

  return {
    color: new THREE.CanvasTexture(cCanvas),
    bump: new THREE.CanvasTexture(bCanvas),
    roughness: new THREE.CanvasTexture(rCanvas),
  };
}

/**
 * Asphalte nocturne humide (PBR : flaques réfléchissantes diélectriques + granulats).
 */
function buildAsphaltPbr(): {
  color: THREE.CanvasTexture;
  bump: THREE.CanvasTexture;
  roughness: THREE.CanvasTexture;
} {
  const size = 512;
  const cCanvas = document.createElement('canvas');
  const bCanvas = document.createElement('canvas');
  const rCanvas = document.createElement('canvas');
  cCanvas.width = bCanvas.width = rCanvas.width = size;
  cCanvas.height = bCanvas.height = rCanvas.height = size;

  const cCtx = cCanvas.getContext('2d')!;
  const bCtx = bCanvas.getContext('2d')!;
  const rCtx = rCanvas.getContext('2d')!;

  cCtx.fillStyle = '#262a38';
  cCtx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = '#a6a6a6';
  rCtx.fillRect(0, 0, size, size);

  let seed = 42;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };

  for (let i = 0; i < 4200; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const v = 30 + Math.floor(rand() * 30);
    cCtx.fillStyle = `rgb(${v}, ${v + 2}, ${v + 10})`;
    cCtx.fillRect(x, y, 2, 2);
    const bv = 90 + Math.floor(rand() * 90);
    bCtx.fillStyle = `rgb(${bv}, ${bv}, ${bv})`;
    bCtx.fillRect(x, y, 2, 2);
  }

  // Flaques lisses sans couture (enveloppées sur les bords pour supprimer toute ligne de répétition)
  for (let i = 0; i < 28; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 38 + rand() * 82;
    for (const ox of [-size, 0, size]) {
      for (const oy of [-size, 0, size]) {
        const cx = x + ox;
        const cy = y + oy;
        if (cx + r < 0 || cx - r > size || cy + r < 0 || cy - r > size) continue;

        const cGrad = cCtx.createRadialGradient(cx, cy, 5, cx, cy, r);
        cGrad.addColorStop(0, 'rgba(15, 18, 30, 0.36)');
        cGrad.addColorStop(1, 'rgba(25, 28, 42, 0)');
        cCtx.fillStyle = cGrad;
        cCtx.beginPath();
        cCtx.arc(cx, cy, r, 0, Math.PI * 2);
        cCtx.fill();

        const rGrad = rCtx.createRadialGradient(cx, cy, 5, cx, cy, r);
        rGrad.addColorStop(0, 'rgba(16, 16, 16, 0.9)');
        rGrad.addColorStop(0.55, 'rgba(38, 38, 38, 0.58)');
        rGrad.addColorStop(1, 'rgba(165, 165, 165, 0)');
        rCtx.fillStyle = rGrad;
        rCtx.beginPath();
        rCtx.arc(cx, cy, r, 0, Math.PI * 2);
        rCtx.fill();

        const bGrad = bCtx.createRadialGradient(cx, cy, 5, cx, cy, r);
        bGrad.addColorStop(0, 'rgba(128, 128, 128, 0.85)');
        bGrad.addColorStop(1, 'rgba(128, 128, 128, 0)');
        bCtx.fillStyle = bGrad;
        bCtx.beginPath();
        bCtx.arc(cx, cy, r, 0, Math.PI * 2);
        bCtx.fill();
      }
    }
  }

  return {
    color: new THREE.CanvasTexture(cCanvas),
    bump: new THREE.CanvasTexture(bCanvas),
    roughness: new THREE.CanvasTexture(rCanvas),
  };
}

/**
 * Pavés de ruelle (Goblin / Daeho) complets en PBR avec légère rosée nocturne.
 */
function buildCobblestonePbr(): {
  color: THREE.CanvasTexture;
  bump: THREE.CanvasTexture;
  roughness: THREE.CanvasTexture;
} {
  const size = 512;
  const cCanvas = document.createElement('canvas');
  const bCanvas = document.createElement('canvas');
  const rCanvas = document.createElement('canvas');
  cCanvas.width = bCanvas.width = rCanvas.width = size;
  cCanvas.height = bCanvas.height = rCanvas.height = size;

  const cCtx = cCanvas.getContext('2d')!;
  const bCtx = bCanvas.getContext('2d')!;
  const rCtx = rCanvas.getContext('2d')!;

  cCtx.fillStyle = '#211f26';
  cCtx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#181818';
  bCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = '#d8d8d8';
  rCtx.fillRect(0, 0, size, size);

  const rows = 12;
  const cols = 8;
  const cellH = size / rows;
  const cellW = size / cols;

  let seed = 109;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };

  for (let r = 0; r < rows; r++) {
    const offset = (r % 2) * (cellW * 0.5);
    for (let c = -1; c <= cols; c++) {
      const x = c * cellW + offset + 3;
      const y = r * cellH + 3;
      const w = cellW - 6;
      const h = cellH - 6;

      const base = 74 + Math.floor(rand() * 28);
      const warm = Math.floor(rand() * 14);
      cCtx.fillStyle = `rgb(${base + warm}, ${base + Math.floor(warm * 0.6)}, ${base - 2})`;
      cCtx.beginPath();
      cCtx.roundRect(x, y, w, h, 7);
      cCtx.fill();

      const bVal = 160 + Math.floor(rand() * 75);
      bCtx.fillStyle = `rgb(${bVal}, ${bVal}, ${bVal})`;
      bCtx.beginPath();
      bCtx.roundRect(x, y, w, h, 7);
      bCtx.fill();

      const rVal = 96 + Math.floor(rand() * 64);
      rCtx.fillStyle = `rgb(${rVal}, ${rVal}, ${rVal})`;
      rCtx.beginPath();
      rCtx.roundRect(x, y, w, h, 7);
      rCtx.fill();
    }
  }

  return {
    color: new THREE.CanvasTexture(cCanvas),
    bump: new THREE.CanvasTexture(bCanvas),
    roughness: new THREE.CanvasTexture(rCanvas),
  };
}

/**
 * Stries fines de métal brossé (or de l'anneau central).
 */
function buildBrushedMetalMaps(): {
  bump: THREE.CanvasTexture;
  roughness: THREE.CanvasTexture;
} {
  const size = 256;
  const bCanvas = document.createElement('canvas');
  const rCanvas = document.createElement('canvas');
  bCanvas.width = rCanvas.width = size;
  bCanvas.height = rCanvas.height = size;
  const bCtx = bCanvas.getContext('2d')!;
  const rCtx = rCanvas.getContext('2d')!;

  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = '#363636'; // ~0.21 roughness de base
  rCtx.fillRect(0, 0, size, size);

  let seed = 33;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };

  for (let y = 0; y < size; y++) {
    const bv = 104 + Math.floor(rand() * 48);
    bCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
    bCtx.fillRect(0, y, size, 1);

    const rv = 36 + Math.floor(rand() * 34);
    rCtx.fillStyle = `rgb(${rv},${rv},${rv})`;
    rCtx.fillRect(0, y, size, 1);
  }

  return {
    bump: new THREE.CanvasTexture(bCanvas),
    roughness: new THREE.CanvasTexture(rCanvas),
  };
}

/**
 * Normal map d'eau périodique sans couture (dérivées de vagues multi-harmoniques)
 * pour alimenter `Water` de `three/examples/jsm/objects/Water.js`.
 */
function buildSeamlessWaterNormals(size = 512): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const img = ctx.createImageData(size, size);
  const data = img.data;

  // Harmoniques périodiques exactes sur [0, 2π] -> zéro couture lors du RepeatWrapping
  const waves: Array<[number, number, number, number]> = [
    [2, 1, 0.34, 0.4],
    [-1, 3, 0.28, 1.7],
    [3, -2, 0.22, 2.9],
    [4, 3, 0.16, 0.8],
    [-5, 2, 0.12, 4.1],
    [2, -6, 0.1, 2.2],
    [7, 5, 0.07, 1.3],
    [-6, -7, 0.06, 3.6],
    [11, -4, 0.04, 5.1],
    [-9, 10, 0.035, 0.2],
  ];

  const TWO_PI = Math.PI * 2;
  const strength = 0.62;

  for (let py = 0; py < size; py++) {
    const v = (py / size) * TWO_PI;
    for (let px = 0; px < size; px++) {
      const u = (px / size) * TWO_PI;
      let dhdu = 0;
      let dhdv = 0;

      for (const [fx, fy, amp, phase] of waves) {
        const arg = fx * u + fy * v + phase;
        const c = Math.cos(arg) * amp;
        dhdu += c * fx;
        dhdv += c * fy;
      }

      const nx = -dhdu * strength * 0.22;
      const ny = -dhdv * strength * 0.22;
      const nz = 1.0;
      const invLen = 1 / Math.hypot(nx, ny, nz);

      const idx = (py * size + px) * 4;
      data[idx] = Math.round((nx * invLen * 0.5 + 0.5) * 255);
      data[idx + 1] = Math.round((ny * invLen * 0.5 + 0.5) * 255);
      data[idx + 2] = Math.round((nz * invLen * 0.5 + 0.5) * 255);
      data[idx + 3] = 255;
    }
  }

  ctx.putImageData(img, 0, 0);
  return new THREE.CanvasTexture(canvas);
}

/**
 * Texture botanique alpha-cutout richement peinte pour des arbres organiques
 * (grappes de fleurs de cerisier à 5 pétales, feuilles d'érable, frondes de saule, aiguilles de pin).
 */
function buildFoliageClusterTexture(
  species: 'cherry' | 'maple' | 'willow' | 'pine'
): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, size, size);

  let seed =
    species === 'cherry' ? 101 : species === 'maple' ? 202 : species === 'willow' ? 303 : 404;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };

  const palettes = {
    cherry: ['#cf6e96', '#e88fb4', '#f7b2cd', '#ffd4e5', '#fff0f6'],
    maple: ['#8f1d18', '#bf2c1f', '#e05824', '#f28b2c', '#f7b543'],
    willow: ['#18423f', '#245e58', '#338076', '#4aa394', '#6ec4b4'],
    pine: ['#112b27', '#183d36', '#215246', '#2e6957'],
  };
  const pal = palettes[species];

  // Fond de feuillage diffus au centre pour donner du volume sans trous vides
  const coreGrad = ctx.createRadialGradient(
    size / 2,
    size / 2,
    12,
    size / 2,
    size / 2,
    size * 0.44
  );
  coreGrad.addColorStop(0, pal[1]);
  coreGrad.addColorStop(0.65, pal[0]);
  coreGrad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = coreGrad;
  ctx.beginPath();
  ctx.arc(size / 2, size / 2, size * 0.44, 0, Math.PI * 2);
  ctx.fill();

  const count = species === 'cherry' ? 74 : species === 'willow' ? 68 : 62;
  for (let i = 0; i < count; i++) {
    const angle = rand() * Math.PI * 2;
    const dist = Math.sqrt(rand()) * (size * 0.38);
    const x = size / 2 + Math.cos(angle) * dist;
    const y = size / 2 + Math.sin(angle) * dist;
    // Les feuilles extérieures et supérieures sont plus claires (volume naturel)
    const lightBias = Math.min(
      pal.length - 1,
      Math.max(0, Math.floor((1 - y / size + rand() * 0.55) * (pal.length - 0.3)))
    );
    ctx.fillStyle = pal[lightBias];

    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rand() * Math.PI * 2);

    if (species === 'cherry') {
      // Petite fleur de cerisier à 5 pétales
      const r = 7 + rand() * 8;
      for (let p = 0; p < 5; p++) {
        const pa = (p / 5) * Math.PI * 2;
        ctx.beginPath();
        ctx.ellipse(
          Math.cos(pa) * r * 0.58,
          Math.sin(pa) * r * 0.58,
          r * 0.52,
          r * 0.36,
          pa,
          0,
          Math.PI * 2
        );
        ctx.fill();
      }
      ctx.fillStyle = '#fff5c8';
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.18, 0, Math.PI * 2);
      ctx.fill();
    } else if (species === 'maple') {
      // Feuille d'érable étoilée stylisée
      const r = 9 + rand() * 10;
      ctx.beginPath();
      for (let p = 0; p < 10; p++) {
        const pa = (p / 10) * Math.PI * 2;
        const rad = p % 2 === 0 ? r : r * 0.42;
        if (p === 0) ctx.moveTo(Math.cos(pa) * rad, Math.sin(pa) * rad);
        else ctx.lineTo(Math.cos(pa) * rad, Math.sin(pa) * rad);
      }
      ctx.closePath();
      ctx.fill();
    } else if (species === 'willow') {
      // Frondes pendantes élancées
      ctx.rotate(-0.15 + (rand() - 0.5) * 0.4);
      ctx.beginPath();
      ctx.ellipse(0, 0, 4 + rand() * 3, 18 + rand() * 14, 0, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Touffe d'aiguilles de pin en éventail
      const r = 10 + rand() * 9;
      for (let p = -2; p <= 2; p++) {
        ctx.beginPath();
        ctx.ellipse(0, 0, r, 3.2, p * 0.36, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    ctx.restore();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Silhouette délicate d'un pétale de cerisier échancré (pour les particules flottantes).
 */
function buildCherryPetalSprite(): THREE.CanvasTexture {
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.save();
  ctx.translate(size / 2, size / 2);
  ctx.rotate(-0.35);

  const grad = ctx.createRadialGradient(0, 4, 2, 0, 0, 26);
  grad.addColorStop(0, 'rgba(255, 245, 250, 0.98)');
  grad.addColorStop(0.55, 'rgba(255, 198, 222, 0.92)');
  grad.addColorStop(1, 'rgba(240, 140, 182, 0)');
  ctx.fillStyle = grad;

  ctx.beginPath();
  ctx.moveTo(0, 22);
  ctx.bezierCurveTo(-18, 12, -16, -16, -4, -22);
  ctx.lineTo(0, -15); // petite échancrure typique du pétale de sakura
  ctx.lineTo(4, -22);
  ctx.bezierCurveTo(16, -16, 18, 12, 0, 22);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function buildSoftGlowSprite(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(
    size / 2,
    size / 2,
    2,
    size / 2,
    size / 2,
    size / 2
  );
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(0.28, 'rgba(255,255,255,0.55)');
  grad.addColorStop(0.65, 'rgba(255,255,255,0.12)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createNeonSignTexture(options: {
  mainText: string;
  subText?: string;
  bgColor?: string;
  borderColor: string;
  textColor: string;
  vertical?: boolean;
}): THREE.CanvasTexture {
  const vertical = options.vertical ?? false;
  const canvas = document.createElement('canvas');
  canvas.width = vertical ? 256 : 512;
  canvas.height = vertical ? 768 : 220;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = options.bgColor ?? '#11121f';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.save();
  ctx.strokeStyle = options.borderColor;
  ctx.lineWidth = 7;
  ctx.shadowColor = options.borderColor;
  ctx.shadowBlur = 14;
  ctx.strokeRect(16, 16, canvas.width - 32, canvas.height - 32);
  ctx.restore();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  if (vertical) {
    const chars = Array.from(options.mainText);
    const startY = 115;
    const stepY = (canvas.height - 230) / Math.max(chars.length - 1, 1);

    ctx.save();
    ctx.fillStyle = options.textColor;
    ctx.shadowColor = options.borderColor;
    ctx.shadowBlur = 14;
    ctx.font = '700 82px "Plus Jakarta Sans", "Malgun Gothic", sans-serif';
    chars.forEach((ch, idx) => {
      ctx.fillText(ch, canvas.width / 2, startY + idx * stepY);
    });
    ctx.restore();

    if (options.subText) {
      ctx.fillStyle = '#e8e2d8';
      ctx.font = '600 26px "Plus Jakarta Sans", sans-serif';
      ctx.fillText(options.subText, canvas.width / 2, canvas.height - 52);
    }
  } else {
    ctx.save();
    ctx.fillStyle = options.textColor;
    ctx.shadowColor = options.borderColor;
    ctx.shadowBlur = 12;
    ctx.font = '700 62px "Plus Jakarta Sans", "Malgun Gothic", sans-serif';
    ctx.fillText(
      options.mainText,
      canvas.width / 2,
      options.subText ? 86 : canvas.height / 2
    );
    ctx.restore();

    if (options.subText) {
      ctx.fillStyle = 'rgba(245, 240, 230, 0.9)';
      ctx.font = '600 26px "Cinzel", Georgia, serif';
      ctx.fillText(options.subText, canvas.width / 2, 158);
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  texture.needsUpdate = true;
  return texture;
}

export function createWayfinderTexture(
  title: string,
  subtitle: string,
  accent: string
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 640;
  canvas.height = 176;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#121524';
  ctx.fillRect(0, 0, 640, 176);

  ctx.fillStyle = accent;
  ctx.fillRect(0, 0, 16, 176);

  ctx.strokeStyle = 'rgba(255,255,255,0.22)';
  ctx.lineWidth = 4;
  ctx.strokeRect(4, 4, 632, 168);

  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#f7f3eb';
  ctx.font = '700 38px "Cinzel", Georgia, serif';
  ctx.fillText(title, 36, 66, 580);

  ctx.fillStyle = accent;
  ctx.font = '600 24px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(subtitle, 36, 126, 580);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  texture.needsUpdate = true;
  return texture;
}

function buildStorefrontWindowTextures(): {
  color: THREE.CanvasTexture;
  emissive: THREE.CanvasTexture;
} {
  const w = 512;
  const h = 256;
  const cCanvas = document.createElement('canvas');
  cCanvas.width = w;
  cCanvas.height = h;
  const c = cCanvas.getContext('2d')!;

  const eCanvas = document.createElement('canvas');
  eCanvas.width = w;
  eCanvas.height = h;
  const e = eCanvas.getContext('2d')!;

  const bgGrad = c.createLinearGradient(0, 0, 0, h);
  bgGrad.addColorStop(0, '#5a3822');
  bgGrad.addColorStop(0.45, '#8c5a32');
  bgGrad.addColorStop(1, '#2b1b12');
  c.fillStyle = bgGrad;
  c.fillRect(0, 0, w, h);

  const emGrad = e.createLinearGradient(0, 0, 0, h);
  emGrad.addColorStop(0, '#3d220e');
  emGrad.addColorStop(0.5, '#6e421d');
  emGrad.addColorStop(1, '#1a0e06');
  e.fillStyle = emGrad;
  e.fillRect(0, 0, w, h);

  c.fillStyle = '#382216';
  e.fillStyle = '#180d07';
  for (const sy of [95, 145, 195]) {
    c.fillRect(16, sy, w - 32, 8);
    e.fillRect(16, sy, w - 32, 8);
    for (let bx = 28; bx < w - 40; bx += 22) {
      const bh = 16 + ((bx * 13 + sy) % 24);
      c.fillRect(bx, sy - bh, 14, bh);
      e.fillRect(bx, sy - bh, 14, bh);
    }
  }

  for (const lx of [105, 256, 407]) {
    c.strokeStyle = '#1f140d';
    c.lineWidth = 3;
    c.beginPath();
    c.moveTo(lx, 0);
    c.lineTo(lx, 56);
    c.stroke();

    const halo = c.createRadialGradient(lx, 68, 4, lx, 68, 86);
    halo.addColorStop(0, 'rgba(255, 224, 155, 0.92)');
    halo.addColorStop(0.35, 'rgba(240, 168, 84, 0.42)');
    halo.addColorStop(1, 'rgba(240, 168, 84, 0)');
    c.fillStyle = halo;
    c.fillRect(lx - 90, 0, 180, 165);

    const eHalo = e.createRadialGradient(lx, 68, 4, lx, 68, 86);
    eHalo.addColorStop(0, 'rgba(245, 200, 120, 0.85)');
    eHalo.addColorStop(0.4, 'rgba(195, 120, 48, 0.42)');
    eHalo.addColorStop(1, 'rgba(120, 60, 15, 0)');
    e.fillStyle = eHalo;
    e.fillRect(lx - 90, 0, 180, 165);

    c.fillStyle = '#241812';
    c.beginPath();
    c.moveTo(lx - 18, 66);
    c.lineTo(lx + 18, 66);
    c.lineTo(lx + 9, 48);
    c.lineTo(lx - 9, 48);
    c.closePath();
    c.fill();
  }

  c.strokeStyle = '#291911';
  c.lineWidth = 10;
  c.strokeRect(5, 5, w - 10, h - 10);
  e.strokeStyle = '#000000';
  e.lineWidth = 10;
  e.strokeRect(5, 5, w - 10, h - 10);

  return {
    color: new THREE.CanvasTexture(cCanvas),
    emissive: new THREE.CanvasTexture(eCanvas),
  };
}

function buildHanokRoofTileCanvas(bumpMode: boolean): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const cols = 12;
  const colW = size / cols;

  for (let c = 0; c < cols; c++) {
    const x = c * colW;
    const grad = ctx.createLinearGradient(x, 0, x + colW, 0);
    if (bumpMode) {
      grad.addColorStop(0, '#2a2a2a');
      grad.addColorStop(0.5, '#efefef');
      grad.addColorStop(1, '#2a2a2a');
    } else {
      grad.addColorStop(0, '#1e2836');
      grad.addColorStop(0.45, '#46586e');
      grad.addColorStop(0.7, '#344357');
      grad.addColorStop(1, '#1b2430');
    }
    ctx.fillStyle = grad;
    ctx.fillRect(x, 0, colW, size);
  }

  const rows = 10;
  const rowH = size / rows;
  ctx.strokeStyle = bumpMode ? 'rgba(0,0,0,0.65)' : 'rgba(10, 16, 24, 0.65)';
  ctx.lineWidth = 4;
  for (let r = 0; r < rows; r++) {
    ctx.beginPath();
    ctx.moveTo(0, r * rowH);
    ctx.lineTo(size, r * rowH);
    ctx.stroke();
  }

  return new THREE.CanvasTexture(canvas);
}

function buildStoneWallCanvas(bumpMode: boolean): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = bumpMode ? '#222222' : '#32333a';
  ctx.fillRect(0, 0, size, size);

  let seed = 313;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };

  const rows = 8;
  const rowH = size / rows;
  for (let r = 0; r < rows; r++) {
    let x = -(rand() * 40);
    while (x < size) {
      const w = 52 + rand() * 68;
      if (bumpMode) {
        const s = 140 + Math.floor(rand() * 90);
        ctx.fillStyle = `rgb(${s},${s},${s})`;
      } else {
        const b = 88 + Math.floor(rand() * 38);
        ctx.fillStyle = `rgb(${b + 6}, ${b + 3}, ${b - 3})`;
      }
      ctx.beginPath();
      ctx.roundRect(x + 3, r * rowH + 3, w - 6, rowH - 6, 6);
      ctx.fill();
      x += w;
    }
  }

  return new THREE.CanvasTexture(canvas);
}

function buildHanokFacadeTextures(): {
  color: THREE.CanvasTexture;
  emissive: THREE.CanvasTexture;
} {
  const size = 512;
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const cCtx = colorCanvas.getContext('2d')!;

  const emCanvas = document.createElement('canvas');
  emCanvas.width = size;
  emCanvas.height = size;
  const eCtx = emCanvas.getContext('2d')!;

  cCtx.fillStyle = '#ddd3c0';
  cCtx.fillRect(0, 0, size, size);
  cCtx.fillStyle = '#57534e';
  cCtx.fillRect(0, size * 0.78, size, size * 0.22);

  eCtx.fillStyle = '#000000';
  eCtx.fillRect(0, 0, size, size);

  cCtx.fillStyle = '#3d241b';
  cCtx.fillRect(0, 0, size, 24);
  cCtx.fillRect(0, size * 0.75, size, 22);
  cCtx.fillRect(0, 0, 26, size);
  cCtx.fillRect(size - 26, 0, 26, size);
  cCtx.fillRect(size * 0.5 - 12, 0, 24, size);

  const drawHanjiWindow = (wx: number, wy: number, ww: number, wh: number) => {
    const grad = cCtx.createRadialGradient(
      wx + ww / 2,
      wy + wh / 2,
      10,
      wx + ww / 2,
      wy + wh / 2,
      ww * 0.75
    );
    grad.addColorStop(0, '#f5d493');
    grad.addColorStop(1, '#ba7830');

    cCtx.fillStyle = grad;
    cCtx.fillRect(wx, wy, ww, wh);
    eCtx.fillStyle = grad;
    eCtx.fillRect(wx, wy, ww, wh);

    cCtx.strokeStyle = '#3b221a';
    cCtx.lineWidth = 6;
    cCtx.strokeRect(wx, wy, ww, wh);
    eCtx.strokeStyle = '#000000';
    eCtx.lineWidth = 6;
    eCtx.strokeRect(wx, wy, ww, wh);

    const gridCols = 4;
    const gridRows = 5;
    cCtx.lineWidth = 3;
    eCtx.lineWidth = 3;
    for (let i = 1; i < gridCols; i++) {
      const gx = wx + (ww / gridCols) * i;
      cCtx.beginPath();
      cCtx.moveTo(gx, wy);
      cCtx.lineTo(gx, wy + wh);
      cCtx.stroke();
      eCtx.beginPath();
      eCtx.moveTo(gx, wy);
      eCtx.lineTo(gx, wy + wh);
      eCtx.stroke();
    }
    for (let j = 1; j < gridRows; j++) {
      const gy = wy + (wh / gridRows) * j;
      cCtx.beginPath();
      cCtx.moveTo(wx, gy);
      cCtx.lineTo(wx + ww, gy);
      cCtx.stroke();
      eCtx.beginPath();
      eCtx.moveTo(wx, gy);
      eCtx.lineTo(wx + ww, gy);
      eCtx.stroke();
    }
  };

  drawHanjiWindow(46, 62, 180, 290);
  drawHanjiWindow(286, 62, 180, 290);

  return {
    color: new THREE.CanvasTexture(colorCanvas),
    emissive: new THREE.CanvasTexture(emCanvas),
  };
}

function buildSkyscraperWindowTextures(palette: string[]): {
  color: THREE.CanvasTexture;
  emissive: THREE.CanvasTexture;
} {
  const size = 512;
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const cCtx = colorCanvas.getContext('2d')!;

  const emCanvas = document.createElement('canvas');
  emCanvas.width = size;
  emCanvas.height = size;
  const eCtx = emCanvas.getContext('2d')!;

  cCtx.fillStyle = '#151b2b';
  cCtx.fillRect(0, 0, size, size);
  eCtx.fillStyle = '#000000';
  eCtx.fillRect(0, 0, size, size);

  const cols = 8;
  const rows = 12;
  const cellW = size / cols;
  const cellH = size / rows;

  let seed = palette[0].charCodeAt(1) * 97 + 13;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };

  for (let r = 0; r < rows; r++) {
    const floorLitBias = rand() > 0.25 ? 0.54 : 0.22;
    for (let c = 0; c < cols; c++) {
      const x = c * cellW + 5;
      const y = r * cellH + 6;
      const w = cellW - 10;
      const h = cellH - 12;

      const isLit = rand() < floorLitBias;
      if (isLit) {
        const col = palette[Math.floor(rand() * palette.length)];
        const alpha = 0.5 + rand() * 0.42;
        cCtx.fillStyle = col;
        cCtx.globalAlpha = alpha;
        cCtx.fillRect(x, y, w, h);

        eCtx.fillStyle = col;
        eCtx.globalAlpha = alpha * 0.72;
        eCtx.fillRect(x, y, w, h);
      } else {
        cCtx.globalAlpha = 1;
        cCtx.fillStyle = '#1d2a42';
        cCtx.fillRect(x, y, w, h);
      }
    }
  }
  cCtx.globalAlpha = 1;
  eCtx.globalAlpha = 1;

  cCtx.strokeStyle = '#0c101a';
  cCtx.lineWidth = 4;
  for (let c = 0; c <= cols; c++) {
    cCtx.beginPath();
    cCtx.moveTo(c * cellW, 0);
    cCtx.lineTo(c * cellW, size);
    cCtx.stroke();
  }
  for (let r = 0; r <= rows; r++) {
    cCtx.beginPath();
    cCtx.moveTo(0, r * cellH);
    cCtx.lineTo(size, r * cellH);
    cCtx.stroke();
  }

  return {
    color: new THREE.CanvasTexture(colorCanvas),
    emissive: new THREE.CanvasTexture(emCanvas),
  };
}
