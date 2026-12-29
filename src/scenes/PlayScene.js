import { Input } from '../core/Input.js';
import { Player } from '../entities/Player.js';
import { ComboSystem } from '../systems/ComboSystem.js';
import { SurvivalSystem } from '../systems/SurvivalSystem.js';
import { TargetSystem } from '../systems/TargetSystem.js';
import { COMBO_CONFIG } from '../utils/Constants.js';
import { Arena } from '../world/Arena.js';

const ACTION_LABELS = Object.freeze({
  JUMP: 'JUMP',
  DOUBLE_JUMP: 'AIR JUMP',
  DASH: 'DASH',
  STRIKE: 'STRIKE',
});

/**
 * Active gameplay scene hosting the arcade arena, player character,
 * combo system, and survival danger mechanic.
 */
export class PlayScene {
  /**
   * @param {object} options
   * @param {HTMLElement} options.hudElement
   * @param {HTMLButtonElement} options.backButton
   * @param {() => void} options.onExitToTitle
   */
  constructor({ hudElement, backButton, onExitToTitle }) {
    this.hudElement = hudElement;
    this.backButton = backButton;
    this.onExitToTitle = onExitToTitle;

    this.comboPanelEl = document.querySelector('.combo-panel');
    this.comboEl = document.getElementById('combo-count');
    this.multEl = document.getElementById('combo-multiplier');
    this.barEl = document.getElementById('combo-bar-fill');
    this.scoreEl = document.getElementById('score-value');
    this.bestEl = document.getElementById('best-combo-value');
    this.chainEl = document.getElementById('combo-chain');

    this.timeEl = document.getElementById('survival-time');
    this.pressureEl = document.getElementById('pressure-level');
    this.dangerStatusEl = document.getElementById('danger-status');
    this.dangerFillEl = document.getElementById('danger-bar-fill');

    this.gameOverOverlay = document.getElementById('gameover-overlay');
    this.retryBtn = document.getElementById('retry-btn');
    this.gameoverTitleBtn = document.getElementById('gameover-title-btn');
    this.finalTimeEl = document.getElementById('final-time');
    this.finalScoreEl = document.getElementById('final-score');
    this.finalBestEl = document.getElementById('final-best');

    this.input = new Input();
    this.arena = new Arena();
    this.survival = new SurvivalSystem();
    this.combo = new ComboSystem({
      onReward: () => {
        // Crossing a multiplier tier rewards extra danger purge
        this.survival.danger = Math.max(0, this.survival.danger - 8);
      },
      onBreak: () => {
        // Breaking an active streak adds a danger penalty
        this.survival.danger = Math.min(100, this.survival.danger + COMBO_CONFIG.BREAK_DANGER_PENALTY);
      },
    });
    this.targets = new TargetSystem(this.arena);
    this.player = new Player(this.arena, {
      onAction: (type, x, y) => {
        if (this.survival.isOverloaded) return;
        const label = ACTION_LABELS[type] ?? type;
        const pts = COMBO_CONFIG.POINTS[type] ?? 50;
        const wasChain = this.combo.count > 0 && this.combo.lastAction !== label;
        this.combo.registerAction(label, pts, x, y);
        this.survival.onPlayerAction(wasChain);
      },
    });

    this._handleBackClick = () => this.onExitToTitle?.();
    this._handleRetryClick = () => this._restartRun();
    this._handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        this.onExitToTitle?.();
      } else if (
        this.survival.isOverloaded &&
        (event.key === 'Enter' || event.key === ' ')
      ) {
        event.preventDefault();
        this._restartRun();
      }
    };
  }

  onEnter() {
    this.hudElement.hidden = false;
    this._restartRun();
    this.input.attach();
    this.backButton.addEventListener('click', this._handleBackClick);
    this.retryBtn?.addEventListener('click', this._handleRetryClick);
    this.gameoverTitleBtn?.addEventListener('click', this._handleBackClick);
    window.addEventListener('keydown', this._handleKeyDown);
  }

  onExit() {
    this.hudElement.hidden = true;
    if (this.gameOverOverlay) this.gameOverOverlay.hidden = true;
    this.input.detach();
    this.backButton.removeEventListener('click', this._handleBackClick);
    this.retryBtn?.removeEventListener('click', this._handleRetryClick);
    this.gameoverTitleBtn?.removeEventListener('click', this._handleBackClick);
    window.removeEventListener('keydown', this._handleKeyDown);
  }

  _restartRun() {
    this.combo.reset();
    this.survival.reset();
    this.player.reset();
    this.targets.reset(this.player);
    if (this.gameOverOverlay) this.gameOverOverlay.hidden = true;
    this._syncHud();
  }

  /**
   * @param {number} dt
   */
  update(dt) {
    this.input.update(dt);
    this.arena.update(dt);

    if (!this.survival.isOverloaded) {
      this.player.update(dt, this.input);
      this.targets.update(dt, this.player, (target) => {
        this.combo.registerAction(target.style.label, target.points, target.x, target.y);
        this.survival.onPlayerAction(true);
      });
      this.combo.update(dt, this.player.x + this.player.width * 0.5, this.player.y);
      this.survival.update(dt, this.combo.count, this.combo.multiplier, this.player, this.arena);

      if (this.survival.isOverloaded) {
        this._showGameOver();
      }
    }

    this._syncHud();
  }

  /**
   * @param {CanvasRenderingContext2D} ctx
   * @param {number} width
   * @param {number} height
   */
  render(ctx, width, height) {
    this.arena.render(ctx, width, height, () => {
      this.survival.renderSafeZone(ctx);
      this.targets.render(ctx);
      this.player.render(ctx);
      this.combo.renderPopups(ctx);
    });
    this.survival.renderOverlay(ctx, width, height);
  }

  _showGameOver() {
    if (!this.gameOverOverlay) return;
    this.finalTimeEl.textContent = this.survival.getFormattedTime();
    this.finalScoreEl.textContent = this.combo.score.toLocaleString();
    this.finalBestEl.textContent = String(this.combo.bestCombo);
    this.gameOverOverlay.hidden = false;
  }

  _syncHud() {
    if (!this.comboEl) return;

    this.comboEl.textContent = String(this.combo.count);
    this.comboEl.style.transform = `scale(${1 + this.combo.pulse * 0.22})`;
    this.multEl.textContent =
      this.combo.multiplier > 1
        ? `${this.combo.multiplier}x ${this.combo.tierName}`
        : '1x';
    if (this.comboPanelEl) {
      this.comboPanelEl.dataset.broken = this.combo.breakFlash > 0 ? 'true' : 'false';
    }
    this.barEl.style.transform = `scaleX(${this.combo.getDecayRatio()})`;
    this.scoreEl.textContent = this.combo.score.toLocaleString();
    this.bestEl.textContent = String(this.combo.bestCombo);
    this.chainEl.textContent = this.combo.history.length > 0
      ? this.combo.history.join(' → ')
      : 'Chain Jump / Dash / Strike';

    if (this.timeEl) {
      this.timeEl.textContent = this.survival.getFormattedTime();
    }
    if (this.pressureEl) {
      this.pressureEl.textContent = `LVL ${this.survival.pressureLevel}`;
    }
    if (this.dangerStatusEl) {
      this.dangerStatusEl.textContent = this.survival.status;
      this.dangerStatusEl.dataset.status = this.survival.status.toLowerCase();
    }
    if (this.dangerFillEl) {
      this.dangerFillEl.style.transform = `scaleX(${this.survival.getDangerRatio()})`;
      this.dangerFillEl.dataset.status = this.survival.status.toLowerCase();
    }
  }
}
