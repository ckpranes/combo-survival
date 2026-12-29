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
    this.rotators = [];
    this.enabled = false;
    this.hitCooldown = 0;
    this.elapsed = 0;
  }

  /**
   * @param {{ enabled?: boolean, count?: number, rotating?: boolean }} [options]
   */
  reset(options = {}) {
    this.enabled = Boolean(options.enabled);
    this.blockers = [];
    this.rotators = [];
    this.hitCooldown = 0;
    this.elapsed = 0;

    if (!this.enabled) return;

    if (options.rotating) {
      this.rotators = [
        { cx: 340, cy: 360, length: 92, angle: 0, speed: 1.55 },
        { cx: 940, cy: 360, length: 92, angle: Math.PI * 0.5, speed: -1.65 },
        { cx: 640, cy: 230, length: 78, angle: Math.PI * 0.25, speed: 1.9 },
      ];
      return;
    }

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
   * @param {number} [speedScale=1]
   */
  update(dt, player, onHit, speedScale = 1) {
    if (!this.enabled) return;

    this.elapsed += dt;
    if (this.hitCooldown > 0) {
      this.hitCooldown = Math.max(0, this.hitCooldown - dt);
    }

    const bounds = this.arena.getBounds();

    for (const b of this.blockers) {
      b.x += b.vx * speedScale * dt;
      b.y += b.vy * speedScale * dt;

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

    // Rotating energy beam blockers
    const px = player.x + player.width * 0.5;
    const py = player.y + player.height * 0.5;
    for (const r of this.rotators) {
      r.angle += r.speed * speedScale * dt;
      if (this.hitCooldown <= 0 && player.dashTimer <= 0) {
        const dx = Math.cos(r.angle) * r.length;
        const dy = Math.sin(r.angle) * r.length;
        const dist = this._pointToSegmentDist(px, py, r.cx - dx, r.cy - dy, r.cx + dx, r.cy + dy);
        if (dist <= 22) {
          this.hitCooldown = 0.7;
          player.vx = (px < r.cx ? -1 : 1) * 440;
          player.vy = -280;
          onHit?.();
        }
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

    // Rotating blockers
    for (const r of this.rotators) {
      const dx = Math.cos(r.angle) * r.length;
      const dy = Math.sin(r.angle) * r.length;

      ctx.strokeStyle = `rgba(255, 56, 92, ${pulse})`;
      ctx.lineWidth = 14;
      ctx.lineCap = 'round';
      ctx.shadowColor = '#ff385c';
      ctx.shadowBlur = 14;
      ctx.beginPath();
      ctx.moveTo(r.cx - dx, r.cy - dy);
      ctx.lineTo(r.cx + dx, r.cy + dy);
      ctx.stroke();

      ctx.shadowBlur = 0;
      ctx.strokeStyle = 'rgba(255, 184, 48, 0.85)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(r.cx - dx, r.cy - dy);
      ctx.lineTo(r.cx + dx, r.cy + dy);
      ctx.stroke();

      ctx.fillStyle = '#1f2937';
      ctx.beginPath();
      ctx.arc(r.cx, r.cy, 10, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  _pointToSegmentDist(px, py, x1, y1, x2, y2) {
    const l2 = (x2 - x1) ** 2 + (y2 - y1) ** 2;
    if (l2 === 0) return Math.hypot(px - x1, py - y1);
    const t = Math.max(0, Math.min(1, ((px - x1) * (x2 - x1) + (py - y1) * (y2 - y1)) / l2));
    return Math.hypot(px - (x1 + t * (x2 - x1)), py - (y1 + t * (y2 - y1)));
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
