import { Input } from '../core/Input.js';
import { Player } from '../entities/Player.js';
import { BlockerSystem } from '../systems/BlockerSystem.js';
import { ComboSystem } from '../systems/ComboSystem.js';
import { SaveSystem } from '../systems/SaveSystem.js';
import { SurvivalSystem } from '../systems/SurvivalSystem.js';
import { TargetSystem } from '../systems/TargetSystem.js';
import { HudSystem } from '../ui/HudSystem.js';
import { COMBO_CONFIG, LEVEL_CONFIG, LEVEL_ORDER } from '../utils/Constants.js';
import { Arena } from '../world/Arena.js';

const ACTION_LABELS = Object.freeze({
  JUMP: 'JUMP',
  DOUBLE_JUMP: 'AIR JUMP',
  DASH: 'DASH',
  STRIKE: 'STRIKE',
});

/**
 * Active gameplay scene hosting the arcade arena, player character,
 * combo system, survival danger mechanic, targets, and HUD.
 */
export class PlayScene {
  /**
   * @param {object} options
   * @param {HTMLButtonElement} options.backButton
   * @param {() => void} options.onExitToTitle
   */
  constructor({ backButton, onExitToTitle }) {
    this.backButton = backButton;
    this.onExitToTitle = onExitToTitle;

    this.hud = new HudSystem();
    this.modePillEl = document.getElementById('mode-pill');
    this.retryBtn = document.getElementById('retry-btn');
    this.nextLevelBtn = document.getElementById('next-level-btn');
    this.gameoverTitleBtn = document.getElementById('gameover-title-btn');
    this.pauseBtn = document.getElementById('pause-btn');
    this.pauseOverlay = document.getElementById('pause-overlay');
    this.resumeBtn = document.getElementById('resume-btn');
    this.pauseRestartBtn = document.getElementById('pause-restart-btn');
    this.pauseTitleBtn = document.getElementById('pause-title-btn');
    this.level = LEVEL_CONFIG.SURVIVAL;
    this.runEnded = false;
    this.paused = false;
    this.save = new SaveSystem();
    this.highScore = this.save.getHighScore();

    this.input = new Input();
    this.arena = new Arena();
    this.survival = new SurvivalSystem();
    this.shockwaves = [];
    this.rewardFlash = 0;
    this.shakeTime = 0;
    this.shakeIntensity = 0;
    this.combo = new ComboSystem({
      onReward: (tier, bonus) => {
        this.survival.danger = Math.max(0, this.survival.danger - 10);
        this.combo.timer = Math.min(this.combo.maxDuration + 1.2, this.combo.timer + 0.8);
        this.rewardFlash = Math.min(0.45, 0.16 + tier * 0.05);
        this._triggerShake(0.18, 6 + tier * 1.2);
        this.shockwaves.push({
          x: this.player.x + this.player.width * 0.5,
          y: this.player.y + this.player.height * 0.5,
          radius: 18,
          maxRadius: 150 + tier * 24,
          life: 0.45,
          maxLife: 0.45,
          color: tier >= 4 ? '#38bdf8' : '#ffb830',
        });
        this.combo.popups.push({
          text: `BONUS +${bonus} · SAFE +10!`,
          x: this.player.x + this.player.width * 0.5,
          y: this.player.y - 62,
          vy: -65,
          life: 1.0,
          maxLife: 1.0,
          isReward: true,
        });
      },
      onBreak: () => {
        this.survival.danger = Math.min(100, this.survival.danger + COMBO_CONFIG.BREAK_DANGER_PENALTY);
      },
    });
    this.targets = new TargetSystem(this.arena);
    this.blockers = new BlockerSystem(this.arena);
    this.player = new Player(this.arena, {
      onAction: (type, x, y) => {
        if (this.survival.isOverloaded) return;
        const label = ACTION_LABELS[type] ?? type;
        const pts = (COMBO_CONFIG.POINTS[type] ?? 50) * (this.level.scoreMultiplier ?? 1);
        const wasChain = this.combo.count > 0 && this.combo.lastAction !== label;
        this.combo.registerAction(label, pts, x, y);
        this.survival.onPlayerAction(wasChain);
      },
    });

    this._handleBackClick = () => this.onExitToTitle?.();
    this._handleRetryClick = () => this._restartRun();
    this._handleNextLevelClick = () => this._advanceLevel();
    this._handlePauseToggle = () => this._togglePause();
    this._handleKeyDown = (event) => {
      if (event.key === 'Escape' || event.code === 'KeyP') {
        if (!this.runEnded) {
          event.preventDefault();
          this._togglePause();
        } else if (event.key === 'Escape') {
          this.onExitToTitle?.();
        }
      } else if (event.code === 'KeyR') {
        event.preventDefault();
        this._restartRun();
      } else if (
        this.runEnded &&
        (event.key === 'Enter' || event.key === ' ')
      ) {
        event.preventDefault();
        this._restartRun();
      }
    };
  }

  onEnter() {
    this.hud.show();
    this._restartRun();
    this.input.attach();
    this.backButton.addEventListener('click', this._handleBackClick);
    this.pauseBtn?.addEventListener('click', this._handlePauseToggle);
    this.resumeBtn?.addEventListener('click', this._handlePauseToggle);
    this.pauseRestartBtn?.addEventListener('click', this._handleRetryClick);
    this.pauseTitleBtn?.addEventListener('click', this._handleBackClick);
    this.retryBtn?.addEventListener('click', this._handleRetryClick);
    this.nextLevelBtn?.addEventListener('click', this._handleNextLevelClick);
    this.gameoverTitleBtn?.addEventListener('click', this._handleBackClick);
    window.addEventListener('keydown', this._handleKeyDown);
  }

  onExit() {
    this.hud.hide();
    if (this.pauseOverlay) this.pauseOverlay.hidden = true;
    this.input.detach();
    this.backButton.removeEventListener('click', this._handleBackClick);
    this.pauseBtn?.removeEventListener('click', this._handlePauseToggle);
    this.resumeBtn?.removeEventListener('click', this._handlePauseToggle);
    this.pauseRestartBtn?.removeEventListener('click', this._handleRetryClick);
    this.pauseTitleBtn?.removeEventListener('click', this._handleBackClick);
    this.retryBtn?.removeEventListener('click', this._handleRetryClick);
    this.nextLevelBtn?.removeEventListener('click', this._handleNextLevelClick);
    this.gameoverTitleBtn?.removeEventListener('click', this._handleBackClick);
    window.removeEventListener('keydown', this._handleKeyDown);
  }

  _togglePause() {
    if (this.runEnded) return;
    this.paused = !this.paused;
    if (this.pauseOverlay) this.pauseOverlay.hidden = !this.paused;
  }

  _advanceLevel() {
    const idx = LEVEL_ORDER.findIndex((l) => l.id === this.level.id);
    const next = LEVEL_ORDER[(idx + 1) % LEVEL_ORDER.length];
    this.setLevel(next);
    this._restartRun();
  }

  setLevel(level) {
    this.level = level ?? LEVEL_CONFIG.SURVIVAL;
  }

  _restartRun() {
    this.runEnded = false;
    this.paused = false;
    if (this.pauseOverlay) this.pauseOverlay.hidden = true;
    this.input.jumpPressedBuffer = 0;
    this.input.dashPressedBuffer = 0;
    this.input.strikePressedBuffer = 0;
    this.shockwaves = [];
    this.rewardFlash = 0;
    this.shakeTime = 0;
    this.shakeIntensity = 0;
    this.combo.reset();
    this.survival.reset({
      noPressure: this.level.noPressure,
      shrinkingSafeZone: this.level.shrinkingSafeZone,
      dangerBuildMultiplier: this.level.dangerBuildMultiplier ?? 1,
    });
    this.player.reset();
    this.targets.reset(this.player, {
      stationaryOnly: this.level.stationaryOnly,
      targetLifetime: this.level.targetLifetime,
      speedMultiplier: this.level.targetSpeedMultiplier ?? 1,
    });
    this.blockers.reset({
      enabled: this.level.blockersEnabled,
      count: this.level.blockerCount,
      rotating: this.level.rotatingBlockers,
    });
    if (this.modePillEl) {
      this.modePillEl.textContent = this.level.label;
    }
    this.hud.hideGameOver();
    if (this.rewardFlash > 0) {
      this.rewardFlash = Math.max(0, this.rewardFlash - dt * 1.4);
    }
    if (this.shakeTime > 0) {
      this.shakeTime = Math.max(0, this.shakeTime - dt);
    }
    for (let i = this.shockwaves.length - 1; i >= 0; i--) {
      const sw = this.shockwaves[i];
      sw.life -= dt;
      sw.radius += (sw.maxRadius - sw.radius) * Math.min(1, dt * 10);
      if (sw.life <= 0) this.shockwaves.splice(i, 1);
    }

    this.hud.sync(this.combo, this.survival);
  }

  /**
   * @param {number} dt
   */
  update(dt) {
    if (this.paused) return;
    this.input.update(dt);
    this.arena.update(dt);

    if (!this.runEnded) {
      this.player.update(dt, this.input);
      const speedScale = 1 + Math.min(0.6, (this.survival.pressureLevel - 1) * 0.1);
      this.blockers.update(dt, this.player, () => {
        this._triggerShake(0.22, 9);
        this.survival.danger = Math.min(100, this.survival.danger + 14);
        this.combo.popups.push({
          text: 'BLOCKER HIT! +14 DANGER',
          x: this.player.x + this.player.width * 0.5,
          y: this.player.y - 20,
          vy: -55,
          life: 0.85,
          maxLife: 0.85,
          isBreak: true,
        });
      }, speedScale);
      this.targets.update(dt, this.player, (target) => {
        const pts = target.points * (this.level.scoreMultiplier ?? 1);
        this.combo.registerAction(target.style.label, pts, target.x, target.y);
        this._triggerShake(0.08, target.type === 'bonus' ? 5 : 2.8);
        if (target.type === 'bonus') {
          this.combo.count += 2;
          if (this.combo.count > this.combo.bestCombo) {
            this.combo.bestCombo = this.combo.count;
          }
          this.combo.multiplier = Math.min(
            COMBO_CONFIG.MAX_MULTIPLIER,
            1 + Math.floor((this.combo.count - 1) / COMBO_CONFIG.MULTIPLIER_STEP)
          );
          this.combo.tierName =
            COMBO_CONFIG.TIER_NAMES[Math.min(5, this.combo.multiplier)] ?? 'OVERDRIVE';
          this.combo.timer = this.combo.maxDuration + 0.8;
          this.survival.danger = Math.max(0, this.survival.danger - 12);
          this.shockwaves.push({
            x: target.x,
            y: target.y,
            radius: 16,
            maxRadius: 140,
            life: 0.42,
            maxLife: 0.42,
            color: '#f472b6',
          });
        }
        this.survival.onPlayerAction(true);
      });
      this.combo.update(dt, this.player.x + this.player.width * 0.5, this.player.y);
      this.survival.update(dt, this.combo.count, this.combo.multiplier, this.player, this.arena);

      // Victory check
      const trainingWon =
        this.level.id === 'training' && this.combo.bestCombo >= (this.level.goalCombo ?? 10);
      const challengeWon =
        this.level.id === 'challenge' && this.combo.bestCombo >= (this.level.goalCombo ?? 20);
      const timedWon =
        this.level.id !== 'training' &&
        this.level.id !== 'challenge' &&
        this.level.id !== 'survival' &&
        this.survival.survivalTime >= 60;

      if (trainingWon || challengeWon || timedWon) {
        this.runEnded = true;
        this._saveHighScore(this.level.id);
        this.hud.showGameOver(this.combo, this.survival, {
          eyebrow: challengeWon ? 'CHALLENGE CLEARED' : 'LEVEL COMPLETE',
          title: 'VICTORY',
          accent: 'ACHIEVED',
          message: trainingWon
            ? 'You mastered basic combos! Ready for Level 2?'
            : challengeWon
              ? 'Overdrive Challenge cleared with a 20× combo!'
              : 'You outlasted the arena pressure! Advance to the next level.',
        });
      } else if (this.survival.isOverloaded) {
        this.runEnded = true;
        this._saveHighScore(null);
        this.hud.showGameOver(this.combo, this.survival, {
          eyebrow: this.combo.breakFlash > 0 ? 'COMBO FAILURE' : 'ARENA OVERLOADED',
          title: 'GAME',
          accent: 'OVER',
          message: 'Press R or click Retry Run for an instant restart.',
        });
      }
    }

    if (this.rewardFlash > 0) {
      this.rewardFlash = Math.max(0, this.rewardFlash - dt * 1.4);
    }
    if (this.shakeTime > 0) {
      this.shakeTime = Math.max(0, this.shakeTime - dt);
    }
    for (let i = this.shockwaves.length - 1; i >= 0; i--) {
      const sw = this.shockwaves[i];
      sw.life -= dt;
      sw.radius += (sw.maxRadius - sw.radius) * Math.min(1, dt * 10);
      if (sw.life <= 0) this.shockwaves.splice(i, 1);
    }

    this.hud.sync(this.combo, this.survival);
  }

  _saveHighScore(completedLevelId = null) {
    this.save.recordRun({
      score: this.combo.score,
      bestCombo: this.combo.bestCombo,
      completedLevelId,
    });
    this.highScore = this.save.getHighScore();
  }

  /**
   * @param {CanvasRenderingContext2D} ctx
   * @param {number} width
   * @param {number} height
   */
  _triggerShake(duration, intensity) {
    this.shakeTime = Math.max(this.shakeTime, duration);
    this.shakeIntensity = Math.max(this.shakeIntensity, intensity);
  }

  render(ctx, width, height) {
    ctx.save();
    if (this.shakeTime > 0) {
      const s = this.shakeIntensity * Math.min(1, this.shakeTime * 6);
      ctx.translate((Math.random() - 0.5) * s * 2, (Math.random() - 0.5) * s * 2);
    }

    this.arena.render(ctx, width, height, () => {
      this.survival.renderSafeZone(ctx);
      this.blockers.render(ctx);
      this.targets.render(ctx);
      for (const sw of this.shockwaves) {
        const a = Math.max(0, sw.life / sw.maxLife);
        ctx.save();
        ctx.globalAlpha = a * 0.85;
        ctx.strokeStyle = sw.color;
        ctx.lineWidth = 6 * a + 1;
        ctx.beginPath();
        ctx.arc(sw.x, sw.y, sw.radius, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
      this.player.render(ctx);
      this.combo.renderPopups(ctx);
    });
    ctx.restore();
    if (this.rewardFlash > 0) {
      ctx.save();
      ctx.fillStyle = `rgba(255, 184, 48, ${this.rewardFlash * 0.45})`;
      ctx.fillRect(0, 0, width, height);
      ctx.restore();
    }
    this.survival.renderOverlay(ctx, width, height);
  }
}
