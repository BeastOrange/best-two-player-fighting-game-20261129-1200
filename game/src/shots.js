// Deterministic staged scenes for screenshots

import { FighterState } from './fighter.js';
import { MatchState } from './combat.js';
import { GROUND_Y } from './config.js';

export function stageShot(name, world, renderer) {
  const p1 = world.p1;
  const p2 = world.p2;
  const combat = world.combat;

  combat.hitSparks = [];
  combat.dustPuffs = [];
  combat.projectiles = [];
  combat.screenShake = { frames: 0, magnitude: 0, x: 0, y: 0 };

  switch (name) {
    case 'start': {
      // Title screen with controls and attract poses
      world.state = 'title';
      p1.resetForRound(220, 1);
      p2.resetForRound(1060, -1);
      p1.state = FighterState.IDLE;
      p2.state = FighterState.IDLE;
      break;
    }

    case 'play': {
      // Mid-fight scene: Ember heavy kick connecting on Gale, hit spark, partial health
      world.state = 'play';
      combat.matchState = MatchState.FIGHT;
      combat.roundTimer = 42;
      combat.banner = { text: '', subtext: '', scale: 1, alpha: 1 };

      p1.resetForRound(510, 1);
      p2.resetForRound(645, -1);

      p1.health = 74;
      p1.displayedHealth = 84;
      p1.meter = 65;
      p1.roundsWon = 1;

      p2.health = 58;
      p2.displayedHealth = 72;
      p2.meter = 42;
      p2.roundsWon = 0;

      // Ember executing heavy kick
      p1.state = FighterState.KICK;
      p1.stateFrame = 11;
      p1.currentAttack = p1.config.moves.kick;

      // Gale in hitstun reeling back
      p2.state = FighterState.HITSTUN;
      p2.stateFrame = 4;
      p2.hitstunFrames = 18;

      // Impact spark at point of kick impact
      const impactX = 615;
      const impactY = GROUND_Y - 95;
      for (let i = 0; i < 28; i++) {
        const angle = (i / 28) * Math.PI * 2 + (i % 2 === 0 ? 0.2 : -0.2);
        const speed = 4 + (i % 5) * 2.2;
        combat.hitSparks.push({
          x: impactX,
          y: impactY,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          length: 12 + (i % 4) * 5,
          life: 20,
          maxLife: 20,
          theme: 'ember',
        });
      }

      // Dust puffs at feet
      combat.addDust(p1.x, p1.y, 'land');
      combat.addDust(p2.x, p2.y, 'land');
      break;
    }

    case 'clash': {
      // Mid-screen special clash: Ember Blast vs Gale Rush colliding
      world.state = 'play';
      combat.matchState = MatchState.FIGHT;
      combat.roundTimer = 53;
      combat.roundNumber = 3; // Final round
      combat.banner = { text: '', subtext: '', scale: 1, alpha: 1 };

      p1.resetForRound(400, 1);
      p2.resetForRound(760, -1);

      p1.health = 86;
      p1.displayedHealth = 86;
      p1.meter = 10;
      p1.roundsWon = 1;

      p2.health = 82;
      p2.displayedHealth = 82;
      p2.meter = 15;
      p2.roundsWon = 1;

      // Ember casting Ember Blast
      p1.state = FighterState.SPECIAL;
      p1.stateFrame = 14;
      p1.currentAttack = p1.config.moves.special;

      // Gale lunging with Gale Rush
      p2.state = FighterState.SPECIAL;
      p2.stateFrame = 12;
      p2.currentAttack = p2.config.moves.special;

      // Ember's projectile traveling right
      combat.projectiles.push({
        owner: p1,
        type: 'ember_blast',
        x: 585,
        y: GROUND_Y - 95,
        vx: 14,
        radius: 30,
        particles: [
          { x: 560, y: GROUND_Y - 95, radius: 14, alpha: 0.9, life: 10, maxLife: 10 },
          { x: 535, y: GROUND_Y - 92, radius: 10, alpha: 0.7, life: 8, maxLife: 10 },
          { x: 510, y: GROUND_Y - 98, radius: 7, alpha: 0.5, life: 6, maxLife: 10 },
        ],
      });

      // Clash sparks bursting at intersection (625, GROUND_Y - 95)
      const clashX = 630;
      const clashY = GROUND_Y - 95;
      for (let i = 0; i < 36; i++) {
        const angle = (i / 36) * Math.PI * 2;
        const speed = 5 + (i % 6) * 2.8;
        combat.hitSparks.push({
          x: clashX,
          y: clashY,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          length: 16 + (i % 4) * 6,
          life: 22,
          maxLife: 22,
          theme: i % 2 === 0 ? 'ember' : 'gale',
        });
      }
      break;
    }

    case 'end': {
      // KO moment: Gale defeated on ground, Ember in victory stance, "K.O." banner
      world.state = 'play';
      combat.matchState = MatchState.KO_SLOWMO;
      combat.roundTimer = 29;
      combat.roundWinner = p1;

      p1.resetForRound(460, 1);
      p2.resetForRound(790, -1);

      p1.health = 52;
      p1.displayedHealth = 52;
      p1.meter = 95;
      p1.roundsWon = 2; // Match winning round!

      p2.health = 0;
      p2.displayedHealth = 0;
      p2.meter = 30;
      p2.roundsWon = 1;

      // Winner pose & defeated pose
      p1.state = FighterState.WIN;
      p1.stateFrame = 40;

      p2.state = FighterState.KO;
      p2.stateFrame = 50;

      combat.banner = {
        text: 'K.O.',
        subtext: 'EMBER VICTORIOUS',
        scale: 2.2,
        alpha: 1,
      };

      // Dramatic remnant spark particles
      for (let i = 0; i < 18; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = 2 + Math.random() * 4;
        combat.hitSparks.push({
          x: 770 + (Math.random() - 0.5) * 40,
          y: GROUND_Y - 30,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          length: 10 + Math.random() * 8,
          life: 18,
          maxLife: 22,
          theme: 'ember',
        });
      }
      break;
    }
  }

  // Paint twice and set window.__shotReady = true
  renderer.render(world);
  renderer.render(world);
  window.__shotReady = true;
}
