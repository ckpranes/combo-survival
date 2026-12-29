import { Input } from '../core/Input.js';
import { Player } from '../entities/Player.js';
import { BlockerSystem } from '../systems/BlockerSystem.js';
import { ComboSystem } from '../systems/ComboSystem.js';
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
    this.level = LEVEL_CONFIG.SURVIVAL;
    this.runEnded = false;
    this.highScore = Number(localStorage.getItem('comboSurvivalHighScore') || 0);

    this.input = new Input();
    this.arena = new Arena();
    this.survival = new SurvivalSystem();
    this.combo = new ComboSystem({
      onReward: () => {
        this.survival.danger = Math.max(0, this.survival.danger - 8);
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
    this._handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        this.onExitToTitle?.();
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
    this.retryBtn?.addEventListener('click', this._handleRetryClick);
    this.nextLevelBtn?.addEventListener('click', this._handleNextLevelClick);
    this.gameoverTitleBtn?.addEventListener('click', this._handleBackClick);
    window.addEventListener('keydown', this._handleKeyDown);
  }

  onExit() {
    this.hud.hide();
    this.input.detach();
    this.backButton.removeEventListener('click', this._handleBackClick);
    this.retryBtn?.removeEventListener('click', this._handleRetryClick);
    this.nextLevelBtn?.removeEventListener('click', this._handleNextLevelClick);
    this.gameoverTitleBtn?.removeEventListener('click', this._handleBackClick);
    window.removeEventListener('keydown', this._handleKeyDown);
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
    this.hud.sync(this.combo, this.survival);
  }

  /**
   * @param {number} dt
   */
  update(dt) {
    this.input.update(dt);
    this.arena.update(dt);

    if (!this.runEnded) {
      this.player.update(dt, this.input);
      const speedScale = 1 + Math.min(0.6, (this.survival.pressureLevel - 1) * 0.1);
      this.blockers.update(dt, this.player, () => {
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
        this.survival.onPlayerAction(true);
      });
      this.combo.update(dt, this.player.x + this.player.width * 0.5, this.player.y);
      this.survival.update(dt, this.combo.count, this.combo.multiplier, this.player, this.arena);

      // Victory check
      const trainingWon =
        this.level.id === 'training' && this.combo.bestCombo >= (this.level.goalCombo ?? 10);
      const timedWon =
        this.level.id !== 'training' &&
        this.level.id !== 'survival' &&
        this.survival.survivalTime >= 60;

      if (trainingWon || timedWon) {
        this.runEnded = true;
        this._saveHighScore();
        this.hud.showGameOver(this.combo, this.survival, {
          eyebrow: 'LEVEL COMPLETE',
          title: 'VICTORY',
          accent: 'ACHIEVED',
          message: trainingWon
            ? 'You mastered basic combos! Ready for Level 2?'
            : 'You outlasted the arena pressure! Advance to the next level.',
        });
      } else if (this.survival.isOverloaded) {
        this.runEnded = true;
        this._saveHighScore();
        this.hud.showGameOver(this.combo, this.survival, {
          eyebrow: this.combo.breakFlash > 0 ? 'COMBO FAILURE' : 'ARENA OVERLOADED',
          title: 'GAME',
          accent: 'OVER',
          message: 'Press R or click Retry Run for an instant restart.',
        });
      }
    }

    this.hud.sync(this.combo, this.survival);
  }

  _saveHighScore() {
    if (this.combo.score > this.highScore) {
      this.highScore = this.combo.score;
      localStorage.setItem('comboSurvivalHighScore', String(this.highScore));
    }
  }

  /**
   * @param {CanvasRenderingContext2D} ctx
   * @param {number} width
   * @param {number} height
   */
  render(ctx, width, height) {
    this.arena.render(ctx, width, height, () => {
      this.survival.renderSafeZone(ctx);
      this.blockers.render(ctx);
      this.targets.render(ctx);
      this.player.render(ctx);
      this.combo.renderPopups(ctx);
    });
    this.survival.renderOverlay(ctx, width, height);
  }
}
