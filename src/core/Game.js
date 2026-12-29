import { GAME_STATES, LOOP_CONFIG } from '../utils/Constants.js';

/**
 * Core game controller managing the requestAnimationFrame loop
 * and transitions between registered scenes.
 */
export class Game {
  /**
   * @param {import('./Canvas.js').CanvasManager} canvasManager
   * @param {Record<string, object>} scenes
   */
  constructor(canvasManager, scenes = {}) {
    this.canvasManager = canvasManager;
    this.scenes = scenes;
    this.state = GAME_STATES.LAUNCH;
    this.activeScene = null;

    this._rafId = null;
    this._lastTimestamp = 0;
    this._isRunning = false;

    this._tick = this._tick.bind(this);
    this._handleVisibilityChange = this._handleVisibilityChange.bind(this);
  }

  /**
   * Starts the main game loop and enters the initial launch scene.
   */
  start() {
    if (this._isRunning) return;

    this._isRunning = true;
    this.setState(GAME_STATES.LAUNCH);

    document.addEventListener('visibilitychange', this._handleVisibilityChange);
    this._lastTimestamp = performance.now();
    this._rafId = requestAnimationFrame(this._tick);
  }

  /**
   * Stops the game loop and detaches lifecycle listeners.
   */
  stop() {
    if (!this._isRunning) return;

    this._isRunning = false;
    if (this._rafId !== null) {
      cancelAnimationFrame(this._rafId);
      this._rafId = null;
    }

    document.removeEventListener('visibilitychange', this._handleVisibilityChange);
    if (this.activeScene?.onExit) {
      this.activeScene.onExit();
    }
  }

  /**
   * Switches to a new game state and notifies outgoing/incoming scenes.
   * @param {string} nextState
   */
  setState(nextState) {
    if (this.activeScene?.onExit) {
      this.activeScene.onExit();
    }

    this.state = nextState;
    this.activeScene = this.scenes[nextState] ?? null;

    if (this.activeScene?.onEnter) {
      this.activeScene.onEnter();
    }
  }

  _handleVisibilityChange() {
    if (!document.hidden) {
      // Prevent large delta spikes after returning to an inactive tab
      this._lastTimestamp = performance.now();
    }
  }

  /**
   * Main animation frame callback.
   * @param {number} timestamp
   */
  _tick(timestamp) {
    if (!this._isRunning) return;

    const rawDelta = (timestamp - this._lastTimestamp) / 1000;
    this._lastTimestamp = timestamp;
    const dt = Math.min(Math.max(rawDelta, 0), LOOP_CONFIG.MAX_DELTA_SECONDS);

    this._update(dt);
    this._render();

    this._rafId = requestAnimationFrame(this._tick);
  }

  _update(dt) {
    if (this.activeScene?.update) {
      this.activeScene.update(dt, this.canvasManager.width, this.canvasManager.height);
    }
  }

  _render() {
    this.canvasManager.clear();

    if (this.activeScene?.render) {
      this.activeScene.render(
        this.canvasManager.ctx,
        this.canvasManager.width,
        this.canvasManager.height,
        this.canvasManager
      );
    }
  }
}
