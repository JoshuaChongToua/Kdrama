export interface MovementInput {
  /** Avant (+1) / Arrière (-1) */
  forward: number;
  /** Droite (+1) / Gauche (-1) */
  right: number;
  /** Déclenchement du saut */
  jump: boolean;
  /** Course rapide (Shift) */
  sprint: boolean;
}

/**
 * Gère les entrées clavier (ZQSD / WASD / Flèches + Espace + Shift)
 * de manière compatible AZERTY et QWERTY.
 */
export class InputManager {
  private readonly pressedCodes = new Set<string>();
  private readonly pressedKeys = new Set<string>();
  private jumpQueued = false;
  private enabled = true;

  private readonly onKeyDownBound: (event: KeyboardEvent) => void;
  private readonly onKeyUpBound: (event: KeyboardEvent) => void;
  private readonly onBlurBound: () => void;

  constructor() {
    this.onKeyDownBound = this.handleKeyDown.bind(this);
    this.onKeyUpBound = this.handleKeyUp.bind(this);
    this.onBlurBound = this.handleBlur.bind(this);

    window.addEventListener('keydown', this.onKeyDownBound);
    window.addEventListener('keyup', this.onKeyUpBound);
    window.addEventListener('blur', this.onBlurBound);
  }

  public setEnabled(enabled: boolean): void {
    this.enabled = enabled;
    if (!enabled) {
      this.clear();
    }
  }

  public clear(): void {
    this.pressedCodes.clear();
    this.pressedKeys.clear();
    this.jumpQueued = false;
  }

  public getMovementInput(): MovementInput {
    if (!this.enabled) {
      return { forward: 0, right: 0, jump: false, sprint: false };
    }

    const forwardPressed =
      this.pressedCodes.has('KeyW') ||
      this.pressedCodes.has('ArrowUp') ||
      this.pressedKeys.has('z') ||
      this.pressedKeys.has('w');

    const backwardPressed =
      this.pressedCodes.has('KeyS') ||
      this.pressedCodes.has('ArrowDown') ||
      this.pressedKeys.has('s');

    const leftPressed =
      this.pressedCodes.has('KeyA') ||
      this.pressedCodes.has('ArrowLeft') ||
      this.pressedKeys.has('q') ||
      this.pressedKeys.has('a');

    const rightPressed =
      this.pressedCodes.has('KeyD') ||
      this.pressedCodes.has('ArrowRight') ||
      this.pressedKeys.has('d');

    const sprint =
      this.pressedCodes.has('ShiftLeft') || this.pressedCodes.has('ShiftRight');

    const forward = (forwardPressed ? 1 : 0) - (backwardPressed ? 1 : 0);
    const right = (rightPressed ? 1 : 0) - (leftPressed ? 1 : 0);
    const jump = this.jumpQueued || this.pressedCodes.has('Space');
    this.jumpQueued = false;

    return { forward, right, jump, sprint };
  }

  public dispose(): void {
    window.removeEventListener('keydown', this.onKeyDownBound);
    window.removeEventListener('keyup', this.onKeyUpBound);
    window.removeEventListener('blur', this.onBlurBound);
  }

  private handleKeyDown(event: KeyboardEvent): void {
    if (this.isTypingInInput(event.target)) {
      return;
    }

    if (
      event.code === 'Space' ||
      event.code === 'ArrowUp' ||
      event.code === 'ArrowDown' ||
      event.code === 'ArrowLeft' ||
      event.code === 'ArrowRight'
    ) {
      event.preventDefault();
    }

    if (event.code === 'Space' && !this.pressedCodes.has('Space')) {
      this.jumpQueued = true;
    }

    this.pressedCodes.add(event.code);
    this.pressedKeys.add(event.key.toLowerCase());
  }

  private handleKeyUp(event: KeyboardEvent): void {
    this.pressedCodes.delete(event.code);
    this.pressedKeys.delete(event.key.toLowerCase());
  }

  private handleBlur(): void {
    this.clear();
  }

  private isTypingInInput(target: EventTarget | null): boolean {
    if (!(target instanceof HTMLElement)) {
      return false;
    }
    const tag = target.tagName;
    return tag === 'INPUT' || tag === 'TEXTAREA' || target.isContentEditable;
  }
}
