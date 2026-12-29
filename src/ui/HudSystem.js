/**
 * Manages the DOM HUD overlay: combo counter, multiplier badge,
 * score, survival timer, danger meter, and game-over modal.
 */
export class HudSystem {
  constructor() {
    this.overlay = document.getElementById('hud-overlay');
    this.comboPanel = document.querySelector('.combo-panel');
    this.comboEl = document.getElementById('combo-count');
    this.multEl = document.getElementById('combo-multiplier');
    this.barEl = document.getElementById('combo-bar-fill');
    this.chainEl = document.getElementById('combo-chain');
    this.scoreEl = document.getElementById('score-value');
    this.bestEl = document.getElementById('best-combo-value');

    this.timeEl = document.getElementById('survival-time');
    this.pressureEl = document.getElementById('pressure-level');
    this.dangerPctEl = document.getElementById('danger-percent');
    this.dangerStatusEl = document.getElementById('danger-status');
    this.dangerFillEl = document.getElementById('danger-bar-fill');

    this.gameOverOverlay = document.getElementById('gameover-overlay');
    this.finalTimeEl = document.getElementById('final-time');
    this.finalScoreEl = document.getElementById('final-score');
    this.finalBestEl = document.getElementById('final-best');
  }

  show() {
    if (this.overlay) this.overlay.hidden = false;
  }

  hide() {
    if (this.overlay) this.overlay.hidden = true;
    this.hideGameOver();
  }

  hideGameOver() {
    if (this.gameOverOverlay) this.gameOverOverlay.hidden = true;
  }

  /**
   * @param {import('../systems/ComboSystem.js').ComboSystem} combo
   * @param {import('../systems/SurvivalSystem.js').SurvivalSystem} survival
   * @param {{ eyebrow?: string, title?: string, accent?: string, message?: string }} [meta]
   */
  showGameOver(combo, survival, meta = {}) {
    if (!this.gameOverOverlay) return;
    const eyebrowEl = this.gameOverOverlay.querySelector('.eyebrow');
    const titleEl = document.getElementById('gameover-title');
    const msgEl = this.gameOverOverlay.querySelector('.tagline');

    if (eyebrowEl) eyebrowEl.textContent = meta.eyebrow ?? 'ARENA OVERLOADED';
    if (titleEl) {
      titleEl.innerHTML = `${meta.title ?? 'RUN'} <span>${meta.accent ?? 'ENDED'}</span>`;
    }
    if (msgEl) {
      msgEl.textContent =
        meta.message ?? 'Keep chaining actions to drain arena danger before it hits 100%.';
    }

    this.finalTimeEl.textContent = survival.getFormattedTime();
    this.finalScoreEl.textContent = combo.score.toLocaleString();
    this.finalBestEl.textContent = String(combo.bestCombo);
    this.gameOverOverlay.hidden = false;
  }

  /**
   * Syncs all live HUD readouts with current combo and survival state.
   * @param {import('../systems/ComboSystem.js').ComboSystem} combo
   * @param {import('../systems/SurvivalSystem.js').SurvivalSystem} survival
   */
  sync(combo, survival) {
    if (this.comboEl) {
      this.comboEl.textContent = String(combo.count);
      this.comboEl.style.transform = `scale(${1 + combo.pulse * 0.22})`;
    }
    if (this.multEl) {
      this.multEl.textContent =
        combo.multiplier > 1 ? `${combo.multiplier}x ${combo.tierName}` : '1x';
    }
    if (this.comboPanel) {
      this.comboPanel.dataset.broken = combo.breakFlash > 0 ? 'true' : 'false';
    }
    if (this.barEl) {
      this.barEl.style.transform = `scaleX(${combo.getDecayRatio()})`;
    }
    if (this.scoreEl) {
      this.scoreEl.textContent = combo.score.toLocaleString();
    }
    if (this.bestEl) {
      this.bestEl.textContent = String(combo.bestCombo);
    }
    if (this.chainEl) {
      this.chainEl.textContent =
        combo.history.length > 0
          ? combo.history.join(' → ')
          : 'Chain Jump / Dash / Strike';
    }

    if (this.timeEl) {
      this.timeEl.textContent = survival.getFormattedTime();
    }
    if (this.pressureEl) {
      this.pressureEl.textContent = survival.inSafeZone
        ? `LVL ${survival.pressureLevel} · SAFE`
        : `LVL ${survival.pressureLevel}`;
    }
    if (this.dangerPctEl) {
      this.dangerPctEl.textContent = `${Math.round(survival.danger)}%`;
    }
    if (this.dangerStatusEl) {
      this.dangerStatusEl.textContent = survival.status;
      this.dangerStatusEl.dataset.status = survival.status.toLowerCase();
    }
    if (this.dangerFillEl) {
      this.dangerFillEl.style.transform = `scaleX(${survival.getDangerRatio()})`;
      this.dangerFillEl.dataset.status = survival.status.toLowerCase();
    }
  }
}
