import { Input } from '../core/Input.js';
import { Player } from '../entities/Player.js';
import { ComboSystem } from '../systems/ComboSystem.js';
import { COMBO_CONFIG } from '../utils/Constants.js';
import { Arena } from '../world/Arena.js';

const ACTION_LABELS = Object.freeze({
  JUMP: 'JUMP',
  DOUBLE_JUMP: 'AIR JUMP',
  DASH: 'DASH',
  STRIKE: 'STRIKE',
});

/**
 * Active gameplay scene hosting the arcade arena, player character, and combo system.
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

    this.comboEl = document.getElementById('combo-count');
    this.multEl = document.getElementById('combo-multiplier');
    this.barEl = document.getElementById('combo-bar-fill');
    this.scoreEl = document.getElementById('score-value');
    this.bestEl = document.getElementById('best-combo-value');
    this.chainEl = document.getElementById('combo-chain');

    this.input = new Input();
    this.arena = new Arena();
    this.combo = new ComboSystem();
    this.player = new Player(this.arena, {
      onAction: (type, x, y) => {
        const label = ACTION_LABELS[type] ?? type;
        const pts = COMBO_CONFIG.POINTS[type] ?? 50;
        this.combo.registerAction(label, pts, x, y);
      },
    });

    this._handleBackClick = () => this.onExitToTitle?.();
    this._handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        this.onExitToTitle?.();
      }
    };
  }

  onEnter() {
    this.hudElement.hidden = false;
    this.combo.reset();
    this.player.reset();
    this._syncHud();
    this.input.attach();
    this.backButton.addEventListener('click', this._handleBackClick);
    window.addEventListener('keydown', this._handleKeyDown);
  }

  onExit() {
    this.hudElement.hidden = true;
    this.input.detach();
    this.backButton.removeEventListener('click', this._handleBackClick);
    window.removeEventListener('keydown', this._handleKeyDown);
  }

  /**
   * @param {number} dt
   */
  update(dt) {
    this.input.update(dt);
    this.arena.update(dt);
    this.player.update(dt, this.input);
    this.combo.update(dt);
    this._syncHud();
  }

  /**
   * @param {CanvasRenderingContext2D} ctx
   * @param {number} width
   * @param {number} height
   */
  render(ctx, width, height) {
    this.arena.render(ctx, width, height, () => {
      this.player.render(ctx);
      this.combo.renderPopups(ctx);
    });
  }

  _syncHud() {
    if (!this.comboEl) return;

    this.comboEl.textContent = String(this.combo.count);
    this.comboEl.style.transform = `scale(${1 + this.combo.pulse * 0.22})`;
    this.multEl.textContent = `${this.combo.multiplier}x`;
    this.barEl.style.transform = `scaleX(${this.combo.getDecayRatio()})`;
    this.scoreEl.textContent = this.combo.score.toLocaleString();
    this.bestEl.textContent = String(this.combo.bestCombo);
    this.chainEl.textContent = this.combo.history.length > 0
      ? this.combo.history.join(' → ')
      : 'Chain Jump / Dash / Strike';
  }
}
