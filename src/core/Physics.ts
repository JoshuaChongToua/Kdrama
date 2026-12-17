import * as THREE from 'three';

export type WalkableZone =
  | {
      type: 'circle';
      x: number;
      z: number;
      radius: number;
      y: number;
    }
  | {
      type: 'box';
      minX: number;
      maxX: number;
      minZ: number;
      maxZ: number;
      y: number;
    };

export type ObstacleCollider =
  | {
      type: 'cylinder';
      x: number;
      z: number;
      radius: number;
      minY?: number;
      maxY?: number;
    }
  | {
      type: 'box';
      minX: number;
      maxX: number;
      minZ: number;
      maxZ: number;
      minY?: number;
      maxY?: number;
    };

export interface PhysicsWorldBounds {
  walkableZones: WalkableZone[];
  obstacles: ObstacleCollider[];
  /** Hauteur en dessous de laquelle l'avatar est replacé proprement sur la rive/promenade. */
  fallResetY: number;
}

export interface CharacterPhysicsState {
  position: THREE.Vector3;
  velocity: THREE.Vector3;
  isGrounded: boolean;
  coyoteTimer: number;
  lastSafePosition: THREE.Vector3;
}

export interface PhysicsStepResult {
  fellOutOfBounds: boolean;
  horizontalSpeed: number;
  isSprinting: boolean;
}

const GRAVITY = -26;
const JUMP_SPEED = 9.6;
const WALK_SPEED = 7.8;
const SPRINT_SPEED = 13.2;
const GROUND_ACCEL = 16;
const AIR_ACCEL = 7;
const COYOTE_TIME = 0.12;
const STEP_UP_TOLERANCE = 0.52;
const AVATAR_RADIUS = 0.45;

/**
 * Physique légère pour l'exploration en monde ouvert :
 * marche/course fluide, saut réactif, ponts & quais multi-niveaux,
 * collisions douces contre les bâtiments et retour propre sur la dernière position sûre en cas de chute dans l'eau.
 */
export function stepCharacterPhysics(
  state: CharacterPhysicsState,
  desiredDirectionXZ: THREE.Vector3,
  wantsJump: boolean,
  wantsSprint: boolean,
  bounds: PhysicsWorldBounds,
  dt: number
): PhysicsStepResult {
  const prevY = state.position.y;
  const isMoving = desiredDirectionXZ.lengthSq() > 0.001;
  const isSprinting = wantsSprint && isMoving;
  const moveSpeed = isSprinting ? SPRINT_SPEED : WALK_SPEED;

  const targetVx = desiredDirectionXZ.x * moveSpeed;
  const targetVz = desiredDirectionXZ.z * moveSpeed;
  const accel = state.isGrounded ? GROUND_ACCEL : AIR_ACCEL;
  const blend = 1 - Math.exp(-accel * dt);

  state.velocity.x = THREE.MathUtils.lerp(state.velocity.x, targetVx, blend);
  state.velocity.z = THREE.MathUtils.lerp(state.velocity.z, targetVz, blend);

  if (Math.abs(state.velocity.x) < 0.01 && !isMoving) state.velocity.x = 0;
  if (Math.abs(state.velocity.z) < 0.01 && !isMoving) state.velocity.z = 0;

  if (state.isGrounded) {
    state.coyoteTimer = COYOTE_TIME;
  } else {
    state.coyoteTimer = Math.max(0, state.coyoteTimer - dt);
  }

  if (wantsJump && state.coyoteTimer > 0) {
    state.velocity.y = JUMP_SPEED;
    state.isGrounded = false;
    state.coyoteTimer = 0;
  }

  state.velocity.y += GRAVITY * dt;

  state.position.x += state.velocity.x * dt;
  state.position.z += state.velocity.z * dt;
  state.position.y += state.velocity.y * dt;

  resolveObstacleCollisions(state.position, bounds.obstacles, AVATAR_RADIUS);

  const groundY = findGroundHeight(
    state.position.x,
    state.position.z,
    prevY,
    bounds.walkableZones,
    AVATAR_RADIUS * 0.65
  );

  if (groundY !== null && state.position.y <= groundY && state.velocity.y <= 0) {
    state.position.y = groundY;
    state.velocity.y = 0;
    state.isGrounded = true;
    // Enregistre la position sûre quand le joueur est bien à l'intérieur d'une surface
    if (
      findGroundHeight(
        state.position.x,
        state.position.z,
        prevY,
        bounds.walkableZones,
        -0.55
      ) !== null
    ) {
      state.lastSafePosition.copy(state.position);
    }
  } else if (
    groundY !== null &&
    state.isGrounded &&
    state.position.y - groundY <= STEP_UP_TOLERANCE &&
    state.velocity.y <= 0
  ) {
    state.position.y = groundY;
    state.velocity.y = 0;
    state.isGrounded = true;
  } else {
    state.isGrounded = false;
  }

  const horizontalSpeed = Math.hypot(state.velocity.x, state.velocity.z);
  const fellOutOfBounds = state.position.y < bounds.fallResetY;

  return { fellOutOfBounds, horizontalSpeed, isSprinting };
}

function findGroundHeight(
  x: number,
  z: number,
  prevY: number,
  zones: WalkableZone[],
  footMargin: number
): number | null {
  let highestValidY: number | null = null;

  for (const zone of zones) {
    if (zone.y > prevY + STEP_UP_TOLERANCE) {
      continue;
    }

    let inside = false;
    if (zone.type === 'circle') {
      const dx = x - zone.x;
      const dz = z - zone.z;
      const effectiveRadius = Math.max(0.1, zone.radius + footMargin);
      inside = dx * dx + dz * dz <= effectiveRadius * effectiveRadius;
    } else {
      inside =
        x >= zone.minX - footMargin &&
        x <= zone.maxX + footMargin &&
        z >= zone.minZ - footMargin &&
        z <= zone.maxZ + footMargin;
    }

    if (inside && (highestValidY === null || zone.y > highestValidY)) {
      highestValidY = zone.y;
    }
  }

  return highestValidY;
}

function resolveObstacleCollisions(
  position: THREE.Vector3,
  obstacles: ObstacleCollider[],
  avatarRadius: number
): void {
  const avatarHeight = 1.9;

  for (const obstacle of obstacles) {
    const minY = obstacle.minY ?? -100;
    const maxY = obstacle.maxY ?? 100;
    if (position.y + avatarHeight < minY || position.y > maxY) {
      continue;
    }

    if (obstacle.type === 'cylinder') {
      const dx = position.x - obstacle.x;
      const dz = position.z - obstacle.z;
      const distSq = dx * dx + dz * dz;
      const minDist = obstacle.radius + avatarRadius;

      if (distSq < minDist * minDist) {
        const dist = Math.sqrt(distSq) || 0.0001;
        const push = minDist - dist;
        position.x += (dx / dist) * push;
        position.z += (dz / dist) * push;
      }
    } else {
      const closestX = THREE.MathUtils.clamp(position.x, obstacle.minX, obstacle.maxX);
      const closestZ = THREE.MathUtils.clamp(position.z, obstacle.minZ, obstacle.maxZ);
      const dx = position.x - closestX;
      const dz = position.z - closestZ;
      const distSq = dx * dx + dz * dz;

      if (distSq < avatarRadius * avatarRadius) {
        if (distSq > 0.00001) {
          const dist = Math.sqrt(distSq);
          const push = avatarRadius - dist;
          position.x += (dx / dist) * push;
          position.z += (dz / dist) * push;
        } else {
          const toLeft = Math.abs(position.x - obstacle.minX);
          const toRight = Math.abs(obstacle.maxX - position.x);
          const toFront = Math.abs(position.z - obstacle.minZ);
          const toBack = Math.abs(obstacle.maxZ - position.z);
          const smallest = Math.min(toLeft, toRight, toFront, toBack);
          if (smallest === toLeft) position.x = obstacle.minX - avatarRadius;
          else if (smallest === toRight) position.x = obstacle.maxX + avatarRadius;
          else if (smallest === toFront) position.z = obstacle.minZ - avatarRadius;
          else position.z = obstacle.maxZ + avatarRadius;
        }
      }
    }
  }
}
