import * as THREE from 'three';
import { ObstacleCollider, PhysicsWorldBounds, WalkableZone } from '../core/Physics';
import {
  ProceduralTexturePack,
  createProceduralTexturePack,
} from '../graphics/Textures';
import { WorldBackdropHandle, createWorldBackdrop } from './worldBackdrop';
import { WorldDistrictDefinition } from './types';

export interface OpenWorldAtmosphereOutput {
  activeDistrict: WorldDistrictDefinition;
  districtChanged: boolean;
  bloomStrength: number;
}

/**
 * Assemble l'ensemble des quartiers K-drama en UNE SEULE grande ville ouverte continue.
 * Lorsque le joueur se promène d'un quartier à l'autre, le ciel, le brouillard,
 * les lumières, les reflets de l'eau et l'intensité du bloom se fondent en temps réel.
 */
export class OpenWorldManager {
  public readonly bounds: PhysicsWorldBounds;
  public readonly districts: WorldDistrictDefinition[];

  private readonly scene: THREE.Scene;
  private readonly textures: ProceduralTexturePack;
  private readonly backdrop: WorldBackdropHandle;
  private readonly worldRoot = new THREE.Group();
  private readonly updaters: Array<(dt: number, elapsed: number) => void> = [];

  private readonly ambientLight: THREE.AmbientLight;
  private readonly hemiLight: THREE.HemisphereLight;
  private readonly dirLight: THREE.DirectionalLight;
  private readonly fog: THREE.Fog;

  private activeDistrict: WorldDistrictDefinition;

  // Vecteurs temporaires réutilisés pour éviter les allocations par frame
  private readonly tmpSkyTop = new THREE.Color();
  private readonly tmpSkyHorizon = new THREE.Color();
  private readonly tmpSkyBottom = new THREE.Color();
  private readonly tmpSkyGlow = new THREE.Color();
  private readonly tmpFog = new THREE.Color();
  private readonly tmpAmbient = new THREE.Color();
  private readonly tmpHemiSky = new THREE.Color();
  private readonly tmpHemiGround = new THREE.Color();
  private readonly tmpDir = new THREE.Color();
  private readonly tmpWaterDeep = new THREE.Color();
  private readonly tmpWaterGlow = new THREE.Color();
  private readonly scratchColor = new THREE.Color();

  private currentBloom = 0.52;

  constructor(scene: THREE.Scene, districts: WorldDistrictDefinition[]) {
    this.scene = scene;
    this.districts = districts;
    this.activeDistrict = districts[0];
    this.textures = createProceduralTexturePack();
    this.backdrop = createWorldBackdrop(this.textures);

    this.worldRoot.name = 'OpenWorldCity';
    this.scene.add(this.backdrop.group);
    this.scene.add(this.worldRoot);

    // Lumières globales interpolées dynamiquement selon le quartier
    const initAtmo = this.activeDistrict.atmosphere;
    this.fog = new THREE.Fog(initAtmo.fogColor, initAtmo.fogNear, initAtmo.fogFar);
    this.scene.fog = this.fog;
    this.scene.background = new THREE.Color(initAtmo.skyBottomColor);

    this.ambientLight = new THREE.AmbientLight(
      initAtmo.ambientColor,
      initAtmo.ambientIntensity
    );
    this.hemiLight = new THREE.HemisphereLight(
      initAtmo.hemiSkyColor,
      initAtmo.hemiGroundColor,
      initAtmo.hemiIntensity
    );
    this.dirLight = new THREE.DirectionalLight(
      initAtmo.dirColor,
      initAtmo.dirIntensity
    );
    this.dirLight.position.set(28, 48, 32);
    this.dirLight.castShadow = true;
    this.dirLight.shadow.mapSize.set(2048, 2048);
    this.dirLight.shadow.camera.near = 2;
    this.dirLight.shadow.camera.far = 180;
    const shadowSize = 46;
    this.dirLight.shadow.camera.left = -shadowSize;
    this.dirLight.shadow.camera.right = shadowSize;
    this.dirLight.shadow.camera.top = shadowSize;
    this.dirLight.shadow.camera.bottom = -shadowSize;
    this.dirLight.shadow.bias = -0.0004;
    this.dirLight.shadow.normalBias = 0.03;

    this.scene.add(this.ambientLight, this.hemiLight, this.dirLight, this.dirLight.target);

    // Construction simultanée de tous les quartiers reliés
    const allWalkable: WalkableZone[] = [];
    const allObstacles: ObstacleCollider[] = [];

    for (const district of districts) {
      const built = district.build({ textures: this.textures });
      this.worldRoot.add(built.group);
      allWalkable.push(...built.walkableZones);
      allObstacles.push(...built.obstacles);
      if (built.update) {
        this.updaters.push(built.update);
      }
    }

    this.bounds = {
      walkableZones: allWalkable,
      obstacles: allObstacles,
      fallResetY: -4.2,
    };

    // Applique l'ambiance initiale immédiatement
    this.blendAtmosphere(
      new THREE.Vector3(...this.activeDistrict.spawnPosition),
      1
    );
  }

  public getActiveDistrict(): WorldDistrictDefinition {
    return this.activeDistrict;
  }

  public update(
    playerPosition: THREE.Vector3,
    dt: number,
    elapsed: number
  ): OpenWorldAtmosphereOutput {
    // Suivi discret de la zone d'ombres directionnelles autour du joueur
    this.dirLight.position.set(
      playerPosition.x + 28,
      48,
      playerPosition.z + 32
    );
    this.dirLight.target.position.set(playerPosition.x, 0, playerPosition.z);

    this.backdrop.update(dt, elapsed);
    for (const fn of this.updaters) {
      fn(dt, elapsed);
    }

    const dominant = this.detectDistrict(playerPosition);
    const districtChanged = dominant.id !== this.activeDistrict.id;
    if (districtChanged) {
      this.activeDistrict = dominant;
    }

    const smoothStep = 1 - Math.exp(-2.6 * dt);
    this.blendAtmosphere(playerPosition, smoothStep);

    return {
      activeDistrict: this.activeDistrict,
      districtChanged,
      bloomStrength: this.currentBloom,
    };
  }

  public dispose(): void {
    this.textures.dispose();
  }

  /**
   * Détermine le quartier courant avec une légère hystérésis pour éviter tout clignotement aux frontières.
   */
  private detectDistrict(pos: THREE.Vector3): WorldDistrictDefinition {
    let best = this.activeDistrict;
    let bestScore = Infinity;

    for (const district of this.districts) {
      const dx = pos.x - district.center[0];
      const dz = pos.z - district.center[1];
      const normalizedDist = Math.hypot(dx, dz) / district.influenceRadius;
      // Léger bonus de stabilité pour le quartier actuellement actif
      const score =
        district.id === this.activeDistrict.id
          ? normalizedDist * 0.91
          : normalizedDist;

      if (score < bestScore) {
        bestScore = score;
        best = district;
      }
    }

    return best;
  }

  /**
   * Interpole en continu toutes les variables d'ambiance (ciel, brouillard,
   * lumières, eau, bloom) à partir de la distance pondérée aux quartiers voisins.
   */
  private blendAtmosphere(pos: THREE.Vector3, lerpFactor: number): void {
    let totalWeight = 0;
    const weights: number[] = [];

    for (const district of this.districts) {
      const dx = pos.x - district.center[0];
      const dz = pos.z - district.center[1];
      const ratio = Math.hypot(dx, dz) / district.influenceRadius;
      // Courbe gaussienne douce pour des transitions imperceptibles en marchant
      const w = Math.exp(-ratio * ratio * 1.9) + 0.001;
      weights.push(w);
      totalWeight += w;
    }

    this.tmpSkyTop.setRGB(0, 0, 0);
    this.tmpSkyHorizon.setRGB(0, 0, 0);
    this.tmpSkyBottom.setRGB(0, 0, 0);
    this.tmpSkyGlow.setRGB(0, 0, 0);
    this.tmpFog.setRGB(0, 0, 0);
    this.tmpAmbient.setRGB(0, 0, 0);
    this.tmpHemiSky.setRGB(0, 0, 0);
    this.tmpHemiGround.setRGB(0, 0, 0);
    this.tmpDir.setRGB(0, 0, 0);
    this.tmpWaterDeep.setRGB(0, 0, 0);
    this.tmpWaterGlow.setRGB(0, 0, 0);

    let fogNear = 0;
    let fogFar = 0;
    let ambientInt = 0;
    let hemiInt = 0;
    let dirInt = 0;
    let targetBloom = 0;

    for (let i = 0; i < this.districts.length; i++) {
      const n = weights[i] / totalWeight;
      const a = this.districts[i].atmosphere;

      this.addWeightedColor(this.tmpSkyTop, a.skyTopColor, n);
      this.addWeightedColor(this.tmpSkyHorizon, a.skyHorizonColor, n);
      this.addWeightedColor(this.tmpSkyBottom, a.skyBottomColor, n);
      this.addWeightedColor(this.tmpSkyGlow, a.skyGlowColor, n);
      this.addWeightedColor(this.tmpFog, a.fogColor, n);
      this.addWeightedColor(this.tmpAmbient, a.ambientColor, n);
      this.addWeightedColor(this.tmpHemiSky, a.hemiSkyColor, n);
      this.addWeightedColor(this.tmpHemiGround, a.hemiGroundColor, n);
      this.addWeightedColor(this.tmpDir, a.dirColor, n);
      this.addWeightedColor(this.tmpWaterDeep, a.waterDeepColor, n);
      this.addWeightedColor(this.tmpWaterGlow, a.waterGlowColor, n);

      fogNear += a.fogNear * n;
      fogFar += a.fogFar * n;
      ambientInt += a.ambientIntensity * n;
      hemiInt += a.hemiIntensity * n;
      dirInt += a.dirIntensity * n;
      targetBloom += a.bloomStrength * n;
    }

    this.fog.color.lerp(this.tmpFog, lerpFactor);
    this.fog.near = THREE.MathUtils.lerp(this.fog.near, fogNear, lerpFactor);
    this.fog.far = THREE.MathUtils.lerp(this.fog.far, fogFar, lerpFactor);

    this.ambientLight.color.lerp(this.tmpAmbient, lerpFactor);
    this.ambientLight.intensity = THREE.MathUtils.lerp(
      this.ambientLight.intensity,
      ambientInt,
      lerpFactor
    );

    this.hemiLight.color.lerp(this.tmpHemiSky, lerpFactor);
    this.hemiLight.groundColor.lerp(this.tmpHemiGround, lerpFactor);
    this.hemiLight.intensity = THREE.MathUtils.lerp(
      this.hemiLight.intensity,
      hemiInt,
      lerpFactor
    );

    this.dirLight.color.lerp(this.tmpDir, lerpFactor);
    this.dirLight.intensity = THREE.MathUtils.lerp(
      this.dirLight.intensity,
      dirInt,
      lerpFactor
    );

    this.backdrop.sky.setColors(
      this.tmpSkyTop,
      this.tmpSkyHorizon,
      this.tmpSkyBottom,
      this.tmpSkyGlow
    );
    this.backdrop.water.setTint(this.tmpWaterDeep, this.tmpWaterGlow);

    this.currentBloom = THREE.MathUtils.lerp(
      this.currentBloom,
      targetBloom,
      lerpFactor
    );
  }

  private addWeightedColor(target: THREE.Color, hex: string, weight: number): void {
    this.scratchColor.set(hex);
    target.r += this.scratchColor.r * weight;
    target.g += this.scratchColor.g * weight;
    target.b += this.scratchColor.b * weight;
  }
}
