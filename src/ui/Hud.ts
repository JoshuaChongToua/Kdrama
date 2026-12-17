import * as THREE from 'three';
import { WorldDistrictDefinition } from '../worlds/types';

/**
 * HUD minimaliste et élégant pensé pour la ville ouverte :
 * - Badge du quartier K-drama actuel (mis à jour en temps réel pendant la balade)
 * - Bannière cinématographique non bloquante à chaque changement de quartier
 * - Boussole des quartiers indiquant direction relative et distance en temps réel
 * - Barre discrète des contrôles (ZQSD / WASD / Flèches, Shift, Espace, Souris)
 */
export class Hud {
  private readonly root: HTMLElement;
  private readonly districtDotEl: HTMLElement;
  private readonly districtLabelEl: HTMLElement;
  private readonly districtNameEl: HTMLElement;
  private readonly districtSubtitleEl: HTMLElement;
  private readonly bannerEl: HTMLElement;
  private readonly bannerKickerEl: HTMLElement;
  private readonly bannerTitleEl: HTMLElement;
  private readonly bannerSubtitleEl: HTMLElement;
  private readonly toastEl: HTMLElement;
  private readonly compassItems = new Map<
    string,
    { el: HTMLElement; arrowEl: HTMLElement; distEl: HTMLElement }
  >();

  private bannerTimer: number | null = null;
  private toastTimer: number | null = null;

  constructor(container: HTMLElement, districts: WorldDistrictDefinition[]) {
    this.root = container;
    this.root.innerHTML = `
      <div class="hud-layer">
        <header class="hud-top">
          <div class="world-badge" role="status" aria-live="polite">
            <span class="world-dot" id="hud-world-dot"></span>
            <div class="world-meta">
              <span class="world-label" id="hud-world-label">Carrefour des Dramas</span>
              <h1 class="world-name" id="hud-world-name">Place de Séoul</h1>
              <p class="world-subtitle" id="hud-world-subtitle">Promenade des Cerisiers</p>
            </div>
          </div>

          <aside class="compass-card" aria-label="Boussole des quartiers">
            <span class="compass-header">Quartiers de la ville</span>
            <ul class="compass-list" id="hud-compass-list"></ul>
          </aside>
        </header>

        <div class="district-banner" id="hud-district-banner" aria-live="polite">
          <span class="banner-kicker" id="hud-banner-kicker"></span>
          <div class="banner-line"></div>
          <h2 class="banner-title" id="hud-banner-title"></h2>
          <p class="banner-subtitle" id="hud-banner-subtitle"></p>
        </div>

        <div class="hud-toast" id="hud-toast" role="status" aria-live="polite"></div>

        <footer class="hud-bottom">
          <div class="controls-bar" aria-label="Contrôles">
            <span class="control-item"><kbd>ZQSD</kbd> / <kbd>WASD</kbd> / <kbd>↑↓←→</kbd> Marcher</span>
            <span class="control-sep">•</span>
            <span class="control-item"><kbd>Shift</kbd> Courir</span>
            <span class="control-sep">•</span>
            <span class="control-item"><kbd>Espace</kbd> Sauter</span>
            <span class="control-sep">•</span>
            <span class="control-item"><kbd>Souris</kbd> Caméra</span>
          </div>
        </footer>
      </div>
    `;

    this.districtDotEl = this.query('#hud-world-dot');
    this.districtLabelEl = this.query('#hud-world-label');
    this.districtNameEl = this.query('#hud-world-name');
    this.districtSubtitleEl = this.query('#hud-world-subtitle');
    this.bannerEl = this.query('#hud-district-banner');
    this.bannerKickerEl = this.query('#hud-banner-kicker');
    this.bannerTitleEl = this.query('#hud-banner-title');
    this.bannerSubtitleEl = this.query('#hud-banner-subtitle');
    this.toastEl = this.query('#hud-toast');

    const compassList = this.query('#hud-compass-list');
    for (const district of districts) {
      const li = document.createElement('li');
      li.className = 'compass-item';
      li.style.setProperty('--item-accent', district.accentColor);
      li.innerHTML = `
        <span class="compass-dot"></span>
        <span class="compass-name">${district.name}</span>
        <span class="compass-meta">
          <span class="compass-arrow">↑</span>
          <span class="compass-dist">0m</span>
        </span>
      `;
      compassList.appendChild(li);
      this.compassItems.set(district.id, {
        el: li,
        arrowEl: li.querySelector('.compass-arrow') as HTMLElement,
        distEl: li.querySelector('.compass-dist') as HTMLElement,
      });
    }
  }

  public setDistrict(district: WorldDistrictDefinition, showBanner: boolean): void {
    this.districtLabelEl.textContent = district.dramaLabel;
    this.districtNameEl.textContent = district.name;
    this.districtSubtitleEl.textContent = district.subtitle;
    this.districtDotEl.style.backgroundColor = district.accentColor;
    this.districtDotEl.style.boxShadow = `0 0 14px ${district.accentColor}`;
    this.root.style.setProperty('--world-accent', district.accentColor);

    for (const [id, entry] of this.compassItems) {
      entry.el.classList.toggle('is-active', id === district.id);
    }

    if (showBanner) {
      this.revealDistrictBanner(district);
    }
  }

  /**
   * Met à jour les flèches de direction (relatives à la caméra) et les distances vers chaque quartier.
   */
  public updateCompass(
    playerPosition: THREE.Vector3,
    cameraYaw: number,
    districts: WorldDistrictDefinition[],
    activeDistrictId: string
  ): void {
    for (const district of districts) {
      const entry = this.compassItems.get(district.id);
      if (!entry) continue;

      const dx = district.center[0] - playerPosition.x;
      const dz = district.center[1] - playerPosition.z;
      const dist = Math.round(Math.hypot(dx, dz));

      if (district.id === activeDistrictId) {
        entry.distEl.textContent = 'Ici';
        entry.arrowEl.textContent = '✦';
        entry.arrowEl.style.transform = 'rotate(0deg)';
      } else {
        entry.distEl.textContent = `${dist}m`;
        entry.arrowEl.textContent = '↑';
        // Angle dans le repère horizontal de la caméra
        const worldAngle = Math.atan2(dx, -dz);
        const relAngleRad = worldAngle + cameraYaw;
        const deg = Math.round((relAngleRad * 180) / Math.PI);
        entry.arrowEl.style.transform = `rotate(${deg}deg)`;
      }
    }
  }

  public showToast(message: string, durationMs = 2200): void {
    if (this.toastTimer !== null) {
      window.clearTimeout(this.toastTimer);
    }
    this.toastEl.textContent = message;
    this.toastEl.classList.add('is-visible');
    this.toastTimer = window.setTimeout(() => {
      this.toastEl.classList.remove('is-visible');
      this.toastTimer = null;
    }, durationMs);
  }

  private revealDistrictBanner(district: WorldDistrictDefinition): void {
    if (this.bannerTimer !== null) {
      window.clearTimeout(this.bannerTimer);
    }
    this.bannerEl.style.setProperty('--banner-accent', district.accentColor);
    this.bannerKickerEl.textContent = district.dramaLabel;
    this.bannerTitleEl.textContent = district.name;
    this.bannerSubtitleEl.textContent = district.subtitle;

    this.bannerEl.classList.remove('is-visible');
    // Force un reflow léger pour rejouer proprement l'animation CSS
    void this.bannerEl.offsetWidth;
    this.bannerEl.classList.add('is-visible');

    this.bannerTimer = window.setTimeout(() => {
      this.bannerEl.classList.remove('is-visible');
      this.bannerTimer = null;
    }, 3200);
  }

  private query(selector: string): HTMLElement {
    const el = this.root.querySelector<HTMLElement>(selector);
    if (!el) {
      throw new Error(`Élément HUD introuvable : ${selector}`);
    }
    return el;
  }
}
