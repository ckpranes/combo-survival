import { SURVIVAL_CONFIG } from '../utils/Constants.js';

/**
 * Core survival mechanic: tracks arena danger buildup when combos drop,
 * drains danger while combos are maintained, and triggers arena overload.
 */
export class SurvivalSystem {
  constructor() {
    this.danger = 0;
    this.survivalTime = 0;
    this.isOverloaded = false;
    this.status = 'SAFE';
    this.pulseTime = 0;
  }

  reset() {
    this.danger = 0;
    this.survivalTime = 0;
    this.isOverloaded = false;
    this.status = 'SAFE';
    this.pulseTime = 0;
  }

  /**
   * Immediately purges a small amount of danger when the player lands an action.
   * @param {boolean} isChain
   */
  onPlayerAction(isChain) {
    if (this.isOverloaded) return;
    const purge = SURVIVAL_CONFIG.ACTION_PURGE + (isChain ? SURVIVAL_CONFIG.CHAIN_PURGE_BONUS : 0);
    this.danger = Math.max(0, this.danger - purge);
    this._syncStatus();
  }

  /**
   * Updates danger level based on whether a combo is currently active.
   * @param {number} dt
   * @param {number} comboCount
   * @param {number} multiplier
   */
  update(dt, comboCount, multiplier) {
    if (this.isOverloaded) return;

    this.survivalTime += dt;
    this.pulseTime += dt;

    if (comboCount > 0) {
      const drain =
        SURVIVAL_CONFIG.DRAIN_BASE_RATE +
        (multiplier - 1) * SURVIVAL_CONFIG.DRAIN_PER_MULTIPLIER;
      this.danger = Math.max(0, this.danger - drain * dt);
    } else {
      const escalation = (this.survivalTime / 60) * SURVIVAL_CONFIG.ESCALATION_PER_MIN;
      const buildRate = SURVIVAL_CONFIG.BASE_BUILD_RATE + escalation;
      this.danger = Math.min(SURVIVAL_CONFIG.MAX_DANGER, this.danger + buildRate * dt);
    }

    this._syncStatus();

    if (this.danger >= SURVIVAL_CONFIG.MAX_DANGER) {
      this.isOverloaded = true;
      this.status = 'OVERLOAD';
    }
  }

  getDangerRatio() {
    return Math.max(0, Math.min(1, this.danger / SURVIVAL_CONFIG.MAX_DANGER));
  }

  getFormattedTime() {
    const total = Math.floor(this.survivalTime);
    const mins = Math.floor(total / 60);
    const secs = total % 60;
    return `${mins}:${String(secs).padStart(2, '0')}`;
  }

  /**
   * Renders atmospheric danger vignette inside the arena viewport.
   * @param {CanvasRenderingContext2D} ctx
   * @param {number} width
   * @param {number} height
   */
  renderOverlay(ctx, width, height) {
    if (this.danger < SURVIVAL_CONFIG.WARNING_THRESHOLD) return;

    const isCritical = this.danger >= SURVIVAL_CONFIG.CRITICAL_THRESHOLD;
    const norm =
      (this.danger - SURVIVAL_CONFIG.WARNING_THRESHOLD) /
      (SURVIVAL_CONFIG.MAX_DANGER - SURVIVAL_CONFIG.WARNING_THRESHOLD);
    const pulse = isCritical ? 0.65 + 0.35 * Math.sin(this.pulseTime * 9) : 0.85;
    const alpha = Math.min(0.55, norm * 0.48 * pulse);

    const cx = width * 0.5;
    const cy = height * 0.5;
    const innerR = Math.min(width, height) * 0.28;
    const outerR = Math.max(width, height) * 0.72;

    ctx.save();
    const grad = ctx.createRadialGradient(cx, cy, innerR, cx, cy, outerR);
    grad.addColorStop(0, 'rgba(0, 0, 0, 0)');
    grad.addColorStop(1, isCritical ? `rgba(255, 52, 52, ${alpha})` : `rgba(255, 160, 40, ${alpha * 0.65})`);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);
    ctx.restore();
  }

  _syncStatus() {
    if (this.danger >= SURVIVAL_CONFIG.CRITICAL_THRESHOLD) {
      this.status = 'CRITICAL';
    } else if (this.danger >= SURVIVAL_CONFIG.WARNING_THRESHOLD) {
      this.status = 'WARNING';
    } else {
      this.status = 'SAFE';
    }
  }
}
