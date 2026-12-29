import { SURVIVAL_CONFIG } from '../utils/Constants.js';

/**
 * Core survival mechanic: tracks arena danger buildup when combos drop,
 * drains danger while combos are maintained, and triggers arena overload.
 */
export class SurvivalSystem {
  constructor() {
    this.danger = 0;
    this.survivalTime = 0;
    this.pressureLevel = 1;
    this.isOverloaded = false;
    this.noPressure = false;
    this.shrinkingSafeZone = false;
    this.dangerBuildMultiplier = 1;
    this.status = 'SAFE';
    this.pulseTime = 0;
    this.inSafeZone = false;
    this.safeZone = {
      x: 640,
      y: 420,
      radius: SURVIVAL_CONFIG.SAFE_ZONE_RADIUS,
      baseRadius: SURVIVAL_CONFIG.SAFE_ZONE_RADIUS,
      timer: SURVIVAL_CONFIG.SAFE_ZONE_DURATION,
      maxDuration: SURVIVAL_CONFIG.SAFE_ZONE_DURATION,
    };
  }

  reset(options = {}) {
    this.danger = 0;
    this.survivalTime = 0;
    this.pressureLevel = 1;
    this.isOverloaded = false;
    this.noPressure = Boolean(options.noPressure);
    this.shrinkingSafeZone = Boolean(options.shrinkingSafeZone);
    this.dangerBuildMultiplier = options.dangerBuildMultiplier ?? 1;
    this.status = 'SAFE';
    this.pulseTime = 0;
    this.inSafeZone = false;
    this._relocateSafeZone(null);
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
   * Updates danger level, pressure level, and safe-zone relocation.
   * @param {number} dt
   * @param {number} comboCount
   * @param {number} multiplier
   * @param {import('../entities/Player.js').Player} [player]
   * @param {import('../world/Arena.js').Arena} [arena]
   */
  update(dt, comboCount, multiplier, player, arena) {
    if (this.isOverloaded) return;

    this.survivalTime += dt;
    this.pulseTime += dt;

    if (this.noPressure) {
      this.danger = 0;
      this.status = 'SAFE';
      this.pressureLevel = 1;
      return;
    }
    this.pressureLevel = 1 + Math.floor(this.survivalTime / SURVIVAL_CONFIG.PRESSURE_INTERVAL);

    // Safe zone timer, shrinking & relocation
    this.safeZone.timer -= dt;
    if (this.shrinkingSafeZone) {
      const ratio = Math.max(0.42, this.safeZone.timer / this.safeZone.maxDuration);
      this.safeZone.radius = this.safeZone.baseRadius * ratio;
    }
    if (this.safeZone.timer <= 0) {
      this._relocateSafeZone(arena);
    }

    // Check if player is inside safe zone
    this.inSafeZone = false;
    if (player) {
      const px = player.x + player.width * 0.5;
      const py = player.y + player.height * 0.5;
      this.inSafeZone = Math.hypot(px - this.safeZone.x, py - this.safeZone.y) <= this.safeZone.radius;
    }

    if (comboCount > 0) {
      let drain =
        SURVIVAL_CONFIG.DRAIN_BASE_RATE +
        (multiplier - 1) * SURVIVAL_CONFIG.DRAIN_PER_MULTIPLIER;
      if (this.inSafeZone) {
        drain *= SURVIVAL_CONFIG.SAFE_ZONE_DRAIN_FACTOR;
      }
      this.danger = Math.max(0, this.danger - drain * dt);
    } else {
      const escalation =
        (this.survivalTime / 60) * SURVIVAL_CONFIG.ESCALATION_PER_MIN +
        (this.pressureLevel - 1) * 1.6;
      let buildRate =
        (SURVIVAL_CONFIG.BASE_BUILD_RATE + escalation) * this.dangerBuildMultiplier;
      if (this.inSafeZone) {
        buildRate *= SURVIVAL_CONFIG.SAFE_ZONE_BUILD_FACTOR;
      }
      this.danger = Math.min(SURVIVAL_CONFIG.MAX_DANGER, this.danger + buildRate * dt);
    }

    this._syncStatus();

    if (this.danger >= SURVIVAL_CONFIG.MAX_DANGER) {
      this.isOverloaded = true;
      this.status = 'OVERLOAD';
    }
  }

  _relocateSafeZone(arena) {
    const duration = Math.max(
      SURVIVAL_CONFIG.SAFE_ZONE_MIN_DURATION,
      SURVIVAL_CONFIG.SAFE_ZONE_DURATION - (this.pressureLevel - 1) * 0.6
    );
    const bounds = arena ? arena.getBounds() : { left: 28, right: 1252, top: 24, bottom: 656 };
    const r = SURVIVAL_CONFIG.SAFE_ZONE_RADIUS;
    const x = bounds.left + r + 30 + Math.random() * (bounds.right - bounds.left - (r + 30) * 2);
    const y = bounds.top + r + 40 + Math.random() * (bounds.bottom - bounds.top - (r + 40) * 2);
    this.safeZone = { x, y, radius: r, baseRadius: r, timer: duration, maxDuration: duration };
  }

  /**
   * Renders the glowing arena safe zone in arena coordinates.
   * @param {CanvasRenderingContext2D} ctx
   */
  renderSafeZone(ctx) {
    const z = this.safeZone;
    const ratio = Math.max(0, Math.min(1, z.timer / z.maxDuration));
    const pulse = 1 + Math.sin(this.pulseTime * 4) * 0.025;
    const color = this.inSafeZone ? '56, 189, 248' : '52, 211, 153';

    ctx.save();
    // Soft translucent field
    const fill = ctx.createRadialGradient(z.x, z.y, z.radius * 0.15, z.x, z.y, z.radius * pulse);
    fill.addColorStop(0, `rgba(${color}, ${this.inSafeZone ? 0.18 : 0.08})`);
    fill.addColorStop(1, `rgba(${color}, 0.01)`);
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.arc(z.x, z.y, z.radius * pulse, 0, Math.PI * 2);
    ctx.fill();

    // Dashed outer perimeter
    ctx.strokeStyle = `rgba(${color}, ${this.inSafeZone ? 0.75 : 0.45})`;
    ctx.lineWidth = 2.5;
    ctx.setLineDash([10, 8]);
    ctx.beginPath();
    ctx.arc(z.x, z.y, z.radius, this.pulseTime * 0.25, this.pulseTime * 0.25 + Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    // Remaining time arc
    ctx.strokeStyle = `rgba(${color}, 0.9)`;
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.arc(z.x, z.y, z.radius - 6, -Math.PI * 0.5, -Math.PI * 0.5 + Math.PI * 2 * ratio);
    ctx.stroke();

    // Subtle label
    ctx.fillStyle = `rgba(${color}, 0.8)`;
    ctx.font = '700 11px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(this.inSafeZone ? 'SAFE ZONE ACTIVE' : 'SAFE ZONE', z.x, z.y - z.radius + 20);
    ctx.restore();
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
