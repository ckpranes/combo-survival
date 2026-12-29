import { ARENA_CONFIG, COLORS } from '../utils/Constants.js';

/**
 * Manages the arcade arena environment:
 * background layers, scenery, playable boundaries, and platforms.
 */
export class Arena {
  constructor() {
    this.width = ARENA_CONFIG.WIDTH;
    this.height = ARENA_CONFIG.HEIGHT;
    this.wallThickness = ARENA_CONFIG.WALL_THICKNESS;
    this.ceilingThickness = ARENA_CONFIG.CEILING_THICKNESS;
    this.floorHeight = ARENA_CONFIG.FLOOR_HEIGHT;

    this.elapsed = 0;

    this.bounds = Object.freeze({
      left: this.wallThickness,
      right: this.width - this.wallThickness,
      top: this.ceilingThickness,
      bottom: this.height - this.floorHeight,
    });

    this.platforms = this._buildPlatforms();
    this.skyline = this._buildSkyline();
    this.dustMotes = this._buildDustMotes(28);
  }

  /**
   * Returns playable interior bounds in arena coordinates.
   * @returns {{ left: number, right: number, top: number, bottom: number }}
   */
  getBounds() {
    return this.bounds;
  }

  /**
   * Returns all arena platforms (including main floor).
   * @returns {Array<{ id: string, x: number, y: number, width: number, height: number, oneWay: boolean, accent: string }>}
   */
  getPlatforms() {
    return this.platforms;
  }

  /**
   * Advances animated arena scenery (glows, beacons, dust motes).
   * @param {number} dt
   */
  update(dt) {
    this.elapsed += dt;

    for (const mote of this.dustMotes) {
      mote.x += mote.vx * dt;
      mote.y += mote.vy * dt;

      if (mote.y < this.bounds.top) {
        mote.y = this.bounds.bottom - 8;
        mote.x = this.bounds.left + Math.random() * (this.bounds.right - this.bounds.left);
      }
      if (mote.x < this.bounds.left) mote.x = this.bounds.right;
      if (mote.x > this.bounds.right) mote.x = this.bounds.left;
    }
  }

  /**
   * Computes uniform scale and centering offset to map arena coords to the viewport.
   * @param {number} viewportWidth
   * @param {number} viewportHeight
   * @returns {{ scale: number, offsetX: number, offsetY: number }}
   */
  getViewportTransform(viewportWidth, viewportHeight) {
    const scale = Math.min(viewportWidth / this.width, viewportHeight / this.height);
    return {
      scale,
      offsetX: (viewportWidth - this.width * scale) * 0.5,
      offsetY: (viewportHeight - this.height * scale) * 0.5,
    };
  }

  /**
   * Renders the full arena scaled and centered into the current canvas viewport.
   * @param {CanvasRenderingContext2D} ctx
   * @param {number} viewportWidth
   * @param {number} viewportHeight
   * @param {() => void} [renderEntities]
   */
  render(ctx, viewportWidth, viewportHeight, renderEntities) {
    const { scale, offsetX, offsetY } = this.getViewportTransform(viewportWidth, viewportHeight);

    ctx.save();
    ctx.translate(offsetX, offsetY);
    ctx.scale(scale, scale);

    // Clip to logical arena rectangle
    ctx.beginPath();
    ctx.rect(0, 0, this.width, this.height);
    ctx.clip();

    this._renderBackground(ctx);
    this._renderScenery(ctx);
    this._renderDustMotes(ctx);
    this._renderPlatforms(ctx);
    if (renderEntities) {
      renderEntities();
    }
    this._renderBoundaries(ctx);

    ctx.restore();
  }

  _buildPlatforms() {
    const floorY = this.bounds.bottom;
    return [
      {
        id: 'main-floor',
        x: 0,
        y: floorY,
        width: this.width,
        height: this.floorHeight,
        oneWay: false,
        accent: COLORS.ACCENT_PRIMARY,
      },
      {
        id: 'mid-left',
        x: 150,
        y: 505,
        width: 240,
        height: 18,
        oneWay: true,
        accent: COLORS.ACCENT_CYAN,
      },
      {
        id: 'mid-right',
        x: 890,
        y: 505,
        width: 240,
        height: 18,
        oneWay: true,
        accent: COLORS.ACCENT_CYAN,
      },
      {
        id: 'center-bridge',
        x: 470,
        y: 385,
        width: 340,
        height: 20,
        oneWay: true,
        accent: COLORS.ACCENT_SECONDARY,
      },
      {
        id: 'high-left',
        x: 195,
        y: 255,
        width: 190,
        height: 16,
        oneWay: true,
        accent: COLORS.ACCENT_PRIMARY,
      },
      {
        id: 'high-right',
        x: 895,
        y: 255,
        width: 190,
        height: 16,
        oneWay: true,
        accent: COLORS.ACCENT_PRIMARY,
      },
    ];
  }

  _buildSkyline() {
    const buildings = [];
    let x = 20;
    let index = 0;

    while (x < this.width - 40) {
      const w = 52 + ((index * 37) % 64);
      const h = 120 + ((index * 73) % 210);
      buildings.push({
        x,
        y: this.bounds.bottom - h,
        w,
        h,
        hasBeacon: index % 3 === 0,
        windowSeed: index * 13,
      });
      x += w + 12;
      index += 1;
    }

    return buildings;
  }

  _buildDustMotes(count) {
    return Array.from({ length: count }, (_, i) => ({
      x: this.bounds.left + Math.random() * (this.bounds.right - this.bounds.left),
      y: this.bounds.top + Math.random() * (this.bounds.bottom - this.bounds.top),
      vx: (Math.random() - 0.5) * 18,
      vy: -(12 + Math.random() * 24),
      size: 1.5 + Math.random() * 2,
      alpha: 0.2 + Math.random() * 0.45,
      color: i % 2 === 0 ? COLORS.ACCENT_SECONDARY : COLORS.ACCENT_CYAN,
    }));
  }

  _renderBackground(ctx) {
    // Deep arcade gradient sky
    const sky = ctx.createLinearGradient(0, 0, 0, this.height);
    sky.addColorStop(0, COLORS.BG_DEEP);
    sky.addColorStop(0.55, COLORS.BG_MID);
    sky.addColorStop(1, COLORS.BG_HORIZON);
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, this.width, this.height);

    // Central arena spotlight / radial glow
    const centerGlow = ctx.createRadialGradient(
      this.width * 0.5,
      this.height * 0.48,
      40,
      this.width * 0.5,
      this.height * 0.48,
      540
    );
    centerGlow.addColorStop(0, 'rgba(255, 94, 58, 0.14)');
    centerGlow.addColorStop(0.55, 'rgba(56, 189, 248, 0.06)');
    centerGlow.addColorStop(1, 'rgba(9, 11, 18, 0)');
    ctx.fillStyle = centerGlow;
    ctx.fillRect(0, 0, this.width, this.height);

    // Subtle background grid
    ctx.strokeStyle = COLORS.GRID_LINE;
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = 0; x <= this.width; x += 48) {
      ctx.moveTo(x, 0);
      ctx.lineTo(x, this.height);
    }
    for (let y = 0; y <= this.height; y += 48) {
      ctx.moveTo(0, y);
      ctx.lineTo(this.width, y);
    }
    ctx.stroke();
  }

  _renderScenery(ctx) {
    // Distant neon arcade skyline silhouettes
    for (const b of this.skyline) {
      ctx.fillStyle = 'rgba(13, 17, 34, 0.85)';
      ctx.fillRect(b.x, b.y, b.w, b.h);

      ctx.strokeStyle = 'rgba(255, 255, 255, 0.04)';
      ctx.lineWidth = 1;
      ctx.strokeRect(b.x + 0.5, b.y + 0.5, b.w - 1, b.h - 1);

      // Lit window strips
      ctx.fillStyle = 'rgba(56, 189, 248, 0.12)';
      for (let wy = b.y + 16; wy < this.bounds.bottom - 24; wy += 24) {
        if ((wy + b.windowSeed) % 3 !== 0) {
          ctx.fillRect(b.x + 10, wy, b.w - 20, 4);
        }
      }

      if (b.hasBeacon) {
        const pulse = 0.4 + 0.6 * Math.abs(Math.sin(this.elapsed * 2 + b.x));
        ctx.fillStyle = `rgba(255, 94, 58, ${pulse * 0.8})`;
        ctx.beginPath();
        ctx.arc(b.x + b.w * 0.5, b.y - 6, 3, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Structural arena background trusses & corner spotlights
    const pillarXs = [130, this.width - 130];
    for (const px of pillarXs) {
      ctx.fillStyle = 'rgba(22, 28, 48, 0.72)';
      ctx.fillRect(px - 14, this.bounds.top, 28, this.bounds.bottom - this.bounds.top);

      // Diagonal truss cross-bars
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.06)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let y = this.bounds.top; y < this.bounds.bottom - 40; y += 48) {
        ctx.moveTo(px - 12, y);
        ctx.lineTo(px + 12, y + 48);
        ctx.moveTo(px + 12, y);
        ctx.lineTo(px - 12, y + 48);
      }
      ctx.stroke();
    }

    // Center holographic arena emblem
    const cx = this.width * 0.5;
    const cy = 220;
    const ringPulse = 1 + Math.sin(this.elapsed * 2.2) * 0.03;

    ctx.save();
    ctx.strokeStyle = 'rgba(255, 184, 48, 0.14)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, cy, 88 * ringPulse, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(255, 94, 58, 0.18)';
    ctx.setLineDash([12, 10]);
    ctx.beginPath();
    ctx.arc(cx, cy, 66, this.elapsed * 0.3, this.elapsed * 0.3 + Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  _renderDustMotes(ctx) {
    ctx.save();
    for (const mote of this.dustMotes) {
      ctx.globalAlpha = mote.alpha;
      ctx.fillStyle = mote.color;
      ctx.beginPath();
      ctx.arc(mote.x, mote.y, mote.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  _renderPlatforms(ctx) {
    for (const p of this.platforms) {
      if (p.id === 'main-floor') {
        this._renderMainFloor(ctx, p);
        continue;
      }

      // Platform drop shadow
      ctx.fillStyle = 'rgba(0, 0, 0, 0.38)';
      ctx.fillRect(p.x + 4, p.y + 6, p.width, p.height);

      // Platform body
      const grad = ctx.createLinearGradient(0, p.y, 0, p.y + p.height);
      grad.addColorStop(0, COLORS.PLATFORM_BODY);
      grad.addColorStop(1, COLORS.PLATFORM_DARK);
      ctx.fillStyle = grad;
      ctx.fillRect(p.x, p.y, p.width, p.height);

      // Glowing neon top rail
      ctx.fillStyle = p.accent;
      ctx.fillRect(p.x, p.y, p.width, 3);

      // Underside support brackets
      ctx.fillStyle = 'rgba(255, 255, 255, 0.1)';
      ctx.fillRect(p.x + 14, p.y + p.height, 10, 6);
      ctx.fillRect(p.x + p.width - 24, p.y + p.height, 10, 6);

      // Subtle border
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.12)';
      ctx.lineWidth = 1;
      ctx.strokeRect(p.x + 0.5, p.y + 0.5, p.width - 1, p.height - 1);
    }
  }

  _renderMainFloor(ctx, floor) {
    const grad = ctx.createLinearGradient(0, floor.y, 0, floor.y + floor.height);
    grad.addColorStop(0, '#1b223a');
    grad.addColorStop(1, '#0b0e18');
    ctx.fillStyle = grad;
    ctx.fillRect(floor.x, floor.y, floor.width, floor.height);

    // Illuminated floor trim
    ctx.fillStyle = floor.accent;
    ctx.fillRect(this.bounds.left, floor.y, this.bounds.right - this.bounds.left, 3);

    // Tech floor plates
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = this.bounds.left; x <= this.bounds.right; x += 64) {
      ctx.moveTo(x, floor.y + 4);
      ctx.lineTo(x, floor.y + floor.height);
    }
    ctx.stroke();
  }

  _renderBoundaries(ctx) {
    const w = this.wallThickness;
    const c = this.ceilingThickness;

    // Steel boundary frame
    ctx.fillStyle = COLORS.BOUNDARY_STEEL;
    // Left wall
    ctx.fillRect(0, 0, w, this.height);
    // Right wall
    ctx.fillRect(this.width - w, 0, w, this.height);
    // Ceiling
    ctx.fillRect(0, 0, this.width, c);

    // Inner glowing containment rails
    const pulse = 0.65 + 0.35 * Math.sin(this.elapsed * 3.5);
    ctx.fillStyle = `rgba(255, 94, 58, ${pulse})`;
    ctx.fillRect(w - 3, c, 3, this.bounds.bottom - c);
    ctx.fillRect(this.width - w, c, 3, this.bounds.bottom - c);
    ctx.fillRect(w, c - 3, this.bounds.right - this.bounds.left, 3);

    // Hazard chevrons on side walls
    ctx.save();
    ctx.fillStyle = 'rgba(255, 184, 48, 0.18)';
    for (let y = c + 24; y < this.bounds.bottom - 24; y += 56) {
      ctx.fillRect(6, y, w - 14, 14);
      ctx.fillRect(this.width - w + 8, y, w - 14, 14);
    }
    ctx.restore();

    // Corner pylons
    const corners = [
      [0, 0],
      [this.width - w, 0],
      [0, this.bounds.bottom - 12],
      [this.width - w, this.bounds.bottom - 12],
    ];
    ctx.fillStyle = '#252d4a';
    for (const [cx, cy] of corners) {
      ctx.fillRect(cx, cy, w, 24);
    }
  }
}
