// Dunia game: mesin state (judul, main, jeda, game over), wave dan spawn,
// skor, kombo, nyawa, power-up, dan skor terbaik yang tersimpan.
// Render hanya membaca state ini; input hanya mengubahnya lewat sini.

import {
  ENEMIES, PALETTE, PLAYER, POWERUPS, SCORING, STORAGE_KEY, VIEW, waveBudget,
} from './config.js';
import { chance, makeRng, range } from './random.js';
import {
  checkNearMiss, firePlayerBullets, makePlayer, spawnBoss, spawnBurst,
  spawnEmber, spawnEnemy, spawnPopup, spawnPowerup, sweep, updateBullets,
  updateEmber, updateEnemy, updateParticles, updatePlayer, updatePopups,
  updatePowerup, bulletHits, circlesHit,
} from './entities.js';

export function loadBest() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    const n = raw === null ? 0 : parseInt(raw, 10);
    return Number.isFinite(n) ? n : 0;
  } catch {
    return 0;
  }
}

export function saveBest(score) {
  try {
    window.localStorage.setItem(STORAGE_KEY, String(score));
  } catch {
    // Penyimpanan boleh gagal (mode privat): skor terbaik sesi tetap jalan.
  }
}

export function createWorld(rngSeed) {
  const rng = makeRng(rngSeed || (Date.now() % 2147483647));
  const world = {
    rng,
    state: 'title',
    time: 0,
    score: 0,
    best: loadBest(),
    wave: 0,
    lives: PLAYER.startLives,
    combo: 0,
    comboTimer: 0,
    comboBest: 0,
    kills: 0,
    embersCaught: 0,
    player: makePlayer(),
    bullets: [],
    enemies: [],
    embers: [],
    powerups: [],
    particles: [],
    popups: [],
    stars: [],
    spawnQueue: [],
    spawnTimer: 0,
    emberTimer: 2,
    banner: '',
    bannerUntil: 0,
    shake: 0,
    slowmo: 0,
    boss: null,
    newBest: false,
    flashRed: 0,
    stats: { shots: 0, hits: 0 },
  };
  for (let i = 0; i < 110; i += 1) {
    world.stars.push({
      x: rng() * VIEW.width,
      y: rng() * VIEW.height,
      size: 0.6 + rng() * 1.8,
      twinkle: rng() * Math.PI * 2,
      speed: 6 + rng() * 18,
    });
  }
  return world;
}

export function startRun(world, audio) {
  world.state = 'playing';
  world.time = 0;
  world.score = 0;
  world.wave = 0;
  world.lives = PLAYER.startLives;
  world.combo = 0;
  world.comboTimer = 0;
  world.comboBest = 0;
  world.kills = 0;
  world.embersCaught = 0;
  world.player = makePlayer();
  world.bullets = [];
  world.enemies = [];
  world.embers = [];
  world.powerups = [];
  world.particles = [];
  world.popups = [];
  world.spawnQueue = [];
  world.boss = null;
  world.newBest = false;
  world.slowmo = 0;
  world.flashRed = 0;
  world.stats = { shots: 0, hits: 0 };
  world.player.invulnerableUntil = 1.2;
  if (audio) audio.startMusic();
  nextWave(world);
}

function nextWave(world) {
  world.wave += 1;
  const budget = waveBudget(world.wave);
  world.spawnQueue = [];
  const kinds = [];
  for (let i = 0; i < budget.shards; i += 1) kinds.push('shard');
  for (let i = 0; i < budget.weavers; i += 1) kinds.push('weaver');
  for (let i = 0; i < budget.splitters; i += 1) kinds.push('splitter');
  for (let i = 0; i < budget.divers; i += 1) kinds.push('diver');
  // Acak urutan spawn supaya tiap wave terasa beda.
  for (let i = kinds.length - 1; i > 0; i -= 1) {
    const j = Math.floor(world.rng() * (i + 1));
    [kinds[i], kinds[j]] = [kinds[j], kinds[i]];
  }
  world.spawnQueue = kinds;
  world.spawnTimer = 0.4;
  world.banner = budget.boss > 0 ? `WAVE ${world.wave} — BATU RAKSASA DATANG` : `WAVE ${world.wave}`;
  world.bannerUntil = world.time + 2.4;
  if (budget.boss > 0) {
    world.boss = spawnBoss(world.rng, world.wave, budget.speedScale);
    world.enemies.push(world.boss);
  }
}

function addScore(world, points, x, y, label) {
  world.score += points;
  if (label) spawnPopup(world.popups, x, y, label, PALETTE.ember);
}

function breakCombo(world) {
  world.combo = 0;
  world.comboTimer = 0;
}

function catchEmber(world, ember, audio) {
  ember.dead = true;
  world.embersCaught += 1;
  world.combo = Math.min(SCORING.comboMax, world.combo + 1);
  world.comboTimer = SCORING.comboWindow;
  world.comboBest = Math.max(world.comboBest, world.combo);
  const points = SCORING.ember * ember.value * world.combo;
  addScore(world, points, ember.x, ember.y, `+${points}`);
  spawnBurst(world.particles, ember.x, ember.y, PALETTE.ember, 8, 120);
  if (audio) audio.ember(world.combo);
}

function applyPowerup(world, kind, audio) {
  const p = world.player.powerups;
  if (kind === 'shield') {
    p.shield = 1;
  } else {
    p[kind] = POWERUPS.duration[kind];
  }
  spawnPopup(world.popups, world.player.x, world.player.y - 34, POWERUPS.labels[kind], PALETTE.shield);
  if (audio) audio.powerup();
}

function destroyEnemy(world, enemy, audio, byBullet) {
  world.kills += 1;
  const color = enemy.kind === 'boss' ? PALETTE.bossCore
    : enemy.kind === 'weaver' ? PALETTE.weaver
    : enemy.kind === 'splitter' ? PALETTE.splitter
    : enemy.kind === 'diver' ? PALETTE.diver : PALETTE.shard;
  spawnBurst(world.particles, enemy.x, enemy.y, color, enemy.kind === 'boss' ? 60 : 18, enemy.kind === 'boss' ? 320 : 220);
  addScore(world, enemy.score, enemy.x, enemy.y, `+${enemy.score}`);
  if (audio) audio.explode(enemy.kind === 'boss' || enemy.kind === 'splitter');
  if (enemy.kind === 'splitter') {
    for (const dx of [-26, 26]) {
      const mini = spawnEnemy(world.rng, 'miniShard', world.wave, 1, enemy.x + dx);
      mini.y = enemy.y;
      world.enemies.push(mini);
    }
  }
  if (enemy.kind === 'boss') {
    world.boss = null;
    world.shake = 14;
    addScore(world, SCORING.waveClear * world.wave, enemy.x, enemy.y - 40, `BONUS BOSS +${SCORING.waveClear * world.wave}`);
    for (let i = 0; i < 4; i += 1) world.embers.push(spawnEmber(world.rng, range(world.rng, 80, VIEW.width - 80), range(world.rng, 60, 200), true));
  }
  if (byBullet && chance(world.rng, POWERUPS.dropChance)) {
    world.powerups.push(spawnPowerup(world.rng, enemy.x, enemy.y));
  }
  if (chance(world.rng, 0.3)) {
    world.embers.push(spawnEmber(world.rng, enemy.x, enemy.y, false));
  }
}

function hurtPlayer(world, audio) {
  const p = world.player;
  if (world.time < p.invulnerableUntil) return;
  if (p.powerups.shield > 0) {
    p.powerups.shield = 0;
    p.invulnerableUntil = world.time + 1.2;
    spawnBurst(world.particles, p.x, p.y, PALETTE.shield, 24, 260);
    spawnPopup(world.popups, p.x, p.y - 34, 'PERISAI PECAH', PALETTE.shield);
    if (audio) audio.hitEnemy();
    return;
  }
  world.lives -= 1;
  world.shake = 12;
  world.flashRed = 0.35;
  breakCombo(world);
  spawnBurst(world.particles, p.x, p.y, PALETTE.danger, 30, 300);
  if (audio) audio.hurt();
  if (world.lives <= 0) {
    gameOver(world, audio);
    return;
  }
  p.invulnerableUntil = world.time + PLAYER.invulnerableFor;
  p.x = VIEW.width / 2;
  p.y = VIEW.height - 110;
}

function gameOver(world, audio) {
  world.state = 'gameover';
  world.newBest = world.score > world.best;
  if (world.newBest) {
    world.best = world.score;
    saveBest(world.score);
  }
  spawnBurst(world.particles, world.player.x, world.player.y, PALETTE.playerGlow, 50, 340);
  if (audio) {
    audio.stopMusic();
    audio.gameOver();
  }
}

export function updateWorld(world, input, audio, rawDt) {
  const dt = rawDt * (world.slowmo > 0 ? 0.45 : 1);
  world.time += dt;
  world.shake = Math.max(0, world.shake - rawDt * 26);
  world.flashRed = Math.max(0, world.flashRed - rawDt);
  world.slowmo = Math.max(0, world.slowmo - rawDt);

  for (const s of world.stars) {
    s.y += s.speed * dt * 0.4;
    s.twinkle += dt * 2;
    if (s.y > VIEW.height) { s.y = -2; s.x = world.rng() * VIEW.width; }
  }
  updateParticles(world.particles, dt);
  updatePopups(world.popups, dt);
  world.particles = sweep(world.particles);
  world.popups = sweep(world.popups);

  if (world.state !== 'playing') return;

  if (world.comboTimer > 0) {
    world.comboTimer -= dt;
    if (world.comboTimer <= 0) world.combo = 0;
  }
  if (world.player.powerups.slow > 0) world.slowmo = Math.max(world.slowmo, 0.1);

  const firing = input.isFiring();
  updatePlayer(world.player, input, dt, world.time);
  if (firing && world.player.fireCooldown <= 0) {
    world.player.fireCooldown = PLAYER.fireInterval;
    firePlayerBullets(world.player, world.bullets);
    world.stats.shots += 1;
    if (audio) audio.shoot();
  }

  // Spawn wave: satu musuh tiap interval, makin cepat di wave tinggi.
  const budget = waveBudget(world.wave);
  if (world.spawnQueue.length > 0) {
    world.spawnTimer -= dt;
    if (world.spawnTimer <= 0) {
      const kind = world.spawnQueue.shift();
      world.enemies.push(spawnEnemy(world.rng, kind, world.wave, budget.speedScale));
      world.spawnTimer = Math.max(0.35, 1.05 - world.wave * 0.06);
    }
  }

  // Ember bintang jatuh sendiri, makin sering di wave tinggi.
  world.emberTimer -= dt;
  if (world.emberTimer <= 0) {
    world.embers.push(spawnEmber(world.rng));
    world.emberTimer = 1.6 / budget.emberRate + world.rng() * 0.8;
  }

  updateBullets(world.bullets, dt);
  for (const e of world.enemies) updateEnemy(e, world.player, dt);
  const magnet = world.player.powerups.magnet > 0;
  for (const m of world.embers) updateEmber(m, world.player, magnet, dt);
  for (const p of world.powerups) updatePowerup(p, dt);

  const destroyed = bulletHits(world.bullets, world.enemies, (e) => {
    world.stats.hits += 1;
    if (audio) audio.hitEnemy();
  });
  for (const e of destroyed) destroyEnemy(world, e, audio, true);

  checkNearMiss(world.player, world.enemies, (e) => {
    addScore(world, SCORING.nearMiss, e.x, e.y - 20, `RISIKO +${SCORING.nearMiss}`);
    if (audio) audio.nearMiss();
  });

  // Tabrakan musuh dengan pemain.
  for (const e of world.enemies) {
    if (e.dead) continue;
    if (circlesHit(e, world.player)) {
      e.dead = true;
      if (e.kind !== 'boss') destroyEnemy(world, e, audio, false);
      hurtPlayer(world, audio);
      if (world.state !== 'playing') break;
    }
  }

  // Tangkap ember dan power-up.
  for (const m of world.embers) {
    if (!m.dead && circlesHit(m, world.player)) catchEmber(world, m, audio);
  }
  for (const p of world.powerups) {
    if (!p.dead && circlesHit(p, world.player)) {
      p.dead = true;
      applyPowerup(world, p.kind, audio);
    }
  }

  world.bullets = sweep(world.bullets);
  world.enemies = sweep(world.enemies);
  world.embers = sweep(world.embers);
  world.powerups = sweep(world.powerups);

  // Wave selesai: antrean habis, musuh habis, bukan wave boss yang masih hidup.
  if (world.spawnQueue.length === 0 && world.enemies.length === 0 && world.boss === null) {
    const bonus = SCORING.waveClear * world.wave;
    addScore(world, bonus, VIEW.width / 2, 300, `WAVE ${world.wave} SELESAI +${bonus}`);
    if (audio) audio.waveClear();
    if (world.lives < PLAYER.maxLives && world.wave % 3 === 0) {
      world.lives += 1;
      spawnPopup(world.popups, VIEW.width / 2, 340, '+1 NYAWA', PALETTE.playerGlow);
    }
    nextWave(world);
  }
}

// Aksi sekali-tekan dari layar judul / jeda / game over.
export function handleActions(world, input, audio) {
  if (input.consume('mute') && audio) {
    audio.ensure();
    audio.setMuted(!audio.muted);
  }
  if (world.state === 'title') {
    if (input.consume('start')) startRun(world, audio);
    return;
  }
  if (world.state === 'playing') {
    // Spasi juga terdaftar sebagai 'start': buang antrean itu selama main
    // supaya game over nanti tidak langsung me-restart sendiri.
    input.consume('start');
    if (input.consume('restart')) {
      input.clearPressed();
      startRun(world, audio);
      return;
    }
    if (input.consume('pause')) {
      world.state = 'paused';
      input.clearPressed();
      if (audio) audio.stopMusic();
    }
    return;
  }
  if (world.state === 'paused') {
    if (input.consume('pause') || input.consume('start')) {
      world.state = 'playing';
      if (audio) audio.startMusic();
    }
    return;
  }
  if (world.state === 'gameover') {
    if (input.consume('start') || input.consume('restart')) {
      input.clearPressed();
      startRun(world, audio);
    }
  }
}

// Hook debug untuk play-test dan tangkapan layar: memanggil fungsi game asli,
// bukan menggambar ulang — yang tampil tetap render dari kode game sendiri.
export function debugWorld(world, audio) {
  return {
    state: () => world.state,
    score: () => world.score,
    lives: () => world.lives,
    wave: () => world.wave,
    enemies: () => world.enemies.length,
    start: () => startRun(world, audio),
    setScore: (n) => { world.score = n; },
    setWave: (n) => { world.wave = n; },
    hurt: () => hurtPlayer(world, audio),
    spawnWave: (kind, count) => {
      for (let i = 0; i < count; i += 1) {
        world.enemies.push(spawnEnemy(world.rng, kind, world.wave, 1));
      }
    },
    grantPowerup: (kind) => applyPowerup(world, kind, audio),
    forceGameOver: () => {
      world.lives = 1;
      world.player.invulnerableUntil = 0;
      hurtPlayer(world, audio);
    },
  };
}
