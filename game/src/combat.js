// Combat resolution, collision, hitstop, round & match flow

import {
  ROUND_TIME_SECONDS,
  ROUNDS_TO_WIN,
  STAGE_LEFT,
  STAGE_RIGHT,
  MAX_METER,
} from './config.js';
import { FighterState } from './fighter.js';

export const MatchState = {
  ROUND_START: 'round_start',
  FIGHT: 'fight',
  KO_SLOWMO: 'ko_slowmo',
  ROUND_OVER: 'round_over',
  MATCH_OVER: 'match_over',
};

export class CombatManager {
  constructor(p1, p2, audio) {
    this.p1 = p1;
    this.p2 = p2;
    this.audio = audio;

    this.roundNumber = 1;
    this.roundTimer = ROUND_TIME_SECONDS;
    this.timerFrames = 0;

    this.matchState = MatchState.ROUND_START;
    this.flowTimer = 0;
    this.roundWinner = null;
    this.matchWinner = null;

    this.projectiles = [];
    this.hitSparks = [];
    this.dustPuffs = [];
    this.screenShake = { frames: 0, magnitude: 0, x: 0, y: 0 };

    this.banner = {
      text: 'ROUND 1',
      subtext: '',
      scale: 1,
      alpha: 1,
    };
  }

  resetMatch() {
    this.p1.roundsWon = 0;
    this.p2.roundsWon = 0;
    this.p1.meter = 0;
    this.p2.meter = 0;
    this.roundNumber = 1;
    this.matchWinner = null;
    this.startRound(1);
  }

  startRound(num) {
    this.roundNumber = num;
    this.roundTimer = ROUND_TIME_SECONDS;
    this.timerFrames = 0;
    this.matchState = MatchState.ROUND_START;
    this.flowTimer = 90; // 1.5 seconds intro
    this.roundWinner = null;
    this.projectiles = [];
    this.hitSparks = [];

    this.p1.resetForRound(380, 1);
    this.p2.resetForRound(900, -1);

    this.banner = {
      text: `ROUND ${this.roundNumber}`,
      subtext: '',
      scale: 1.5,
      alpha: 1,
    };

    if (this.audio) {
      this.audio.playRoundBell();
    }
  }

  spawnSpecial(spec) {
    this.projectiles.push({
      ...spec,
      life: 180,
      particles: [],
    });
    if (this.audio) {
      this.audio.playSpecialWhoosh();
    }
  }

  addDust(x, y, type = 'land') {
    for (let i = 0; i < (type === 'land' ? 6 : 4); i++) {
      this.dustPuffs.push({
        x: x + (Math.random() - 0.5) * 30,
        y: y - Math.random() * 8,
        vx: (Math.random() - 0.5) * 3.5,
        vy: -Math.random() * 2.2,
        radius: 6 + Math.random() * 8,
        life: 20 + Math.random() * 10,
        maxLife: 30,
        alpha: 0.6,
      });
    }
  }

  triggerScreenShake(magnitude, frames) {
    this.screenShake.magnitude = Math.max(this.screenShake.magnitude, magnitude);
    this.screenShake.frames = Math.max(this.screenShake.frames, frames);
  }

  updateScreenShake() {
    if (this.screenShake.frames > 0) {
      this.screenShake.frames--;
      const mag = this.screenShake.magnitude * (this.screenShake.frames / 12);
      this.screenShake.x = (Math.random() - 0.5) * 2 * mag;
      this.screenShake.y = (Math.random() - 0.5) * 2 * mag;
    } else {
      this.screenShake.x = 0;
      this.screenShake.y = 0;
      this.screenShake.magnitude = 0;
    }
  }

  update(p1Input, p2Input) {
    this.updateScreenShake();
    this._updateVisualEffects();

    // Match flow state machine
    switch (this.matchState) {
      case MatchState.ROUND_START:
        this._updateRoundStart();
        break;

      case MatchState.FIGHT:
        this._updateFight(p1Input, p2Input);
        break;

      case MatchState.KO_SLOWMO:
        this._updateKoSlowmo(p1Input, p2Input);
        break;

      case MatchState.ROUND_OVER:
        this._updateRoundOver();
        break;

      case MatchState.MATCH_OVER:
        this._updateMatchOver();
        break;
    }
  }

  _updateRoundStart() {
    this.flowTimer--;
    if (this.flowTimer > 35) {
      this.banner.text = this.roundNumber === 3 ? 'FINAL ROUND' : `ROUND ${this.roundNumber}`;
      this.banner.subtext = '';
      this.banner.scale = Math.max(1, 1 + (this.flowTimer - 35) / 55);
    } else if (this.flowTimer > 0) {
      this.banner.text = 'FIGHT!';
      this.banner.subtext = '';
      this.banner.scale = 1 + this.flowTimer / 35;
    } else {
      this.matchState = MatchState.FIGHT;
      this.banner.text = '';
    }
  }

  _updateFight(p1Input, p2Input) {
    // Round timer countdown
    this.timerFrames++;
    if (this.timerFrames >= 60) {
      this.timerFrames = 0;
      if (this.roundTimer > 0) {
        this.roundTimer--;
      }
      if (this.roundTimer === 0) {
        this._handleTimeOut();
        return;
      }
    }

    // Fighter updates
    this.p1.update(
      p1Input,
      this.p2,
      (spec) => this.spawnSpecial(spec),
      (x, y, t) => this.addDust(x, y, t)
    );
    this.p2.update(
      p2Input,
      this.p1,
      (spec) => this.spawnSpecial(spec),
      (x, y, t) => this.addDust(x, y, t)
    );

    // Opponent collision: push apart so neither clips through the other
    this._resolveBodyPush(this.p1, this.p2);

    // Projectile update
    this._updateProjectiles();

    // Hit resolution
    this._resolveMeleeHits(this.p1, this.p2);
    this._resolveMeleeHits(this.p2, this.p1);
    this._resolveProjectileHits();

    // Check for KO
    if (this.p1.health <= 0 || this.p2.health <= 0) {
      this._handleKO();
    }
  }

  _updateKoSlowmo(p1Input, p2Input) {
    this.flowTimer--;

    // Run physics slower during slow-mo
    if (this.flowTimer % 3 === 0) {
      this.p1.update(p1Input, this.p2, null, (x, y, t) => this.addDust(x, y, t));
      this.p2.update(p2Input, this.p1, null, (x, y, t) => this.addDust(x, y, t));
    }

    if (this.flowTimer <= 0) {
      this._finalizeRound();
    }
  }

  _updateRoundOver() {
    this.flowTimer--;
    if (this.flowTimer <= 0) {
      if (this.p1.roundsWon >= ROUNDS_TO_WIN || this.p2.roundsWon >= ROUNDS_TO_WIN) {
        this.matchState = MatchState.MATCH_OVER;
        this.matchWinner = this.p1.roundsWon >= ROUNDS_TO_WIN ? this.p1 : this.p2;
        this.banner.text = `${this.matchWinner.name.toUpperCase()} WINS!`;
        this.banner.subtext = 'PRESS R OR CLICK REMATCH';
      } else {
        this.startRound(this.roundNumber + 1);
      }
    }
  }

  _updateMatchOver() {
    // Winner poses continue
    this.banner.text = `${this.matchWinner.name.toUpperCase()} VICTORIOUS!`;
    this.banner.subtext = 'PRESS R OR CLICK REMATCH';
  }

  _handleKO() {
    this.matchState = MatchState.KO_SLOWMO;
    this.flowTimer = 90; // 1.5 seconds of dramatic KO
    this.triggerScreenShake(14, 16);

    if (this.p1.health <= 0 && this.p2.health <= 0) {
      this.roundWinner = null; // Double KO / Draw
    } else if (this.p1.health <= 0) {
      this.roundWinner = this.p2;
    } else {
      this.roundWinner = this.p1;
    }

    this.banner = {
      text: 'K.O.',
      subtext: '',
      scale: 2.2,
      alpha: 1,
    };

    if (this.audio) {
      this.audio.playKoBell();
    }
  }

  _handleTimeOut() {
    this.matchState = MatchState.ROUND_OVER;
    this.flowTimer = 110;

    if (this.p1.health > this.p2.health) {
      this.roundWinner = this.p1;
      this.p1.roundsWon++;
      this.banner = { text: 'TIME UP', subtext: `${this.p1.name.toUpperCase()} WINS ROUND`, scale: 1.5, alpha: 1 };
    } else if (this.p2.health > this.p1.health) {
      this.roundWinner = this.p2;
      this.p2.roundsWon++;
      this.banner = { text: 'TIME UP', subtext: `${this.p2.name.toUpperCase()} WINS ROUND`, scale: 1.5, alpha: 1 };
    } else {
      this.roundWinner = null;
      this.banner = { text: 'TIME UP', subtext: 'DRAW ROUND', scale: 1.5, alpha: 1 };
    }

    if (this.audio) {
      this.audio.playRoundBell();
    }
  }

  _finalizeRound() {
    this.matchState = MatchState.ROUND_OVER;
    this.flowTimer = 100;

    if (this.roundWinner) {
      this.roundWinner.roundsWon++;
      this.roundWinner.state = FighterState.WIN;
      this.banner = {
        text: `${this.roundWinner.name.toUpperCase()} WINS ROUND`,
        subtext: '',
        scale: 1.3,
        alpha: 1,
      };
    } else {
      this.banner = {
        text: 'DOUBLE K.O.',
        subtext: 'DRAW',
        scale: 1.3,
        alpha: 1,
      };
    }
  }

  _resolveBodyPush(f1, f2) {
    if (f1.isAirborne && f2.isAirborne) return;

    const b1 = f1.getHurtbox();
    const b2 = f2.getHurtbox();

    const overlapX = Math.min(b1.x + b1.w, b2.x + b2.w) - Math.max(b1.x, b2.x);
    const overlapY = Math.min(b1.y + b1.h, b2.y + b2.h) - Math.max(b1.y, b2.y);

    if (overlapX > 0 && overlapY > 0) {
      const pushAmount = overlapX / 2 + 1;
      if (f1.x < f2.x) {
        f1.x -= pushAmount;
        f2.x += pushAmount;
      } else {
        f1.x += pushAmount;
        f2.x -= pushAmount;
      }

      // Re-clamp
      const halfW1 = f1.config.width / 2;
      const halfW2 = f2.config.width / 2;
      f1.x = Math.max(STAGE_LEFT + halfW1, Math.min(STAGE_RIGHT - halfW1, f1.x));
      f2.x = Math.max(STAGE_LEFT + halfW2, Math.min(STAGE_RIGHT - halfW2, f2.x));
    }
  }

  _resolveMeleeHits(attacker, defender) {
    const hitbox = attacker.getActiveHitbox();
    if (!hitbox) return;

    const hurtbox = defender.getHurtbox();

    if (this._boxOverlap(hitbox, hurtbox)) {
      attacker.hasHit = true;
      const atk = hitbox.attack;

      const isBlocked = defender.isBlocking();
      const sparkX = (Math.max(hitbox.x, hurtbox.x) + Math.min(hitbox.x + hitbox.w, hurtbox.x + hurtbox.w)) / 2;
      const sparkY = (Math.max(hitbox.y, hurtbox.y) + Math.min(hitbox.y + hitbox.h, hurtbox.y + hurtbox.h)) / 2;

      // Apply damage & stun
      defender.takeDamage(
        atk.damage,
        atk.chipDamage,
        atk.hitstun,
        atk.blockstun,
        atk.pushback,
        isBlocked
      );

      // Hitstop frames
      const hitstopFrames = isBlocked ? 3 : (atk.damage > 10 ? 7 : 4);
      attacker.hitstop = hitstopFrames;
      defender.hitstop = hitstopFrames;

      // Meter gain for attacker
      attacker.meter = Math.min(MAX_METER, attacker.meter + (isBlocked ? atk.meterGainBlock : atk.meterGainHit));

      // Visual effects & audio
      if (isBlocked) {
        this._spawnHitSpark(sparkX, sparkY, 'block');
        if (this.audio) this.audio.playBlockClink();
      } else {
        this._spawnHitSpark(sparkX, sparkY, attacker.key);
        if (atk.shakeFrames) {
          this.triggerScreenShake(atk.shakeMagnitude, atk.shakeFrames);
        }
        if (this.audio) {
          if (atk.damage > 10) this.audio.playKick();
          else this.audio.playPunch();
        }
      }
    }
  }

  _updateProjectiles() {
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      p.x += p.vx;
      p.life--;

      // Add particle trail
      p.particles.push({
        x: p.x + (Math.random() - 0.5) * 16,
        y: p.y + (Math.random() - 0.5) * 16,
        radius: p.radius * (0.3 + Math.random() * 0.4),
        alpha: 0.8,
        life: 14,
        maxLife: 14,
      });

      // Update projectile particles
      for (let j = p.particles.length - 1; j >= 0; j--) {
        const pt = p.particles[j];
        pt.life--;
        pt.alpha = pt.life / pt.maxLife;
        if (pt.life <= 0) p.particles.splice(j, 1);
      }

      // Check bounds
      if (p.x < STAGE_LEFT - 40 || p.x > STAGE_RIGHT + 40 || p.life <= 0) {
        this.projectiles.splice(i, 1);
      }
    }
  }

  _resolveProjectileHits() {
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      const target = p.owner === this.p1 ? this.p2 : this.p1;
      const hurtbox = target.getHurtbox();

      const pBox = {
        x: p.x - p.radius,
        y: p.y - p.radius,
        w: p.radius * 2,
        h: p.radius * 2,
      };

      if (this._boxOverlap(pBox, hurtbox)) {
        const isBlocked = target.isBlocking();
        target.takeDamage(
          p.damage,
          p.chipDamage,
          p.hitstun,
          p.blockstun,
          p.pushback,
          isBlocked
        );

        target.hitstop = 8;
        if (p.shakeFrames) {
          this.triggerScreenShake(p.shakeMagnitude, p.shakeFrames);
        }

        if (isBlocked) {
          this._spawnHitSpark(p.x, p.y, 'block');
          if (this.audio) this.audio.playBlockClink();
        } else {
          this._spawnHitSpark(p.x, p.y, 'ember');
          if (this.audio) this.audio.playKick();
        }

        this.projectiles.splice(i, 1);
      }
    }
  }

  _boxOverlap(a, b) {
    return (
      a.x < b.x + b.w &&
      a.x + a.w > b.x &&
      a.y < b.y + b.h &&
      a.y + a.h > b.y
    );
  }

  _spawnHitSpark(x, y, theme) {
    const count = theme === 'block' ? 8 : 16;
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 3 + Math.random() * 8;
      this.hitSparks.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        length: 8 + Math.random() * 12,
        life: 14 + Math.random() * 8,
        maxLife: 22,
        theme,
      });
    }
  }

  _updateVisualEffects() {
    // Hit sparks
    for (let i = this.hitSparks.length - 1; i >= 0; i--) {
      const s = this.hitSparks[i];
      s.x += s.vx;
      s.y += s.vy;
      s.life--;
      if (s.life <= 0) {
        this.hitSparks.splice(i, 1);
      }
    }

    // Dust puffs
    for (let i = this.dustPuffs.length - 1; i >= 0; i--) {
      const d = this.dustPuffs[i];
      d.x += d.vx;
      d.y += d.vy;
      d.life--;
      d.alpha = (d.life / d.maxLife) * 0.6;
      if (d.life <= 0) {
        this.dustPuffs.splice(i, 1);
      }
    }
  }
}
