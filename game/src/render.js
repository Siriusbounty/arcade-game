// All drawing: the night garden, the Last Tree, the firefly gardener, four blight
// kinds, the HUD (score top centre, lives top left, wave top right), the title
// screen and the game-over panel. Canvas 2D only, no images, no external fonts.
import { HEIGHT, PALETTE, PLAYER, TREE, WIDTH } from './config.js';
import { createRandom } from './random.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

const FONT = '"Trebuchet MS", Verdana, sans-serif';
const FONT_DISPLAY = '"Trebuchet MS", Verdana, sans-serif';

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const stars = [];
  {
    const rng = createRandom(20261201);
    for (let i = 0; i < 130; i += 1) {
      stars.push({ x: rng.range(0, WIDTH), y: rng.range(0, HEIGHT * 0.62), size: rng.range(0.6, 2.2), phase: rng.range(0, Math.PI * 2) });
    }
  }

  function fit() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const rect = canvas.getBoundingClientRect();
    canvas.width = Math.max(1, Math.round(rect.width * dpr));
    canvas.height = Math.max(1, Math.round(rect.height * dpr));
    const scale = Math.min(canvas.width / WIDTH, canvas.height / HEIGHT);
    ctx.setTransform(scale, 0, 0, scale, (canvas.width - WIDTH * scale) / 2, (canvas.height - HEIGHT * scale) / 2);
  }

  function circle(x, y, radius, fill) {
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fillStyle = fill;
    ctx.fill();
  }

  function glowCircle(x, y, radius, color, alpha) {
    const gradient = ctx.createRadialGradient(x, y, 0, x, y, radius);
    gradient.addColorStop(0, color);
    gradient.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.globalAlpha = alpha;
    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  function drawBackground(time) {
    const gradient = ctx.createLinearGradient(0, 0, 0, HEIGHT);
    gradient.addColorStop(0, PALETTE.skyTop);
    gradient.addColorStop(1, PALETTE.skyBottom);
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
    for (const star of stars) {
      ctx.globalAlpha = 0.35 + 0.35 * Math.sin(time * 0.8 + star.phase);
      circle(star.x, star.y, star.size, '#dfe6ff');
    }
    ctx.globalAlpha = 1;
    // Moon, right side below the HUD column, clear of the wave/score text.
    glowCircle(1140, 205, 70, 'rgba(240,238,210,0.5)', 0.5);
    circle(1140, 205, 30, '#f0eecf');
    circle(1131, 197, 6, '#d8d2a8');
    circle(1151, 212, 4, '#d8d2a8');
    // Garden floor: a soft dark ellipse the tree stands on.
    ctx.fillStyle = PALETTE.ground;
    ctx.beginPath();
    ctx.ellipse(WIDTH / 2, HEIGHT + 60, 760, 190, 0, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = PALETTE.grassRing;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.ellipse(TREE.x, TREE.y + 46, 300, 92, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = PALETTE.grassRingGlow;
    ctx.lineWidth = 2;
    ctx.globalAlpha = 0.55;
    ctx.beginPath();
    ctx.ellipse(TREE.x, TREE.y + 46, 316, 100, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }

  function drawTree(state, time) {
    const hpFrac = state.treeHp / TREE.maxHp;
    const sway = Math.sin(time * 0.7) * 4;
    const dim = 0.45 + 0.55 * hpFrac;
    ctx.save();
    ctx.globalAlpha = dim;
    glowCircle(TREE.x, TREE.y - 60, 260, 'rgba(55,201,120,0.35)', 0.8 * hpFrac + 0.15);
    // Trunk.
    ctx.fillStyle = PALETTE.treeTrunk;
    ctx.beginPath();
    ctx.moveTo(TREE.x - 26, TREE.y + 58);
    ctx.quadraticCurveTo(TREE.x - 34, TREE.y - 40, TREE.x - 16, TREE.y - 96);
    ctx.lineTo(TREE.x + 16, TREE.y - 96);
    ctx.quadraticCurveTo(TREE.x + 34, TREE.y - 40, TREE.x + 26, TREE.y + 58);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PALETTE.treeTrunkDark;
    ctx.beginPath();
    ctx.moveTo(TREE.x - 26, TREE.y + 58);
    ctx.quadraticCurveTo(TREE.x - 20, TREE.y - 20, TREE.x - 8, TREE.y - 96);
    ctx.lineTo(TREE.x + 2, TREE.y - 96);
    ctx.quadraticCurveTo(TREE.x - 6, TREE.y - 10, TREE.x - 10, TREE.y + 58);
    ctx.closePath();
    ctx.fill();
    // Canopy: a cluster of glowing leaf blobs, swaying gently.
    const blobs = [
      [0, -150, 92], [-72, -118, 66], [72, -118, 66], [-108, -72, 52], [108, -72, 52],
      [0, -96, 78], [-44, -66, 56], [44, -66, 56], [0, -52, 60],
    ];
    for (const [dx, dy, r] of blobs) {
      const bx = TREE.x + dx + sway * (dy / -160);
      const by = TREE.y + dy;
      const gradient = ctx.createRadialGradient(bx - r * 0.3, by - r * 0.3, r * 0.1, bx, by, r);
      gradient.addColorStop(0, PALETTE.leafLight);
      gradient.addColorStop(0.55, PALETTE.leaf);
      gradient.addColorStop(1, PALETTE.leafDark);
      ctx.fillStyle = gradient;
      ctx.beginPath();
      ctx.arc(bx, by, r, 0, Math.PI * 2);
      ctx.fill();
    }
    // Golden blooms in the canopy.
    for (let i = 0; i < 9; i += 1) {
      const angle = (i / 9) * Math.PI * 2 + 0.4;
      const bx = TREE.x + Math.cos(angle) * 88 + sway;
      const by = TREE.y - 108 + Math.sin(angle) * 52;
      const twinkle = 0.6 + 0.4 * Math.sin(time * 2 + i * 1.7);
      ctx.globalAlpha = dim * twinkle;
      circle(bx, by, 5, PALETTE.bloomCore);
      ctx.globalAlpha = dim * twinkle * 0.5;
      circle(bx, by, 10, PALETTE.bloom);
    }
    ctx.globalAlpha = 1;
    ctx.restore();
    // Tree HP ring on the ground, so damage reads at a glance.
    ctx.strokeStyle = hpFrac > 0.5 ? PALETTE.leaf : hpFrac > 0.25 ? '#ffb02e' : PALETTE.danger;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.ellipse(TREE.x, TREE.y + 46, 300, 92, 0, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * hpFrac);
    ctx.stroke();
  }

  function drawFireflies(state, time) {
    for (const fly of state.fireflies) {
      const twinkle = 0.4 + 0.6 * Math.abs(Math.sin(time * 1.4 + fly.phase));
      ctx.globalAlpha = twinkle * 0.8;
      circle(fly.x, fly.y, fly.size, PALETTE.bloom);
    }
    ctx.globalAlpha = 1;
  }

  function drawPlayer(state, time) {
    const player = state.player;
    if (!player.alive) return;
    const blink = player.invulnerable > 0 && Math.floor(time * 12) % 2 === 0;
    ctx.save();
    if (blink) ctx.globalAlpha = 0.35;
    const flap = Math.sin(time * 26) * 0.5;
    glowCircle(player.x, player.y, 46, 'rgba(255,215,106,0.55)', 0.9);
    // Wings.
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.translate(player.x, player.y - 4);
      ctx.rotate(side * (0.5 + flap * 0.4));
      ctx.beginPath();
      ctx.ellipse(side * 12, -6, 13, 6, side * 0.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    // Body: a bright firefly abdomen with a dark head.
    ctx.fillStyle = PALETTE.bloomCore;
    ctx.beginPath();
    ctx.ellipse(player.x, player.y, 10, 13, 0, 0, Math.PI * 2);
    ctx.fill();
    circle(player.x, player.y - 12, 6, '#3a2b12');
    circle(player.x - 2.5, player.y - 13, 1.4, '#ffffff');
    circle(player.x + 2.5, player.y - 13, 1.4, '#ffffff');
    // Aim: a short golden spoke toward the mouse.
    ctx.strokeStyle = 'rgba(255,226,122,0.85)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(player.x + Math.cos(player.aimAngle) * 18, player.y + Math.sin(player.aimAngle) * 18);
    ctx.lineTo(player.x + Math.cos(player.aimAngle) * 30, player.y + Math.sin(player.aimAngle) * 30);
    ctx.stroke();
    if (player.shield) {
      ctx.strokeStyle = PALETTE.shield;
      ctx.lineWidth = 3;
      ctx.globalAlpha = 0.8 + 0.2 * Math.sin(time * 6);
      ctx.beginPath();
      ctx.arc(player.x, player.y, 26, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
    ctx.restore();
  }

  function drawSpore(enemy, time) {
    const pulse = 1 + 0.08 * Math.sin(time * 4 + enemy.phase);
    const r = enemy.radius * pulse;
    glowCircle(enemy.x, enemy.y, r * 2.1, 'rgba(176,108,255,0.4)', 0.8);
    ctx.fillStyle = PALETTE.sporeDark;
    for (let i = 0; i < 8; i += 1) {
      const angle = (i / 8) * Math.PI * 2 + enemy.phase * 0.2;
      ctx.beginPath();
      ctx.moveTo(enemy.x + Math.cos(angle) * r * 0.7, enemy.y + Math.sin(angle) * r * 0.7);
      ctx.lineTo(enemy.x + Math.cos(angle) * r * 1.45, enemy.y + Math.sin(angle) * r * 1.45);
      ctx.lineTo(enemy.x + Math.cos(angle + 0.35) * r * 0.7, enemy.y + Math.sin(angle + 0.35) * r * 0.7);
      ctx.closePath();
      ctx.fill();
    }
    circle(enemy.x, enemy.y, r, PALETTE.spore);
    circle(enemy.x - 4, enemy.y - 4, 3, '#ffffff');
    circle(enemy.x + 5, enemy.y + 2, 2.4, '#ffffff');
    if (enemy.flash > 0) {
      ctx.globalAlpha = 0.7;
      circle(enemy.x, enemy.y, r, '#ffffff');
      ctx.globalAlpha = 1;
    }
  }

  function drawBeetle(enemy, time) {
    const angle = Math.atan2(TREE.y - enemy.y, TREE.x - enemy.x);
    ctx.save();
    ctx.translate(enemy.x, enemy.y);
    ctx.rotate(angle);
    glowCircle(0, 0, 44, 'rgba(255,90,78,0.35)', 0.7);
    ctx.strokeStyle = PALETTE.beetleDark;
    ctx.lineWidth = 3;
    for (const side of [-1, 1]) {
      for (let leg = -1; leg <= 1; leg += 1) {
        ctx.beginPath();
        ctx.moveTo(leg * 8, side * 12);
        ctx.lineTo(leg * 12 + 6, side * 24);
        ctx.stroke();
      }
    }
    ctx.fillStyle = PALETTE.beetle;
    ctx.beginPath();
    ctx.ellipse(0, 0, 20, 13, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.beetleDark;
    ctx.beginPath();
    ctx.ellipse(-8, 0, 10, 11, 0, 0, Math.PI * 2);
    ctx.fill();
    // Horn and eyes.
    ctx.strokeStyle = PALETTE.beetleDark;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(18, -4);
    ctx.lineTo(28, -8);
    ctx.moveTo(18, 4);
    ctx.lineTo(28, 8);
    ctx.stroke();
    circle(12, -6, 2.6, '#ffffff');
    circle(12, 6, 2.6, '#ffffff');
    ctx.restore();
    if (enemy.flash > 0) {
      ctx.globalAlpha = 0.7;
      circle(enemy.x, enemy.y, enemy.radius, '#ffffff');
      ctx.globalAlpha = 1;
    }
  }

  function drawWasp(enemy, time) {
    const wing = Math.sin(time * 40 + enemy.phase) * 0.6;
    ctx.save();
    ctx.translate(enemy.x, enemy.y);
    ctx.rotate(Math.atan2(TREE.y - enemy.y, TREE.x - enemy.x));
    glowCircle(0, 0, 34, 'rgba(255,210,62,0.35)', 0.7);
    ctx.fillStyle = 'rgba(255,255,255,0.6)';
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.rotate(side * (0.7 + wing * 0.3));
      ctx.beginPath();
      ctx.ellipse(-2, side * 14, 12, 5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.fillStyle = PALETTE.wasp;
    ctx.beginPath();
    ctx.ellipse(0, 0, 15, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.waspDark;
    ctx.beginPath();
    ctx.ellipse(-3, 0, 4, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(5, 0, 3, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-15, 0);
    ctx.lineTo(-21, 0);
    ctx.strokeStyle = PALETTE.waspDark;
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.restore();
    if (enemy.flash > 0) {
      ctx.globalAlpha = 0.7;
      circle(enemy.x, enemy.y, enemy.radius, '#ffffff');
      ctx.globalAlpha = 1;
    }
  }

  function drawMoth(enemy, time) {
    const flap = Math.sin(time * 5 + enemy.phase) * 0.25;
    ctx.save();
    ctx.translate(enemy.x, enemy.y);
    glowCircle(0, 0, 96, 'rgba(255,127,192,0.4)', 0.8);
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.rotate(side * (0.35 + flap));
      const gradient = ctx.createLinearGradient(0, 0, side * 52, 0);
      gradient.addColorStop(0, PALETTE.moth);
      gradient.addColorStop(1, PALETTE.mothDark);
      ctx.fillStyle = gradient;
      ctx.beginPath();
      ctx.ellipse(side * 34, -6, 36, 26, side * 0.4, 0, Math.PI * 2);
      ctx.fill();
      // Eyespot on the wing.
      ctx.fillStyle = '#ffd76a';
      ctx.beginPath();
      ctx.arc(side * 40, -8, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#3a1030';
      ctx.beginPath();
      ctx.arc(side * 40, -8, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.fillStyle = '#5c2144';
    ctx.beginPath();
    ctx.ellipse(0, 0, 12, 26, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#5c2144';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(-4, -24);
    ctx.quadraticCurveTo(-14, -38, -20, -34);
    ctx.moveTo(4, -24);
    ctx.quadraticCurveTo(14, -38, 20, -34);
    ctx.stroke();
    // HP bar above the tank, so the player reads how much is left.
    if (enemy.hp < enemy.maxHp) {
      const w = 64;
      ctx.fillStyle = 'rgba(0,0,0,0.55)';
      ctx.fillRect(-w / 2, -enemy.radius - 16, w, 7);
      ctx.fillStyle = PALETTE.moth;
      ctx.fillRect(-w / 2, -enemy.radius - 16, w * (enemy.hp / enemy.maxHp), 7);
    }
    ctx.restore();
    if (enemy.flash > 0) {
      ctx.globalAlpha = 0.6;
      circle(enemy.x, enemy.y, enemy.radius * 0.8, '#ffffff');
      ctx.globalAlpha = 1;
    }
  }

  function drawEnemy(enemy, time) {
    if (enemy.kind === 'spore') drawSpore(enemy, time);
    else if (enemy.kind === 'beetle') drawBeetle(enemy, time);
    else if (enemy.kind === 'wasp') drawWasp(enemy, time);
    else drawMoth(enemy, time);
  }

  function drawBullets(state) {
    for (const bullet of state.bullets) {
      glowCircle(bullet.x, bullet.y, 16, 'rgba(255,226,122,0.6)', 0.9);
      circle(bullet.x, bullet.y, bullet.radius, PALETTE.bulletCore);
      circle(bullet.x, bullet.y, bullet.radius * 0.45, PALETTE.bullet);
    }
  }

  function drawParticles(state) {
    for (const particle of state.particles) {
      ctx.globalAlpha = Math.max(0, particle.life / particle.maxLife);
      circle(particle.x, particle.y, particle.radius, particle.color);
    }
    ctx.globalAlpha = 1;
  }

  function drawPickups(state, time) {
    for (const pickup of state.pickups) {
      const bob = Math.sin(time * 4 + pickup.bob) * 4;
      const y = pickup.y + bob;
      const blink = pickup.life < 3 && Math.floor(time * 8) % 2 === 0;
      if (blink) continue;
      if (pickup.kind === 'heart') {
        glowCircle(pickup.x, y, 26, 'rgba(255,93,126,0.5)', 0.9);
        ctx.fillStyle = PALETTE.heart;
        ctx.beginPath();
        ctx.moveTo(pickup.x, y + 8);
        ctx.bezierCurveTo(pickup.x - 14, y - 4, pickup.x - 8, y - 14, pickup.x, y - 6);
        ctx.bezierCurveTo(pickup.x + 8, y - 14, pickup.x + 14, y - 4, pickup.x, y + 8);
        ctx.fill();
      } else if (pickup.kind === 'rapid') {
        glowCircle(pickup.x, y, 26, 'rgba(89,216,255,0.5)', 0.9);
        ctx.fillStyle = PALETTE.rapid;
        ctx.beginPath();
        ctx.moveTo(pickup.x + 3, y - 13);
        ctx.lineTo(pickup.x - 7, y + 1);
        ctx.lineTo(pickup.x - 1, y + 1);
        ctx.lineTo(pickup.x - 4, y + 13);
        ctx.lineTo(pickup.x + 7, y - 2);
        ctx.lineTo(pickup.x + 1, y - 2);
        ctx.closePath();
        ctx.fill();
      } else {
        glowCircle(pickup.x, y, 26, 'rgba(142,247,255,0.5)', 0.9);
        ctx.strokeStyle = PALETTE.shield;
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.arc(pickup.x, y, 11, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = PALETTE.shield;
        ctx.font = `bold 13px ${FONT}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('S', pickup.x, y + 0.5);
      }
    }
  }

  function drawPopups(state) {
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const popup of state.popups) {
      ctx.globalAlpha = Math.max(0, popup.life / popup.maxLife);
      ctx.font = `bold 17px ${FONT}`;
      ctx.fillStyle = popup.color;
      ctx.fillText(popup.text, popup.x, popup.y);
    }
    ctx.globalAlpha = 1;
  }

  function drawHeart(x, y, filled) {
    ctx.fillStyle = filled ? PALETTE.heart : 'rgba(255,93,126,0.25)';
    ctx.beginPath();
    ctx.moveTo(x, y + 7);
    ctx.bezierCurveTo(x - 12, y - 3, x - 7, y - 12, x, y - 5);
    ctx.bezierCurveTo(x + 7, y - 12, x + 12, y - 3, x, y + 7);
    ctx.fill();
  }

  /** The HUD: lives top-left, score top-centre, wave top-right, tree bar below. */
  function drawHud(state, best) {
    const time = state.time;
    ctx.textBaseline = 'middle';
    // Lives, top-left, with active power-ups beside them.
    ctx.textAlign = 'left';
    for (let i = 0; i < PLAYER.maxLives; i += 1) {
      drawHeart(30 + i * 30, 34, i < state.lives);
    }
    ctx.font = `bold 15px ${FONT}`;
    ctx.fillStyle = PALETTE.hudDim;
    ctx.fillText(`x ${state.lives}`, 30 + PLAYER.maxLives * 30 + 4, 34);
    if (state.player.shield) {
      ctx.fillStyle = PALETTE.shield;
      ctx.fillText('SHIELD', 30, 62);
    }
    if (state.player.rapidTime > 0) {
      ctx.fillStyle = PALETTE.rapid;
      ctx.fillText('RAPID', state.player.shield ? 110 : 30, 62);
    }
    // Score, top-centre, big and unmissable.
    ctx.textAlign = 'center';
    ctx.font = `bold 15px ${FONT}`;
    ctx.fillStyle = PALETTE.hudDim;
    ctx.fillText('SCORE', WIDTH / 2, 20);
    ctx.font = `bold 40px ${FONT_DISPLAY}`;
    ctx.fillStyle = PALETTE.hudText;
    ctx.fillText(String(state.score).padStart(6, '0'), WIDTH / 2, 48);
    if (state.combo >= 2) {
      const mult = 1 + Math.min(state.combo, 35) * 0.2;
      ctx.font = `bold 18px ${FONT}`;
      ctx.fillStyle = mult >= 4 ? '#ffd76a' : PALETTE.hudDim;
      ctx.fillText(`COMBO x${mult.toFixed(1)}  (${state.combo})`, WIDTH / 2, 78);
    }
    // Tree HP bar, under the score.
    const barW = 220;
    const barX = WIDTH / 2 - barW / 2;
    const barY = 96;
    const hpFrac = state.treeHp / TREE.maxHp;
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    ctx.fillRect(barX - 2, barY - 2, barW + 4, 12);
    ctx.fillStyle = hpFrac > 0.5 ? PALETTE.leaf : hpFrac > 0.25 ? '#ffb02e' : PALETTE.danger;
    ctx.fillRect(barX, barY, barW * hpFrac, 8);
    ctx.font = `bold 12px ${FONT}`;
    ctx.fillStyle = PALETTE.hudDim;
    ctx.fillText(`LAST TREE  ${state.treeHp}/${TREE.maxHp}`, WIDTH / 2, barY + 24);
    // Wave and foes, top-right.
    ctx.textAlign = 'right';
    ctx.font = `bold 26px ${FONT_DISPLAY}`;
    ctx.fillStyle = PALETTE.hudText;
    ctx.fillText(`WAVE ${Math.max(1, state.wave)}`, WIDTH - 30, 34);
    ctx.font = `bold 15px ${FONT}`;
    ctx.fillStyle = PALETTE.hudDim;
    ctx.fillText(`FOES LEFT ${state.enemies.length + state.spawnQueue.length}`, WIDTH - 30, 60);
    ctx.fillText(`BEST ${Math.max(best, state.score)}`, WIDTH - 30, 82);
    // Wave banner while a wave is starting or just cleared.
    if (state.wavePhase === 'intro' && !state.over) {
      ctx.textAlign = 'center';
      ctx.globalAlpha = 0.65 + 0.35 * Math.sin(time * 5);
      ctx.font = `bold 54px ${FONT_DISPLAY}`;
      ctx.fillStyle = PALETTE.hudText;
      ctx.fillText(`WAVE ${state.wave + 1}`, WIDTH / 2, 240);
      ctx.font = `bold 20px ${FONT}`;
      ctx.fillStyle = PALETTE.hudDim;
      ctx.fillText('Defend the Last Tree!', WIDTH / 2, 282);
      ctx.globalAlpha = 1;
    }
    void time;
  }

  /** Title: the tree owns the middle; the how-to strip sits below it, never over it. */
  function drawTitle(state, best, time) {
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `bold 76px ${FONT_DISPLAY}`;
    ctx.fillStyle = PALETTE.hudText;
    ctx.shadowColor = 'rgba(255,215,106,0.7)';
    ctx.shadowBlur = 26;
    ctx.fillText('NOVA ORCHARD', WIDTH / 2, 108);
    ctx.shadowBlur = 0;
    ctx.font = `bold 24px ${FONT}`;
    ctx.fillStyle = PALETTE.bloom;
    ctx.fillText('A firefly gardener defends the Last Tree', WIDTH / 2, 158);
    ctx.font = `bold 19px ${FONT}`;
    ctx.fillStyle = PALETTE.hudDim;
    // Below the canopy, above the how-to strip: clear of both.
    if (best > 0) {
      ctx.font = `bold 17px ${FONT}`;
      ctx.fillStyle = PALETTE.hudDim;
      ctx.fillText(`BEST SCORE  ${best}`, WIDTH / 2, 598);
    }
    ctx.globalAlpha = 0.6 + 0.4 * Math.sin(time * 2.4);
    ctx.font = `bold 19px ${FONT}`;
    ctx.fillStyle = PALETTE.hudDim;
    ctx.fillText('CLICK  or  PRESS SPACE  to start', WIDTH / 2, 630);
    ctx.globalAlpha = 1;
    // How-to strip, pinned to the bottom: three columns, clear of the canopy.
    const stripY = 668;
    ctx.fillStyle = 'rgba(4,8,24,0.72)';
    ctx.fillRect(90, stripY, WIDTH - 180, 104);
    ctx.strokeStyle = 'rgba(127,232,164,0.5)';
    ctx.lineWidth = 2;
    ctx.strokeRect(90, stripY, WIDTH - 180, 104);
    ctx.font = `bold 17px ${FONT}`;
    ctx.textAlign = 'left';
    const columns = [
      ['MOVE', 'WASD  /  arrow keys'],
      ['AIM + FIRE', 'Mouse to aim, hold click or Space'],
      ['SURVIVE', 'Chain kills for combo x8  ·  graze for bonus'],
    ];
    columns.forEach(([head, body], i) => {
      const x = 130 + i * 370;
      ctx.fillStyle = PALETTE.leafLight;
      ctx.fillText(head, x, stripY + 26);
      ctx.fillStyle = PALETTE.hudText;
      ctx.font = `15px ${FONT}`;
      ctx.fillText(body, x, stripY + 56);
      ctx.fillStyle = PALETTE.hudDim;
      ctx.fillText(i === 0 ? 'The tree is solid — walk around it' : i === 1 ? 'P pause  ·  M mute  ·  R restart' : 'Heart, rapid-fire and shield pickups drop', x, stripY + 82);
      ctx.font = `bold 17px ${FONT}`;
    });
  }

  function drawPaused() {
    ctx.fillStyle = 'rgba(4,8,24,0.66)';
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `bold 64px ${FONT_DISPLAY}`;
    ctx.fillStyle = PALETTE.hudText;
    ctx.fillText('PAUSED', WIDTH / 2, HEIGHT / 2 - 20);
    ctx.font = `bold 20px ${FONT}`;
    ctx.fillStyle = PALETTE.hudDim;
    ctx.fillText('Press P or click to keep playing', WIDTH / 2, HEIGHT / 2 + 34);
  }

  /** Game over: the field is dimmed and the panel owns the centre — no enemy,
   * particle or popup is drawn over the final score. */
  function drawGameOver(state, best, time) {
    void time;
    ctx.fillStyle = 'rgba(4,7,20,0.84)';
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
    const panelW = 640;
    const panelH = 380;
    const panelX = WIDTH / 2 - panelW / 2;
    const panelY = HEIGHT / 2 - panelH / 2;
    ctx.fillStyle = 'rgba(10,14,42,0.95)';
    ctx.fillRect(panelX, panelY, panelW, panelH);
    ctx.strokeStyle = 'rgba(255,90,78,0.8)';
    ctx.lineWidth = 3;
    ctx.strokeRect(panelX, panelY, panelW, panelH);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `bold 58px ${FONT_DISPLAY}`;
    ctx.fillStyle = '#ff8a7a';
    ctx.fillText('GAME OVER', WIDTH / 2, panelY + 62);
    ctx.font = `bold 20px ${FONT}`;
    ctx.fillStyle = PALETTE.hudDim;
    ctx.fillText(
      state.overReason === 'tree' ? 'The Last Tree has fallen.' : 'The gardener has fallen.',
      WIDTH / 2,
      panelY + 108,
    );
    ctx.font = `bold 16px ${FONT}`;
    ctx.fillStyle = PALETTE.hudDim;
    ctx.fillText('FINAL SCORE', WIDTH / 2, panelY + 152);
    ctx.font = `bold 56px ${FONT_DISPLAY}`;
    ctx.fillStyle = PALETTE.hudText;
    ctx.fillText(String(state.score), WIDTH / 2, panelY + 198);
    ctx.font = `bold 19px ${FONT}`;
    ctx.fillStyle = PALETTE.hudText;
    ctx.fillText(`Wave reached  ${Math.max(1, state.wave)}      Kills  ${state.kills}`, WIDTH / 2, panelY + 254);
    ctx.fillStyle = best > 0 && state.score >= best ? PALETTE.bloom : PALETTE.hudDim;
    ctx.fillText(
      state.score >= best && state.score > 0 ? `NEW BEST!  ${state.score}` : `Best score  ${best}`,
      WIDTH / 2,
      panelY + 288,
    );
    ctx.globalAlpha = 0.6 + 0.4 * Math.sin(time * 2.4);
    ctx.fillStyle = PALETTE.hudDim;
    ctx.font = `bold 18px ${FONT}`;
    ctx.fillText('PRESS R  or  CLICK  to play again', WIDTH / 2, panelY + 336);
    ctx.globalAlpha = 1;
  }

  /** Paint one frame. `screen` is title | play | paused | over. */
  function draw(state, screen, best) {
    fit();
    const time = state.time;
    ctx.save();
    if (state.shake > 0) {
      const magnitude = state.shake * 14;
      ctx.translate(Math.sin(time * 91) * magnitude, Math.cos(time * 83) * magnitude);
    }
    drawBackground(time);
    drawFireflies(state, time);
    if (screen === SCREEN_OVER) {
      // The panel owns the centre: the tree stays out of the frame entirely,
      // so no canopy hump ever straddles the panel's edge.
      drawGameOver(state, best, time);
    } else {
      drawTree(state, time);
      drawPickups(state, time);
      for (const enemy of state.enemies) drawEnemy(enemy, time);
      drawBullets(state);
      drawParticles(state);
      if (screen !== SCREEN_TITLE) drawPlayer(state, time);
      drawPopups(state);
      if (screen === SCREEN_TITLE) drawTitle(state, best, time);
      else drawHud(state, best);
      if (screen === SCREEN_PAUSED) drawPaused();
    }
    ctx.restore();
  }

  return { draw, fit };
}
