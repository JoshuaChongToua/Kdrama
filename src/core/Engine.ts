import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';

export type FrameCallback = (dt: number, elapsed: number) => void;

/**
 * Moteur principal Three.js :
 * - Tone mapping cinématographique ACESFilmic (exposure 1.15)
 * - Ombres douces PCFSoftShadowMap
 * - Éclairage par environnement IBL procédural (PMREMGenerator) pour de vrais reflets PBR
 *   sur l'or brossé, les pavés humides, l'asphalte et les carrosseries
 * - Post-processing EffectComposer + RenderPass + UnrealBloomPass + OutputPass
 */
export class Engine {
  public readonly canvas: HTMLCanvasElement;
  public readonly renderer: THREE.WebGLRenderer;
  public readonly scene: THREE.Scene;
  public readonly camera: THREE.PerspectiveCamera;

  private readonly composer: EffectComposer;
  private readonly bloomPass: UnrealBloomPass;
  private readonly environmentRT: THREE.WebGLRenderTarget;

  private animationFrameId: number | null = null;
  private lastTimestamp = 0;
  private elapsed = 0;
  private readonly callbacks = new Set<FrameCallback>();
  private readonly onResizeBound: () => void;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    this.scene = new THREE.Scene();

    const width = window.innerWidth;
    const height = window.innerHeight;

    this.camera = new THREE.PerspectiveCamera(54, width / height, 0.15, 500);

    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      powerPreference: 'high-performance',
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(width, height, false);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.15;

    // Génère un environnement IBL nocturne/crépusculaire via PMREMGenerator
    // afin que tous les matériaux PBR (or brossé, pierres humides, cristal) réfléchissent la lumière
    this.environmentRT = this.createTwilightEnvironmentMap();
    this.scene.environment = this.environmentRT.texture;
    this.scene.environmentIntensity = 0.78;

    // Chaîne de post-processing : RenderPass -> UnrealBloomPass -> OutputPass (tone mapping + sRGB)
    this.composer = new EffectComposer(this.renderer);
    this.composer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.composer.setSize(width, height);

    const renderPass = new RenderPass(this.scene, this.camera);
    this.bloomPass = new UnrealBloomPass(
      new THREE.Vector2(width, height),
      0.45, // strength subtil mais cinématographique
      0.6, // radius doux autour des lanternes, néons et cristal
      0.85 // threshold sélectif
    );
    const outputPass = new OutputPass();

    this.composer.addPass(renderPass);
    this.composer.addPass(this.bloomPass);
    this.composer.addPass(outputPass);

    this.onResizeBound = this.handleResize.bind(this);
    window.addEventListener('resize', this.onResizeBound);
  }

  public setBloomStrength(strength: number): void {
    this.bloomPass.strength = strength;
  }

  public onUpdate(callback: FrameCallback): () => void {
    this.callbacks.add(callback);
    return () => this.callbacks.delete(callback);
  }

  public start(): void {
    if (this.animationFrameId !== null) {
      return;
    }
    this.lastTimestamp = performance.now();
    const tick = (now: number) => {
      this.animationFrameId = requestAnimationFrame(tick);
      const dt = Math.min((now - this.lastTimestamp) / 1000, 0.05);
      this.lastTimestamp = now;
      this.elapsed += dt;

      for (const callback of this.callbacks) {
        callback(dt, this.elapsed);
      }

      this.composer.render();
    };

    this.animationFrameId = requestAnimationFrame(tick);
  }

  public stop(): void {
    if (this.animationFrameId !== null) {
      cancelAnimationFrame(this.animationFrameId);
      this.animationFrameId = null;
    }
  }

  public dispose(): void {
    this.stop();
    window.removeEventListener('resize', this.onResizeBound);
    this.callbacks.clear();
    this.environmentRT.dispose();
    this.composer.dispose();
    this.renderer.dispose();
  }

  /**
   * Construit une carte d'environnement IBL crépusculaire sur mesure (PMREM) :
   * voûte bleu-violet, lune argentée au zénith, panneaux chauds dorés (lanternes/vitrines)
   * et accents rosés/turquoise à l'horizon.
   */
  private createTwilightEnvironmentMap(): THREE.WebGLRenderTarget {
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    pmrem.compileEquirectangularShader();

    const envScene = new THREE.Scene();
    envScene.background = new THREE.Color('#13162b');

    const panelGeo = new THREE.PlaneGeometry(16, 10);
    const addLightPanel = (
      color: string,
      intensity: number,
      pos: [number, number, number],
      scale: [number, number] = [1, 1]
    ) => {
      const mat = new THREE.MeshBasicMaterial({
        color: new THREE.Color(color).multiplyScalar(intensity),
        side: THREE.DoubleSide,
      });
      const mesh = new THREE.Mesh(panelGeo, mat);
      mesh.position.set(...pos);
      mesh.scale.set(scale[0], scale[1], 1);
      mesh.lookAt(0, 0, 0);
      envScene.add(mesh);
    };

    // Lune / ciel au-dessus
    addLightPanel('#b8d4ff', 2.4, [-6, 18, -14], [1.4, 1.4]);
    // Lueurs chaudes des lanternes & cafés tout autour
    addLightPanel('#ffcf87', 2.6, [18, 6, 8], [1.1, 0.8]);
    addLightPanel('#ffc478', 2.2, [-18, 5, 10], [1.0, 0.8]);
    // Reflets crépusculaires rose-violet & turquoise-jade
    addLightPanel('#f29bb8', 1.8, [4, 7, 20], [1.6, 0.7]);
    addLightPanel('#4fe8d0', 1.9, [0, 6, -20], [1.4, 0.7]);
    addLightPanel('#ff4566', 1.5, [-20, 4, -6], [1.0, 0.6]);
    // Sol sombre subtil pour contraster les reflets métalliques
    addLightPanel('#181929', 0.8, [0, -14, 0], [3, 3]);

    const rt = pmrem.fromScene(envScene, 0.045);

    envScene.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        obj.geometry.dispose();
        if (Array.isArray(obj.material)) {
          obj.material.forEach((m) => m.dispose());
        } else {
          obj.material.dispose();
        }
      }
    });
    pmrem.dispose();

    return rt;
  }

  private handleResize(): void {
    const width = window.innerWidth;
    const height = window.innerHeight;
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height, false);
    this.composer.setSize(width, height);
  }
}
