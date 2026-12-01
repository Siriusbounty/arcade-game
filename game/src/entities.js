// Entities: the firefly gardener, the four blight kinds, pollen bullets, spark
// particles, pickups and floating score popups. Factories build them; the update
// functions move them; game.js decides what they mean to each other.
import { ENEMIES, HEIGHT, PALETTE, PLAYER, TREE, WIDTH } from './config.js';

export function createPlayer() {
  return {
    x: WIDTH / 2,
    y: TREE.y + 190,
    radius: PLAYER.radius,
    aimAngle: -Math.PI / 2,
    fireCooldown: 0,
    invulnerable: 0,
    shield: false,
    shieldTime: 0,
    rapidTime: 0,
    alive: true,
  };
}

/** Spawn one enemy of `kind` just inside a random arena edge, never clipped. */
export function spawnEnemy(kind, wave, rng, speedScale) {
  const def = ENEMIES[kind];
  // Spawn fully inside the arena, spikes and wings included, never half-cut.
  const margin = Math.ceil(def.radius * 1.7) + 4;
  const edge = rng.int(0, 3);
  let x;
  let y;
  if (edge === 0) { x = rng.range(margin, WIDTH - margin); y = margin; }
  else if (edge === 1) { x = rng.range(margin, WIDTH - margin); y = HEIGHT - margin; }
  else if (edge === 2) { x = margin; y = rng.range(margin, HEIGHT - margin); }
  else { x = WIDTH - margin; y = rng.range(margin, HEIGHT - margin); }
  return {
    kind,
    x,
    y,
    radius: def.radius,
    hp: def.hp,
    maxHp: def.hp,
    speed: def.speed * speedScale,
    score: def.score,
    treeDamage: def.treeDamage,
    phase: rng.range(0, Math.PI * 2),
    grazed: false,
    flash: 0,
    wobble: rng.range(0.6, 1.4),
  };
}

export function createBullet(x, y, angle) {
  return {
    x,
    y,
    vx: Math.cos(angle) * PLAYER.bulletSpeed,
    vy: Math.sin(angle) * PLAYER.bulletSpeed,
    radius: PLAYER.bulletRadius,
    life: 1.1,
  };
}

export function createParticle(x, y, color, count, rng, speed = 160) {
  const particles = [];
  for (let i = 0; i < count; i += 1) {
    const angle = rng.range(0, Math.PI * 2);
    const velocity = rng.range(speed * 0.3, speed);
    particles.push({
      x,
      y,
      vx: Math.cos(angle) * velocity,
      vy: Math.sin(angle) * velocity,
      radius: rng.range(2, 5),
      life: rng.range(0.35, 0.8),
      maxLife: 0.8,
      color,
    });
  }
  return particles;
}

export function createPickup(x, y, kind) {
  return { x, y, kind, vx: 0, vy: 26, life: 12, bob: 0 };
}

export function createPopup(x, y, text, color) {
  return { x, y, text, color, life: 1.1, maxLife: 1.1 };
}

/** Steer an enemy one step toward its target; wasps zigzag, moths lumber. */
export function updateEnemy(enemy, dt, player, time) {
  const target = enemy.kind === 'beetle' ? player : TREE;
  const dx = target.x - enemy.x;
  const dy = target.y - enemy.y;
  const dist = Math.hypot(dx, dy) || 1;
  let angle = Math.atan2(dy, dx);
  if (enemy.kind === 'wasp') {
    angle += Math.sin(time * 5 + enemy.phase) * 0.7 * enemy.wobble;
  } else if (enemy.kind === 'spore') {
    angle += Math.sin(time * 1.7 + enemy.phase) * 0.25;
  }
  enemy.x += Math.cos(angle) * enemy.speed * dt;
  enemy.y += Math.sin(angle) * enemy.speed * dt;
  // The blight never leaves the arena: it slides along the edge instead.
  // The margin covers spikes and wings, so no sprite is ever half-cut.
  const edge = enemy.radius * 1.7;
  enemy.x = Math.min(WIDTH - edge, Math.max(edge, enemy.x));
  enemy.y = Math.min(HEIGHT - edge, Math.max(edge, enemy.y));
  if (enemy.flash > 0) enemy.flash -= dt;
}

export function updateBullet(bullet, dt) {
  bullet.x += bullet.vx * dt;
  bullet.y += bullet.vy * dt;
  bullet.life -= dt;
}

export function updateParticle(particle, dt) {
  particle.x += particle.vx * dt;
  particle.y += particle.vy * dt;
  particle.vx *= 1 - 2.2 * dt;
  particle.vy *= 1 - 2.2 * dt;
  particle.life -= dt;
}

export function updatePickup(pickup, dt, player) {
  pickup.bob += dt;
  const dx = player.x - pickup.x;
  const dy = player.y - pickup.y;
  const dist = Math.hypot(dx, dy) || 1;
  if (dist < 110) {
    pickup.vx = (dx / dist) * 260;
    pickup.vy = (dy / dist) * 260;
  } else {
    pickup.vx *= 1 - 3 * dt;
    pickup.vy = 26;
  }
  pickup.x += pickup.vx * dt;
  pickup.y += pickup.vy * dt;
  pickup.life -= dt;
}

export function updatePopup(popup, dt) {
  popup.y -= 42 * dt;
  popup.life -= dt;
}

/** A soft glow colour per enemy kind, used by the renderer and the burst. */
export function enemyColor(kind) {
  if (kind === 'spore') return PALETTE.spore;
  if (kind === 'beetle') return PALETTE.beetle;
  if (kind === 'wasp') return PALETTE.wasp;
  return PALETTE.moth;
}
