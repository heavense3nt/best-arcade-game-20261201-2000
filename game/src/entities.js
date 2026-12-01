// Entitas game: pemain, peluru, musuh, ember bintang, power-up, partikel,
// dan teks skor melayang. Tiap factory mengembalikan objek polos; tiap
// update menggerakkan satu daftar dan melaporkan kejadian ke dunia.

import { ENEMIES, PALETTE, PLAYER, POWERUPS, VIEW } from './config.js';
import { chance, pick, range } from './random.js';

export function makePlayer() {
  return {
    x: VIEW.width / 2,
    y: VIEW.height - 110,
    vx: 0,
    vy: 0,
    radius: PLAYER.radius,
    lives: PLAYER.startLives,
    invulnerableUntil: 0,
    fireCooldown: 0,
    wingPhase: 0,
    trail: [],
    powerups: { triple: 0, shield: 0, magnet: 0, slow: 0 },
  };
}

export function makeBullet(x, y, vx, vy) {
  return { x, y, vx, vy, radius: PLAYER.bulletRadius, dead: false };
}

export function firePlayerBullets(player, bullets) {
  const spread = player.powerups.triple > 0 ? [-140, 0, 140] : [0];
  for (const vx of spread) {
    bullets.push(makeBullet(player.x, player.y - 24, vx, -PLAYER.bulletSpeed));
  }
}

export function spawnEnemy(rng, kind, wave, speedScale, x) {
  const spec = ENEMIES[kind];
  return {
    kind,
    x: x ?? range(rng, 40, VIEW.width - 40),
    y: -40,
    vx: 0,
    vy: spec.fall * speedScale,
    radius: spec.radius,
    hp: spec.hp,
    maxHp: spec.hp,
    score: spec.score,
    wobble: spec.wobble,
    phase: range(rng, 0, Math.PI * 2),
    t: 0,
    state: 'fall',
    stateT: 0,
    diveX: 0,
    diveY: 0,
    nearMissed: false,
    flash: 0,
    dead: false,
  };
}

export function spawnBoss(rng, wave, speedScale) {
  const boss = spawnEnemy(rng, 'boss', wave, speedScale, VIEW.width / 2);
  boss.y = -90;
  boss.hp = ENEMIES.boss.hp + Math.floor(wave / 5) * 6;
  boss.maxHp = boss.hp;
  return boss;
}

export function spawnEmber(rng, x, y, big) {
  return {
    x: x ?? range(rng, 40, VIEW.width - 40),
    y: y ?? -20,
    vy: range(rng, 55, 95),
    vx: range(rng, -14, 14),
    radius: big ? 13 : 9,
    value: big ? 3 : 1,
    phase: range(rng, 0, Math.PI * 2),
    dead: false,
  };
}

export function spawnPowerup(rng, x, y) {
  return {
    kind: pick(rng, POWERUPS.kinds),
    x,
    y,
    vy: 70,
    radius: 16,
    phase: range(rng, 0, Math.PI * 2),
    dead: false,
  };
}

export function spawnBurst(particles, x, y, color, count, speed) {
  for (let i = 0; i < count; i += 1) {
    const a = Math.random() * Math.PI * 2;
    const s = speed * (0.3 + Math.random() * 0.7);
    particles.push({
      x, y,
      vx: Math.cos(a) * s,
      vy: Math.sin(a) * s,
      life: 0.5 + Math.random() * 0.5,
      age: 0,
      size: 2 + Math.random() * 3.5,
      color,
      drag: 0.92,
    });
  }
}

export function spawnPopup(popups, x, y, text, color) {
  popups.push({ x, y, text, color: color || PALETTE.text, age: 0, life: 1.1 });
}

function dist2(ax, ay, bx, by) {
  const dx = ax - bx;
  const dy = ay - by;
  return dx * dx + dy * dy;
}

export function circlesHit(a, b) {
  const r = a.radius + b.radius;
  return dist2(a.x, a.y, b.x, b.y) < r * r;
}

// Gerakkan pemain dari input; mouse menggeser kapal ke pointer bila aktif.
export function updatePlayer(player, input, dt, now) {
  const axis = input.axis();
  player.vx = axis.x * PLAYER.speed;
  player.vy = axis.y * PLAYER.speed;
  if (input.pointerActive && !input.left && !input.right && !input.up && !input.down) {
    const dx = input.pointerX - player.x;
    const dy = input.pointerY - player.y;
    const d = Math.hypot(dx, dy);
    if (d > 6) {
      player.vx = (dx / d) * Math.min(PLAYER.speed, d * 8);
      player.vy = (dy / d) * Math.min(PLAYER.speed, d * 8);
    } else {
      player.vx = 0;
      player.vy = 0;
    }
  }
  player.x = Math.max(28, Math.min(VIEW.width - 28, player.x + player.vx * dt));
  player.y = Math.max(VIEW.hudHeight + 30, Math.min(VIEW.floor - 20, player.y + player.vy * dt));
  player.wingPhase += dt * 14;
  player.fireCooldown = Math.max(0, player.fireCooldown - dt);
  player.trail.push({ x: player.x, y: player.y + 16, age: 0 });
  if (player.trail.length > 14) player.trail.shift();
  for (const t of player.trail) t.age += dt;
  for (const key of Object.keys(player.powerups)) {
    if (key === 'shield') continue;
    player.powerups[key] = Math.max(0, player.powerups[key] - dt);
  }
  return now < player.invulnerableUntil;
}

export function updateBullets(bullets, dt) {
  for (const b of bullets) {
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    if (b.y < -20 || b.x < -20 || b.x > VIEW.width + 20) b.dead = true;
  }
}

// Musuh: jatuh, bergoyang, atau — untuk penyelam — berhenti lalu menukik.
export function updateEnemy(e, player, dt) {
  e.t += dt;
  e.flash = Math.max(0, e.flash - dt);
  if (e.kind === 'weaver') {
    e.x += Math.sin(e.t * 2.4 + e.phase) * e.wobble * dt;
    e.y += e.vy * dt;
  } else if (e.kind === 'diver') {
    if (e.state === 'fall') {
      e.y += e.vy * dt;
      if (e.y > 150) { e.state = 'aim'; e.stateT = 0; }
    } else if (e.state === 'aim') {
      e.stateT += dt;
      e.x += Math.sin(e.t * 6) * 8 * dt;
      if (e.stateT > 0.7) {
        e.state = 'dive';
        const dx = player.x - e.x;
        const dy = player.y - e.y;
        const d = Math.hypot(dx, dy) || 1;
        e.diveX = (dx / d) * 460;
        e.diveY = (dy / d) * 460;
      }
    } else {
      e.x += e.diveX * dt;
      e.y += e.diveY * dt;
    }
  } else if (e.kind === 'boss') {
    e.y = Math.min(e.y + e.vy * dt, 130);
    e.x = VIEW.width / 2 + Math.sin(e.t * 0.8) * 260;
  } else {
    e.x += Math.sin(e.t * 1.8 + e.phase) * e.wobble * dt;
    e.y += e.vy * dt;
  }
  if (e.y > VIEW.height + 80 || e.x < -90 || e.x > VIEW.width + 90) e.dead = true;
}

export function updateEmber(m, player, magnet, dt) {
  m.phase += dt * 4;
  if (magnet) {
    const dx = player.x - m.x;
    const dy = player.y - m.y;
    const d = Math.hypot(dx, dy) || 1;
    if (d < 260) {
      m.x += (dx / d) * 320 * dt;
      m.y += (dy / d) * 320 * dt;
    }
  }
  m.x += m.vx * dt + Math.sin(m.phase) * 12 * dt;
  m.y += m.vy * dt;
  if (m.y > VIEW.height + 30) m.dead = true;
}

export function updatePowerup(p, dt) {
  p.phase += dt * 3;
  p.y += p.vy * dt;
  if (p.y > VIEW.height + 30) p.dead = true;
}

export function updateParticles(particles, dt) {
  for (const p of particles) {
    p.age += dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vx *= p.drag;
    p.vy *= p.drag;
  }
}

export function updatePopups(popups, dt) {
  for (const p of popups) {
    p.age += dt;
    p.y -= 34 * dt;
  }
}

export function sweep(list) {
  return list.filter((e) => !e.dead);
}

// Peluru mengenai musuh; kembalikan daftar musuh yang hancur.
export function bulletHits(bullets, enemies, onHit) {
  const destroyed = [];
  for (const b of bullets) {
    if (b.dead) continue;
    for (const e of enemies) {
      if (e.dead) continue;
      if (circlesHit(b, e)) {
        b.dead = true;
        e.hp -= 1;
        e.flash = 0.12;
        onHit(e, b);
        if (e.hp <= 0) {
          e.dead = true;
          destroyed.push(e);
        }
        break;
      }
    }
  }
  return destroyed;
}

// Musuh yang lewat dekat tanpa menyentuh memberi bonus risiko sekali saja.
export function checkNearMiss(player, enemies, onNearMiss) {
  for (const e of enemies) {
    if (e.dead || e.nearMissed || e.kind === 'boss') continue;
    const d = Math.hypot(e.x - player.x, e.y - player.y);
    if (e.y > player.y + 10 && d < player.radius + e.radius + 26) {
      e.nearMissed = true;
      onNearMiss(e);
    }
  }
}
