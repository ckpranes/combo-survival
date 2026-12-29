import { COLORS } from '../utils/Constants.js';

/**
 * Placeholder gameplay scene for Phase 1.
 * Verifies state transition from the launch screen into the active canvas loop.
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

    this.elapsed = 0;

    this._handleBackClick = () => this.onExitToTitle?.();
    this._handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        this.onExitToTitle?.();
      }
    };
  }

  onEnter() {
    this.elapsed = 0;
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
    this.elapsed += dt;
  }

  /**
   * @param {CanvasRenderingContext2D} ctx
   * @param {number} width
   * @param {number} height
   * @param {import('../core/Canvas.js').CanvasManager} canvasManager
   */
  render(ctx, width, height, canvasManager) {
    canvasManager.drawGrid();

    const cx = width * 0.5;
    const cy = height * 0.5;
    const pulse = 1 + Math.sin(this.elapsed * 3) * 0.08;

    ctx.save();
    ctx.strokeStyle = COLORS.ACCENT_PRIMARY;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, cy, 36 * pulse, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = COLORS.ACCENT_SECONDARY;
    ctx.beginPath();
    ctx.arc(cx, cy, 8, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = COLORS.TEXT_MUTED;
    ctx.font = '600 14px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Game Loop Active — Ready for Phase 2 Entities & Combat', cx, cy + 72);
    ctx.restore();
  }
}
