/**
 * Manages moving hazard blockers for Level 2: Blocker Survival.
 * Contacting a blocker while not dashing pushes the player back and spikes danger.
 */
export class BlockerSystem {
  /**
   * @param {import('../world/Arena.js').Arena} arena
   */
  constructor(arena) {
    this.arena = arena;
    this.blockers = [];
    this.enabled = false;
    this.hitCooldown = 0;
    this.elapsed = 0;
  }

  /**
   * @param {{ enabled?: boolean, count?: number }} [options]
   */
  reset(options = {}) {
    this.enabled = Boolean(options.enabled);
    this.blockers = [];
    this.hitCooldown = 0;
    this.elapsed = 0;

    if (!this.enabled) return;

    const count = options.count ?? 3;
    const presets = [
      { x: 240, y: 440, w: 96, h: 18, vx: 175, vy: 0 },
      { x: 860, y: 310, w: 96, h: 18, vx: -195, vy: 0 },
      { x: 630, y: 180, w: 20, h: 86, vx: 0, vy: 155 },
      { x: 400, y: 560, w: 84, h: 16, vx: 230, vy: 0 },
      { x: 980, y: 200, w: 20, h: 78, vx: 0, vy: -210 },
    ];

    for (let i = 0; i < Math.min(count, presets.length); i++) {
      this.blockers.push({ ...presets[i] });
    }
  }

  /**
   * @param {number} dt
   * @param {import('../entities/Player.js').Player} player
   * @param {() => void} onHit
   */
  update(dt, player, onHit) {
    if (!this.enabled) return;

    this.elapsed += dt;
    if (this.hitCooldown > 0) {
      this.hitCooldown = Math.max(0, this.hitCooldown - dt);
    }

    const bounds = this.arena.getBounds();

    for (const b of this.blockers) {
      b.x += b.vx * dt;
      b.y += b.vy * dt;

      if (b.x < bounds.left + 12) {
        b.x = bounds.left + 12;
        b.vx = Math.abs(b.vx);
      } else if (b.x + b.w > bounds.right - 12) {
        b.x = bounds.right - 12 - b.w;
        b.vx = -Math.abs(b.vx);
      }
      if (b.y < bounds.top + 12) {
        b.y = bounds.top + 12;
        b.vy = Math.abs(b.vy);
      } else if (b.y + b.h > bounds.bottom - 12) {
        b.y = bounds.bottom - 12 - b.h;
        b.vy = -Math.abs(b.vy);
      }

      // Skip collision while dashing through
      if (this.hitCooldown <= 0 && player.dashTimer <= 0 && this._overlaps(b, player)) {
        this.hitCooldown = 0.7;
        const pushDir =
          player.x + player.width * 0.5 < b.x + b.w * 0.5 ? -1 : 1;
        player.vx = pushDir * 420;
        player.vy = -260;
        onHit?.();
      }
    }
  }

  /**
   * @param {CanvasRenderingContext2D} ctx
   */
  render(ctx) {
    if (!this.enabled) return;

    const pulse = 0.7 + 0.3 * Math.sin(this.elapsed * 8);

    ctx.save();
    for (const b of this.blockers) {
      ctx.fillStyle = '#2a121b';
      ctx.fillRect(b.x, b.y, b.w, b.h);

      ctx.strokeStyle = `rgba(255, 68, 92, ${pulse})`;
      ctx.lineWidth = 2.5;
      ctx.shadowColor = '#ff385c';
      ctx.shadowBlur = 12;
      ctx.strokeRect(b.x, b.y, b.w, b.h);
      ctx.shadowBlur = 0;

      // Inner hazard core stripe
      ctx.fillStyle = `rgba(255, 94, 58, ${pulse * 0.7})`;
      if (b.w > b.h) {
        ctx.fillRect(b.x + 8, b.y + b.h * 0.5 - 2, b.w - 16, 4);
      } else {
        ctx.fillRect(b.x + b.w * 0.5 - 2, b.y + 8, 4, b.h - 16);
      }
    }
    ctx.restore();
  }

  _overlaps(b, p) {
    return (
      p.x < b.x + b.w &&
      p.x + p.width > b.x &&
      p.y < b.y + b.h &&
      p.y + p.height > b.y
    );
  }
}
