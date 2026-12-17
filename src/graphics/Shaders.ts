import * as THREE from 'three';
import { Water } from 'three/examples/jsm/objects/Water.js';

export interface DynamicSkyHandle {
  mesh: THREE.Mesh;
  stars: THREE.Points;
  moon: THREE.Group;
  setColors: (
    top: THREE.Color,
    horizon: THREE.Color,
    bottom: THREE.Color,
    glow: THREE.Color
  ) => void;
  update: (elapsed: number) => void;
}

/**
 * Voûte céleste dynamique dont les teintes se fondent en temps réel
 * selon le quartier K-drama exploré, avec pleine lune, nuages nocturnes et étoiles.
 */
export function createDynamicSkyDome(): DynamicSkyHandle {
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      uTime: { value: 0 },
      uTopColor: { value: new THREE.Color('#090d22') },
      uHorizonColor: { value: new THREE.Color('#2c244f') },
      uBottomColor: { value: new THREE.Color('#0b0c1c') },
      uGlowColor: { value: new THREE.Color('#f4a79d') },
      uMoonDir: { value: new THREE.Vector3(-0.18, 0.34, -0.92).normalize() },
    },
    vertexShader: `
      varying vec3 vDir;
      void main() {
        vDir = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform vec3 uTopColor;
      uniform vec3 uHorizonColor;
      uniform vec3 uBottomColor;
      uniform vec3 uGlowColor;
      uniform vec3 uMoonDir;
      varying vec3 vDir;

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
      }

      float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        float a = hash(i);
        float b = hash(i + vec2(1.0, 0.0));
        float c = hash(i + vec2(0.0, 1.0));
        float d = hash(i + vec2(1.0, 1.0));
        return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
      }

      void main() {
        float h = vDir.y;
        vec3 col = h >= 0.0
          ? mix(uHorizonColor, uTopColor, pow(clamp(h, 0.0, 1.0), 0.55))
          : mix(uHorizonColor, uBottomColor, pow(clamp(-h, 0.0, 1.0), 0.6));

        float horizonBand = exp(-abs(h) * 5.0);
        col += uGlowColor * horizonBand * 0.24;

        float moonDot = max(dot(normalize(vDir), uMoonDir), 0.0);
        col += uGlowColor * pow(moonDot, 16.0) * 0.28;
        col += vec3(1.0, 0.96, 0.88) * pow(moonDot, 140.0) * 0.45;

        if (h > 0.02) {
          vec2 cloudUv = vDir.xz / (h + 0.35) * 1.5 + vec2(uTime * 0.007, uTime * 0.004);
          float c = noise(cloudUv * 2.1) * 0.6 + noise(cloudUv * 4.8) * 0.4;
          float cloudMask = smoothstep(0.55, 0.86, c) * smoothstep(0.02, 0.25, h) * (1.0 - smoothstep(0.45, 0.9, h));
          col = mix(col, uHorizonColor * 1.3 + uGlowColor * 0.18, cloudMask * 0.3);
        }

        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });

  const mesh = new THREE.Mesh(new THREE.SphereGeometry(260, 36, 24), skyMat);
  mesh.renderOrder = -20;

  const starCount = 1100;
  const positions = new Float32Array(starCount * 3);
  for (let i = 0; i < starCount; i++) {
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(Math.random() * 0.85 + 0.09);
    const r = 185 + Math.random() * 45;
    positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    positions[i * 3 + 1] = r * Math.cos(phi);
    positions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const starMat = new THREE.PointsMaterial({
    color: '#fff6e8',
    size: 0.95,
    transparent: true,
    opacity: 0.8,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const stars = new THREE.Points(starGeo, starMat);

  const moon = new THREE.Group();
  const moonDisc = new THREE.Mesh(
    new THREE.SphereGeometry(8.2, 24, 24),
    new THREE.MeshBasicMaterial({ color: '#fff3d6' })
  );
  const moonHalo = new THREE.Mesh(
    new THREE.CircleGeometry(17, 36),
    new THREE.MeshBasicMaterial({
      color: '#ffe5b0',
      transparent: true,
      opacity: 0.14,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  moonHalo.lookAt(0, 0, 0);
  moon.position.set(-34, 66, -180);
  moon.add(moonDisc, moonHalo);

  return {
    mesh,
    stars,
    moon,
    setColors: (top, horizon, bottom, glow) => {
      skyMat.uniforms.uTopColor.value.copy(top);
      skyMat.uniforms.uHorizonColor.value.copy(horizon);
      skyMat.uniforms.uBottomColor.value.copy(bottom);
      skyMat.uniforms.uGlowColor.value.copy(glow);
    },
    update: (elapsed) => {
      skyMat.uniforms.uTime.value = elapsed;
      stars.rotation.y = elapsed * 0.0035;
    },
  };
}

export interface RealisticWaterHandle {
  mesh: Water;
  setTint: (deepColor: THREE.Color, glowColor: THREE.Color) => void;
  update: (dt: number) => void;
}

/**
 * Eau réaliste à reflets planaires temps réel (`three/examples/jsm/objects/Water.js`) :
 * reflète réellement les lanternes, le pont Daeho, les pavillons Hanok, les gratte-ciels
 * et le ciel nocturne avec ondulations douces par normal map procédurale sans couture.
 */
export function createReflectiveWater(
  waterNormals: THREE.Texture,
  width = 460,
  depth = 460,
  elevation = -1.55
): RealisticWaterHandle {
  const geo = new THREE.PlaneGeometry(width, depth);

  const water = new Water(geo, {
    textureWidth: 512,
    textureHeight: 512,
    waterNormals,
    sunDirection: new THREE.Vector3(-0.18, 0.34, -0.92).normalize(),
    sunColor: 0xffe0ad,
    waterColor: 0x091d30,
    distortionScale: 1.65,
    fog: true,
  });

  // Rotation appliquée au Mesh (et non à la géométrie) pour que le miroir planaire pointe vers +Y
  water.rotation.x = -Math.PI / 2;
  water.position.y = elevation;
  water.material.uniforms['size'].value = 2.6;

  return {
    mesh: water,
    setTint: (deepColor, glowColor) => {
      (water.material.uniforms['waterColor'].value as THREE.Color).copy(deepColor);
      (water.material.uniforms['sunColor'].value as THREE.Color).copy(glowColor);
    },
    update: (dt) => {
      water.material.uniforms['time'].value += dt * 0.42;
    },
  };
}

/**
 * Faisceau volumétrique doux à bords progressifs (phare & monuments).
 */
export function createLightCone(
  radius: number,
  height: number,
  color: string,
  opacity = 0.09
): THREE.Mesh {
  const geo = new THREE.ConeGeometry(radius, height, 24, 1, true);
  geo.translate(0, -height / 2, 0);

  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uColor: { value: new THREE.Color(color) },
      uOpacity: { value: opacity },
    },
    vertexShader: `
      varying vec2 vUv;
      varying vec3 vNormalView;
      varying vec3 vViewDir;
      void main() {
        vUv = uv;
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        vNormalView = normalize(normalMatrix * normal);
        vViewDir = normalize(-mvPos.xyz);
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: `
      uniform vec3 uColor;
      uniform float uOpacity;
      varying vec2 vUv;
      varying vec3 vNormalView;
      varying vec3 vViewDir;
      void main() {
        float verticalFade = smoothstep(0.0, 0.8, vUv.y) * smoothstep(1.0, 0.88, vUv.y);
        float edgeSoft = pow(abs(dot(normalize(vNormalView), normalize(vViewDir))), 1.6);
        gl_FragColor = vec4(uColor, verticalFade * edgeSoft * uOpacity);
      }
    `,
  });

  return new THREE.Mesh(geo, mat);
}

export interface AmbientParticlesHandle {
  points: THREE.Points;
  update: (dt: number, elapsed: number) => void;
}

/**
 * Particules atmosphériques adoucies par sprite alpha (pétales de cerisier,
 * feuilles d'érable, braises, lucioles de jade).
 */
export function createZoneParticles(options: {
  count: number;
  centerX: number;
  centerZ: number;
  spreadX: number;
  spreadZ: number;
  minY: number;
  maxY: number;
  color: string;
  size: number;
  velocityY: number;
  driftStrength?: number;
  spriteMap: THREE.Texture;
  additive?: boolean;
}): AmbientParticlesHandle {
  const {
    count,
    centerX,
    centerZ,
    spreadX,
    spreadZ,
    minY,
    maxY,
    color,
    size,
    velocityY,
    driftStrength = 0.55,
    spriteMap,
    additive = true,
  } = options;

  const positions = new Float32Array(count * 3);
  const speeds = new Float32Array(count);
  const phases = new Float32Array(count);

  for (let i = 0; i < count; i++) {
    positions[i * 3] = centerX + (Math.random() - 0.5) * spreadX * 2;
    positions[i * 3 + 1] = minY + Math.random() * (maxY - minY);
    positions[i * 3 + 2] = centerZ + (Math.random() - 0.5) * spreadZ * 2;
    speeds[i] = velocityY * (0.65 + Math.random() * 0.7);
    phases[i] = Math.random() * Math.PI * 2;
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));

  const mat = new THREE.PointsMaterial({
    color,
    map: spriteMap,
    size,
    transparent: true,
    opacity: additive ? 0.85 : 0.92,
    alphaTest: 0.02,
    depthWrite: false,
    blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
  });

  const points = new THREE.Points(geo, mat);

  const update = (dt: number, elapsed: number) => {
    const attr = geo.getAttribute('position') as THREE.BufferAttribute;
    for (let i = 0; i < count; i++) {
      let y = attr.getY(i) + speeds[i] * dt;
      if (speeds[i] >= 0 && y > maxY) y = minY;
      if (speeds[i] < 0 && y < minY) y = maxY;

      const x =
        attr.getX(i) + Math.sin(elapsed * 0.9 + phases[i]) * driftStrength * dt;
      const z =
        attr.getZ(i) + Math.cos(elapsed * 0.7 + phases[i]) * driftStrength * dt * 0.7;

      attr.setXYZ(i, x, y, z);
    }
    attr.needsUpdate = true;
  };

  return { points, update };
}
