import { COLORS } from '../utils/Constants.js';

/**
 * Initial launch screen scene: manages the title overlay UI
 * and renders an animated ambient backdrop on the canvas.
 */
export class LaunchScreen {
  /**
   * @param {object} options
   * @param {HTMLElement} options.overlayElement
   * @param {HTMLButtonElement} options.startButton
   * @param {() => void} options.onStart
   */
  constructor({ overlayElement, startButton, onStart }) {
    this.overlayElement = overlayElement;
    this.startButton = startButton;
    this.onStart = onStart;

    this.scrollOffset = 0;
    this.particles = this._createParticles(36);

    this._handleStartClick = () => this.onStart?.();
    this._handleKeyDown = (event) => {
      if (event.key === 'Enter' || event.key === ' ') {
        // Avoid double-triggering if the button itself is focused
        if (document.activeElement !== this.startButton) {
          event.preventDefault();
          this.onStart?.();
        }
      }
    };
  }

  onEnter() {
    this.overlayElement.hidden = false;
    this.startButton.addEventListener('click', this._handleStartClick);
    window.addEventListener('keydown', this._handleKeyDown);
  }

  onExit() {
    this.overlayElement.hidden = true;
    this.startButton.removeEventListener('click', this._handleStartClick);
    window.removeEventListener('keydown', this._handleKeyDown);
  }

  /**
   * Updates ambient grid drift and floating particles.
   * @param {number} dt
   * @param {number} width
   * @param {number} height
   */
  update(dt, width, height) {
    this.scrollOffset = (this.scrollOffset + 18 * dt) % 48;

    for (const p of this.particles) {
      p.x += p.vx * dt;
      p.y += p.vy * dt;

      if (p.y < -10) {
        p.y = 1.02;
        p.x = Math.random();
      }
      if (p.x < -0.02) p.x = 1.02;
      if (p.x > 1.02) p.x = -0.02;
    }

    this._lastWidth = width;
    this._lastHeight = height;
  }

  /**
   * @param {CanvasRenderingContext2D} ctx
   * @param {number} width
   * @param {number} height
   * @param {import('../core/Canvas.js').CanvasManager} canvasManager
   */
  render(ctx, width, height, canvasManager) {
    canvasManager.drawGrid(this.scrollOffset, this.scrollOffset);

    // Subtle central energy glow
    const cx = width * 0.5;
    const cy = height * 0.5;
    const radius = Math.min(width, height) * 0.45;
    const glow = ctx.createRadialGradient(cx, cy, 0, cx, cy, radius);
    glow.addColorStop(0, 'rgba(255, 94, 58, 0.16)');
    glow.addColorStop(0.6, 'rgba(255, 184, 48, 0.05)');
    glow.addColorStop(1, 'rgba(9, 11, 18, 0)');

    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, width, height);

    // Ambient embers
    ctx.save();
    for (const p of this.particles) {
      ctx.globalAlpha = p.alpha;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x * width, p.y * height, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  _createParticles(count) {
    return Array.from({ length: count }, (_, index) => ({
      x: Math.random(),
      y: Math.random(),
      vx: (Math.random() - 0.5) * 0.03,
      vy: -(0.02 + Math.random() * 0.045),
      size: 1.5 + Math.random() * 2.5,
      alpha: 0.25 + Math.random() * 0.55,
      color: index % 3 === 0 ? COLORS.ACCENT_PRIMARY : COLORS.ACCENT_SECONDARY,
    }));
  }
}
