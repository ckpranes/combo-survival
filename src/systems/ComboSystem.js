import { COMBO_CONFIG } from '../utils/Constants.js';

/**
 * Tracks consecutive player actions, combo count, multiplier,
 * decay timer, score, and floating popup notifications.
 */
export class ComboSystem {
  constructor() {
    this.count = 0;
    this.bestCombo = 0;
    this.score = 0;
    this.multiplier = 1;
    this.timer = 0;
    this.maxDuration = COMBO_CONFIG.DECAY_DURATION;
    this.lastAction = null;
    this.history = [];
    this.popups = [];
    this.pulse = 0;
  }

  reset() {
    this.count = 0;
    this.bestCombo = 0;
    this.score = 0;
    this.multiplier = 1;
    this.timer = 0;
    this.lastAction = null;
    this.history = [];
    this.popups = [];
    this.pulse = 0;
  }

  /**
   * Registers a player action and updates the active combo streak.
   * @param {string} label
   * @param {number} basePoints
   * @param {number} x - Arena X for popup feedback
   * @param {number} y - Arena Y for popup feedback
   */
  registerAction(label, basePoints, x, y) {
    const isChain = this.count > 0 && this.lastAction !== label;

    this.count += 1;
    if (this.count > this.bestCombo) {
      this.bestCombo = this.count;
    }

    this.multiplier = Math.min(
      COMBO_CONFIG.MAX_MULTIPLIER,
      1 + Math.floor((this.count - 1) / COMBO_CONFIG.MULTIPLIER_STEP)
    );

    const chainBonus = isChain ? 1.25 : 1;
    const earned = Math.round(basePoints * this.multiplier * chainBonus);
    this.score += earned;

    this.timer = Math.min(
      this.maxDuration + COMBO_CONFIG.CHAIN_TIME_BONUS,
      this.maxDuration + (isChain ? COMBO_CONFIG.CHAIN_TIME_BONUS : 0)
    );

    this.lastAction = label;
    this.history.push(label);
    if (this.history.length > COMBO_CONFIG.MAX_HISTORY) {
      this.history.shift();
    }

    this.pulse = 1;

    this.popups.push({
      text: isChain ? `${label} +${earned}!` : `${label} +${earned}`,
      x,
      y: y - 16,
      vy: -58,
      life: 0.75,
      maxLife: 0.75,
      isChain,
    });
  }

  /**
   * Advances combo decay timer and floating popups.
   * @param {number} dt
   */
  update(dt) {
    if (this.pulse > 0) {
      this.pulse = Math.max(0, this.pulse - dt * 5);
    }

    if (this.count > 0) {
      this.timer -= dt;
      if (this.timer <= 0) {
        this.count = 0;
        this.multiplier = 1;
        this.timer = 0;
        this.lastAction = null;
        this.history = [];
      }
    }

    for (let i = this.popups.length - 1; i >= 0; i--) {
      const p = this.popups[i];
      p.y += p.vy * dt;
      p.vy *= 0.94;
      p.life -= dt;
      if (p.life <= 0) {
        this.popups.splice(i, 1);
      }
    }
  }

  getDecayRatio() {
    if (this.count === 0) return 0;
    return Math.max(0, Math.min(1, this.timer / this.maxDuration));
  }

  /**
   * Renders floating combo action popups in arena coordinates.
   * @param {CanvasRenderingContext2D} ctx
   */
  renderPopups(ctx) {
    ctx.save();
    ctx.textAlign = 'center';
    for (const p of this.popups) {
      const alpha = Math.max(0, p.life / p.maxLife);
      ctx.globalAlpha = alpha;
      ctx.font = p.isChain
        ? '800 15px system-ui, -apple-system, sans-serif'
        : '700 13px system-ui, -apple-system, sans-serif';
      ctx.fillStyle = p.isChain ? '#ffb830' : '#f5f7ff';
      ctx.fillText(p.text, p.x, p.y);
    }
    ctx.restore();
  }
}
