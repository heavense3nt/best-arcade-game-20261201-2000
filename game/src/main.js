// Boot dan loop utama: pasang kanvas, jalankan dunia 60x/detik,
// gambar tiap frame, dan buka hook debug untuk play-test.

import { VIEW } from './config.js';
import { createAudio } from './audio.js';
import { createInput } from './input.js';
import { createWorld, debugWorld, handleActions, updateWorld } from './world.js';
import { drawWorld } from './render.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = VIEW.width;
canvas.height = VIEW.height;

const params = new URLSearchParams(window.location.search);
const seedParam = parseInt(params.get('seed') || '', 10);
const world = createWorld(Number.isFinite(seedParam) ? seedParam : undefined);
const audio = createAudio();
const input = createInput(canvas);

// Demo deterministik untuk tangkapan layar: ?demo=wave3 langsung main di
// wave 3 dengan musuh dan power-up di layar; ?demo=gameover ke layar tamat.
const demo = params.get('demo');
if (demo === 'wave3' || demo === 'gameover' || demo === 'boss') {
  const dbg = debugWorld(world, audio);
  dbg.start();
  if (demo === 'wave3') {
    world.wave = 3;
    dbg.spawnWave('weaver', 3);
    dbg.spawnWave('splitter', 2);
    dbg.spawnWave('shard', 4);
    dbg.setScore(1250);
    dbg.grantPowerup('triple');
    world.embers.push({ x: 420, y: 300, vy: 70, vx: 0, radius: 9, value: 1, phase: 0, dead: false });
    world.embers.push({ x: 860, y: 220, vy: 70, vx: 0, radius: 13, value: 3, phase: 1, dead: false });
  } else if (demo === 'boss') {
    world.wave = 5;
    dbg.setScore(4800);
    dbg.spawnWave('shard', 3);
    dbg.spawnWave('boss', 1);
    const boss = world.enemies.find((e) => e.kind === 'boss');
    if (boss) boss.y = 130;
  } else if (demo === 'gameover') {
    dbg.setScore(2340);
    world.wave = 4;
    world.kills = 87;
    world.embersCaught = 42;
    world.comboBest = 6;
    world.stats = { shots: 210, hits: 164 };
    dbg.forceGameOver();
  }
}

let last = performance.now();
let fps = 60;
let frames = 0;
let fpsTimer = 0;

function frame(now) {
  const rawDt = Math.min(0.05, Math.max(0, (now - last) / 1000));
  last = now;
  frames += 1;
  fpsTimer += rawDt;
  if (fpsTimer >= 0.5) {
    fps = Math.round(frames / fpsTimer);
    frames = 0;
    fpsTimer = 0;
  }
  handleActions(world, input, audio);
  updateWorld(world, input, audio, rawDt);
  drawWorld(ctx, world);
  window.requestAnimationFrame(frame);
}

window.requestAnimationFrame(frame);

// Hook untuk play-test otomatis lewat CDP: membaca state dan menembak.
window.__kunang = {
  debug: debugWorld(world, audio),
  input,
  world,
  fps: () => fps,
  state: () => world.state,
  version: 'kunang-panen-bintang/1.0.0',
};
