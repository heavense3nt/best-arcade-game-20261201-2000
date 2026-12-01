// Semua gambar di kanvas: langit malam, bintang, tanah, kapal kunang,
// musuh, ember, power-up, partikel, HUD, dan keempat layar game.
// Tidak ada aset gambar luar — semua sprite digambar dari bentuk.

import { PALETTE, PLAYER, VIEW } from './config.js';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, str, x, y, size, color, align, weight) {
  ctx.fillStyle = color;
  ctx.font = `${weight || 700} ${size}px "Trebuchet MS", Verdana, sans-serif`;
  ctx.textAlign = align || 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

function outlinedText(ctx, str, x, y, size, color, align, weight) {
  ctx.font = `${weight || 800} ${size}px "Trebuchet MS", Verdana, sans-serif`;
  ctx.textAlign = align || 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = Math.max(3, size / 8);
  ctx.strokeStyle = 'rgba(5, 8, 24, 0.9)';
  ctx.strokeText(str, x, y);
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
}

function drawSky(ctx, world) {
  const g = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  g.addColorStop(0, PALETTE.skyTop);
  g.addColorStop(0.55, PALETTE.skyMid);
  g.addColorStop(1, PALETTE.skyBottom);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);

  // Bulan sabit di pojok kanan atas.
  ctx.save();
  ctx.fillStyle = '#fdf6d8';
  ctx.beginPath();
  ctx.arc(1120, 120, 44, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.skyTop;
  ctx.beginPath();
  ctx.arc(1136, 108, 38, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  for (const s of world.stars) {
    const a = 0.35 + 0.65 * Math.abs(Math.sin(s.twinkle));
    ctx.globalAlpha = a;
    ctx.fillStyle = PALETTE.star;
    ctx.fillRect(s.x, s.y, s.size, s.size);
  }
  ctx.globalAlpha = 1;

  // Siluet bukit dan pohon di dasar layar.
  ctx.fillStyle = PALETTE.ground;
  ctx.beginPath();
  ctx.moveTo(0, VIEW.height);
  ctx.lineTo(0, 668);
  ctx.quadraticCurveTo(220, 640, 430, 664);
  ctx.quadraticCurveTo(640, 686, 860, 660);
  ctx.quadraticCurveTo(1080, 638, 1280, 666);
  ctx.lineTo(1280, VIEW.height);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#0d1330';
  ctx.beginPath();
  ctx.moveTo(90, 672);
  ctx.lineTo(118, 600);
  ctx.lineTo(146, 672);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(1150, 674);
  ctx.lineTo(1178, 606);
  ctx.lineTo(1206, 674);
  ctx.closePath();
  ctx.fill();
}

function drawPlayer(ctx, world, now) {
  const p = world.player;
  const blink = now < p.invulnerableUntil && Math.floor(now * 12) % 2 === 0;
  if (blink) ctx.globalAlpha = 0.35;

  // Jejak cahaya di belakang kapal.
  for (const t of p.trail) {
    const a = Math.max(0, 0.25 * (1 - t.age / 0.4));
    ctx.globalAlpha = a;
    ctx.fillStyle = PALETTE.playerGlow;
    ctx.beginPath();
    ctx.arc(t.x, t.y, 7, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = blink ? 0.35 : 1;

  // Cahaya lentera.
  const glow = ctx.createRadialGradient(p.x, p.y, 4, p.x, p.y, 64);
  glow.addColorStop(0, 'rgba(255, 209, 102, 0.55)');
  glow.addColorStop(1, 'rgba(255, 209, 102, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(p.x, p.y, 64, 0, Math.PI * 2);
  ctx.fill();

  // Sayap kunang yang mengepak.
  const flap = Math.sin(p.wingPhase) * 0.5;
  ctx.fillStyle = PALETTE.playerWing;
  ctx.globalAlpha = 0.85;
  ctx.beginPath();
  ctx.ellipse(p.x - 22, p.y - 6 + flap * 6, 18, 8 - flap * 3, -0.5 - flap * 0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(p.x + 22, p.y - 6 - flap * 6, 18, 8 + flap * 3, 0.5 + flap * 0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;

  // Badan dan lentera.
  ctx.fillStyle = PALETTE.playerBody;
  ctx.beginPath();
  ctx.ellipse(p.x, p.y, 13, 19, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#3a2b00';
  ctx.beginPath();
  ctx.arc(p.x - 5, p.y - 4, 2.2, 0, Math.PI * 2);
  ctx.arc(p.x + 5, p.y - 4, 2.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#3a2b00';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(p.x - 8, p.y - 14);
  ctx.quadraticCurveTo(p.x - 12, p.y - 26, p.x - 18, p.y - 28);
  ctx.moveTo(p.x + 8, p.y - 14);
  ctx.quadraticCurveTo(p.x + 12, p.y - 26, p.x + 18, p.y - 28);
  ctx.stroke();
  // Lentera kecil di bawah badan.
  ctx.fillStyle = PALETTE.emberCore;
  ctx.beginPath();
  ctx.arc(p.x, p.y + 16, 5, 0, Math.PI * 2);
  ctx.fill();

  if (p.powerups.shield > 0) {
    ctx.strokeStyle = PALETTE.shield;
    ctx.lineWidth = 3;
    ctx.globalAlpha = 0.7 + 0.3 * Math.sin(now * 6);
    ctx.beginPath();
    ctx.arc(p.x, p.y, 34, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }
  ctx.globalAlpha = 1;
}

function drawEnemy(ctx, e, now) {
  ctx.save();
  ctx.translate(e.x, e.y);
  if (e.flash > 0) ctx.globalAlpha = 0.9;
  if (e.kind === 'shard' || e.kind === 'miniShard') {
    ctx.rotate(Math.sin(e.t * 2 + e.phase) * 0.4);
    ctx.fillStyle = PALETTE.shard;
    ctx.strokeStyle = PALETTE.shardEdge;
    ctx.lineWidth = 2;
    ctx.beginPath();
    const r = e.radius;
    ctx.moveTo(0, -r);
    ctx.lineTo(r * 0.8, 0);
    ctx.lineTo(0, r);
    ctx.lineTo(-r * 0.8, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#e8eefc';
    ctx.beginPath();
    ctx.arc(-r * 0.25, -r * 0.25, r * 0.22, 0, Math.PI * 2);
    ctx.fill();
  } else if (e.kind === 'weaver') {
    ctx.fillStyle = PALETTE.weaver;
    ctx.beginPath();
    for (let i = 0; i < 6; i += 1) {
      const a = (i / 6) * Math.PI * 2;
      const rr = i % 2 === 0 ? e.radius : e.radius * 0.55;
      const px = Math.cos(a) * rr;
      const py = Math.sin(a) * rr;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffd6cc';
    ctx.beginPath();
    ctx.arc(0, 0, e.radius * 0.35, 0, Math.PI * 2);
    ctx.fill();
  } else if (e.kind === 'splitter') {
    ctx.fillStyle = PALETTE.splitter;
    ctx.beginPath();
    ctx.arc(0, 0, e.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#e9d5ff';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-e.radius * 0.5, 0);
    ctx.lineTo(e.radius * 0.5, 0);
    ctx.stroke();
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(-e.radius * 0.35, -e.radius * 0.2, 3, 0, Math.PI * 2);
    ctx.arc(e.radius * 0.35, -e.radius * 0.2, 3, 0, Math.PI * 2);
    ctx.fill();
  } else if (e.kind === 'diver') {
    const aiming = e.state === 'aim';
    ctx.rotate(aiming ? Math.sin(now * 10) * 0.12 : 0);
    ctx.fillStyle = aiming && Math.floor(now * 8) % 2 === 0 ? '#ff8fa3' : PALETTE.diver;
    ctx.beginPath();
    ctx.moveTo(0, e.radius);
    ctx.lineTo(e.radius * 0.9, -e.radius * 0.6);
    ctx.lineTo(0, -e.radius * 0.2);
    ctx.lineTo(-e.radius * 0.9, -e.radius * 0.6);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(0, 0, 4, 0, Math.PI * 2);
    ctx.fill();
  } else if (e.kind === 'boss') {
    ctx.fillStyle = PALETTE.boss;
    ctx.strokeStyle = '#5c677d';
    ctx.lineWidth = 4;
    ctx.beginPath();
    const r = e.radius;
    for (let i = 0; i < 8; i += 1) {
      const a = (i / 8) * Math.PI * 2 + 0.2;
      const rr = i % 2 === 0 ? r : r * 0.82;
      const px = Math.cos(a) * rr;
      const py = Math.sin(a) * rr;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Inti retak yang berdenyut.
    const pulse = 0.6 + 0.4 * Math.sin(now * 5);
    ctx.fillStyle = PALETTE.bossCore;
    ctx.globalAlpha = pulse;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.42, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(-r * 0.3, -r * 0.25, 5, 0, Math.PI * 2);
    ctx.arc(r * 0.3, -r * 0.25, 5, 0, Math.PI * 2);
    ctx.fill();
    // Bar nyawa boss di atas batu.
    const w = 110;
    ctx.fillStyle = 'rgba(5, 8, 24, 0.8)';
    ctx.fillRect(-w / 2, -r - 26, w, 10);
    ctx.fillStyle = PALETTE.bossCore;
    ctx.fillRect(-w / 2 + 1, -r - 25, (w - 2) * (e.hp / e.maxHp), 8);
  }
  // Bar nyawa kecil untuk musuh bernyawa lebih dari satu.
  if (e.maxHp > 1 && e.kind !== 'boss') {
    ctx.fillStyle = 'rgba(5, 8, 24, 0.8)';
    ctx.fillRect(-18, -e.radius - 12, 36, 5);
    ctx.fillStyle = '#ff5964';
    ctx.fillRect(-17, -e.radius - 11, 34 * (e.hp / e.maxHp), 3);
  }
  ctx.restore();
}

function drawEmber(ctx, m) {
  const pulse = 0.7 + 0.3 * Math.sin(m.phase);
  const glow = ctx.createRadialGradient(m.x, m.y, 1, m.x, m.y, m.radius * 3);
  glow.addColorStop(0, `rgba(255, 197, 61, ${0.5 * pulse})`);
  glow.addColorStop(1, 'rgba(255, 197, 61, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(m.x, m.y, m.radius * 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.ember;
  ctx.beginPath();
  for (let i = 0; i < 5; i += 1) {
    const a = (i / 5) * Math.PI * 2 - Math.PI / 2;
    const rr = i % 2 === 0 ? m.radius : m.radius * 0.45;
    const px = m.x + Math.cos(a) * rr;
    const py = m.y + Math.sin(a) * rr;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = PALETTE.emberCore;
  ctx.beginPath();
  ctx.arc(m.x, m.y, m.radius * 0.35, 0, Math.PI * 2);
  ctx.fill();
}

function drawPowerup(ctx, p) {
  const bob = Math.sin(p.phase) * 4;
  ctx.save();
  ctx.translate(p.x, p.y + bob);
  ctx.fillStyle = 'rgba(123, 223, 242, 0.25)';
  ctx.beginPath();
  ctx.arc(0, 0, 24, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#12303a';
  ctx.strokeStyle = PALETTE.shield;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(0, 0, 16, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = PALETTE.shield;
  const label = p.kind === 'triple' ? '3' : p.kind === 'shield' ? 'S' : p.kind === 'magnet' ? 'M' : 'Z';
  text(ctx, label, 0, 1, 18, PALETTE.shield);
  ctx.restore();
}

function drawBullet(ctx, b) {
  const glow = ctx.createRadialGradient(b.x, b.y, 1, b.x, b.y, 12);
  glow.addColorStop(0, 'rgba(255, 233, 168, 0.9)');
  glow.addColorStop(1, 'rgba(255, 233, 168, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(b.x, b.y, 12, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.bullet;
  ctx.beginPath();
  ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2);
  ctx.fill();
}

function drawLives(ctx, lives) {
  for (let i = 0; i < PLAYER.maxLives; i += 1) {
    const x = 30 + i * 30;
    const y = 32;
    ctx.globalAlpha = i < lives ? 1 : 0.22;
    ctx.fillStyle = PALETTE.playerBody;
    ctx.beginPath();
    ctx.ellipse(x, y, 8, 11, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#3a2b00';
    ctx.beginPath();
    ctx.arc(x - 3, y - 2, 1.4, 0, Math.PI * 2);
    ctx.arc(x + 3, y - 2, 1.4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawHud(ctx, world) {
  ctx.fillStyle = 'rgba(5, 8, 24, 0.55)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.hudHeight);
  ctx.fillStyle = PALETTE.panelEdge;
  ctx.fillRect(0, VIEW.hudHeight, VIEW.width, 2);

  // Nyawa di pojok kiri atas.
  text(ctx, 'NYAWA', 28, 14, 12, PALETTE.dimText, 'left');
  drawLives(ctx, world.lives);

  // Skor di tengah atas.
  text(ctx, 'SKOR', VIEW.width / 2, 14, 12, PALETTE.dimText);
  outlinedText(ctx, String(world.score).padStart(6, '0'), VIEW.width / 2, 38, 30, PALETTE.text);

  // Wave di pojok kanan atas.
  text(ctx, 'WAVE', VIEW.width - 28, 14, 12, PALETTE.dimText, 'right');
  outlinedText(ctx, String(world.wave), VIEW.width - 28, 38, 30, PALETTE.ember, 'right');

  // Skor terbaik kecil di bawah skor.
  text(ctx, `TERBAIK ${world.best}`, VIEW.width / 2, 58, 11, PALETTE.dimText);

  // Pengali kombo di bawah skor terbaik.
  if (world.combo > 1) {
    const w = 120;
    const x = VIEW.width / 2 - w / 2;
    ctx.fillStyle = 'rgba(255, 197, 61, 0.25)';
    ctx.fillRect(x, 66, w, 5);
    ctx.fillStyle = PALETTE.ember;
    ctx.fillRect(x, 66, w * (world.comboTimer / 3), 5);
    text(ctx, `KOMBO x${world.combo}`, VIEW.width / 2, 80, 12, PALETTE.ember);
  }

  // Ikon power-up aktif di kiri bawah HUD.
  const p = world.player.powerups;
  const active = [];
  if (p.triple > 0) active.push(`TRIPLE ${Math.ceil(p.triple)}`);
  if (p.magnet > 0) active.push(`MAGNET ${Math.ceil(p.magnet)}`);
  if (p.slow > 0) active.push(`LAMBAT ${Math.ceil(p.slow)}`);
  if (p.shield > 0) active.push('PERISAI');
  if (active.length > 0) {
    text(ctx, active.join('  •  '), 28, VIEW.height - 18, 13, PALETTE.shield, 'left');
  }
  text(ctx, 'M: bisu   P: jeda', VIEW.width - 28, VIEW.height - 18, 12, PALETTE.dimText, 'right');
}

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = PALETTE.panel;
  roundRect(ctx, x, y, w, h, 18);
  ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 2;
  ctx.stroke();
}

function drawTitle(ctx, world, now) {
  panel(ctx, 340, 150, 600, 400);
  text(ctx, 'PANEN BINTANG', 640, 196, 20, PALETTE.ember, 'center', 800);
  outlinedText(ctx, 'KUNANG', 640, 258, 84, PALETTE.text);
  const bob = Math.sin(now * 2) * 6;
  ctx.fillStyle = PALETTE.playerBody;
  ctx.beginPath();
  ctx.ellipse(640, 330 + bob, 26, 36, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.playerWing;
  ctx.beginPath();
  ctx.ellipse(606, 322 + bob, 26, 12, -0.5, 0, Math.PI * 2);
  ctx.ellipse(674, 322 + bob, 26, 12, 0.5, 0, Math.PI * 2);
  ctx.fill();
  text(ctx, 'Tangkap ember bintang yang jatuh. Tembak pecahan meteor.', 640, 396, 17, PALETTE.text);
  text(ctx, 'Jangan sampai pecahan menyentuhmu — 3 nyawa, lalu tamat.', 640, 424, 17, PALETTE.dimText);
  text(ctx, 'Gerak: WASD / panah / mouse  •  Tembak: Spasi / klik', 640, 462, 15, PALETTE.dimText);
  text(ctx, 'Power-up: Triple • Perisai • Magnet • Waktu Lambat', 640, 488, 15, PALETTE.dimText);
  const blink = Math.floor(now * 1.6) % 2 === 0;
  if (blink) outlinedText(ctx, 'TEKAN ENTER / KLIK UNTUK MAIN', 640, 524, 20, PALETTE.ember);
  if (world.best > 0) text(ctx, `SKOR TERBAIK: ${world.best}`, 640, 552, 15, PALETTE.dimText);
}

function drawPaused(ctx) {
  ctx.fillStyle = 'rgba(5, 8, 24, 0.6)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  panel(ctx, 440, 260, 400, 180);
  outlinedText(ctx, 'JEDA', 640, 310, 48, PALETTE.text);
  text(ctx, 'Tekan P atau Enter untuk lanjut', 640, 366, 17, PALETTE.dimText);
  text(ctx, 'M: bisu   •   R: mulai ulang', 640, 396, 15, PALETTE.dimText);
}

function drawGameOver(ctx, world) {
  ctx.fillStyle = 'rgba(5, 8, 24, 0.55)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  panel(ctx, 360, 130, 560, 440);
  outlinedText(ctx, 'GAME OVER', 640, 190, 64, PALETTE.danger);
  text(ctx, 'Lenteramu padam — langit kembali gelap.', 640, 240, 17, PALETTE.dimText);
  text(ctx, 'SKOR AKHIR', 640, 296, 15, PALETTE.dimText);
  outlinedText(ctx, String(world.score), 640, 340, 56, PALETTE.ember);
  if (world.newBest) {
    text(ctx, '★ SKOR TERBAIK BARU! ★', 640, 392, 19, PALETTE.ember, 'center', 800);
  } else {
    text(ctx, `SKOR TERBAIK: ${world.best}`, 640, 392, 17, PALETTE.dimText);
  }
  text(ctx, `Wave ${world.wave}  •  ${world.kills} musuh dihancurkan  •  ${world.embersCaught} ember ditangkap`, 640, 428, 15, PALETTE.dimText);
  text(ctx, `Kombo terbaik x${world.comboBest}  •  Akurasi ${world.stats.shots > 0 ? Math.round((world.stats.hits / world.stats.shots) * 100) : 0}%`, 640, 456, 15, PALETTE.dimText);
  const blink = Math.floor(world.time * 1.6) % 2 === 0;
  if (blink) outlinedText(ctx, 'TEKAN ENTER UNTUK MAIN LAGI', 640, 516, 20, PALETTE.ember);
}

export function drawWorld(ctx, world) {
  ctx.save();
  if (world.shake > 0) {
    ctx.translate((Math.random() - 0.5) * world.shake, (Math.random() - 0.5) * world.shake);
  }
  drawSky(ctx, world);
  for (const m of world.embers) drawEmber(ctx, m);
  for (const p of world.powerups) drawPowerup(ctx, p);
  for (const e of world.enemies) drawEnemy(ctx, e, world.time);
  for (const b of world.bullets) drawBullet(ctx, b);
  if (world.state !== 'title') drawPlayer(ctx, world, world.time);
  for (const pt of world.particles) {
    ctx.globalAlpha = Math.max(0, 1 - pt.age / pt.life);
    ctx.fillStyle = pt.color;
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  for (const pop of world.popups) {
    ctx.globalAlpha = Math.max(0, 1 - pop.age / pop.life);
    outlinedText(ctx, pop.text, pop.x, pop.y, 16, pop.color);
  }
  ctx.globalAlpha = 1;
  ctx.restore();

  drawHud(ctx, world);

  if (world.time < world.bannerUntil && world.banner && world.state === 'playing') {
    const a = Math.min(1, (world.bannerUntil - world.time) / 0.6);
    ctx.globalAlpha = a;
    outlinedText(ctx, world.banner, VIEW.width / 2, 150, 40, PALETTE.ember);
    ctx.globalAlpha = 1;
  }

  if (world.state === 'title') drawTitle(ctx, world, world.time);
  if (world.state === 'paused') drawPaused(ctx);
  if (world.state === 'gameover') drawGameOver(ctx, world);

  if (world.flashRed > 0) {
    ctx.fillStyle = `rgba(255, 60, 80, ${world.flashRed * 0.7})`;
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  }
}
