import * as THREE from 'three';
import { ObstacleCollider, WalkableZone } from '../core/Physics';
import { ProceduralTexturePack } from '../graphics/Textures';

export interface DistrictAtmosphere {
  skyTopColor: string;
  skyHorizonColor: string;
  skyBottomColor: string;
  skyGlowColor: string;
  fogColor: string;
  fogNear: number;
  fogFar: number;
  ambientColor: string;
  ambientIntensity: number;
  hemiSkyColor: string;
  hemiGroundColor: string;
  hemiIntensity: number;
  dirColor: string;
  dirIntensity: number;
  waterDeepColor: string;
  waterGlowColor: string;
  bloomStrength: number;
}

export interface DistrictBuildContext {
  textures: ProceduralTexturePack;
}

export interface DistrictBuildResult {
  group: THREE.Group;
  walkableZones: WalkableZone[];
  obstacles: ObstacleCollider[];
  update?: (dt: number, elapsed: number) => void;
}

/**
 * Interface modulaire d'un quartier K-drama dans la ville ouverte.
 * Chaque quartier possède son propre décor, ses zones marchables, ses collisions
 * et son ambiance lumineuse qui se fond automatiquement quand le joueur y entre à pied.
 */
export interface WorldDistrictDefinition {
  id: string;
  name: string;
  dramaLabel: string;
  subtitle: string;
  accentColor: string;
  /** Centre géographique du quartier dans la ville ouverte [x, z]. */
  center: [number, number];
  /** Rayon d'influence atmosphérique pour les transitions fluides. */
  influenceRadius: number;
  /** Point d'arrivée confortable si le joueur choisit ce quartier via la boussole. */
  spawnPosition: [number, number, number];
  spawnYaw: number;
  atmosphere: DistrictAtmosphere;
  build: (ctx: DistrictBuildContext) => DistrictBuildResult;
}
