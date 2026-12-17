import './style.css';
import * as THREE from 'three';
import { Engine } from './core/Engine';
import { FollowCamera } from './core/FollowCamera';
import { InputManager } from './core/InputManager';
import { CharacterPhysicsState, stepCharacterPhysics } from './core/Physics';
import { Avatar } from './avatar/Avatar';
import { DEFAULT_DISTRICT_ID, DISTRICTS, getDistrictById } from './worlds';
import { OpenWorldManager } from './worlds/OpenWorldManager';
import { Hud } from './ui/Hud';

/**
 * Orchestrateur principal de la ville ouverte 3D K-Drama Worlds.
 * Aucun portail ni téléportation : tous les quartiers K-drama forment une ville
 * continue où l'ambiance visuelle évolue en temps réel pendant la balade.
 */
class KDramaOpenWorldApp {
  public readonly engine: Engine;
  public readonly avatar: Avatar;
  public readonly world: OpenWorldManager;

  private readonly input: InputManager;
  private readonly followCamera: FollowCamera;
  private readonly hud: Hud;

  private readonly physicsState: CharacterPhysicsState;
  private readonly desiredMoveXZ = new THREE.Vector3();

  constructor(canvas: HTMLCanvasElement, hudRoot: HTMLElement) {
    this.engine = new Engine(canvas);
    this.input = new InputManager();
    this.followCamera = new FollowCamera(this.engine.camera, canvas);
    this.avatar = new Avatar();
    this.world = new OpenWorldManager(this.engine.scene, DISTRICTS);
    this.hud = new Hud(hudRoot, DISTRICTS);

    this.engine.scene.add(this.avatar.root);

    const startDistrict = getDistrictById(DEFAULT_DISTRICT_ID) ?? DISTRICTS[0];
    const startPos = new THREE.Vector3(...startDistrict.spawnPosition);

    this.physicsState = {
      position: startPos.clone(),
      velocity: new THREE.Vector3(),
      isGrounded: true,
      coyoteTimer: 0,
      lastSafePosition: startPos.clone(),
    };

    this.avatar.root.position.copy(this.physicsState.position);
    this.avatar.setFacingYaw(startDistrict.spawnYaw + Math.PI);
    this.followCamera.snapToTarget(this.physicsState.position, startDistrict.spawnYaw);
    this.hud.setDistrict(startDistrict, false);

    this.engine.onUpdate((dt, elapsed) => this.update(dt, elapsed));
    this.engine.start();
  }

  private update(dt: number, elapsed: number): void {
    const moveInput = this.input.getMovementInput();
    this.computeCameraRelativeDirection(moveInput.forward, moveInput.right);

    const step = stepCharacterPhysics(
      this.physicsState,
      this.desiredMoveXZ,
      moveInput.jump,
      moveInput.sprint,
      this.world.bounds,
      dt
    );

    if (step.fellOutOfBounds) {
      this.physicsState.position.copy(this.physicsState.lastSafePosition);
      this.physicsState.velocity.set(0, 0, 0);
      this.physicsState.isGrounded = true;
      this.hud.showToast('Retour sur la promenade', 1800);
    }

    this.avatar.root.position.copy(this.physicsState.position);
    this.avatar.update(
      {
        horizontalSpeed: step.horizontalSpeed,
        verticalVelocity: this.physicsState.velocity.y,
        isGrounded: this.physicsState.isGrounded,
        isSprinting: step.isSprinting,
        moveDirectionX: this.desiredMoveXZ.x,
        moveDirectionZ: this.desiredMoveXZ.z,
      },
      dt,
      elapsed
    );

    this.followCamera.update(this.physicsState.position, dt, step.isSprinting);

    const worldState = this.world.update(this.physicsState.position, dt, elapsed);
    this.engine.setBloomStrength(worldState.bloomStrength);

    if (worldState.districtChanged) {
      this.hud.setDistrict(worldState.activeDistrict, true);
    }

    this.hud.updateCompass(
      this.physicsState.position,
      this.followCamera.getYaw(),
      this.world.districts,
      worldState.activeDistrict.id
    );
  }

  private computeCameraRelativeDirection(forward: number, right: number): void {
    if (forward === 0 && right === 0) {
      this.desiredMoveXZ.set(0, 0, 0);
      return;
    }

    const yaw = this.followCamera.getYaw();
    const forwardX = -Math.sin(yaw);
    const forwardZ = -Math.cos(yaw);
    const rightX = Math.cos(yaw);
    const rightZ = -Math.sin(yaw);

    this.desiredMoveXZ.set(
      forwardX * forward + rightX * right,
      0,
      forwardZ * forward + rightZ * right
    );

    if (this.desiredMoveXZ.lengthSq() > 0) {
      this.desiredMoveXZ.normalize();
    }
  }
}

const canvas = document.querySelector<HTMLCanvasElement>('#scene-canvas');
const hudRoot = document.querySelector<HTMLElement>('#hud-root');

if (!canvas || !hudRoot) {
  throw new Error('Conteneurs #scene-canvas ou #hud-root introuvables dans index.html');
}

new KDramaOpenWorldApp(canvas, hudRoot);
