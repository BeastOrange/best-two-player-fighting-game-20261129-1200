// Fighter state machine, physics, hitboxes, and animations

import {
  GROUND_Y,
  STAGE_LEFT,
  STAGE_RIGHT,
  GRAVITY,
  JUMP_VELOCITY,
  MAX_HEALTH,
  MAX_METER,
  SPECIAL_COST,
  FIGHTER_CONFIG,
} from './config.js';

export const FighterState = {
  IDLE: 'idle',
  WALK_FWD: 'walk_fwd',
  WALK_BACK: 'walk_back',
  CROUCH: 'crouch',
  JUMP: 'jump',
  BLOCK_HIGH: 'block_high',
  BLOCK_LOW: 'block_low',
  PUNCH: 'punch',
  KICK: 'kick',
  SPECIAL: 'special',
  AIR_ATTACK: 'air_attack',
  HITSTUN: 'hitstun',
  BLOCKSTUN: 'blockstun',
  KO: 'ko',
  WIN: 'win',
};

export class Fighter {
  constructor(key, playerNum, startX, facing) {
    this.key = key; // 'ember' or 'gale'
    this.playerNum = playerNum; // 1 or 2
    this.config = FIGHTER_CONFIG[key];
    this.name = this.config.name;
    this.colors = this.config.colors;

    this.x = startX;
    this.y = GROUND_Y;
    this.vx = 0;
    this.vy = 0;
    this.facing = facing; // 1 = right, -1 = left

    this.health = MAX_HEALTH;
    this.displayedHealth = MAX_HEALTH;
    this.meter = 0;
    this.roundsWon = 0;

    this.state = FighterState.IDLE;
    this.stateFrame = 0;
    this.hitstop = 0;
    this.hitstunFrames = 0;
    this.blockstunFrames = 0;

    this.hasHit = false;
    this.isAirborne = false;
    this.justLanded = false;

    // Pushback velocity
    this.pushbackVel = 0;

    // Track active attack data
    this.currentAttack = null;
    this.spawnedSpecial = false;

    // Visual juice
    this.dustPuffs = [];
  }

  resetForRound(startX, facing) {
    this.x = startX;
    this.y = GROUND_Y;
    this.vx = 0;
    this.vy = 0;
    this.facing = facing;
    this.health = MAX_HEALTH;
    this.displayedHealth = MAX_HEALTH;
    this.state = FighterState.IDLE;
    this.stateFrame = 0;
    this.hitstop = 0;
    this.hitstunFrames = 0;
    this.blockstunFrames = 0;
    this.hasHit = false;
    this.isAirborne = false;
    this.justLanded = false;
    this.pushbackVel = 0;
    this.currentAttack = null;
    this.spawnedSpecial = false;
  }

  isAttacking() {
    return [
      FighterState.PUNCH,
      FighterState.KICK,
      FighterState.SPECIAL,
      FighterState.AIR_ATTACK,
    ].includes(this.state);
  }

  isBlocking() {
    return this.state === FighterState.BLOCK_HIGH || this.state === FighterState.BLOCK_LOW;
  }

  isCrouching() {
    return this.state === FighterState.CROUCH || this.state === FighterState.BLOCK_LOW;
  }

  canAct() {
    return (
      this.hitstop === 0 &&
      this.state !== FighterState.HITSTUN &&
      this.state !== FighterState.BLOCKSTUN &&
      this.state !== FighterState.KO &&
      this.state !== FighterState.WIN &&
      !this.isAttacking()
    );
  }

  update(input, opponent, onSpecialSpawn, onDust) {
    // If in hitstop freeze, decrement and skip physics update
    if (this.hitstop > 0) {
      this.hitstop--;
      return;
    }

    this.stateFrame++;
    this.justLanded = false;

    // Smooth displayed health for UI damage bar
    if (this.displayedHealth > this.health) {
      this.displayedHealth = Math.max(this.health, this.displayedHealth - 0.4);
    }

    // Decay pushback
    if (Math.abs(this.pushbackVel) > 0.1) {
      this.x += this.pushbackVel;
      this.pushbackVel *= 0.82;
    } else {
      this.pushbackVel = 0;
    }

    // Auto-facing flip when grounded and neutral
    if (!this.isAirborne && !this.isAttacking() && this.state !== FighterState.KO && this.state !== FighterState.WIN) {
      if (this.x < opponent.x) {
        this.facing = 1;
      } else if (this.x > opponent.x) {
        this.facing = -1;
      }
    }

    // Handle hitstun / blockstun recovery
    if (this.state === FighterState.HITSTUN) {
      this.hitstunFrames--;
      if (this.hitstunFrames <= 0) {
        this.state = this.isAirborne ? FighterState.JUMP : FighterState.IDLE;
        this.stateFrame = 0;
      }
    } else if (this.state === FighterState.BLOCKSTUN) {
      this.blockstunFrames--;
      if (this.blockstunFrames <= 0) {
        this.state = FighterState.IDLE;
        this.stateFrame = 0;
      }
    }

    // Action handling if controllable
    if (this.canAct()) {
      this._handleInput(input, opponent, onSpecialSpawn);
    }

    // Update active attack animations and timelines
    this._updateAttacks(opponent, onSpecialSpawn);

    // Gravity and vertical movement
    if (this.isAirborne) {
      this.vy += GRAVITY;
      this.y += this.vy;
      this.x += this.vx;

      // Landing check
      if (this.y >= GROUND_Y) {
        this.y = GROUND_Y;
        this.vy = 0;
        this.vx = 0;
        this.isAirborne = false;
        this.justLanded = true;
        if (onDust) {
          onDust(this.x, this.y, 'land');
        }
        if (this.state === FighterState.JUMP || this.state === FighterState.AIR_ATTACK) {
          this.state = FighterState.IDLE;
          this.stateFrame = 0;
          this.currentAttack = null;
          this.hasHit = false;
        }
      }
    }

    // Corner clamp
    const halfW = this.config.width / 2;
    if (this.x - halfW < STAGE_LEFT) {
      this.x = STAGE_LEFT + halfW;
    } else if (this.x + halfW > STAGE_RIGHT) {
      this.x = STAGE_RIGHT - halfW;
    }
  }

  _handleInput(input, opponent, onSpecialSpawn) {
    if (this.isAirborne) {
      // Air attack
      if (input.punch || input.kick) {
        this.state = FighterState.AIR_ATTACK;
        this.stateFrame = 0;
        this.currentAttack = this.config.moves.airAttack;
        this.hasHit = false;
      }
      return;
    }

    // Special move
    if (input.special && this.meter >= SPECIAL_COST) {
      this.meter -= SPECIAL_COST;
      this.state = FighterState.SPECIAL;
      this.stateFrame = 0;
      this.currentAttack = this.config.moves.special;
      this.hasHit = false;
      this.spawnedSpecial = false;
      return;
    }

    // Light punch
    if (input.punch) {
      this.state = FighterState.PUNCH;
      this.stateFrame = 0;
      this.currentAttack = this.config.moves.punch;
      this.hasHit = false;
      return;
    }

    // Heavy kick
    if (input.kick) {
      this.state = FighterState.KICK;
      this.stateFrame = 0;
      this.currentAttack = this.config.moves.kick;
      this.hasHit = false;
      return;
    }

    // Jump
    if (input.up) {
      this.state = FighterState.JUMP;
      this.stateFrame = 0;
      this.vy = JUMP_VELOCITY;
      this.isAirborne = true;
      if (input.right) this.vx = this.config.walkSpeedFwd * 0.85;
      else if (input.left) this.vx = -this.config.walkSpeedFwd * 0.85;
      else this.vx = 0;
      return;
    }

    // Checking blocking intent: holding back (away from opponent)
    const isHoldingBack = (this.facing === 1 && input.left) || (this.facing === -1 && input.right);
    const isHoldingDown = input.down;

    if (isHoldingDown && isHoldingBack) {
      this.state = FighterState.BLOCK_LOW;
      return;
    }

    if (isHoldingDown) {
      this.state = FighterState.CROUCH;
      return;
    }

    if (isHoldingBack) {
      // If opponent is attacking, enter active block stance; otherwise walk backward
      if (opponent.isAttacking()) {
        this.state = FighterState.BLOCK_HIGH;
      } else {
        this.state = FighterState.WALK_BACK;
        this.x += (this.facing === 1 ? -1 : 1) * this.config.walkSpeedBack;
      }
      return;
    }

    // Forward walk
    const isHoldingForward = (this.facing === 1 && input.right) || (this.facing === -1 && input.left);
    if (isHoldingForward) {
      this.state = FighterState.WALK_FWD;
      this.x += (this.facing === 1 ? 1 : -1) * this.config.walkSpeedFwd;
      return;
    }

    this.state = FighterState.IDLE;
  }

  _updateAttacks(opponent, onSpecialSpawn) {
    if (!this.isAttacking()) return;

    const atk = this.currentAttack;
    if (!atk) return;

    if (this.state === FighterState.SPECIAL) {
      // Ember's special: spawn projectile
      if (this.key === 'ember') {
        if (!this.spawnedSpecial && this.stateFrame >= atk.startup) {
          this.spawnedSpecial = true;
          if (onSpecialSpawn) {
            onSpecialSpawn({
              owner: this,
              type: 'ember_blast',
              x: this.x + this.facing * 48,
              y: this.y - 100,
              vx: this.facing * atk.projectileSpeed,
              radius: atk.projectileRadius,
              damage: atk.damage,
              chipDamage: atk.chipDamage,
              hitstun: atk.hitstun,
              blockstun: atk.blockstun,
              pushback: atk.pushback,
              shakeFrames: atk.shakeFrames,
              shakeMagnitude: atk.shakeMagnitude,
            });
          }
        }
      } else if (this.key === 'gale') {
        // Gale's special: Gale Rush lunging cyclone kick
        if (this.stateFrame >= atk.startup && this.stateFrame < atk.startup + atk.active) {
          this.x += this.facing * atk.lungeSpeed;
        }
      }

      if (this.stateFrame >= atk.startup + atk.active + atk.recovery) {
        this.state = FighterState.IDLE;
        this.stateFrame = 0;
        this.currentAttack = null;
        this.hasHit = false;
      }
      return;
    }

    // Punch & Kick timelines
    const totalFrames = atk.startup + atk.active + atk.recovery;
    if (this.stateFrame >= totalFrames) {
      this.state = this.isAirborne ? FighterState.JUMP : FighterState.IDLE;
      this.stateFrame = 0;
      this.currentAttack = null;
      this.hasHit = false;
    }
  }

  getHurtbox() {
    const halfW = this.config.width / 2;
    const height = this.isCrouching() ? this.config.crouchHeight : this.config.height;
    return {
      x: this.x - halfW,
      y: this.y - height,
      w: this.config.width,
      h: height,
    };
  }

  getActiveHitbox() {
    if (!this.isAttacking() || this.hasHit) return null;

    // Special projectile for Ember is managed separately in combat manager
    if (this.state === FighterState.SPECIAL && this.key === 'ember') {
      return null;
    }

    const atk = this.currentAttack;
    if (!atk) return null;

    // Check if within active frames
    const inActiveWindow = this.stateFrame >= atk.startup && this.stateFrame < atk.startup + atk.active;
    if (!inActiveWindow) return null;

    const reach = atk.reach;
    const h = atk.height || 50;
    const offsetY = atk.offsetY || -90;

    let boxX = this.facing === 1 ? this.x : this.x - reach;
    let boxY = this.y + offsetY;

    return {
      x: boxX,
      y: boxY,
      w: reach,
      h: h,
      attack: atk,
      owner: this,
    };
  }

  takeDamage(amount, chip, hitstunFrames, blockstunFrames, pushback, isBlocked) {
    if (this.state === FighterState.KO) return;

    if (isBlocked) {
      this.health = Math.max(0, this.health - chip);
      this.state = this.isCrouching() ? FighterState.BLOCK_LOW : FighterState.BLOCK_HIGH;
      this.stateFrame = 0;
      this.blockstunFrames = blockstunFrames;
      this.pushbackVel = -this.facing * (pushback * 0.7);
      this.meter = Math.min(MAX_METER, this.meter + 4);
    } else {
      this.health = Math.max(0, this.health - amount);
      this.pushbackVel = -this.facing * pushback;
      this.meter = Math.min(MAX_METER, this.meter + 6);

      if (this.health <= 0) {
        this.state = FighterState.KO;
        this.stateFrame = 0;
      } else {
        this.state = FighterState.HITSTUN;
        this.stateFrame = 0;
        this.hitstunFrames = hitstunFrames;
      }
    }
  }
}
