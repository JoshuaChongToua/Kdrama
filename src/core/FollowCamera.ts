import * as THREE from 'three';

export interface FollowCameraOptions {
  distance?: number;
  minDistance?: number;
  maxDistance?: number;
  pitch?: number;
  minPitch?: number;
  maxPitch?: number;
  lookAtHeight?: number;
  smoothness?: number;
}

/**
 * Caméra troisième personne cinématographique suivant l'avatar dans la ville ouverte,
 * avec orbite souris, zoom molette et léger effet dynamique de FOV en course.
 */
export class FollowCamera {
  public readonly camera: THREE.PerspectiveCamera;

  private distance: number;
  private readonly minDistance: number;
  private readonly maxDistance: number;
  private yaw = 0;
  private pitch: number;
  private readonly minPitch: number;
  private readonly maxPitch: number;
  private readonly lookAtHeight: number;
  private readonly smoothness: number;
  private readonly baseFov: number;

  private readonly currentPosition = new THREE.Vector3();
  private readonly currentLookAt = new THREE.Vector3();
  private readonly desiredPosition = new THREE.Vector3();
  private readonly desiredLookAt = new THREE.Vector3();

  private isDragging = false;
  private lastPointerX = 0;
  private lastPointerY = 0;

  private readonly domElement: HTMLElement;
  private readonly onPointerDownBound: (e: PointerEvent) => void;
  private readonly onPointerMoveBound: (e: PointerEvent) => void;
  private readonly onPointerUpBound: () => void;
  private readonly onWheelBound: (e: WheelEvent) => void;

  constructor(
    camera: THREE.PerspectiveCamera,
    domElement: HTMLElement,
    options: FollowCameraOptions = {}
  ) {
    this.camera = camera;
    this.domElement = domElement;
    this.baseFov = camera.fov;

    this.distance = options.distance ?? 10.2;
    this.minDistance = options.minDistance ?? 5.5;
    this.maxDistance = options.maxDistance ?? 20;
    this.pitch = options.pitch ?? 0.27;
    this.minPitch = options.minPitch ?? 0.1;
    this.maxPitch = options.maxPitch ?? 0.92;
    this.lookAtHeight = options.lookAtHeight ?? 1.85;
    this.smoothness = options.smoothness ?? 8.5;

    this.onPointerDownBound = this.handlePointerDown.bind(this);
    this.onPointerMoveBound = this.handlePointerMove.bind(this);
    this.onPointerUpBound = this.handlePointerUp.bind(this);
    this.onWheelBound = this.handleWheel.bind(this);

    this.domElement.addEventListener('pointerdown', this.onPointerDownBound);
    window.addEventListener('pointermove', this.onPointerMoveBound);
    window.addEventListener('pointerup', this.onPointerUpBound);
    this.domElement.addEventListener('wheel', this.onWheelBound, { passive: true });
  }

  public getYaw(): number {
    return this.yaw;
  }

  public snapToTarget(target: THREE.Vector3, initialYaw = 0): void {
    this.yaw = initialYaw;
    this.computeDesiredVectors(target);
    this.currentPosition.copy(this.desiredPosition);
    this.currentLookAt.copy(this.desiredLookAt);
    this.camera.position.copy(this.currentPosition);
    this.camera.lookAt(this.currentLookAt);
  }

  public update(target: THREE.Vector3, dt: number, isSprinting = false): void {
    this.computeDesiredVectors(target);

    const t = 1 - Math.exp(-this.smoothness * dt);
    this.currentPosition.lerp(this.desiredPosition, t);
    this.currentLookAt.lerp(this.desiredLookAt, t);

    this.camera.position.copy(this.currentPosition);
    this.camera.lookAt(this.currentLookAt);

    // Léger élargissement de focale lors de la course
    const targetFov = isSprinting ? this.baseFov + 5.5 : this.baseFov;
    if (Math.abs(this.camera.fov - targetFov) > 0.05) {
      this.camera.fov = THREE.MathUtils.lerp(
        this.camera.fov,
        targetFov,
        1 - Math.exp(-6 * dt)
      );
      this.camera.updateProjectionMatrix();
    }
  }

  public dispose(): void {
    this.domElement.removeEventListener('pointerdown', this.onPointerDownBound);
    window.removeEventListener('pointermove', this.onPointerMoveBound);
    window.removeEventListener('pointerup', this.onPointerUpBound);
    this.domElement.removeEventListener('wheel', this.onWheelBound);
  }

  private computeDesiredVectors(target: THREE.Vector3): void {
    const horizontalDist = this.distance * Math.cos(this.pitch);
    const verticalOffset = this.distance * Math.sin(this.pitch);

    this.desiredPosition.set(
      target.x + Math.sin(this.yaw) * horizontalDist,
      target.y + this.lookAtHeight + verticalOffset,
      target.z + Math.cos(this.yaw) * horizontalDist
    );

    this.desiredLookAt.set(target.x, target.y + this.lookAtHeight + 0.35, target.z);
  }

  private handlePointerDown(event: PointerEvent): void {
    if (event.button !== 0 && event.button !== 2) {
      return;
    }
    this.isDragging = true;
    this.lastPointerX = event.clientX;
    this.lastPointerY = event.clientY;
    this.domElement.style.cursor = 'grabbing';
  }

  private handlePointerMove(event: PointerEvent): void {
    if (!this.isDragging) {
      return;
    }
    const dx = event.clientX - this.lastPointerX;
    const dy = event.clientY - this.lastPointerY;
    this.lastPointerX = event.clientX;
    this.lastPointerY = event.clientY;

    this.yaw -= dx * 0.0065;
    this.pitch = THREE.MathUtils.clamp(
      this.pitch + dy * 0.005,
      this.minPitch,
      this.maxPitch
    );
  }

  private handlePointerUp(): void {
    if (!this.isDragging) {
      return;
    }
    this.isDragging = false;
    this.domElement.style.cursor = 'grab';
  }

  private handleWheel(event: WheelEvent): void {
    this.distance = THREE.MathUtils.clamp(
      this.distance + event.deltaY * 0.006,
      this.minDistance,
      this.maxDistance
    );
  }
}
