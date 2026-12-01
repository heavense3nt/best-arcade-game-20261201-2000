// KUNANG: Panen Bintang — program penyerahan (Node 22, pustaka standar saja).
// Menyalin game/ dan screenshots/ dari samping file ini ke /output, lalu
// menulis /output/dossier.json dengan buildDossier dari vendor/makefun-game.ts.
// Di luar grader, MAKEFUN_OUTPUT_DIR menggantikan /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { closeSync, lstatSync, openSync, readdirSync, readSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  DOSSIER_MAX_BYTES,
  DOSSIER_MAX_IMAGES,
  DossierError,
  GAME_PATH_MAX_BYTES,
  INDEX_HTML_MAX_BYTES,
  buildDossier,
  type DossierCaps,
} from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

// Batas yang dipakai scorer: hanya text_max_bytes yang membentuk isi dossier;
// sisanya menolak entri yang memang akan ditolak scorer (tangkapan layar
// lebih dari 4 atau di atas 256 KiB; game/ di atas 993 entri atau 48 MiB,
// atau ada path di bawah game/ di atas 1000 byte).
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error(explainRefusals(out, caps, err));
  process.exitCode = 1;
}

// ---- laporan penolakan: memeriksa ulang batas yang sama, baris per baris ----

function explainRefusals(dir: string, caps: DossierCaps, err: Error): string {
  const lines: string[] = [];
  const fmt = (v: number): string => v.toLocaleString('en-US');

  const gameDir = join(dir, 'game');
  let entries = 0;
  let bytes = 0;
  let indexBytes: number | undefined;
  const walk = (d: string, rel: string) => {
    let items;
    try {
      items = readdirSync(d, { withFileTypes: true });
    } catch {
      lines.push(`dossier: ${rel || 'game/'} tidak bisa dibaca`);
      return;
    }
    for (const e of items) {
      const path = rel === '' ? e.name : `${rel}/${e.name}`;
      entries += 1;
      if (Buffer.byteLength(path) > GAME_PATH_MAX_BYTES) {
        lines.push(`dossier cap: game/${path} sepanjang ${fmt(Buffer.byteLength(path))} byte (maks ${fmt(GAME_PATH_MAX_BYTES)})`);
      }
      const st = lstatSync(join(d, e.name));
      if (e.isDirectory()) walk(join(d, e.name), path);
      else if (e.isFile()) {
        bytes += st.size;
        if (path === 'index.html') indexBytes = st.size;
      } else {
        lines.push(`dossier: game/${path} bukan file biasa (game/ hanya berisi file dan direktori)`);
      }
    }
  };
  if (!existsSync(gameDir)) lines.push('dossier: game/ hilang atau bukan direktori');
  else {
    walk(gameDir, '');
    if (entries > 993) lines.push(`dossier cap: game/ berisi ${fmt(entries)} entri (maks 993)`);
    if (bytes > 50331648) lines.push(`dossier cap: game/ sebesar ${fmt(bytes)} byte (maks 50.331.648)`);
    if (indexBytes === undefined) lines.push('dossier: game/index.html hilang');
    else if (indexBytes > INDEX_HTML_MAX_BYTES) lines.push(`dossier cap: game/index.html sebesar ${fmt(indexBytes)} byte (maks ${fmt(INDEX_HTML_MAX_BYTES)})`);
  }

  const shotsDir = join(dir, 'screenshots');
  if (!existsSync(shotsDir)) {
    lines.push('dossier: screenshots/ hilang atau bukan direktori');
  } else {
    const shots = readdirSync(shotsDir, { withFileTypes: true })
      .filter((e) => e.isFile() && !e.name.startsWith('.'))
      .map((e) => e.name)
      .sort();
    const maxShots = Math.min(caps.screenshots?.max ?? DOSSIER_MAX_IMAGES, DOSSIER_MAX_IMAGES);
    const maxShotBytes = Math.min(caps.screenshots?.max_bytes ?? DOSSIER_MAX_BYTES, DOSSIER_MAX_BYTES);
    if (shots.length === 0) lines.push('dossier: screenshots/ tidak berisi gambar (yang pertama menurut nama adalah cover)');
    if (shots.length > maxShots) lines.push(`dossier cap: screenshots/ berisi ${fmt(shots.length)} file (maks ${fmt(maxShots)})`);
    const pngMagic = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    for (const name of shots) {
      if (!/^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/.test(name)) {
        lines.push(`dossier: screenshots/${name}: nama hanya huruf, angka, dan . _ - (1-128 karakter, bukan diawali . atau -)`);
      }
      const size = lstatSync(join(shotsDir, name)).size;
      if (size > maxShotBytes) lines.push(`dossier cap: screenshots/${name} sebesar ${fmt(size)} byte (maks ${fmt(maxShotBytes)})`);
      const head = Buffer.alloc(8);
      const fd = openSync(join(shotsDir, name), 'r');
      try {
        readSync(fd, head, 0, 8, 0);
      } finally {
        closeSync(fd);
      }
      const isPng = head.equals(pngMagic);
      const isJpeg = head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff;
      if (!isPng && !isJpeg) lines.push(`dossier: screenshots/${name} bukan PNG atau JPEG`);
    }
  }

  if (lines.length === 0) return `main.ts: dossier.json tidak ditulis: ${err.message}`;
  return [
    `main.ts: dossier.json tidak ditulis: buildDossier menolak entri ini (${lines.length} alasan):`,
    ...lines.map((l) => `  ${l}`),
    `(buildDossier berhenti di alasan pertama: ${err.message})`,
  ].join('\n');
}
