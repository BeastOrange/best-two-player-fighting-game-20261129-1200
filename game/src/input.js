// Keyboard and mouse input manager

export class InputManager {
  constructor(canvas) {
    this.canvas = canvas;
    this.rawKeys = new Set();
    this.prevKeys = new Set();
    this.currentKeys = new Set();

    this.mouse = {
      x: 0,
      y: 0,
      isDown: false,
      justClicked: false,
      clickedThisStep: false,
    };

    this.p1 = this._createPlayerState();
    this.p2 = this._createPlayerState();

    this._bindEvents();
  }

  _createPlayerState() {
    return {
      left: false,
      right: false,
      up: false,
      down: false,
      punch: false,
      kick: false,
      special: false,
      punchHeld: false,
      kickHeld: false,
      specialHeld: false,
    };
  }

  _bindEvents() {
    window.addEventListener('keydown', (e) => {
      // Prevent browser default scrolling for arrow keys, space, etc.
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
        e.preventDefault();
      }
      this.rawKeys.add(e.code);
    });

    window.addEventListener('keyup', (e) => {
      this.rawKeys.delete(e.code);
    });

    // Reset keys if window loses focus
    window.addEventListener('blur', () => {
      this.rawKeys.clear();
      this.prevKeys.clear();
      this.currentKeys.clear();
      this.mouse.isDown = false;
    });

    if (this.canvas) {
      const updateMousePos = (e) => {
        const rect = this.canvas.getBoundingClientRect();
        const scaleX = this.canvas.width / rect.width;
        const scaleY = this.canvas.height / rect.height;
        this.mouse.x = (e.clientX - rect.left) * scaleX;
        this.mouse.y = (e.clientY - rect.top) * scaleY;
      };

      this.canvas.addEventListener('mousemove', (e) => {
        updateMousePos(e);
      });

      this.canvas.addEventListener('mousedown', (e) => {
        updateMousePos(e);
        this.mouse.isDown = true;
        this.mouse.justClicked = true;
      });

      this.canvas.addEventListener('mouseup', (e) => {
        updateMousePos(e);
        this.mouse.isDown = false;
      });

      this.canvas.addEventListener('touchstart', (e) => {
        if (e.touches.length > 0) {
          const touch = e.touches[0];
          const rect = this.canvas.getBoundingClientRect();
          const scaleX = this.canvas.width / rect.width;
          const scaleY = this.canvas.height / rect.height;
          this.mouse.x = (touch.clientX - rect.left) * scaleX;
          this.mouse.y = (touch.clientY - rect.top) * scaleY;
          this.mouse.isDown = true;
          this.mouse.justClicked = true;
        }
      }, { passive: true });

      this.canvas.addEventListener('touchend', () => {
        this.mouse.isDown = false;
      }, { passive: true });
    }
  }

  update() {
    // Save previous snapshot and copy raw keys to current keys
    this.prevKeys = new Set(this.currentKeys);
    this.currentKeys = new Set(this.rawKeys);

    this.mouse.clickedThisStep = this.mouse.justClicked;
    this.mouse.justClicked = false;

    // Update Player 1:
    // A/D move, W jump, S block/crouch, F light punch, G heavy kick, H special
    this.p1.left = this.isDown('KeyA');
    this.p1.right = this.isDown('KeyD');
    this.p1.up = this.justPressed('KeyW');
    this.p1.down = this.isDown('KeyS');
    this.p1.punch = this.justPressed('KeyF');
    this.p1.kick = this.justPressed('KeyG');
    this.p1.special = this.justPressed('KeyH');
    this.p1.punchHeld = this.isDown('KeyF');
    this.p1.kickHeld = this.isDown('KeyG');
    this.p1.specialHeld = this.isDown('KeyH');

    // Update Player 2:
    // Arrow keys move/jump/block, K light punch, L heavy kick, Semicolon special
    this.p2.left = this.isDown('ArrowLeft');
    this.p2.right = this.isDown('ArrowRight');
    this.p2.up = this.justPressed('ArrowUp');
    this.p2.down = this.isDown('ArrowDown');
    this.p2.punch = this.justPressed('KeyK');
    this.p2.kick = this.justPressed('KeyL');
    this.p2.special = this.justPressed('Semicolon');
    this.p2.punchHeld = this.isDown('KeyK');
    this.p2.kickHeld = this.isDown('KeyL');
    this.p2.specialHeld = this.isDown('Semicolon');
  }

  isDown(code) {
    return this.currentKeys.has(code);
  }

  justPressed(code) {
    return this.currentKeys.has(code) && !this.prevKeys.has(code);
  }

  isMouseClickedIn(x, y, w, h) {
    if (!this.mouse.clickedThisStep) return false;
    return this.mouse.x >= x && this.mouse.x <= x + w &&
           this.mouse.y >= y && this.mouse.y <= y + h;
  }
}
