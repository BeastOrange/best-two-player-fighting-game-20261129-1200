// Boot, fixed-step loop, screen state machine, deterministic staging

import { CANVAS_WIDTH, CANVAS_HEIGHT, FIXED_STEP } from './config.js';
import { InputManager } from './input.js';
import { Fighter } from './fighter.js';
import { CombatManager, MatchState } from './combat.js';
import { AudioManager } from './audio.js';
import { Renderer } from './render.js';
import { stageShot } from './shots.js';

// Simple mulberry32 deterministic PRNG for ?seed=N
function mulberry32(a) {
  return function () {
    let t = (a += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

class GameApp {
  constructor() {
    this.canvas = document.getElementById('game-canvas');
    this.renderer = new Renderer(this.canvas);
    this.input = new InputManager(this.canvas);
    this.audio = new AudioManager();

    this.p1 = new Fighter('ember', 1, 380, 1);
    this.p2 = new Fighter('gale', 2, 900, -1);
    this.combat = new CombatManager(this.p1, this.p2, this.audio);

    this.state = 'title'; // 'title', 'play', 'paused', 'round_over', 'match_over'
    this.bestRecord = this._loadRecord();

    this.world = {
      p1: this.p1,
      p2: this.p2,
      combat: this.combat,
      state: this.state,
      bestRecord: this.bestRecord,
    };

    this.lastTime = 0;
    this.accumulator = 0;

    this._bindGlobalEvents();
  }

  _loadRecord() {
    try {
      const data = localStorage.getItem('ember_clash_record');
      if (data) return JSON.parse(data);
    } catch {
      // LocalStorage unavailable
    }
    return { matches: 0, emberWins: 0, galeWins: 0 };
  }

  _saveRecord(winnerKey) {
    try {
      this.bestRecord.matches = (this.bestRecord.matches || 0) + 1;
      if (winnerKey === 'ember') {
        this.bestRecord.emberWins = (this.bestRecord.emberWins || 0) + 1;
      } else if (winnerKey === 'gale') {
        this.bestRecord.galeWins = (this.bestRecord.galeWins || 0) + 1;
      }
      localStorage.setItem('ember_clash_record', JSON.stringify(this.bestRecord));
    } catch {
      // LocalStorage write failed
    }
  }

  _bindGlobalEvents() {
    const initAudioOnce = () => {
      this.audio.init();
      window.removeEventListener('keydown', initAudioOnce);
      window.removeEventListener('mousedown', initAudioOnce);
      window.removeEventListener('touchstart', initAudioOnce);
    };
    window.addEventListener('keydown', initAudioOnce);
    window.addEventListener('mousedown', initAudioOnce);
    window.addEventListener('touchstart', initAudioOnce);

    window.addEventListener('keydown', (e) => {
      if (e.code === 'KeyM') {
        this.audio.toggleMute();
      }
    });
  }

  start() {
    const params = new URLSearchParams(window.location.search);
    const shot = params.get('shot');
    const seed = params.get('seed');

    if (seed !== null) {
      const seedNum = parseInt(seed, 10) || 1;
      Math.random = mulberry32(seedNum);
    }

    if (shot) {
      // Deterministic screenshot staging mode
      stageShot(shot, this.world, this.renderer);
      return;
    }

    // Normal game loop
    this.lastTime = performance.now();
    requestAnimationFrame((t) => this._loop(t));
  }

  _loop(currentTime) {
    const elapsed = Math.min(0.1, (currentTime - this.lastTime) / 1000);
    this.lastTime = currentTime;
    this.accumulator += elapsed;

    while (this.accumulator >= FIXED_STEP) {
      this._update();
      this.accumulator -= FIXED_STEP;
    }

    this.renderer.render(this.world);
    requestAnimationFrame((t) => this._loop(t));
  }

  _update() {
    this.input.update();

    if (this.state === 'title') {
      this.audio.setMusicMode('title');

      // Click or Enter to Start Fight
      const clickedStart = this.input.isMouseClickedIn(
        CANVAS_WIDTH / 2 - 140,
        560,
        280,
        62
      );
      const pressedStart = this.input.justPressed('Enter') || this.input.justPressed('Space');

      if (clickedStart || pressedStart) {
        this.state = 'play';
        this.world.state = 'play';
        this.audio.init();
        this.audio.setMusicMode('fight');
        this.combat.resetMatch();
      }
      return;
    }

    if (this.state === 'paused') {
      if (this.input.justPressed('KeyP') || this.input.justPressed('Escape')) {
        this.state = 'play';
        this.world.state = 'play';
      }
      return;
    }

    if (this.state === 'play') {
      // Pause toggle
      if (this.input.justPressed('KeyP') || this.input.justPressed('Escape')) {
        this.state = 'paused';
        this.world.state = 'paused';
        return;
      }

      this.combat.update(this.input.p1, this.input.p2);

      // Match state transition check
      if (this.combat.matchState === MatchState.MATCH_OVER) {
        this.state = 'match_over';
        this.world.state = 'match_over';
        if (this.combat.matchWinner) {
          this._saveRecord(this.combat.matchWinner.key);
        }
      }
      return;
    }

    if (this.state === 'match_over') {
      // Rematch on R or Click
      const clickedRematch = this.input.mouse.clickedThisStep;
      const pressedRematch = this.input.justPressed('KeyR') || this.input.justPressed('Enter');

      if (clickedRematch || pressedRematch) {
        this.state = 'play';
        this.world.state = 'play';
        this.combat.resetMatch();
      }
    }
  }
}

// Boot application
window.addEventListener('DOMContentLoaded', () => {
  const game = new GameApp();
  window.__game = game;
  game.start();
});
