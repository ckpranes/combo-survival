import { COLORS, LOOP_CONFIG } from '../utils/Constants.js';

/**
 * Manages the HTML5 canvas element, device-pixel-ratio scaling,
 * and responsive viewport resizing.
 */
export class CanvasManager {
  /**
   * @param {HTMLCanvasElement} canvasElement
   */
  constructor(canvasElement) {
    if (!canvasElement) {
      throw new Error('Canvas element is required to initialize CanvasManager.');
    }

    this.canvas = canvasElement;
    this.ctx = canvasElement.getContext('2d');
    if (!this.ctx) {
      throw new Error('Unable to acquire 2D rendering context.');
    }

    this.width = 0;
    this.height = 0;
    this.dpr = 1;

    this._handleResize = this.resize.bind(this);
    this.resize();
    window.addEventListener('resize', this._handleResize);
  }

  /**
   * Syncs canvas backing store size with its CSS layout size and DPR.
   */
  resize() {
    const rect = this.canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    this.width = Math.max(1, Math.floor(rect.width));
    this.height = Math.max(1, Math.floor(rect.height));
    this.dpr = dpr;

    this.canvas.width = Math.floor(this.width * dpr);
    this.canvas.height = Math.floor(this.height * dpr);

    // Draw in CSS pixel coordinates
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  /**
   * Clears the full canvas with the base background color.
   */
  clear() {
    this.ctx.fillStyle = COLORS.BG_DEEP;
    this.ctx.fillRect(0, 0, this.width, this.height);
  }

  /**
   * Draws a subtle scrolling/static background arena grid.
   * @param {number} [offsetX=0]
   * @param {number} [offsetY=0]
   */
  drawGrid(offsetX = 0, offsetY = 0) {
    const size = LOOP_CONFIG.GRID_SIZE;
    const ctx = this.ctx;

    ctx.save();
    ctx.strokeStyle = COLORS.GRID_LINE;
    ctx.lineWidth = 1;
    ctx.beginPath();

    const startX = ((offsetX % size) + size) % size;
    const startY = ((offsetY % size) + size) % size;

    for (let x = startX; x <= this.width; x += size) {
      ctx.moveTo(x, 0);
      ctx.lineTo(x, this.height);
    }

    for (let y = startY; y <= this.height; y += size) {
      ctx.moveTo(0, y);
      ctx.lineTo(this.width, y);
    }

    ctx.stroke();
    ctx.restore();
  }

  destroy() {
    window.removeEventListener('resize', this._handleResize);
  }
}
