/**
 * Tracks keyboard state for player movement and jump buffering.
 */
export class Input {
  constructor() {
    this.keys = new Set();
    this.jumpPressedBuffer = 0;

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
          this.jumpPressedBuffer = 0.12;
        }
      }

      this.keys.add(code);
    };

    this._onKeyUp = (event) => {
      this.keys.delete(event.code);
    };

    this._onBlur = () => {
      this.keys.clear();
      this.jumpPressedBuffer = 0;
    };
  }

  attach() {
    window.addEventListener('keydown', this._onKeyDown);
    window.addEventListener('keyup', this._onKeyUp);
    window.addEventListener('blur', this._onBlur);
  }

  detach() {
    window.removeEventListener('keydown', this._onKeyDown);
    window.removeEventListener('keyup', this._onKeyUp);
    window.removeEventListener('blur', this._onBlur);
    this.keys.clear();
    this.jumpPressedBuffer = 0;
  }

  update(dt) {
    if (this.jumpPressedBuffer > 0) {
      this.jumpPressedBuffer = Math.max(0, this.jumpPressedBuffer - dt);
    }
  }

  getHorizontalAxis() {
    const left = this.keys.has('KeyA') || this.keys.has('ArrowLeft');
    const right = this.keys.has('KeyD') || this.keys.has('ArrowRight');
    return (right ? 1 : 0) - (left ? 1 : 0);
  }

  isDownHeld() {
    return this.keys.has('KeyS') || this.keys.has('ArrowDown');
  }

  isJumpBuffered() {
    return this.jumpPressedBuffer > 0;
  }

  consumeJump() {
    this.jumpPressedBuffer = 0;
  }
}
