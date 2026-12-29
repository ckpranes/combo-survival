import { COLORS, PLAYER_CONFIG } from '../utils/Constants.js';

/**
 * Player character entity with procedural arcade sprite,
 * physics movement, platform collisions, and animation states.
 */
export class Player {
  /**
   * @param {import('../world/Arena.js').Arena} arena
   * @param {{ onAction?: (type: string, x: number, y: number) => void }} [options]
   */
  constructor(arena, options = {}) {
    this.arena = arena;
    this.onAction = options.onAction ?? null;
    this.width = PLAYER_CONFIG.WIDTH;
    this.height = PLAYER_CONFIG.HEIGHT;

    this.x = 0;
    this.y = 0;
    this.vx = 0;
    this.vy = 0;

    this.facing = 1; // 1 = right, -1 = left
    this.grounded = false;
    this.coyoteTimer = 0;
    this.airJumpsLeft = PLAYER_CONFIG.MAX_AIR_JUMPS;
    this.dropThroughTimer = 0;
    this.dashTimer = 0;
    this.dashCooldown = 0;
    this.dashDir = 1;
    this.strikeTimer = 0;
    this.strikeCooldown = 0;

    this.animState = 'idle';
    this.animTime = 0;
    this.scaleX = 1;
    this.scaleY = 1;

    this.trail = [];
    this.dust = [];
    this.afterimages = [];

    this.reset();
  }

  /**
   * Positions the player at the center of the main arena floor.
   */
  reset() {
    const bounds = this.arena.getBounds();
    this.x = (bounds.left + bounds.right - this.width) * 0.5;
    this.y = bounds.bottom - this.height;
    this.vx = 0;
    this.vy = 0;
    this.facing = 1;
    this.grounded = true;
    this.coyoteTimer = PLAYER_CONFIG.COYOTE_TIME;
    this.airJumpsLeft = PLAYER_CONFIG.MAX_AIR_JUMPS;
    this.dropThroughTimer = 0;
    this.dashTimer = 0;
    this.dashCooldown = 0;
    this.dashDir = 1;
    this.strikeTimer = 0;
    this.strikeCooldown = 0;
    this.animState = 'idle';
    this.animTime = 0;
    this.scaleX = 1;
    this.scaleY = 1;
    this.trail.length = 0;
    this.dust.length = 0;
    this.afterimages.length = 0;
  }

  /**
   * @param {number} dt
   * @param {import('../core/Input.js').Input} input
   */
  update(dt, input) {
    const bounds = this.arena.getBounds();
    const platforms = this.arena.getPlatforms();

    // Timers
    if (this.dashCooldown > 0) {
      this.dashCooldown = Math.max(0, this.dashCooldown - dt);
    }
    if (this.strikeTimer > 0) {
      this.strikeTimer = Math.max(0, this.strikeTimer - dt);
    }
    if (this.strikeCooldown > 0) {
      this.strikeCooldown = Math.max(0, this.strikeCooldown - dt);
    }
    if (this.dropThroughTimer > 0) {
      this.dropThroughTimer = Math.max(0, this.dropThroughTimer - dt);
    }

    const axis = input.getHorizontalAxis();

    // Trigger strike slash action
    if (input.isStrikeBuffered() && this.strikeCooldown <= 0) {
      input.consumeStrike();
      this.strikeTimer = PLAYER_CONFIG.STRIKE_DURATION;
      this.strikeCooldown = PLAYER_CONFIG.STRIKE_COOLDOWN;
      this.scaleX = 1.18;
      this.scaleY = 0.9;
      this._emitAction('STRIKE');
    }

    // Trigger responsive dash
    if (input.isDashBuffered() && this.dashCooldown <= 0 && this.dashTimer <= 0) {
      input.consumeDash();
      this.dashDir = axis !== 0 ? axis : this.facing;
      this.facing = this.dashDir;
      this.dashTimer = PLAYER_CONFIG.DASH_DURATION;
      this.dashCooldown = PLAYER_CONFIG.DASH_COOLDOWN;
      this.vx = this.dashDir * PLAYER_CONFIG.DASH_SPEED;
      this.vy = 0;
      this.scaleX = 1.32;
      this.scaleY = 0.74;
      this._spawnDust(8, 1.4);
      this._emitAction('DASH');
    }

    if (this.dashTimer > 0) {
      this.dashTimer = Math.max(0, this.dashTimer - dt);
      this.vx = this.dashDir * PLAYER_CONFIG.DASH_SPEED;
      this.vy = 0;
      this._spawnAfterimage();
    } else {
      // Horizontal movement with quick-turn boost
      if (axis !== 0) {
        this.facing = axis;
        const baseAccel = this.grounded ? PLAYER_CONFIG.GROUND_ACCEL : PLAYER_CONFIG.AIR_ACCEL;
        const reversing = this.vx !== 0 && Math.sign(this.vx) !== axis;
        const accel = reversing ? baseAccel * PLAYER_CONFIG.TURN_BOOST : baseAccel;
        this.vx += axis * accel * dt;
        if (Math.abs(this.vx) > PLAYER_CONFIG.MOVE_SPEED) {
          this.vx = Math.sign(this.vx) * PLAYER_CONFIG.MOVE_SPEED;
        }
      } else if (this.grounded) {
        const decel = PLAYER_CONFIG.GROUND_FRICTION * dt;
        if (Math.abs(this.vx) <= decel) {
          this.vx = 0;
        } else {
          this.vx -= Math.sign(this.vx) * decel;
        }
      } else {
        // Gentle air drag
        this.vx *= Math.pow(0.86, dt * 60);
      }

      // Drop through one-way platform
      if (this.grounded && input.isDownHeld() && this.y + this.height < bounds.bottom - 2) {
        this.dropThroughTimer = PLAYER_CONFIG.DROP_THROUGH_TIME;
        this.grounded = false;
        this.y += 4;
      }

      // Coyote time & jump / double jump
      if (this.grounded) {
        this.coyoteTimer = PLAYER_CONFIG.COYOTE_TIME;
        this.airJumpsLeft = PLAYER_CONFIG.MAX_AIR_JUMPS;
      } else {
        this.coyoteTimer = Math.max(0, this.coyoteTimer - dt);
      }

      if (input.isJumpBuffered()) {
        if (this.coyoteTimer > 0) {
          this.vy = PLAYER_CONFIG.JUMP_VELOCITY;
          this.grounded = false;
          this.coyoteTimer = 0;
          input.consumeJump();
          this.scaleX = 0.78;
          this.scaleY = 1.24;
          this._spawnDust(6, 1.3);
          this._emitAction('JUMP');
        } else if (this.airJumpsLeft > 0) {
          this.vy = PLAYER_CONFIG.DOUBLE_JUMP_VELOCITY;
          this.airJumpsLeft -= 1;
          input.consumeJump();
          this.scaleX = 0.8;
          this.scaleY = 1.2;
          this._spawnDust(8, 1.15);
          this._emitAction('DOUBLE_JUMP');
        }
      }

      // Variable jump height (early jump release cuts upward velocity)
      if (!input.isJumpHeld() && this.vy < -180) {
        this.vy *= Math.pow(PLAYER_CONFIG.JUMP_CUT_MULTIPLIER, dt * 10);
      }

      // Gravity with apex hang-time smoothing and fast-fall
      let gravityScale = 1;
      if (!this.grounded && Math.abs(this.vy) < PLAYER_CONFIG.APEX_VELOCITY_THRESHOLD) {
        gravityScale = PLAYER_CONFIG.APEX_GRAVITY_SCALE;
      } else if (!this.grounded && input.isDownHeld() && this.vy > 0) {
        gravityScale = PLAYER_CONFIG.FAST_FALL_MULTIPLIER;
      }

      this.vy = Math.min(
        this.vy + PLAYER_CONFIG.GRAVITY * gravityScale * dt,
        PLAYER_CONFIG.MAX_FALL_SPEED
      );
    }

    // Move horizontally & clamp to arena walls
    this.x += this.vx * dt;
    if (this.x < bounds.left) {
      this.x = bounds.left;
      this.vx = 0;
    } else if (this.x + this.width > bounds.right) {
      this.x = bounds.right - this.width;
      this.vx = 0;
    }

    // Move vertically & resolve platform / floor collisions
    const prevBottom = this.y + this.height;
    const wasGrounded = this.grounded;
    this.y += this.vy * dt;
    this.grounded = false;

    // Ceiling clamp
    if (this.y < bounds.top) {
      this.y = bounds.top;
      if (this.vy < 0) this.vy = 0;
    }

    // One-way platforms (only when falling)
    if (this.vy >= 0 && this.dropThroughTimer <= 0) {
      for (const p of platforms) {
        if (!p.oneWay) continue;
        const overlapX = this.x + this.width > p.x + 2 && this.x < p.x + p.width - 2;
        if (overlapX && prevBottom <= p.y + 8 && this.y + this.height >= p.y) {
          this.y = p.y - this.height;
          this.vy = 0;
          this.grounded = true;
          break;
        }
      }
    }

    // Main floor
    if (this.y + this.height >= bounds.bottom) {
      this.y = bounds.bottom - this.height;
      this.vy = 0;
      this.grounded = true;
    }

    // Landing squash & dust
    if (!wasGrounded && this.grounded) {
      this.scaleX = 1.22;
      this.scaleY = 0.8;
      this._spawnDust(7, 1.1);
    }

    // Smooth squash-and-stretch recovery
    const recover = Math.min(1, dt * 14);
    this.scaleX += (1 - this.scaleX) * recover;
    this.scaleY += (1 - this.scaleY) * recover;

    // Animation state
    if (!this.grounded) {
      this.animState = this.vy < 0 ? 'jump' : 'fall';
    } else if (Math.abs(this.vx) > 25) {
      this.animState = 'run';
      if (Math.random() < dt * 14) {
        this._spawnDust(1, 0.5);
      }
    } else {
      this.animState = 'idle';
    }
    this.animTime += dt;

    this._updateEffects(dt);
  }

  /**
   * Renders the player sprite and local effects in arena coordinates.
   * @param {CanvasRenderingContext2D} ctx
   */
  render(ctx) {
    this._renderDust(ctx);
    this._renderAfterimages(ctx);
    this._renderTrail(ctx);
    this._renderShadow(ctx);

    const footX = this.x + this.width * 0.5;
    const footY = this.y + this.height;

    ctx.save();
    ctx.translate(footX, footY);
    ctx.scale(this.facing * this.scaleX, this.scaleY);

    const isRun = this.animState === 'run';
    const isJump = this.animState === 'jump';
    const isFall = this.animState === 'fall';

    const stride = isRun ? Math.sin(this.animTime * 15) : 0;
    const bob = isRun ? Math.abs(Math.cos(this.animTime * 15)) * -3 : Math.sin(this.animTime * 4) * -1.8;
    const lean = isRun ? 0.14 : isJump ? -0.06 : isFall ? 0.08 : 0;

    ctx.rotate(lean);
    ctx.translate(0, bob);

    // Back leg
    ctx.fillStyle = '#263154';
    ctx.beginPath();
    const backLegAngle = isJump ? -0.45 : isFall ? 0.35 : -stride * 0.55;
    this._drawLimb(ctx, -3, -18, 7, 17, backLegAngle);

    // Front leg
    ctx.fillStyle = '#384673';
    ctx.beginPath();
    const frontLegAngle = isJump ? 0.5 : isFall ? -0.25 : stride * 0.55;
    this._drawLimb(ctx, 3, -18, 7, 17, frontLegAngle);

    // Back arm
    ctx.fillStyle = '#2d3a63';
    this._drawLimb(ctx, -6, -34, 6, 15, stride * 0.5 - (isJump ? 0.9 : 0));

    // Armored torso
    ctx.fillStyle = '#1b2440';
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.22)';
    ctx.lineWidth = 1.5;
    this._roundRect(ctx, -11, -36, 22, 20, 5);
    ctx.fill();
    ctx.stroke();

    // Glowing energy core
    ctx.fillStyle = COLORS.ACCENT_PRIMARY;
    ctx.beginPath();
    ctx.arc(2, -26, 3.6, 0, Math.PI * 2);
    ctx.fill();

    // Head / helmet
    ctx.fillStyle = '#222d4f';
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.28)';
    this._roundRect(ctx, -10, -52, 20, 17, 6);
    ctx.fill();
    ctx.stroke();

    // Glowing visor
    ctx.fillStyle = COLORS.ACCENT_CYAN;
    ctx.shadowColor = COLORS.ACCENT_CYAN;
    ctx.shadowBlur = 10;
    this._roundRect(ctx, -2, -47, 12, 5, 2.5);
    ctx.fill();
    ctx.shadowBlur = 0;

    // Front arm
    ctx.fillStyle = '#425285';
    this._drawLimb(ctx, 5, -34, 6, 15, -stride * 0.5 - (isJump ? 1.05 : isFall ? -0.6 : 0.1));

    ctx.restore();

    if (this.strikeTimer > 0) {
      this._renderStrikeArc(ctx);
    }
  }

  _emitAction(type) {
    if (this.onAction) {
      this.onAction(type, this.x + this.width * 0.5, this.y);
    }
  }

  _renderStrikeArc(ctx) {
    const progress = 1 - this.strikeTimer / PLAYER_CONFIG.STRIKE_DURATION;
    const cx = this.x + this.width * 0.5 + this.facing * 24;
    const cy = this.y + this.height * 0.45;
    const radius = 34 + progress * 14;
    const alpha = Math.max(0, 1 - progress);

    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(this.facing, 1);
    ctx.strokeStyle = `rgba(255, 184, 48, ${alpha})`;
    ctx.lineWidth = 8 * alpha + 2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(0, 0, radius, -Math.PI * 0.58, Math.PI * 0.42);
    ctx.stroke();

    ctx.strokeStyle = `rgba(255, 94, 58, ${alpha * 0.85})`;
    ctx.lineWidth = 4 * alpha + 1;
    ctx.beginPath();
    ctx.arc(0, 0, radius - 8, -Math.PI * 0.5, Math.PI * 0.36);
    ctx.stroke();
    ctx.restore();
  }

  _drawLimb(ctx, x, y, w, h, angle) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    this._roundRect(ctx, -w * 0.5, 0, w, h, 3);
    ctx.fill();
    ctx.restore();
  }

  _roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }

  _renderShadow(ctx) {
    const bounds = this.arena.getBounds();
    let shadowY = bounds.bottom;
    const footX = this.x + this.width * 0.5;
    const footY = this.y + this.height;

    for (const p of this.arena.getPlatforms()) {
      if (footX >= p.x && footX <= p.x + p.width && p.y >= footY - 2) {
        if (p.y < shadowY) shadowY = p.y;
      }
    }

    const dist = Math.max(0, shadowY - footY);
    const alpha = Math.max(0.08, 0.36 - dist / 420);
    const radiusX = Math.max(8, 17 - dist * 0.03);

    ctx.save();
    ctx.fillStyle = `rgba(0, 0, 0, ${alpha})`;
    ctx.beginPath();
    ctx.ellipse(footX, shadowY + 1, radiusX, 4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  _renderTrail(ctx) {
    if (this.trail.length < 2) return;
    ctx.save();
    ctx.strokeStyle = COLORS.ACCENT_PRIMARY;
    ctx.lineCap = 'round';
    for (let i = 1; i < this.trail.length; i++) {
      const a = this.trail[i - 1];
      const b = this.trail[i];
      const t = i / this.trail.length;
      ctx.globalAlpha = t * 0.7;
      ctx.lineWidth = t * 6;
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
    }
    ctx.restore();
  }

  _spawnDust(count, power) {
    const footX = this.x + this.width * 0.5;
    const footY = this.y + this.height;
    for (let i = 0; i < count; i++) {
      this.dust.push({
        x: footX + (Math.random() - 0.5) * 16,
        y: footY - 2,
        vx: (Math.random() - 0.5) * 110 * power,
        vy: -(20 + Math.random() * 65) * power,
        life: 0.25 + Math.random() * 0.2,
        maxLife: 0.45,
        size: 2.5 + Math.random() * 2.5,
      });
    }
  }

  _updateEffects(dt) {
    // Scarf / headband energy trail
    const anchorX = this.x + this.width * 0.5 - this.facing * 9;
    const anchorY = this.y + 8;
    this.trail.push({ x: anchorX, y: anchorY });
    if (this.trail.length > 9) {
      this.trail.shift();
    }

    // Drift trail slightly opposite facing for wind feel
    for (const pt of this.trail) {
      pt.x -= this.facing * 18 * dt;
    }

    // Dust particles
    for (let i = this.dust.length - 1; i >= 0; i--) {
      const d = this.dust[i];
      d.x += d.vx * dt;
      d.y += d.vy * dt;
      d.life -= dt;
      if (d.life <= 0) {
        this.dust.splice(i, 1);
      }
    }

    // Dash afterimages
    for (let i = this.afterimages.length - 1; i >= 0; i--) {
      const img = this.afterimages[i];
      img.life -= dt;
      if (img.life <= 0) {
        this.afterimages.splice(i, 1);
      }
    }
  }

  _spawnAfterimage() {
    this.afterimages.push({
      x: this.x,
      y: this.y,
      life: 0.16,
      maxLife: 0.16,
    });
  }

  _renderAfterimages(ctx) {
    ctx.save();
    for (const img of this.afterimages) {
      const alpha = Math.max(0, img.life / img.maxLife) * 0.35;
      ctx.fillStyle = `rgba(56, 189, 248, ${alpha})`;
      this._roundRect(ctx, img.x + 2, img.y + 4, this.width - 4, this.height - 4, 8);
      ctx.fill();
    }
    ctx.restore();
  }

  _renderDust(ctx) {
    ctx.save();
    for (const d of this.dust) {
      const alpha = Math.max(0, d.life / d.maxLife) * 0.55;
      ctx.fillStyle = `rgba(255, 184, 48, ${alpha})`;
      ctx.beginPath();
      ctx.arc(d.x, d.y, d.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}
