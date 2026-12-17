import * as THREE from 'three';
import {
  AvatarConfig,
  DEFAULT_AVATAR_CONFIG,
  PartialAvatarConfig,
  mergeAvatarConfig,
} from './AvatarConfig';

export interface AvatarAnimationInput {
  horizontalSpeed: number;
  verticalVelocity: number;
  isGrounded: boolean;
  isSprinting: boolean;
  moveDirectionX: number;
  moveDirectionZ: number;
}

/**
 * Avatar 3D stylisé et modulaire (protagoniste K-drama en manteau long & écharpe).
 * - Animation fluide d'attente, de marche, de course (Shift) et de saut
 * - Rotation progressive dans la direction du mouvement
 * - Personnalisation à chaud via `updateConfig(...)` sans interrompre le moteur
 */
export class Avatar {
  public readonly root = new THREE.Group();

  private config: AvatarConfig;
  private readonly visualRoot = new THREE.Group();
  private readonly bodyGroup = new THREE.Group();
  private readonly headGroup = new THREE.Group();
  private readonly leftArmPivot = new THREE.Group();
  private readonly rightArmPivot = new THREE.Group();
  private readonly leftLegPivot = new THREE.Group();
  private readonly rightLegPivot = new THREE.Group();
  private readonly accessoriesGroup = new THREE.Group();
  private readonly headAccessoriesGroup = new THREE.Group();

  private capeMesh: THREE.Mesh | null = null;
  private scarfTailMesh: THREE.Mesh | null = null;
  private groundRing: THREE.Mesh | null = null;

  private readonly materials: {
    skin: THREE.MeshStandardMaterial;
    hair: THREE.MeshStandardMaterial;
    outfitPrimary: THREE.MeshStandardMaterial;
    outfitSecondary: THREE.MeshStandardMaterial;
    accent: THREE.MeshStandardMaterial;
    shoes: THREE.MeshStandardMaterial;
    eyes: THREE.MeshStandardMaterial;
    aura: THREE.MeshBasicMaterial;
  };

  private walkPhase = 0;
  private currentYaw = 0;

  constructor(initialConfig: PartialAvatarConfig = {}) {
    this.config = mergeAvatarConfig(DEFAULT_AVATAR_CONFIG, initialConfig);

    this.materials = {
      skin: new THREE.MeshStandardMaterial({
        color: this.config.colors.skin,
        roughness: 0.62,
        metalness: 0.04,
      }),
      hair: new THREE.MeshStandardMaterial({
        color: this.config.colors.hair,
        roughness: 0.48,
        metalness: 0.1,
      }),
      outfitPrimary: new THREE.MeshStandardMaterial({
        color: this.config.colors.outfitPrimary,
        roughness: 0.56,
        metalness: 0.1,
      }),
      outfitSecondary: new THREE.MeshStandardMaterial({
        color: this.config.colors.outfitSecondary,
        roughness: 0.72,
        metalness: 0.04,
      }),
      accent: new THREE.MeshStandardMaterial({
        color: this.config.colors.accent,
        roughness: 0.36,
        metalness: 0.35,
        emissive: new THREE.Color(this.config.colors.accent),
        emissiveIntensity: 0.12,
      }),
      shoes: new THREE.MeshStandardMaterial({
        color: this.config.colors.shoes,
        roughness: 0.44,
        metalness: 0.16,
      }),
      eyes: new THREE.MeshStandardMaterial({
        color: this.config.colors.eyes,
        roughness: 0.2,
        metalness: 0.1,
      }),
      aura: new THREE.MeshBasicMaterial({
        color: this.config.accessories.auraColor ?? '#e4b86a',
        transparent: true,
        opacity: 0.26,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    };

    this.root.name = 'PlayerAvatar';
    this.root.add(this.visualRoot);

    this.buildBody();
    this.rebuildAccessories();
    this.applyScale();
  }

  public getConfig(): AvatarConfig {
    return structuredClone(this.config);
  }

  public updateConfig(patch: PartialAvatarConfig): void {
    this.config = mergeAvatarConfig(this.config, patch);

    this.materials.skin.color.set(this.config.colors.skin);
    this.materials.hair.color.set(this.config.colors.hair);
    this.materials.outfitPrimary.color.set(this.config.colors.outfitPrimary);
    this.materials.outfitSecondary.color.set(this.config.colors.outfitSecondary);
    this.materials.accent.color.set(this.config.colors.accent);
    this.materials.accent.emissive.set(this.config.colors.accent);
    this.materials.shoes.color.set(this.config.colors.shoes);
    this.materials.eyes.color.set(this.config.colors.eyes);

    this.applyScale();
    this.rebuildAccessories();
  }

  public setFacingYaw(yaw: number): void {
    this.currentYaw = yaw;
    this.visualRoot.rotation.y = yaw;
  }

  public update(input: AvatarAnimationInput, dt: number, elapsed: number): void {
    if (Math.abs(input.moveDirectionX) > 0.01 || Math.abs(input.moveDirectionZ) > 0.01) {
      const targetYaw = Math.atan2(input.moveDirectionX, input.moveDirectionZ);
      this.currentYaw = lerpAngle(this.currentYaw, targetYaw, 1 - Math.exp(-12 * dt));
      this.visualRoot.rotation.y = this.currentYaw;
    }

    const speedFactor = THREE.MathUtils.clamp(input.horizontalSpeed / 7.8, 0, 1.55);

    if (!input.isGrounded) {
      const jumpLift = THREE.MathUtils.clamp(input.verticalVelocity / 10, -1, 1);
      const targetArmX = -0.68 - jumpLift * 0.35;

      this.leftArmPivot.rotation.x = THREE.MathUtils.lerp(
        this.leftArmPivot.rotation.x,
        targetArmX,
        10 * dt
      );
      this.rightArmPivot.rotation.x = THREE.MathUtils.lerp(
        this.rightArmPivot.rotation.x,
        targetArmX,
        10 * dt
      );
      this.leftArmPivot.rotation.z = THREE.MathUtils.lerp(this.leftArmPivot.rotation.z, 0.26, 10 * dt);
      this.rightArmPivot.rotation.z = THREE.MathUtils.lerp(this.rightArmPivot.rotation.z, -0.26, 10 * dt);
      this.leftLegPivot.rotation.x = THREE.MathUtils.lerp(this.leftLegPivot.rotation.x, 0.42, 10 * dt);
      this.rightLegPivot.rotation.x = THREE.MathUtils.lerp(this.rightLegPivot.rotation.x, -0.32, 10 * dt);
      this.bodyGroup.position.y = THREE.MathUtils.lerp(this.bodyGroup.position.y, 0.06, 8 * dt);
      this.bodyGroup.rotation.x = THREE.MathUtils.lerp(this.bodyGroup.rotation.x, 0.08, 8 * dt);
    } else if (speedFactor > 0.05) {
      this.walkPhase += dt * (7.2 + speedFactor * 6.2);
      const strideAmp = Math.min(0.95, 0.68 * speedFactor);
      const swing = Math.sin(this.walkPhase) * strideAmp;
      const bob = Math.abs(Math.sin(this.walkPhase)) * 0.08 * Math.min(speedFactor, 1.3);

      this.leftLegPivot.rotation.x = swing;
      this.rightLegPivot.rotation.x = -swing;
      this.leftArmPivot.rotation.x = -swing * 0.88;
      this.rightArmPivot.rotation.x = swing * 0.88;
      this.leftArmPivot.rotation.z = THREE.MathUtils.lerp(this.leftArmPivot.rotation.z, 0.09, 10 * dt);
      this.rightArmPivot.rotation.z = THREE.MathUtils.lerp(this.rightArmPivot.rotation.z, -0.09, 10 * dt);

      this.bodyGroup.position.y = bob;
      this.bodyGroup.rotation.x = THREE.MathUtils.lerp(
        this.bodyGroup.rotation.x,
        (input.isSprinting ? 0.16 : 0.08) * Math.min(speedFactor, 1.2),
        10 * dt
      );
      this.headGroup.rotation.y = Math.sin(this.walkPhase * 0.5) * 0.04;
    } else {
      const breathe = Math.sin(elapsed * 2.2);
      const relax = 1 - Math.exp(-10 * dt);

      this.leftLegPivot.rotation.x = THREE.MathUtils.lerp(this.leftLegPivot.rotation.x, 0, relax);
      this.rightLegPivot.rotation.x = THREE.MathUtils.lerp(this.rightLegPivot.rotation.x, 0, relax);
      this.leftArmPivot.rotation.x = THREE.MathUtils.lerp(this.leftArmPivot.rotation.x, 0.03, relax);
      this.rightArmPivot.rotation.x = THREE.MathUtils.lerp(this.rightArmPivot.rotation.x, -0.03, relax);
      this.leftArmPivot.rotation.z = THREE.MathUtils.lerp(
        this.leftArmPivot.rotation.z,
        0.07 + breathe * 0.02,
        relax
      );
      this.rightArmPivot.rotation.z = THREE.MathUtils.lerp(
        this.rightArmPivot.rotation.z,
        -0.07 - breathe * 0.02,
        relax
      );

      this.bodyGroup.position.y = breathe * 0.02;
      this.bodyGroup.rotation.x = THREE.MathUtils.lerp(this.bodyGroup.rotation.x, 0, relax);
      this.headGroup.rotation.y = Math.sin(elapsed * 0.9) * 0.06;
    }

    if (this.scarfTailMesh) {
      const wind = Math.sin(elapsed * 4.2) * 0.06 + speedFactor * 0.25;
      this.scarfTailMesh.rotation.x = THREE.MathUtils.lerp(
        this.scarfTailMesh.rotation.x,
        -wind,
        8 * dt
      );
    }

    if (this.capeMesh) {
      const capeTargetX = 0.12 + speedFactor * 0.42 + (!input.isGrounded ? 0.25 : 0);
      this.capeMesh.rotation.x = THREE.MathUtils.lerp(
        this.capeMesh.rotation.x,
        capeTargetX + Math.sin(elapsed * 4.5) * 0.04,
        8 * dt
      );
    }

    if (this.groundRing) {
      this.groundRing.rotation.z = elapsed * 0.45;
    }
  }

  public dispose(): void {
    this.root.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        obj.geometry.dispose();
      }
    });
    Object.values(this.materials).forEach((material) => material.dispose());
  }

  private buildBody(): void {
    this.visualRoot.add(this.bodyGroup);

    const torso = new THREE.Mesh(
      new THREE.CylinderGeometry(0.24, 0.3, 0.68, 12),
      this.materials.outfitPrimary
    );
    torso.position.y = 1.04;
    torso.castShadow = true;
    torso.receiveShadow = true;
    this.bodyGroup.add(torso);

    const innerShirt = new THREE.Mesh(
      new THREE.BoxGeometry(0.22, 0.52, 0.1),
      this.materials.outfitSecondary
    );
    innerShirt.position.set(0, 1.08, 0.21);
    this.bodyGroup.add(innerShirt);

    const coatTail = new THREE.Mesh(
      new THREE.CylinderGeometry(0.29, 0.37, 0.36, 12, 1, true),
      this.materials.outfitPrimary
    );
    coatTail.material.side = THREE.DoubleSide;
    coatTail.position.y = 0.6;
    coatTail.castShadow = true;
    this.bodyGroup.add(coatTail);

    const belt = new THREE.Mesh(
      new THREE.CylinderGeometry(0.295, 0.305, 0.06, 12),
      this.materials.accent
    );
    belt.position.y = 0.78;
    this.bodyGroup.add(belt);

    this.headGroup.position.set(0, 1.44, 0);
    this.bodyGroup.add(this.headGroup);

    const neck = new THREE.Mesh(
      new THREE.CylinderGeometry(0.085, 0.095, 0.14, 10),
      this.materials.skin
    );
    neck.position.y = 0.03;
    this.headGroup.add(neck);

    const head = new THREE.Mesh(
      new THREE.SphereGeometry(0.23, 20, 16),
      this.materials.skin
    );
    head.position.y = 0.26;
    head.scale.set(0.96, 1.04, 0.96);
    head.castShadow = true;
    this.headGroup.add(head);

    const hairCrown = new THREE.Mesh(
      new THREE.SphereGeometry(0.248, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.62),
      this.materials.hair
    );
    hairCrown.position.set(0, 0.29, -0.02);
    hairCrown.rotation.x = -0.18;
    hairCrown.castShadow = true;
    this.headGroup.add(hairCrown);

    const hairBack = new THREE.Mesh(
      new THREE.BoxGeometry(0.42, 0.25, 0.14),
      this.materials.hair
    );
    hairBack.position.set(0, 0.22, -0.16);
    this.headGroup.add(hairBack);

    const bangs = new THREE.Mesh(
      new THREE.BoxGeometry(0.32, 0.09, 0.08),
      this.materials.hair
    );
    bangs.position.set(0, 0.39, 0.19);
    bangs.rotation.x = 0.18;
    this.headGroup.add(bangs);

    const eyeGeo = new THREE.SphereGeometry(0.026, 10, 10);
    const leftEye = new THREE.Mesh(eyeGeo, this.materials.eyes);
    leftEye.position.set(-0.08, 0.27, 0.2);
    const rightEye = new THREE.Mesh(eyeGeo, this.materials.eyes);
    rightEye.position.set(0.08, 0.27, 0.2);
    this.headGroup.add(leftEye, rightEye);

    this.headGroup.add(this.headAccessoriesGroup);

    this.leftArmPivot.position.set(-0.32, 1.32, 0);
    this.rightArmPivot.position.set(0.32, 1.32, 0);
    this.bodyGroup.add(this.leftArmPivot, this.rightArmPivot);

    this.buildArm(this.leftArmPivot);
    this.buildArm(this.rightArmPivot);

    this.leftLegPivot.position.set(-0.13, 0.72, 0);
    this.rightLegPivot.position.set(0.13, 0.72, 0);
    this.bodyGroup.add(this.leftLegPivot, this.rightLegPivot);

    this.buildLeg(this.leftLegPivot);
    this.buildLeg(this.rightLegPivot);

    this.bodyGroup.add(this.accessoriesGroup);
  }

  private buildArm(pivot: THREE.Group): void {
    const sleeve = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.075, 0.42, 6, 10),
      this.materials.outfitPrimary
    );
    sleeve.position.y = -0.26;
    sleeve.castShadow = true;
    pivot.add(sleeve);

    const hand = new THREE.Mesh(
      new THREE.SphereGeometry(0.068, 10, 10),
      this.materials.skin
    );
    hand.position.y = -0.53;
    pivot.add(hand);
  }

  private buildLeg(pivot: THREE.Group): void {
    const trouser = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.085, 0.48, 6, 10),
      this.materials.shoes
    );
    trouser.position.y = -0.32;
    trouser.castShadow = true;
    pivot.add(trouser);

    const shoe = new THREE.Mesh(
      new THREE.BoxGeometry(0.15, 0.11, 0.26),
      this.materials.shoes
    );
    shoe.position.set(0, -0.66, 0.04);
    shoe.castShadow = true;
    pivot.add(shoe);
  }

  private rebuildAccessories(): void {
    clearGroup(this.accessoriesGroup);
    clearGroup(this.headAccessoriesGroup);
    this.capeMesh = null;
    this.scarfTailMesh = null;

    if (this.groundRing) {
      this.visualRoot.remove(this.groundRing);
      this.groundRing.geometry.dispose();
      this.groundRing = null;
    }

    if (this.config.accessories.scarf) {
      const scarfCollar = new THREE.Mesh(
        new THREE.TorusGeometry(0.17, 0.055, 10, 20),
        this.materials.accent
      );
      scarfCollar.rotation.x = Math.PI / 2;
      scarfCollar.position.set(0, 1.38, 0.02);
      scarfCollar.castShadow = true;
      this.accessoriesGroup.add(scarfCollar);

      const scarfTailGeo = new THREE.BoxGeometry(0.12, 0.38, 0.04);
      scarfTailGeo.translate(0, -0.19, 0);
      const scarfTail = new THREE.Mesh(scarfTailGeo, this.materials.accent);
      scarfTail.position.set(0.11, 1.37, 0.22);
      scarfTail.rotation.z = -0.14;
      this.accessoriesGroup.add(scarfTail);
      this.scarfTailMesh = scarfTail;
    }

    if (this.config.accessories.cape) {
      const capeGeo = new THREE.PlaneGeometry(0.66, 1.02, 4, 4);
      capeGeo.translate(0, -0.51, 0);
      const cape = new THREE.Mesh(capeGeo, this.materials.accent);
      cape.material.side = THREE.DoubleSide;
      cape.position.set(0, 1.34, -0.22);
      cape.castShadow = true;
      this.accessoriesGroup.add(cape);
      this.capeMesh = cape;
    }

    if (this.config.accessories.head === 'beret') {
      const beret = new THREE.Mesh(
        new THREE.CylinderGeometry(0.24, 0.21, 0.08, 16),
        this.materials.accent
      );
      beret.position.set(0.03, 0.52, -0.02);
      beret.rotation.z = -0.18;
      this.headAccessoriesGroup.add(beret);
    } else if (this.config.accessories.head === 'halo') {
      const halo = new THREE.Mesh(
        new THREE.TorusGeometry(0.24, 0.022, 10, 28),
        this.materials.accent
      );
      halo.rotation.x = Math.PI / 2;
      halo.position.set(0, 0.64, 0);
      this.headAccessoriesGroup.add(halo);
    } else if (this.config.accessories.head === 'crown') {
      const crown = new THREE.Mesh(
        new THREE.CylinderGeometry(0.16, 0.14, 0.11, 6, 1, true),
        this.materials.accent
      );
      crown.position.set(0, 0.56, 0);
      this.headAccessoriesGroup.add(crown);
    }

    if (this.config.accessories.auraColor) {
      this.materials.aura.color.set('#05060c');
      this.materials.aura.opacity = 0.34;
      const shadowDisc = new THREE.Mesh(
        new THREE.CircleGeometry(0.42, 24),
        this.materials.aura
      );
      shadowDisc.rotation.x = -Math.PI / 2;
      shadowDisc.position.y = 0.028;
      this.visualRoot.add(shadowDisc);
      this.groundRing = shadowDisc;
    }
  }

  private applyScale(): void {
    this.visualRoot.scale.setScalar(this.config.scale);
  }
}

function clearGroup(group: THREE.Group): void {
  while (group.children.length > 0) {
    const child = group.children[0];
    group.remove(child);
    child.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        obj.geometry.dispose();
      }
    });
  }
}

function lerpAngle(current: number, target: number, t: number): number {
  let diff = ((target - current + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return current + diff * t;
}
