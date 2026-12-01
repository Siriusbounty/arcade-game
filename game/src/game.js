// NOVA ORCHARD's world: waves of blight march on the Last Tree, the firefly
// gardener shoots them down, and the score pays for risk — kills chain a combo
// multiplier, near-misses pay graze bonuses, and pickups drop from the fallen.
// The world is pure logic: no canvas, no audio here, so a bot can play it headless.
import {
  COMBO, GRAZE_SCORE, HEIGHT, PALETTE, PICKUP, PICKUP_DROP_CHANCE, PLAYER,
  TREE, WIDTH, spawnInterval, speedScale, waveRoster,
} from './config.js';
import {
  createBullet, createParticle, createPickup, createPlayer, createPopup,
  enemyColor, spawnEnemy, updateBullet, updateEnemy, updateParticle,
  updatePickup, updatePopup,
} from './entities.js';

export const EVENT_HIT = 1;
export const EVENT_OVER = 2;
export const EVENT_WAVE = 4;
export const EVENT_CLEAR = 8;
export const EVENT_TREE_HIT = 16;
export const EVENT_PICKUP = 32;

const WAVE_INTRO_SECONDS = 1.8;
const WAVE_CLEAR_SECONDS = 2.6;

export function createGame(rng) {
  const state = {
    rng,
    player: createPlayer(),
    treeHp: TREE.maxHp,
    score: 0,
    combo: 0,
    comboTimer: 0,
    wave: 0,
    wavePhase: 'intro',
    waveTimer: WAVE_INTRO_SECONDS,
    spawnQueue: [],
    spawnTimer: 0,
    enemies: [],
    bullets: [],
    particles: [],
    pickups: [],
    popups: [],
    kills: 0,
    lives: PLAYER.lives,
    time: 0,
    over: false,
    overReason: '',
    shake: 0,
    fireflies: [],
  };

  /** Twenty ambient fireflies drift the title screen; the game never uses Math.random. */
  function seedFireflies() {
    state.fireflies = [];
    for (let i = 0; i < 22; i += 1) {
      state.fireflies.push({
        x: rng.range(40, WIDTH - 40),
        y: rng.range(90, HEIGHT - 60),
        phase: rng.range(0, Math.PI * 2),
        speed: rng.range(0.3, 0.9),
        size: rng.range(1.5, 3.5),
      });
    }
  }

  function reset() {
    state.player = createPlayer();
    state.treeHp = TREE.maxHp;
    state.score = 0;
    state.combo = 0;
    state.comboTimer = 0;
    state.wave = 0;
    state.wavePhase = 'intro';
    state.waveTimer = WAVE_INTRO_SECONDS;
    state.spawnQueue = [];
    state.spawnTimer = 0;
    state.enemies = [];
    state.bullets = [];
    state.particles = [];
    state.pickups = [];
    state.popups = [];
    state.kills = 0;
    state.lives = PLAYER.lives;
    state.time = 0;
    state.over = false;
    state.overReason = '';
    state.shake = 0;
    seedFireflies();
  }

  function multiplier() {
    return 1 + Math.min(state.combo, 35) * COMBO.perKill;
  }

  function foesLeft() {
    return state.enemies.length + state.spawnQueue.length;
  }

  function beginWave(wave) {
    state.wave = wave;
    state.spawnQueue = waveRoster(wave);
    // Shuffle the queue so the wave never arrives in kind order.
    for (let i = state.spawnQueue.length - 1; i > 0; i -= 1) {
      const j = Math.floor(state.rng.next() * (i + 1));
      const tmp = state.spawnQueue[i];
      state.spawnQueue[i] = state.spawnQueue[j];
      state.spawnQueue[j] = tmp;
    }
    state.spawnTimer = 0.4;
    state.wavePhase = 'active';
  }

  function burst(x, y, color, count, speed) {
    state.particles.push(...createParticle(x, y, color, count, state.rng, speed));
  }

  function awardKill(enemy) {
    const gained = Math.round(enemy.score * multiplier());
    state.score += gained;
    state.combo += 1;
    state.comboTimer = COMBO.windowSeconds;
    state.kills += 1;
    state.popups.push(createPopup(enemy.x, enemy.y - enemy.radius, `+${gained}`, '#ffe27a'));
    burst(enemy.x, enemy.y, enemyColor(enemy.kind), enemy.kind === 'moth' ? 26 : 12, 200);
    if (state.rng.next() < PICKUP_DROP_CHANCE) {
      const roll = state.rng.next();
      const kind = roll < 0.34 ? 'heart' : roll < 0.67 ? 'rapid' : 'shield';
      state.pickups.push(createPickup(enemy.x, enemy.y, kind));
    }
  }

  function damageTree(enemy) {
    state.treeHp = Math.max(0, state.treeHp - enemy.treeDamage);
    burst(enemy.x, enemy.y, PALETTE.leaf, 10, 140);
    state.shake = 0.35;
    if (state.treeHp <= 0) endGame('tree');
  }

  function hurtPlayer(enemy) {
    const player = state.player;
    if (player.invulnerable > 0) return;
    if (player.shield) {
      player.shield = false;
      player.invulnerable = 1.2;
      burst(player.x, player.y, PALETTE.shield, 14, 220);
      state.popups.push(createPopup(player.x, player.y - 30, 'SHIELD!', PALETTE.shield));
      return;
    }
    state.lives -= 1;
    state.combo = 0;
    state.comboTimer = 0;
    player.invulnerable = PLAYER.invulnerableSeconds;
    state.shake = 0.5;
    burst(player.x, player.y, PALETTE.bloom, 18, 240);
    if (state.lives <= 0) {
      endGame('lives');
      return;
    }
    // Respawn on the far side of the tree from the nearest threat.
    let nearest = null;
    let nearestDist = Infinity;
    for (const foe of state.enemies) {
      const d = Math.hypot(foe.x - player.x, foe.y - player.y);
      if (d < nearestDist) {
        nearestDist = d;
        nearest = foe;
      }
    }
    const away = nearest ? Math.atan2(player.y - nearest.y, player.x - nearest.x) : -Math.PI / 2;
    player.x = Math.min(WIDTH - 60, Math.max(60, TREE.x + Math.cos(away) * 240));
    player.y = Math.min(HEIGHT - 60, Math.max(90, TREE.y + Math.sin(away) * 240));
  }

  function endGame(reason) {
    state.over = true;
    state.overReason = reason;
    state.wavePhase = 'over';
    burst(state.player.x, state.player.y, PALETTE.bloom, 30, 260);
  }

  function applyPickup(pickup) {
    const player = state.player;
    if (pickup.kind === 'heart') {
      if (state.lives < PLAYER.maxLives) {
        state.lives += 1;
        state.popups.push(createPopup(player.x, player.y - 30, '+1 LIFE', PALETTE.heart));
      } else {
        state.score += 500;
        state.popups.push(createPopup(player.x, player.y - 30, '+500', PALETTE.heart));
      }
    } else if (pickup.kind === 'rapid') {
      player.rapidTime = PICKUP.rapidSeconds;
      state.popups.push(createPopup(player.x, player.y - 30, 'RAPID FIRE!', PALETTE.rapid));
    } else {
      player.shield = true;
      player.shieldTime = PICKUP.shieldSeconds;
      state.popups.push(createPopup(player.x, player.y - 30, 'SHIELD!', PALETTE.shield));
    }
  }

  /** One fixed step. Returns an event bitmask for sounds and announcements. */
  function step(dt, control, attract) {
    state.time += dt;
    if (state.shake > 0) state.shake = Math.max(0, state.shake - dt);
    for (const fly of state.fireflies) {
      fly.x += Math.cos(state.time * fly.speed + fly.phase) * 14 * dt;
      fly.y += Math.sin(state.time * fly.speed * 1.3 + fly.phase * 2) * 10 * dt;
    }
    for (let i = state.particles.length - 1; i >= 0; i -= 1) {
      updateParticle(state.particles[i], dt);
      if (state.particles[i].life <= 0) state.particles.splice(i, 1);
    }
    for (let i = state.popups.length - 1; i >= 0; i -= 1) {
      updatePopup(state.popups[i], dt);
      if (state.popups[i].life <= 0) state.popups.splice(i, 1);
    }
    if (attract || state.over) return 0;

    let events = 0;
    const player = state.player;

    if (state.wavePhase === 'intro') {
      state.waveTimer -= dt;
      if (state.waveTimer <= 0) {
        beginWave(state.wave + 1);
        events |= EVENT_WAVE;
      }
    } else if (state.wavePhase === 'active') {
      if (state.spawnQueue.length > 0) {
        state.spawnTimer -= dt;
        if (state.spawnTimer <= 0) {
          const kind = state.spawnQueue.shift();
          state.enemies.push(spawnEnemy(kind, state.wave, state.rng, speedScale(state.wave)));
          state.spawnTimer = spawnInterval(state.wave);
        }
      } else if (state.enemies.length === 0) {
        const bonus = 250 * state.wave;
        state.score += bonus;
        state.popups.push(createPopup(TREE.x, TREE.y - TREE.canopy - 10, `WAVE CLEAR +${bonus}`, '#7fe8a4'));
        state.wavePhase = 'clear';
        state.waveTimer = WAVE_CLEAR_SECONDS;
        events |= EVENT_CLEAR;
      }
    } else if (state.wavePhase === 'clear') {
      state.waveTimer -= dt;
      if (state.waveTimer <= 0) {
        state.wavePhase = 'intro';
        state.waveTimer = WAVE_INTRO_SECONDS;
      }
    }

    // --- player ---
    player.aimAngle = Math.atan2(control.aim.y - player.y, control.aim.x - player.x);
    player.x = Math.min(WIDTH - player.radius, Math.max(player.radius, player.x + control.move.x * PLAYER.speed * dt));
    player.y = Math.min(HEIGHT - player.radius, Math.max(player.radius, player.y + control.move.y * PLAYER.speed * dt));
    // The tree is solid: the gardener walks around it, never through it.
    const treeDx = player.x - TREE.x;
    const treeDy = player.y - TREE.y;
    const treeDist = Math.hypot(treeDx, treeDy);
    const treeMin = TREE.radius + player.radius + 4;
    if (treeDist < treeMin && treeDist > 0) {
      player.x = TREE.x + (treeDx / treeDist) * treeMin;
      player.y = TREE.y + (treeDy / treeDist) * treeMin;
    }
    if (player.invulnerable > 0) player.invulnerable -= dt;
    if (player.rapidTime > 0) player.rapidTime -= dt;
    if (player.shieldTime > 0) {
      player.shieldTime -= dt;
      if (player.shieldTime <= 0) player.shield = false;
    }
    if (state.comboTimer > 0) {
      state.comboTimer -= dt;
      if (state.comboTimer <= 0) state.combo = 0;
    }
    player.fireCooldown -= dt;
    if (control.firing && player.fireCooldown <= 0) {
      const interval = player.rapidTime > 0 ? PLAYER.rapidInterval : PLAYER.fireInterval;
      player.fireCooldown = interval;
      const nose = player.radius + 8;
      state.bullets.push(createBullet(
        player.x + Math.cos(player.aimAngle) * nose,
        player.y + Math.sin(player.aimAngle) * nose,
        player.aimAngle,
      ));
    }

    // --- enemies ---
    for (let i = state.enemies.length - 1; i >= 0; i -= 1) {
      const enemy = state.enemies[i];
      updateEnemy(enemy, dt, player, state.time);
      const distPlayer = Math.hypot(enemy.x - player.x, enemy.y - player.y);
      if (!enemy.grazed && distPlayer < PLAYER.grazeRadius && distPlayer > enemy.radius + player.radius + 4) {
        enemy.grazed = true;
        const gained = Math.round(GRAZE_SCORE * multiplier());
        state.score += gained;
        state.popups.push(createPopup(player.x, player.y - 34, `GRAZE +${gained}`, '#aab4d6'));
      }
      if (distPlayer < enemy.radius + player.radius - 2) {
        if (enemy.kind === 'beetle' || enemy.kind === 'wasp') {
          hurtPlayer(enemy);
          state.enemies.splice(i, 1);
          burst(enemy.x, enemy.y, enemyColor(enemy.kind), 10, 180);
          if (state.over) return events | EVENT_HIT | EVENT_OVER;
          events |= EVENT_HIT;
          continue;
        }
      }
      const distTree = Math.hypot(enemy.x - TREE.x, enemy.y - TREE.y);
      if (distTree < TREE.radius + enemy.radius * 0.55) {
        damageTree(enemy);
        state.enemies.splice(i, 1);
        events |= EVENT_TREE_HIT;
        if (state.over) return events | EVENT_OVER;
      }
    }

    // --- bullets ---
    for (let i = state.bullets.length - 1; i >= 0; i -= 1) {
      const bullet = state.bullets[i];
      updateBullet(bullet, dt);
      if (bullet.life <= 0 || bullet.x < -20 || bullet.x > WIDTH + 20 || bullet.y < -20 || bullet.y > HEIGHT + 20) {
        state.bullets.splice(i, 1);
        continue;
      }
      for (let j = state.enemies.length - 1; j >= 0; j -= 1) {
        const enemy = state.enemies[j];
        const dist = Math.hypot(bullet.x - enemy.x, bullet.y - enemy.y);
        if (dist < bullet.radius + enemy.radius) {
          state.bullets.splice(i, 1);
          enemy.hp -= 1;
          enemy.flash = 0.12;
          burst(bullet.x, bullet.y, '#ffffff', 3, 90);
          if (enemy.hp <= 0) {
            awardKill(enemy);
            state.enemies.splice(j, 1);
          }
          break;
        }
      }
    }

    // --- pickups ---
    for (let i = state.pickups.length - 1; i >= 0; i -= 1) {
      const pickup = state.pickups[i];
      updatePickup(pickup, dt, player);
      if (pickup.life <= 0) {
        state.pickups.splice(i, 1);
        continue;
      }
      if (Math.hypot(pickup.x - player.x, pickup.y - player.y) < PICKUP.collectRadius) {
        applyPickup(pickup);
        state.pickups.splice(i, 1);
        events |= EVENT_PICKUP;
      }
    }

    return events;
  }

  reset();
  return { state, reset, step, multiplier, foesLeft };
}
