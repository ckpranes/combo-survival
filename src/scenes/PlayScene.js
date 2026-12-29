import { Arena } from '../world/Arena.js';

/**
 * Active gameplay scene hosting the arcade arena environment.
 */
export class PlayScene {
  /**
   * @param {object} options
   * @param {HTMLElement} options.hudElement
   * @param {HTMLButtonElement} options.backButton
   * @param {() => void} options.onExitToTitle
   */
  constructor({ hudElement, backButton, onExitToTitle }) {
    this.hudElement = hudElement;
    this.backButton = backButton;
    this.onExitToTitle = onExitToTitle;

    this.arena = new Arena();

    this._handleBackClick = () => this.onExitToTitle?.();
    this._handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        this.onExitToTitle?.();
      }
    };
  }

  onEnter() {
    this.hudElement.hidden = false;
    this.backButton.addEventListener('click', this._handleBackClick);
    window.addEventListener('keydown', this._handleKeyDown);
  }

  onExit() {
    this.hudElement.hidden = true;
    this.backButton.removeEventListener('click', this._handleBackClick);
    window.removeEventListener('keydown', this._handleKeyDown);
  }

  /**
   * @param {number} dt
   */
  update(dt) {
    this.arena.update(dt);
  }

  /**
   * @param {CanvasRenderingContext2D} ctx
   * @param {number} width
   * @param {number} height
   */
  render(ctx, width, height) {
    this.arena.render(ctx, width, height);
  }
}
