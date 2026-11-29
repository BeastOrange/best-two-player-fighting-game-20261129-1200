// Canvas renderer: Sunset Ember Arena stage, vector fighters, HUD, VFX, banners

import {
  CANVAS_WIDTH,
  CANVAS_HEIGHT,
  GROUND_Y,
  STAGE_LEFT,
  STAGE_RIGHT,
  MAX_HEALTH,
  MAX_METER,
  SPECIAL_COST,
  PALETTE,
} from './config.js';
import { FighterState } from './fighter.js';

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.animTime = 0;

    // Ambient floating stage particles
    this.ambientParticles = [];
    for (let i = 0; i < 45; i++) {
      this.ambientParticles.push({
        x: Math.random() * CANVAS_WIDTH,
        y: Math.random() * CANVAS_HEIGHT,
        vx: (Math.random() - 0.2) * 1.2,
        vy: -0.4 - Math.random() * 0.8,
        radius: 1 + Math.random() * 2.5,
        alpha: 0.2 + Math.random() * 0.6,
        type: Math.random() > 0.4 ? 'ember' : 'wind',
      });
    }
  }

  render(world) {
    const ctx = this.ctx;
    this.animTime += 0.025;

    ctx.save();

    // Apply screen shake offset
    const shake = world.combat ? world.combat.screenShake : { x: 0, y: 0 };
    ctx.translate(shake.x, shake.y);

    // 1. Draw Sunset Ember Arena stage
    this._drawStage(ctx);

    // 2. Draw fighters and combat elements if in match
    if (world.state === 'play' || world.state === 'round_over' || world.state === 'match_over' || world.state === 'paused') {
      this._drawFighter(ctx, world.p1);
      this._drawFighter(ctx, world.p2);
      this._drawProjectiles(ctx, world.combat.projectiles);
      this._drawVisualEffects(ctx, world.combat);
      this._drawHUD(ctx, world);
      this._drawBanners(ctx, world.combat);

      if (world.state === 'paused') {
        this._drawPauseOverlay(ctx);
      }
    } else if (world.state === 'title') {
      this._drawTitleScreen(ctx, world);
    }

    ctx.restore();
  }

  _drawStage(ctx) {
    // Sunset gradient sky
    const skyGrad = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
    skyGrad.addColorStop(0, PALETTE.stageSkyTop);
    skyGrad.addColorStop(0.35, PALETTE.stageSkyMid);
    skyGrad.addColorStop(0.7, PALETTE.stageSkySun);
    skyGrad.addColorStop(1, PALETTE.stageSkyHorizon);
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    // Massive radiant setting sun
    const sunX = CANVAS_WIDTH * 0.5;
    const sunY = GROUND_Y - 40;
    const sunGrad = ctx.createRadialGradient(sunX, sunY, 20, sunX, sunY, 320);
    sunGrad.addColorStop(0, 'rgba(255, 230, 110, 0.95)');
    sunGrad.addColorStop(0.3, 'rgba(255, 120, 20, 0.7)');
    sunGrad.addColorStop(0.7, 'rgba(247, 37, 133, 0.35)');
    sunGrad.addColorStop(1, 'rgba(27, 13, 43, 0)');
    ctx.fillStyle = sunGrad;
    ctx.beginPath();
    ctx.arc(sunX, sunY, 320, 0, Math.PI * 2);
    ctx.fill();

    // Distant mountain silhouettes
    ctx.fillStyle = PALETTE.stageMountain;
    ctx.beginPath();
    ctx.moveTo(0, GROUND_Y);
    ctx.lineTo(0, 360);
    ctx.lineTo(180, 280);
    ctx.lineTo(360, 340);
    ctx.lineTo(520, 240);
    ctx.lineTo(680, 310);
    ctx.lineTo(880, 220);
    ctx.lineTo(1080, 300);
    ctx.lineTo(CANVAS_WIDTH, 260);
    ctx.lineTo(CANVAS_WIDTH, GROUND_Y);
    ctx.closePath();
    ctx.fill();

    // Lava veins on distant mountains
    ctx.strokeStyle = 'rgba(255, 100, 20, 0.55)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(520, 240);
    ctx.lineTo(535, 300);
    ctx.lineTo(515, 360);
    ctx.moveTo(880, 220);
    ctx.lineTo(895, 280);
    ctx.lineTo(875, 350);
    ctx.stroke();

    // Ruined Ancient Arena Stone Pillars
    this._drawPillar(ctx, 110, GROUND_Y - 260, 65, 260);
    this._drawPillar(ctx, 1170, GROUND_Y - 260, 65, 260);
    this._drawPillar(ctx, 230, GROUND_Y - 180, 50, 180);
    this._drawPillar(ctx, 1050, GROUND_Y - 180, 50, 180);

    // Stone Arena Braziers with procedural flame
    this._drawBrazier(ctx, 142, GROUND_Y - 260);
    this._drawBrazier(ctx, 1138, GROUND_Y - 260);

    // Main stone platform floor
    const floorGrad = ctx.createLinearGradient(0, GROUND_Y, 0, CANVAS_HEIGHT);
    floorGrad.addColorStop(0, PALETTE.stageFloorEdge);
    floorGrad.addColorStop(0.15, PALETTE.stageFloorStone);
    floorGrad.addColorStop(1, '#0e0714');
    ctx.fillStyle = floorGrad;
    ctx.fillRect(0, GROUND_Y, CANVAS_WIDTH, CANVAS_HEIGHT - GROUND_Y);

    // Glowing stage rim
    ctx.strokeStyle = '#ff7b00';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(STAGE_LEFT - 20, GROUND_Y);
    ctx.lineTo(STAGE_RIGHT + 20, GROUND_Y);
    ctx.stroke();

    // Carved stone tiles & glowing runes
    ctx.strokeStyle = 'rgba(74, 40, 95, 0.45)';
    ctx.lineWidth = 2;
    for (let x = 80; x < CANVAS_WIDTH; x += 140) {
      ctx.beginPath();
      ctx.moveTo(x, GROUND_Y);
      ctx.lineTo(x - 35, CANVAS_HEIGHT);
      ctx.stroke();
    }
    for (let y = GROUND_Y + 30; y < CANVAS_HEIGHT; y += 38) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(CANVAS_WIDTH, y);
      ctx.stroke();
    }

    // Glowing arena center seal
    const sealX = CANVAS_WIDTH / 2;
    ctx.strokeStyle = 'rgba(230, 57, 70, 0.35)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.ellipse(sealX, GROUND_Y + 45, 160, 32, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Ambient floating embers & wind streaks
    this._drawAmbientParticles(ctx);
  }

  _drawPillar(ctx, x, y, w, h) {
    ctx.fillStyle = PALETTE.stagePillar;
    ctx.fillRect(x - w / 2, y, w, h);

    // Capital & Base
    ctx.fillStyle = '#2d1c3e';
    ctx.fillRect(x - w / 2 - 8, y, w + 16, 16);
    ctx.fillRect(x - w / 2 - 10, y + h - 20, w + 20, 20);

    // Vertical flutes
    ctx.strokeStyle = '#12091c';
    ctx.lineWidth = 3;
    for (let ox = -w / 2 + 12; ox < w / 2; ox += 14) {
      ctx.beginPath();
      ctx.moveTo(x + ox, y + 20);
      ctx.lineTo(x + ox, y + h - 22);
      ctx.stroke();
    }
  }

  _drawBrazier(ctx, x, y) {
    // Metallic bowl
    ctx.fillStyle = '#4a3b5c';
    ctx.beginPath();
    ctx.moveTo(x - 24, y);
    ctx.lineTo(x + 24, y);
    ctx.lineTo(x + 14, y + 20);
    ctx.lineTo(x - 14, y + 20);
    ctx.closePath();
    ctx.fill();

    // Fire glow
    const glow = ctx.createRadialGradient(x, y - 10, 5, x, y - 10, 55);
    glow.addColorStop(0, 'rgba(255, 180, 20, 0.8)');
    glow.addColorStop(0.5, 'rgba(255, 60, 0, 0.35)');
    glow.addColorStop(1, 'rgba(255, 60, 0, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(x, y - 10, 55, 0, Math.PI * 2);
    ctx.fill();

    // Procedural flickering flame tongues
    const flicker1 = Math.sin(this.animTime * 12 + x) * 6;
    const flicker2 = Math.cos(this.animTime * 15 + x) * 5;

    ctx.fillStyle = '#ff7b00';
    ctx.beginPath();
    ctx.moveTo(x - 18, y);
    ctx.quadraticCurveTo(x - 12 + flicker1, y - 30, x, y - 48 + flicker2);
    ctx.quadraticCurveTo(x + 12 + flicker2, y - 30, x + 18, y);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#ffea00';
    ctx.beginPath();
    ctx.moveTo(x - 10, y);
    ctx.quadraticCurveTo(x - 6 + flicker2, y - 22, x, y - 34 + flicker1);
    ctx.quadraticCurveTo(x + 6 + flicker1, y - 22, x + 10, y);
    ctx.closePath();
    ctx.fill();
  }

  _drawAmbientParticles(ctx) {
    for (const p of this.ambientParticles) {
      p.x += p.vx;
      p.y += p.vy;
      if (p.y < 0) p.y = CANVAS_HEIGHT;
      if (p.x < 0) p.x = CANVAS_WIDTH;
      if (p.x > CANVAS_WIDTH) p.x = 0;

      if (p.type === 'ember') {
        ctx.fillStyle = `rgba(255, 120, 20, ${p.alpha})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.strokeStyle = `rgba(6, 214, 160, ${p.alpha * 0.4})`;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(p.x + 14, p.y - 4);
        ctx.stroke();
      }
    }
  }

  _drawFighter(ctx, fighter) {
    ctx.save();
    ctx.translate(fighter.x, fighter.y);
    ctx.scale(fighter.facing, 1);

    const isEmber = fighter.key === 'ember';
    const primary = fighter.colors.primary;
    const secondary = fighter.colors.secondary;
    const highlight = fighter.colors.highlight;
    const dark = fighter.colors.dark;

    // Hitstun flash / KO fade
    if (fighter.state === FighterState.HITSTUN && fighter.stateFrame % 4 < 2) {
      ctx.filter = 'brightness(1.8) drop-shadow(0 0 8px white)';
    }

    // Ground shadow
    const shadowW = fighter.isAirborne ? 42 : 68;
    const shadowDist = fighter.y - GROUND_Y;
    ctx.fillStyle = 'rgba(10, 4, 18, 0.55)';
    ctx.beginPath();
    ctx.ellipse(0, -shadowDist, shadowW, 14, 0, 0, Math.PI * 2);
    ctx.fill();

    // Fighter poses based on state
    if (fighter.state === FighterState.KO) {
      this._drawPoseKO(ctx, isEmber, primary, secondary, highlight, dark, fighter.stateFrame);
    } else if (fighter.state === FighterState.WIN) {
      this._drawPoseWin(ctx, isEmber, primary, secondary, highlight, dark);
    } else if (fighter.isCrouching()) {
      this._drawPoseCrouch(ctx, isEmber, primary, secondary, highlight, dark, fighter.isBlocking());
    } else if (fighter.isAirborne) {
      this._drawPoseJump(ctx, isEmber, primary, secondary, highlight, dark, fighter.state === FighterState.AIR_ATTACK);
    } else if (fighter.state === FighterState.PUNCH) {
      this._drawPosePunch(ctx, isEmber, primary, secondary, highlight, dark, fighter.stateFrame);
    } else if (fighter.state === FighterState.KICK) {
      this._drawPoseKick(ctx, isEmber, primary, secondary, highlight, dark, fighter.stateFrame);
    } else if (fighter.state === FighterState.SPECIAL) {
      this._drawPoseSpecial(ctx, isEmber, primary, secondary, highlight, dark, fighter.stateFrame);
    } else if (fighter.state === FighterState.HITSTUN) {
      this._drawPoseHitstun(ctx, isEmber, primary, secondary, highlight, dark);
    } else if (fighter.state === FighterState.BLOCK_HIGH) {
      this._drawPoseBlock(ctx, isEmber, primary, secondary, highlight, dark);
    } else if (fighter.state === FighterState.WALK_FWD || fighter.state === FighterState.WALK_BACK) {
      this._drawPoseWalk(ctx, isEmber, primary, secondary, highlight, dark, fighter.stateFrame);
    } else {
      // Idle breathing stance
      this._drawPoseIdle(ctx, isEmber, primary, secondary, highlight, dark);
    }

    ctx.restore();
  }

  // --- Fighter Stances & Vectors ---

  _drawPoseIdle(ctx, isEmber, primary, secondary, highlight, dark) {
    const bob = Math.sin(this.animTime * 6) * 3;

    // Legs
    ctx.fillStyle = dark;
    // Back leg
    ctx.fillRect(-22, -68 + bob * 0.5, 16, 68);
    // Front leg
    ctx.fillRect(6, -72 + bob * 0.5, 17, 72);

    // Boots / Greaves
    ctx.fillStyle = isEmber ? primary : highlight;
    ctx.fillRect(-24, -22, 20, 22);
    ctx.fillRect(4, -22, 21, 22);

    // Torso / Gi
    ctx.fillStyle = primary;
    ctx.beginPath();
    ctx.moveTo(-20, -135 + bob);
    ctx.lineTo(22, -135 + bob);
    ctx.lineTo(16, -68 + bob);
    ctx.lineTo(-14, -68 + bob);
    ctx.closePath();
    ctx.fill();

    // Belt / Sash
    ctx.fillStyle = secondary;
    ctx.fillRect(-15, -74 + bob, 32, 10);
    // Flowing sash / coat tails
    ctx.beginPath();
    ctx.moveTo(-10, -68 + bob);
    ctx.lineTo(-26 + Math.sin(this.animTime * 8) * 8, -32 + bob);
    ctx.lineTo(-16, -30 + bob);
    ctx.closePath();
    ctx.fill();

    // Arms in guard stance
    ctx.fillStyle = dark;
    // Back arm
    ctx.fillRect(-26, -125 + bob, 14, 46);
    // Front arm (raised fists)
    ctx.fillStyle = primary;
    ctx.beginPath();
    ctx.moveTo(12, -125 + bob);
    ctx.lineTo(34, -118 + bob);
    ctx.lineTo(32, -100 + bob);
    ctx.lineTo(10, -108 + bob);
    ctx.closePath();
    ctx.fill();

    // Bracers / Gloves
    ctx.fillStyle = highlight;
    ctx.fillRect(28, -124 + bob, 14, 16);

    // Head / Mask
    ctx.fillStyle = dark;
    ctx.beginPath();
    ctx.arc(4, -148 + bob, 16, 0, Math.PI * 2);
    ctx.fill();

    // Glowing Eyes
    ctx.fillStyle = highlight;
    ctx.fillRect(10, -150 + bob, 6, 4);

    // Scarf / Wind hair
    this._drawScarfOrHair(ctx, isEmber, secondary, highlight, bob);
  }

  _drawPoseWalk(ctx, isEmber, primary, secondary, highlight, dark, frame) {
    const stride = Math.sin(frame * 0.25) * 22;
    const bob = Math.abs(Math.sin(frame * 0.25)) * 4;

    // Legs striding
    ctx.fillStyle = dark;
    ctx.fillRect(-18 - stride * 0.7, -68 + bob, 16, 68);
    ctx.fillRect(8 + stride * 0.7, -72 + bob, 17, 72);

    // Boots
    ctx.fillStyle = isEmber ? primary : highlight;
    ctx.fillRect(-20 - stride * 0.7, -22, 20, 22);
    ctx.fillRect(6 + stride * 0.7, -22, 21, 22);

    // Torso
    ctx.fillStyle = primary;
    ctx.fillRect(-18, -135 + bob, 38, 67);

    // Belt
    ctx.fillStyle = secondary;
    ctx.fillRect(-15, -74 + bob, 32, 10);

    // Arms swinging
    ctx.fillStyle = primary;
    ctx.fillRect(10 - stride * 0.5, -125 + bob, 14, 42);

    // Gloves
    ctx.fillStyle = highlight;
    ctx.fillRect(8 - stride * 0.5, -92 + bob, 16, 14);

    // Head
    ctx.fillStyle = dark;
    ctx.beginPath();
    ctx.arc(6, -148 + bob, 16, 0, Math.PI * 2);
    ctx.fill();

    // Glowing Eyes
    ctx.fillStyle = highlight;
    ctx.fillRect(12, -150 + bob, 6, 4);

    this._drawScarfOrHair(ctx, isEmber, secondary, highlight, bob);
  }

  _drawPosePunch(ctx, isEmber, primary, secondary, highlight, dark, frame) {
    // Punch thrust pose with arm extended forward
    const extend = frame < 6 ? 48 : 28;

    // Legs in lunging stance
    ctx.fillStyle = dark;
    ctx.fillRect(-28, -62, 18, 62);
    ctx.fillRect(12, -68, 18, 68);

    // Boots
    ctx.fillStyle = isEmber ? primary : highlight;
    ctx.fillRect(-30, -22, 22, 22);
    ctx.fillRect(10, -22, 22, 22);

    // Torso leaning forward
    ctx.fillStyle = primary;
    ctx.beginPath();
    ctx.moveTo(-16, -130);
    ctx.lineTo(26, -130);
    ctx.lineTo(18, -64);
    ctx.lineTo(-18, -64);
    ctx.closePath();
    ctx.fill();

    // Extended Punch Arm & Fist
    ctx.fillStyle = primary;
    ctx.fillRect(12, -120, extend, 16);

    // Fist
    ctx.fillStyle = highlight;
    ctx.fillRect(12 + extend, -123, 20, 20);

    // Elemental punch flame / wind streak
    ctx.fillStyle = isEmber ? 'rgba(255, 120, 20, 0.75)' : 'rgba(6, 214, 160, 0.75)';
    ctx.beginPath();
    ctx.arc(28 + extend, -113, 18, 0, Math.PI * 2);
    ctx.fill();

    // Head
    ctx.fillStyle = dark;
    ctx.beginPath();
    ctx.arc(10, -144, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = highlight;
    ctx.fillRect(16, -146, 6, 4);

    this._drawScarfOrHair(ctx, isEmber, secondary, highlight, 0);
  }

  _drawPoseKick(ctx, isEmber, primary, secondary, highlight, dark, frame) {
    // Heavy kick with dynamic extended leg
    const kickOut = frame >= 8 && frame < 15;

    // Standing leg
    ctx.fillStyle = dark;
    ctx.fillRect(-15, -68, 18, 68);
    ctx.fillStyle = isEmber ? primary : highlight;
    ctx.fillRect(-17, -22, 22, 22);

    // Torso leaning back
    ctx.fillStyle = primary;
    ctx.beginPath();
    ctx.moveTo(-28, -130);
    ctx.lineTo(8, -130);
    ctx.lineTo(4, -68);
    ctx.lineTo(-24, -68);
    ctx.closePath();
    ctx.fill();

    // Kicking leg: extended high roundhouse
    const kickLen = kickOut ? (isEmber ? 88 : 108) : 50;
    const kickY = kickOut ? -95 : -60;

    ctx.fillStyle = primary;
    ctx.save();
    ctx.translate(0, -68);
    ctx.rotate(-0.35);
    ctx.fillRect(0, -10, kickLen, 20);

    // Kicking boot
    ctx.fillStyle = highlight;
    ctx.fillRect(kickLen - 6, -14, 26, 26);
    ctx.restore();

    // Elemental sweep arc
    if (kickOut) {
      ctx.strokeStyle = isEmber ? 'rgba(255, 84, 0, 0.8)' : 'rgba(34, 211, 238, 0.85)';
      ctx.lineWidth = 14;
      ctx.beginPath();
      ctx.arc(0, -68, kickLen + 15, -0.8, 0.2);
      ctx.stroke();
    }

    // Head
    ctx.fillStyle = dark;
    ctx.beginPath();
    ctx.arc(-14, -145, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = highlight;
    ctx.fillRect(-8, -147, 6, 4);

    this._drawScarfOrHair(ctx, isEmber, secondary, highlight, 0);
  }

  _drawPoseSpecial(ctx, isEmber, primary, secondary, highlight, dark, frame) {
    if (isEmber) {
      // Ember Blast: dual palms thrust forward with erupting fire
      ctx.fillStyle = dark;
      ctx.fillRect(-28, -60, 20, 60);
      ctx.fillRect(12, -64, 20, 64);

      // Torso
      ctx.fillStyle = primary;
      ctx.fillRect(-15, -128, 38, 68);

      // Dual forward arms
      ctx.fillStyle = primary;
      ctx.fillRect(10, -116, 36, 14);
      ctx.fillRect(10, -96, 36, 14);

      // Fiery glowing hands
      ctx.fillStyle = highlight;
      ctx.fillRect(44, -120, 18, 20);
      ctx.fillRect(44, -100, 18, 20);

      // Flame burst at hands
      const burst = ctx.createRadialGradient(60, -108, 10, 60, -108, 52);
      burst.addColorStop(0, 'rgba(255, 230, 100, 0.95)');
      burst.addColorStop(0.5, 'rgba(255, 100, 20, 0.7)');
      burst.addColorStop(1, 'rgba(230, 57, 70, 0)');
      ctx.fillStyle = burst;
      ctx.beginPath();
      ctx.arc(60, -108, 52, 0, Math.PI * 2);
      ctx.fill();

      // Head
      ctx.fillStyle = dark;
      ctx.beginPath();
      ctx.arc(6, -142, 16, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = highlight;
      ctx.fillRect(12, -144, 6, 4);

      this._drawScarfOrHair(ctx, isEmber, secondary, highlight, 0);
    } else {
      // Gale Rush: horizontal cyclone flying kick!
      ctx.save();
      ctx.translate(0, -90);

      // Body horizontal
      ctx.fillStyle = primary;
      ctx.fillRect(-35, -14, 68, 28);

      // Extended leg pointing straight forward
      ctx.fillStyle = secondary;
      ctx.fillRect(30, -12, 54, 22);
      ctx.fillStyle = highlight;
      ctx.fillRect(78, -14, 22, 26);

      // Trailing leg
      ctx.fillStyle = dark;
      ctx.fillRect(-58, -10, 30, 20);

      // Head forward
      ctx.fillStyle = dark;
      ctx.beginPath();
      ctx.arc(0, -18, 15, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = highlight;
      ctx.fillRect(8, -20, 5, 4);

      // Swirling cyclone vortex around Gale
      ctx.strokeStyle = 'rgba(6, 214, 160, 0.75)';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.ellipse(30, 0, 75, 28, 0, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(34, 211, 238, 0.85)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(50, 0, 55, 20, 0, 0, Math.PI * 2);
      ctx.stroke();

      ctx.restore();
    }
  }

  _drawPoseJump(ctx, isEmber, primary, secondary, highlight, dark, isAttacking) {
    // Jump: curled airborne tuck
    ctx.fillStyle = dark;
    ctx.fillRect(-18, -65, 16, 45);
    ctx.fillRect(4, -58, 16, 45);

    // Torso
    ctx.fillStyle = primary;
    ctx.fillRect(-16, -120, 34, 58);

    if (isAttacking) {
      // Air attack dive kick
      ctx.fillStyle = highlight;
      ctx.fillRect(16, -45, 36, 18);
      ctx.strokeStyle = isEmber ? 'rgba(255, 84, 0, 0.7)' : 'rgba(6, 214, 160, 0.7)';
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.moveTo(10, -50);
      ctx.lineTo(55, -35);
      ctx.stroke();
    } else {
      // Arm curled
      ctx.fillStyle = primary;
      ctx.fillRect(6, -112, 14, 38);
    }

    // Head
    ctx.fillStyle = dark;
    ctx.beginPath();
    ctx.arc(2, -134, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = highlight;
    ctx.fillRect(8, -136, 6, 4);

    this._drawScarfOrHair(ctx, isEmber, secondary, highlight, 0);
  }

  _drawPoseCrouch(ctx, isEmber, primary, secondary, highlight, dark, isBlocking) {
    // Low crouching stance
    ctx.fillStyle = dark;
    ctx.fillRect(-22, -42, 22, 42);
    ctx.fillRect(8, -44, 22, 44);

    // Torso
    ctx.fillStyle = primary;
    ctx.fillRect(-18, -94, 38, 52);

    // Arms guarded in front
    ctx.fillStyle = primary;
    ctx.fillRect(10, -88, 22, 16);
    ctx.fillStyle = highlight;
    ctx.fillRect(28, -90, 16, 18);

    // Shield hint if blocking
    if (isBlocking) {
      ctx.strokeStyle = isEmber ? 'rgba(255, 84, 0, 0.65)' : 'rgba(6, 214, 160, 0.65)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(38, -65, 32, -1.2, 1.2);
      ctx.stroke();
    }

    // Head
    ctx.fillStyle = dark;
    ctx.beginPath();
    ctx.arc(4, -108, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = highlight;
    ctx.fillRect(10, -110, 6, 4);

    this._drawScarfOrHair(ctx, isEmber, secondary, highlight, 0);
  }

  _drawPoseBlock(ctx, isEmber, primary, secondary, highlight, dark) {
    // Standing high block
    ctx.fillStyle = dark;
    ctx.fillRect(-20, -68, 16, 68);
    ctx.fillRect(6, -70, 16, 70);

    ctx.fillStyle = primary;
    ctx.fillRect(-16, -132, 34, 64);

    // Dual arms crossed in front of face
    ctx.fillStyle = dark;
    ctx.fillRect(10, -140, 16, 38);
    ctx.fillStyle = highlight;
    ctx.fillRect(8, -148, 20, 20);

    // Energy shield arc
    ctx.strokeStyle = isEmber ? 'rgba(255, 84, 0, 0.7)' : 'rgba(6, 214, 160, 0.7)';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(32, -100, 48, -1.1, 1.1);
    ctx.stroke();

    ctx.fillStyle = dark;
    ctx.beginPath();
    ctx.arc(-2, -146, 16, 0, Math.PI * 2);
    ctx.fill();

    this._drawScarfOrHair(ctx, isEmber, secondary, highlight, 0);
  }

  _drawPoseHitstun(ctx, isEmber, primary, secondary, highlight, dark) {
    // Reeling backward in pain
    ctx.fillStyle = dark;
    ctx.fillRect(-32, -68, 16, 68);
    ctx.fillRect(-8, -64, 16, 64);

    ctx.fillStyle = primary;
    ctx.save();
    ctx.translate(-15, -68);
    ctx.rotate(-0.25);
    ctx.fillRect(-14, -64, 34, 64);

    // Head tilted back
    ctx.fillStyle = dark;
    ctx.beginPath();
    ctx.arc(-4, -76, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    this._drawScarfOrHair(ctx, isEmber, secondary, highlight, 0);
  }

  _drawPoseKO(ctx, isEmber, primary, secondary, highlight, dark, frame) {
    // Defeated on ground
    ctx.save();
    ctx.translate(0, -18);

    // Horizontal fallen body
    ctx.fillStyle = dark;
    ctx.fillRect(-45, -12, 45, 14);
    ctx.fillStyle = primary;
    ctx.fillRect(-2, -14, 42, 16);

    // Fallen head
    ctx.fillStyle = dark;
    ctx.beginPath();
    ctx.arc(48, -7, 14, 0, Math.PI * 2);
    ctx.fill();

    // Fallen scarf / hair limp
    ctx.fillStyle = secondary;
    ctx.fillRect(30, -3, 34, 6);

    ctx.restore();
  }

  _drawPoseWin(ctx, isEmber, primary, secondary, highlight, dark) {
    // Triumphant victory stance
    ctx.fillStyle = dark;
    ctx.fillRect(-20, -72, 18, 72);
    ctx.fillRect(6, -72, 18, 72);

    ctx.fillStyle = primary;
    ctx.fillRect(-18, -140, 38, 70);

    // Arms raised in victory
    ctx.fillStyle = primary;
    ctx.fillRect(-32, -165, 14, 45);
    ctx.fillRect(20, -165, 14, 45);

    ctx.fillStyle = highlight;
    ctx.fillRect(-34, -178, 18, 16);
    ctx.fillRect(18, -178, 18, 16);

    // Head held high
    ctx.fillStyle = dark;
    ctx.beginPath();
    ctx.arc(1, -154, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = highlight;
    ctx.fillRect(6, -157, 6, 4);

    // Roaring victory aura
    const aura = ctx.createRadialGradient(0, -130, 20, 0, -130, 90);
    aura.addColorStop(0, isEmber ? 'rgba(255, 84, 0, 0.65)' : 'rgba(6, 214, 160, 0.65)');
    aura.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(0, -130, 90, 0, Math.PI * 2);
    ctx.fill();

    this._drawScarfOrHair(ctx, isEmber, secondary, highlight, 0);
  }

  _drawScarfOrHair(ctx, isEmber, secondary, highlight, bob) {
    const wave = Math.sin(this.animTime * 8) * 6;
    ctx.fillStyle = secondary;
    ctx.beginPath();
    ctx.moveTo(-6, -140 + bob);
    ctx.quadraticCurveTo(-28, -132 + wave + bob, -48, -120 + wave * 1.5 + bob);
    ctx.quadraticCurveTo(-26, -122 + bob, -6, -130 + bob);
    ctx.closePath();
    ctx.fill();
  }

  // --- Projectiles & Visual FX ---

  _drawProjectiles(ctx, projectiles) {
    for (const p of projectiles) {
      // Draw projectile particle trail
      for (const pt of p.particles) {
        ctx.fillStyle = `rgba(255, 120, 20, ${pt.alpha})`;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.radius, 0, Math.PI * 2);
        ctx.fill();
      }

      // Outer flaming glow
      const glow = ctx.createRadialGradient(p.x, p.y, p.radius * 0.2, p.x, p.y, p.radius * 1.8);
      glow.addColorStop(0, '#ffffff');
      glow.addColorStop(0.3, '#ffea00');
      glow.addColorStop(0.65, '#ff5400');
      glow.addColorStop(1, 'rgba(230, 57, 70, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.radius * 1.8, 0, Math.PI * 2);
      ctx.fill();

      // Bright fiery core
      ctx.fillStyle = '#ffbe0b';
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.radius * 0.7, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  _drawVisualEffects(ctx, combat) {
    // Hit sparks
    for (const s of combat.hitSparks) {
      const alpha = s.life / s.maxLife;
      if (s.theme === 'block') {
        ctx.strokeStyle = `rgba(160, 240, 255, ${alpha})`;
      } else if (s.theme === 'gale') {
        ctx.strokeStyle = `rgba(6, 214, 160, ${alpha})`;
      } else {
        ctx.strokeStyle = `rgba(255, 190, 11, ${alpha})`;
      }
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(s.x, s.y);
      ctx.lineTo(s.x + s.vx * (s.length / 5), s.y + s.vy * (s.length / 5));
      ctx.stroke();
    }

    // Dust puffs
    for (const d of combat.dustPuffs) {
      ctx.fillStyle = `rgba(200, 185, 215, ${d.alpha})`;
      ctx.beginPath();
      ctx.arc(d.x, d.y, d.radius, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // --- HUD & UI ---

  _drawHUD(ctx, world) {
    const p1 = world.p1;
    const p2 = world.p2;

    const barW = 460;
    const barH = 26;
    const barY = 38;

    // 1. P1 Health Bar (Left)
    this._drawHealthBar(ctx, 60, barY, barW, barH, p1, false);

    // 2. P2 Health Bar (Right)
    this._drawHealthBar(ctx, CANVAS_WIDTH - 60 - barW, barY, barW, barH, p2, true);

    // 3. Center Round Timer
    this._drawTimer(ctx, world.combat.roundTimer);

    // 4. Super Meter Bars at bottom
    this._drawMeterBar(ctx, 80, CANVAS_HEIGHT - 38, 380, 16, p1, 'EMBER BLAST [H]');
    this._drawMeterBar(ctx, CANVAS_WIDTH - 80 - 380, CANVAS_HEIGHT - 38, 380, 16, p2, 'GALE RUSH [;]');
  }

  _drawHealthBar(ctx, x, y, w, h, fighter, isFlipped) {
    // Panel backdrop
    ctx.fillStyle = PALETTE.ui.lifeBarBg;
    ctx.strokeStyle = PALETTE.ui.lifeBarBorder;
    ctx.lineWidth = 3;
    ctx.fillRect(x, y, w, h);
    ctx.strokeRect(x, y, w, h);

    const healthRatio = Math.max(0, fighter.health / MAX_HEALTH);
    const delayRatio = Math.max(0, fighter.displayedHealth / MAX_HEALTH);

    // Damage catch-up bar (orange)
    ctx.fillStyle = PALETTE.ui.lifeBarDamage;
    if (isFlipped) {
      const dw = w * delayRatio;
      ctx.fillRect(x + w - dw, y, dw, h);
    } else {
      ctx.fillRect(x, y, w * delayRatio, h);
    }

    // Active health bar (green -> yellow -> red)
    let fillGrad = ctx.createLinearGradient(x, y, x + w, y);
    if (healthRatio > 0.5) {
      fillGrad.addColorStop(0, '#06d6a0');
      fillGrad.addColorStop(1, '#118ab2');
    } else if (healthRatio > 0.25) {
      fillGrad.addColorStop(0, '#ffd166');
      fillGrad.addColorStop(1, '#ff7b00');
    } else {
      fillGrad.addColorStop(0, '#ef476f');
      fillGrad.addColorStop(1, '#d90429');
    }

    ctx.fillStyle = fillGrad;
    if (isFlipped) {
      const hw = w * healthRatio;
      ctx.fillRect(x + w - hw, y, hw, h);
    } else {
      ctx.fillRect(x, y, w * healthRatio, h);
    }

    // Fighter Name
    ctx.fillStyle = fighter.colors.primary;
    ctx.font = 'bold 22px system-ui, sans-serif';
    ctx.textAlign = isFlipped ? 'right' : 'left';
    ctx.fillText(fighter.name.toUpperCase(), isFlipped ? x + w : x, y - 10);

    // Round Pips
    const pipRadius = 7;
    const pipY = y + h + 14;
    for (let i = 0; i < 2; i++) {
      const pipX = isFlipped ? (x + w - 16 - i * 24) : (x + 16 + i * 24);
      const isWon = fighter.roundsWon > i;

      ctx.fillStyle = isWon ? fighter.colors.primary : '#1a1324';
      ctx.strokeStyle = isWon ? fighter.colors.highlight : '#4a3b5c';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(pipX, pipY, pipRadius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  }

  _drawTimer(ctx, seconds) {
    const cx = CANVAS_WIDTH / 2;
    const cy = 52;

    // Timer badge circle
    ctx.fillStyle = '#180f24';
    ctx.strokeStyle = '#ffd166';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.arc(cx, cy, 38, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Timer text
    ctx.fillStyle = seconds <= 10 ? '#ef476f' : '#ffffff';
    ctx.font = 'bold 36px monospace, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(seconds).padStart(2, '0'), cx, cy + 1);
  }

  _drawMeterBar(ctx, x, y, w, h, fighter, label) {
    // Backdrop
    ctx.fillStyle = PALETTE.ui.meterBarBg;
    ctx.strokeStyle = PALETTE.ui.lifeBarBorder;
    ctx.lineWidth = 2;
    ctx.fillRect(x, y, w, h);
    ctx.strokeRect(x, y, w, h);

    const ratio = Math.min(1, fighter.meter / MAX_METER);
    const isSpecialReady = fighter.meter >= SPECIAL_COST;

    // Fill
    ctx.fillStyle = isSpecialReady ? '#ffbe0b' : '#3a86ff';
    ctx.fillRect(x, y, w * ratio, h);

    // Label
    ctx.fillStyle = isSpecialReady ? '#ffffff' : PALETTE.ui.textDim;
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(isSpecialReady ? `★ ${label} READY ★` : `METER: ${Math.floor(fighter.meter)}%`, x + w / 2, y + h / 2);
  }

  _drawBanners(ctx, combat) {
    const banner = combat.banner;
    if (!banner || !banner.text) return;

    ctx.save();
    ctx.translate(CANVAS_WIDTH / 2, CANVAS_HEIGHT * 0.38);
    ctx.scale(banner.scale || 1, banner.scale || 1);

    // Background scrim for dramatic text
    ctx.fillStyle = 'rgba(10, 4, 18, 0.7)';
    ctx.fillRect(-380, -50, 760, 100);

    // Banner Text
    ctx.font = '900 68px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    ctx.strokeStyle = '#000000';
    ctx.lineWidth = 8;
    ctx.strokeText(banner.text, 0, 0);

    ctx.fillStyle = banner.text.includes('K.O.') ? '#ef476f' : '#ffd166';
    ctx.fillText(banner.text, 0, 0);

    // Subtext
    if (banner.subtext) {
      ctx.font = 'bold 22px system-ui, sans-serif';
      ctx.fillStyle = '#ffffff';
      ctx.fillText(banner.subtext, 0, 48);
    }

    ctx.restore();
  }

  _drawPauseOverlay(ctx) {
    ctx.fillStyle = 'rgba(11, 7, 16, 0.82)';
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    ctx.fillStyle = '#ffd166';
    ctx.font = '900 56px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('PAUSED', CANVAS_WIDTH / 2, 280);

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 22px system-ui, sans-serif';
    ctx.fillText('PRESS P OR ESCAPE TO RESUME', CANVAS_WIDTH / 2, 340);
  }

  // --- Title Screen ---

  _drawTitleScreen(ctx, world) {
    const cx = CANVAS_WIDTH / 2;

    // Title Logo Backdrop Glow
    const logoGlow = ctx.createRadialGradient(cx, 160, 20, cx, 160, 340);
    logoGlow.addColorStop(0, 'rgba(255, 84, 0, 0.45)');
    logoGlow.addColorStop(0.6, 'rgba(230, 57, 70, 0.15)');
    logoGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = logoGlow;
    ctx.beginPath();
    ctx.arc(cx, 160, 340, 0, Math.PI * 2);
    ctx.fill();

    // Grand Logo: "EMBER CLASH"
    ctx.font = '900 84px system-ui, sans-serif';
    ctx.textAlign = 'center';

    ctx.strokeStyle = '#000000';
    ctx.lineWidth = 10;
    ctx.strokeText('EMBER CLASH', cx, 160);

    const logoGrad = ctx.createLinearGradient(cx - 250, 0, cx + 250, 0);
    logoGrad.addColorStop(0, '#e63946');
    logoGrad.addColorStop(0.5, '#ffbe0b');
    logoGrad.addColorStop(1, '#06d6a0');
    ctx.fillStyle = logoGrad;
    ctx.fillText('EMBER CLASH', cx, 160);

    // Subtitle
    ctx.font = 'bold 20px system-ui, sans-serif';
    ctx.fillStyle = '#ffd166';
    ctx.fillText('THE TWO-PLAYER ARENA OF FLAME AND GALE', cx, 205);

    // Fighter Showcase Silhouettes on Title Screen
    this._drawFighter(ctx, world.p1);
    this._drawFighter(ctx, world.p2);

    // Controls Panel
    this._drawControlsPanel(ctx);

    // "START FIGHT" Button
    const btnW = 280;
    const btnH = 56;
    const btnX = cx - btnW / 2;
    const btnY = 545;

    const btnGrad = ctx.createLinearGradient(btnX, btnY, btnX, btnY + btnH);
    btnGrad.addColorStop(0, '#e63946');
    btnGrad.addColorStop(1, '#9b111e');
    ctx.fillStyle = btnGrad;
    ctx.strokeStyle = '#ffd166';
    ctx.lineWidth = 3;
    ctx.fillRect(btnX, btnY, btnW, btnH);
    ctx.strokeRect(btnX, btnY, btnW, btnH);

    ctx.fillStyle = '#ffffff';
    ctx.font = '900 24px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('START FIGHT [ENTER]', cx, btnY + btnH / 2);

    // Bottom notes
    ctx.font = '15px system-ui, sans-serif';
    ctx.fillStyle = PALETTE.ui.textDim;
    ctx.fillText('M: Toggle Sound   |   Best of 3 Rounds   |   Offline Canvas Fighter', cx, 642);

    // Best Record
    if (world.bestRecord) {
      ctx.fillStyle = '#ffd166';
      ctx.font = 'bold 15px system-ui, sans-serif';
      ctx.fillText(`TOTAL MATCHES PLAYED: ${world.bestRecord.matches || 0}`, cx, 672);
    }
  }

  _drawControlsPanel(ctx) {
    const cx = CANVAS_WIDTH / 2;
    const y = 245;
    const panelW = 860;
    const panelH = 270;
    const x = cx - panelW / 2;

    ctx.fillStyle = PALETTE.ui.panelBg;
    ctx.strokeStyle = PALETTE.ui.panelBorder;
    ctx.lineWidth = 2.5;
    ctx.fillRect(x, y, panelW, panelH);
    ctx.strokeRect(x, y, panelW, panelH);

    // P1 Column (Ember)
    ctx.fillStyle = '#e63946';
    ctx.font = 'bold 20px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('PLAYER 1 — EMBER (Crimson Flame)', x + 35, y + 34);

    ctx.font = '15px monospace, sans-serif';
    ctx.fillStyle = '#ffffff';
    const p1Lines = [
      'A / D        : Move Left / Right',
      'W            : Jump (Air Attack in air)',
      'S            : Crouch / Guard',
      'F            : Light Punch (6 dmg, fast)',
      'G            : Heavy Kick (12 dmg, reach)',
      'H            : Ember Blast (50 meter)',
    ];
    p1Lines.forEach((line, idx) => {
      ctx.fillText(line, x + 35, y + 68 + idx * 28);
    });

    // P2 Column (Gale)
    ctx.fillStyle = '#06d6a0';
    ctx.font = 'bold 20px system-ui, sans-serif';
    ctx.fillText('PLAYER 2 — GALE (Teal Tempest)', x + 460, y + 34);

    ctx.font = '15px monospace, sans-serif';
    ctx.fillStyle = '#ffffff';
    const p2Lines = [
      'Arrow Keys   : Move / Jump / Crouch',
      'Arrow Down   : Crouch / Guard',
      'K            : Light Punch (6 dmg, fast)',
      'L            : Heavy Kick (12 dmg, reach)',
      '; (Semicolon): Gale Rush (50 meter)',
      'P or Esc     : Pause Match',
    ];
    p2Lines.forEach((line, idx) => {
      ctx.fillText(line, x + 460, y + 68 + idx * 28);
    });
  }
}
