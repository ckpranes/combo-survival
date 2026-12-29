import { PLAYER_CONFIG } from '../utils/Constants.js';

/**
 * Tracks keyboard state with last-input-wins horizontal priority,
 * jump/dash input buffering, and variable jump hold detection.
 */
export class Input {
  constructor() {
    this.keys = new Set();
    this.horizontalOrder = [];
    this.jumpPressedBuffer = 0;
    this.dashPressedBuffer = 0;
    this.strikePressedBuffer = 0;

    this._onKeyDown = (event) => {
      const code = event.code;
      if (
        code === 'ArrowUp' ||
        code === 'ArrowDown' ||
        code === 'ArrowLeft' ||
        code === 'ArrowRight' ||
        code === 'Space'
      ) {
        event.preventDefault();
      }

      if (!this.keys.has(code)) {
        if (code === 'Space' || code === 'KeyW' || code === 'ArrowUp') {
          this.jumpPressedBuffer = PLAYER_CONFIG.JUMP_BUFFER;
        }
        if (
          code === 'ShiftLeft' ||
          code === 'ShiftRight' ||
          code === 'KeyK' ||
          code === 'KeyX'
        ) {
          this.dashPressedBuffer = PLAYER_CONFIG.DASH_BUFFER;
        }
        if (code === 'KeyJ' || code === 'KeyZ' || code === 'KeyF') {
          this.strikePressedBuffer = PLAYER_CONFIG.STRIKE_BUFFER;
        }
        if (this._isLeftCode(code) || this._isRightCode(code)) {
          this.horizontalOrder = this.horizontalOrder.filter((k) => k !== code);
          this.horizontalOrder.push(code);
        }
      }

      this.keys.add(code);
    };

    this._onMouseDown = (event) => {
      if (event.button === 0 && event.target.tagName !== 'BUTTON') {
        this.strikePressedBuffer = PLAYER_CONFIG.STRIKE_BUFFER;
      }
    };

    this._onKeyUp = (event) => {
      const code = event.code;
      this.keys.delete(code);
      if (this._isLeftCode(code) || this._isRightCode(code)) {
        this.horizontalOrder = this.horizontalOrder.filter((k) => k !== code);
      }
    };

    this._onBlur = () => {
      this.keys.clear();
      this.horizontalOrder = [];
      this.jumpPressedBuffer = 0;
      this.dashPressedBuffer = 0;
    };
  }

  attach() {
    window.addEventListener('keydown', this._onKeyDown);
    window.addEventListener('keyup', this._onKeyUp);
    window.addEventListener('mousedown', this._onMouseDown);
    window.addEventListener('blur', this._onBlur);
  }

  detach() {
    window.removeEventListener('keydown', this._onKeyDown);
    window.removeEventListener('keyup', this._onKeyUp);
    window.removeEventListener('mousedown', this._onMouseDown);
    window.removeEventListener('blur', this._onBlur);
    this.keys.clear();
    this.horizontalOrder = [];
    this.jumpPressedBuffer = 0;
    this.dashPressedBuffer = 0;
    this.strikePressedBuffer = 0;
  }

  update(dt) {
    if (this.jumpPressedBuffer > 0) {
      this.jumpPressedBuffer = Math.max(0, this.jumpPressedBuffer - dt);
    }
    if (this.dashPressedBuffer > 0) {
      this.dashPressedBuffer = Math.max(0, this.dashPressedBuffer - dt);
    }
    if (this.strikePressedBuffer > 0) {
      this.strikePressedBuffer = Math.max(0, this.strikePressedBuffer - dt);
    }
  }

  /**
   * Returns -1, 0, or 1 using last-key-pressed priority when both directions are held.
   * @returns {number}
   */
  getHorizontalAxis() {
    for (let i = this.horizontalOrder.length - 1; i >= 0; i--) {
      const code = this.horizontalOrder[i];
      if (this._isLeftCode(code)) return -1;
      if (this._isRightCode(code)) return 1;
    }
    return 0;
  }

  isDownHeld() {
    return this.keys.has('KeyS') || this.keys.has('ArrowDown');
  }

  isJumpHeld() {
    return this.keys.has('Space') || this.keys.has('KeyW') || this.keys.has('ArrowUp');
  }

  isJumpBuffered() {
    return this.jumpPressedBuffer > 0;
  }

  consumeJump() {
    this.jumpPressedBuffer = 0;
  }

  isDashBuffered() {
    return this.dashPressedBuffer > 0;
  }

  consumeDash() {
    this.dashPressedBuffer = 0;
  }

  isStrikeBuffered() {
    return this.strikePressedBuffer > 0;
  }

  consumeStrike() {
    this.strikePressedBuffer = 0;
  }

  _isLeftCode(code) {
    return code === 'KeyA' || code === 'ArrowLeft';
  }

  _isRightCode(code) {
    return code === 'KeyD' || code === 'ArrowRight';
  }
}
