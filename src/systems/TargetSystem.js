import { COLORS, TARGET_CONFIG } from '../utils/Constants.js';

const TARGET_STYLES = Object.freeze({
  orb: { color: COLORS.ACCENT_CYAN, core: '#e0f2fe', label: 'TARGET HIT' },
  drifter: { color: COLORS.ACCENT_SECONDARY, core: '#fef3c7', label: 'DRIFTER HIT' },
  pulse: { color: COLORS.ACCENT_PRIMARY, core: '#ffe4e6', label: 'PULSE HIT' },
  bonus: { color: '#f472b6', core: '#fef08a', label: 'BONUS TARGET!' },
});

/**
 * Spawns, moves, renders, and resolves hit interactions for arena energy targets.
 */
export class TargetSystem {
  /**
   * @param {import('../world/Arena.js').Arena} arena
   */
  constructor(arena) {
    this.arena = arena;
    this.targets = [];
    this.particles = [];
    this.spawnTimer = 0;
    this.elapsed = 0;
    this.nextId = 1;
    this.stationaryOnly = false;
    this.targetLifetime = 0;
    this.speedMultiplier = 1;
  }

  /**
   * Clears targets and seeds initial targets inside the arena.
   * @param {import('../entities/Player.js').Player} player
   * @param {{ stationaryOnly?: boolean, targetLifetime?: number, speedMultiplier?: number }} [options]
   */
  reset(player, options = {}) {
    this.targets = [];
    this.particles = [];
    this.spawnTimer = 0.6;
    this.elapsed = 0;
    this.stationaryOnly = Boolean(options.stationaryOnly);
    this.targetLifetime = options.targetLifetime ?? 0;
    this.speedMultiplier = options.speedMultiplier ?? 1;
    for (let i = 0; i < TARGET_CONFIG.INITIAL_COUNT; i++) {
      this._spawnTarget(player);
    }
  }

  /**
   * Updates target spawning, movement, burst particles, and player hit checks.
   * @param {number} dt
   * @param {import('../entities/Player.js').Player} player
   * @param {(target: object) => void} onHit
   */
  update(dt, player, onHit) {
    this.elapsed += dt;

    // Spawn logic
    if (this.targets.length < TARGET_CONFIG.MAX_ACTIVE) {
      this.spawnTimer -= dt;
      if (this.spawnTimer <= 0) {
        this._spawnTarget(player);
        const speedup = Math.min(1.0, (this.elapsed / 60) * 0.65);
        this.spawnTimer = Math.max(
          TARGET_CONFIG.MIN_SPAWN_INTERVAL,
          TARGET_CONFIG.SPAWN_INTERVAL - speedup
        );
      }
    }

    const bounds = this.arena.getBounds();

    // Update targets & check interactions
    for (let i = this.targets.length - 1; i >= 0; i--) {
      const t = this.targets[i];
      t.age += dt;
      t.spawnScale = Math.min(1, t.age * 5);

      // Remove expired timed targets
      if (this.targetLifetime > 0 && t.age >= this.targetLifetime) {
        this.targets.splice(i, 1);
        continue;
      }

      t.x += t.vx * dt;
      t.y += t.vy * dt + Math.sin(t.age * t.bobSpeed + t.bobOffset) * t.bobAmp * dt;

      // Bounce off arena boundaries
      const margin = t.radius + 10;
      if (t.x < bounds.left + margin) {
        t.x = bounds.left + margin;
        t.vx = Math.abs(t.vx);
      } else if (t.x > bounds.right - margin) {
        t.x = bounds.right - margin;
        t.vx = -Math.abs(t.vx);
      }
      if (t.y < bounds.top + margin) {
        t.y = bounds.top + margin;
        t.vy = Math.abs(t.vy);
      } else if (t.y > bounds.bottom - margin - 24) {
        t.y = bounds.bottom - margin - 24;
        t.vy = -Math.abs(t.vy);
      }

      if (this._checkPlayerHit(t, player)) {
        this._spawnBurst(t.x, t.y, t.style.color);
        this.targets.splice(i, 1);
        onHit?.(t);
      }
    }

    // Update burst particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 0.94;
      p.vy *= 0.94;
      p.life -= dt;
      if (p.life <= 0) {
        this.particles.splice(i, 1);
      }
    }
  }

  /**
   * Renders active targets and hit burst particles in arena coordinates.
   * @param {CanvasRenderingContext2D} ctx
   */
  render(ctx) {
    // Active targets
    for (const t of this.targets) {
      const r = t.radius * t.spawnScale;
      const pulse = 1 + Math.sin(this.elapsed * 6 + t.bobOffset) * 0.1;

      ctx.save();
      ctx.translate(t.x, t.y);

      // Outer ring glow
      ctx.strokeStyle = t.style.color;
      ctx.globalAlpha = 0.35;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, r * 1.38 * pulse, 0, Math.PI * 2);
      ctx.stroke();

      // Countdown timing ring when targetLifetime is enabled
      if (this.targetLifetime > 0) {
        const remaining = Math.max(0, 1 - t.age / this.targetLifetime);
        ctx.strokeStyle = remaining < 0.3 ? '#ff5e5e' : '#ffb830';
        ctx.globalAlpha = 0.9;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(0, 0, r * 1.6, -Math.PI * 0.5, -Math.PI * 0.5 + Math.PI * 2 * remaining);
        ctx.stroke();
      }

      // Solid energy shell
      ctx.globalAlpha = 1;
      ctx.fillStyle = t.style.color;
      ctx.shadowColor = t.style.color;
      ctx.shadowBlur = 14;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;

      // Inner bright core
      ctx.fillStyle = t.style.core;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.45, 0, Math.PI * 2);
      ctx.fill();

      // Crosshair tick marks
      ctx.strokeStyle = t.style.core;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-r - 4, 0);
      ctx.lineTo(-r + 4, 0);
      ctx.moveTo(r - 4, 0);
      ctx.lineTo(r + 4, 0);
      ctx.moveTo(0, -r - 4);
      ctx.lineTo(0, -r + 4);
      ctx.moveTo(0, r - 4);
      ctx.lineTo(0, r + 4);
      ctx.stroke();

      // Rotating diamond shimmer for special bonus targets
      if (t.type === 'bonus') {
        ctx.rotate(this.elapsed * 2.8);
        ctx.strokeStyle = '#fef08a';
        ctx.lineWidth = 2;
        ctx.strokeRect(-r * 0.9, -r * 0.9, r * 1.8, r * 1.8);
      }

      ctx.restore();
    }

    // Hit burst particles
    ctx.save();
    for (const p of this.particles) {
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  _spawnTarget(player) {
    const bounds = this.arena.getBounds();
    const types = ['orb', 'drifter', 'pulse'];
    let type = 'orb';
    if (!this.stationaryOnly) {
      const roll = Math.random();
      if (roll < 0.14) {
        type = 'bonus';
      } else if (roll < 0.52) {
        type = types[0];
      } else if (roll < 0.82) {
        type = types[1];
      } else {
        type = types[2];
      }
    }

    const radius =
      TARGET_CONFIG.RADIUS_MIN +
      Math.random() * (TARGET_CONFIG.RADIUS_MAX - TARGET_CONFIG.RADIUS_MIN);

    const padX = 72;
    const padY = 72;
    let x = bounds.left + padX + Math.random() * (bounds.right - bounds.left - padX * 2);
    let y = bounds.top + padY + Math.random() * (bounds.bottom - bounds.top - padY * 2 - 48);

    // Avoid spawning directly on the player
    const px = player.x + player.width * 0.5;
    const py = player.y + player.height * 0.5;
    if (Math.hypot(x - px, y - py) < 120) {
      x = px < (bounds.left + bounds.right) * 0.5 ? bounds.right - 140 : bounds.left + 140;
    }

    let vx = 0;
    let vy = 0;
    if (type === 'drifter') {
      vx = (Math.random() < 0.5 ? -1 : 1) * (90 + Math.random() * 60) * this.speedMultiplier;
      vy = (Math.random() - 0.5) * 40 * this.speedMultiplier;
    } else if (type === 'pulse' || type === 'bonus') {
      const angle = Math.random() * Math.PI * 2;
      const speed = (type === 'bonus' ? 115 : 135 + Math.random() * 65) * this.speedMultiplier;
      vx = Math.cos(angle) * speed;
      vy = Math.sin(angle) * speed;
    }

    this.targets.push({
      id: this.nextId++,
      type,
      style: TARGET_STYLES[type],
      points: TARGET_CONFIG.POINTS[type],
      x,
      y,
      vx,
      vy,
      radius,
      age: 0,
      spawnScale: 0,
      bobSpeed: 2.5 + Math.random() * 2,
      bobAmp: type === 'orb' ? 24 : 12,
      bobOffset: Math.random() * Math.PI * 2,
    });
  }

  _checkPlayerHit(target, player) {
    const px = player.x + player.width * 0.5;
    const py = player.y + player.height * 0.5;

    // 1. Direct body / dash contact
    const bodyDist = Math.hypot(target.x - px, target.y - py);
    const bodyHitRadius = target.radius + (player.dashTimer > 0 ? 34 : 24);
    if (bodyDist <= bodyHitRadius) {
      return true;
    }

    // 2. Active slash arc strike hitbox in front of the player
    if (player.strikeTimer > 0) {
      const sx = px + player.facing * 32;
      const sy = py - 4;
      const strikeDist = Math.hypot(target.x - sx, target.y - sy);
      if (strikeDist <= target.radius + 46) {
        return true;
      }
    }

    return false;
  }

  _spawnBurst(x, y, color) {
    for (let i = 0; i < 12; i++) {
      const angle = (Math.PI * 2 * i) / 12 + (Math.random() - 0.5) * 0.4;
      const speed = 110 + Math.random() * 160;
      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        size: 2.5 + Math.random() * 3,
        color,
        life: 0.35 + Math.random() * 0.2,
        maxLife: 0.55,
      });
    }
  }
}
