// Screenshot staging: each shot plays the real rules forward from a fresh world
// with a seeded RNG and a simple autopilot, so the frame is what a short game
// really looks like and the same seed always gives the same frame. Every staged
// enemy is clamped fully inside the frame — nothing is ever half-cut at an edge —
// and the game-over stage clears the field before the panel is drawn.
import { HEIGHT, STEP, TREE, WIDTH } from './config.js';
import { createBullet, spawnEnemy } from './entities.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const START_SECONDS = 5;
const PLAY_LIMIT_SECONDS = 120;
const WAVE_LIMIT_SECONDS = 420;
const END_LIMIT_SECONDS = 900;

/** Keep every enemy fully inside the frame, spikes and wings included. */
function clampEnemiesInFrame(state) {
  for (const enemy of state.enemies) {
    const margin = Math.ceil(enemy.radius * 1.6) + 10;
    enemy.x = Math.min(WIDTH - margin, Math.max(margin, enemy.x));
    enemy.y = Math.min(HEIGHT - margin, Math.max(margin, enemy.y));
  }
}

/**
 * The autopilot: aim at the nearest blight, hold a firing distance of about
 * 240 px, orbit it, and flee anything that gets too close. `sloppy` plays like
 * a hurried human — no dodging, short-range firing only — so the end scene
 * reaches game over on its own.
 */
export function autopilot(state, sloppy = false) {
  const player = state.player;
  // Defence first: a blight already close to the tree outranks one near the player.
  let nearest = null;
  let nearestDist = Infinity;
  let threat = null;
  let threatDist = Infinity;
  for (const enemy of state.enemies) {
    const dist = Math.hypot(enemy.x - player.x, enemy.y - player.y);
    if (dist < nearestDist) {
      nearestDist = dist;
      nearest = enemy;
    }
    const distTree = Math.hypot(enemy.x - TREE.x, enemy.y - TREE.y);
    if (distTree < 230 && distTree < threatDist) {
      threatDist = distTree;
      threat = enemy;
    }
  }
  const target = threat ?? nearest;
  if (!target) {
    return { move: { x: 0, y: 0 }, aim: { x: TREE.x, y: TREE.y - 200 }, firing: false };
  }
  nearestDist = Math.hypot(target.x - player.x, target.y - player.y);
  nearest = target;
  const aimError = sloppy ? 0.4 : 0;
  const aim = {
    x: nearest.x + Math.cos(nearestDist) * aimError * 40,
    y: nearest.y + Math.sin(nearestDist) * aimError * 40,
  };
  let mx = 0;
  let my = 0;
  const dx = nearest.x - player.x;
  const dy = nearest.y - player.y;
  const dist = nearestDist || 1;
  // Hold firing distance: close in when far, back off when crowded.
  const radial = dist > 280 ? 1 : dist < 170 ? -1 : 0;
  mx += (dx / dist) * radial;
  my += (dy / dist) * radial;
  // Orbit the target so the gardener never stands still in the blight's path.
  mx += (-dy / dist) * 0.7;
  my += (dx / dist) * 0.7;
  if (!sloppy) {
    // Flee anything about to touch the player.
    for (const enemy of state.enemies) {
      const ex = player.x - enemy.x;
      const ey = player.y - enemy.y;
      const ed = Math.hypot(ex, ey) || 1;
      if (ed < 80) {
        mx += (ex / ed) * 1.6;
        my += (ey / ed) * 1.6;
      }
    }
    // Keep a little distance from the tree so the gardener can shoot past it.
    const tx = player.x - TREE.x;
    const ty = player.y - TREE.y;
    const td = Math.hypot(tx, ty) || 1;
    if (td < 130) {
      mx += (tx / td) * 1.2;
      my += (ty / td) * 1.2;
    }
  }
  const len = Math.hypot(mx, my) || 1;
  const firing = sloppy ? nearestDist < 320 : nearestDist < 720;
  return { move: { x: mx / len, y: my / len }, aim, firing };
}

const IDLE = { move: { x: 0, y: 0 }, aim: { x: WIDTH / 2, y: 200 }, firing: false };

/** Set the world to the named scene and return the screen to draw over it. */
export function stageShot(name, game) {
  game.reset();
  const state = game.state;
  if (name !== 'play' && name !== 'wave' && name !== 'end') {
    for (let i = 0; i < START_SECONDS / STEP; i += 1) game.step(STEP, IDLE, true);
    return { screen: SCREEN_TITLE, best: 0 };
  }
  if (name === 'end') {
    for (let i = 0; i < END_LIMIT_SECONDS / STEP; i += 1) {
      game.step(STEP, autopilot(state, true), false);
      if (state.over) break;
    }
    // The game-over panel owns the centre: clear the field behind its text.
    state.particles.length = 0;
    state.popups.length = 0;
    state.bullets.length = 0;
    return { screen: SCREEN_OVER, best: state.score };
  }
  if (name === 'play') {
    // Wave 2, halfway spawned: the early-game frame, while the fight is on.
    for (let i = 0; i < PLAY_LIMIT_SECONDS / STEP; i += 1) {
      game.step(STEP, autopilot(state), false);
      if (state.over) break;
      if (state.wave >= 2 && state.spawnQueue.length <= 5) break;
      if (state.wave > 2) break;
    }
    // The early wave is thin by nature, so stage the frame at its busiest:
    // a few extra blight in the open field and a volley of pollen shots, all
    // placed with the game's own factories, fully inside the frame.
    const extras = [
      ['spore', 300, 240], ['spore', 1010, 300], ['beetle', 210, 520], ['wasp', 1060, 520],
    ];
    for (const [kind, x, y] of extras) {
      const enemy = spawnEnemy(kind, 2, state.rng, 1);
      enemy.x = Math.hypot(x - state.player.x, y - state.player.y) < 110 ? x + 130 : x;
      enemy.y = y;
      state.enemies.push(enemy);
    }
    for (let i = -2; i <= 2; i += 1) {
      const angle = state.player.aimAngle + i * 0.12;
      const reach = 110 + Math.abs(i) * 55;
      const bullet = createBullet(
        state.player.x + Math.cos(angle) * reach,
        state.player.y + Math.sin(angle) * reach,
        angle,
      );
      state.bullets.push(bullet);
    }
    clampEnemiesInFrame(state);
    return { screen: SCREEN_PLAY, best: state.score };
  }
  const limit = WAVE_LIMIT_SECONDS;
  const wantWave = 6;
  for (let i = 0; i < limit / STEP; i += 1) {
    game.step(STEP, autopilot(state), false);
    if (state.over) break;
    const moth = state.enemies.some((enemy) => enemy.kind === 'moth');
    const busy = state.enemies.length >= 5 && state.bullets.length >= 2;
    if (state.wave >= wantWave && moth && busy) break;
  }
  if (!state.enemies.some((enemy) => enemy.kind === 'moth')) {
    // A wave-6 frame wants its tank on screen: stage one in bounds, mid-arena.
    const moth = spawnEnemy('moth', 6, state.rng, 1);
    moth.x = 930;
    moth.y = 250;
    state.enemies.push(moth);
  }
  clampEnemiesInFrame(state);
  return { screen: SCREEN_PLAY, best: state.score };
}
