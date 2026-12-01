// Server statis kecil untuk mencoba game di desktop Chrome:
//   node serve.ts
// lalu buka http://localhost:8080 — hanya melayani file di bawah repo ini.

import { createReadStream, existsSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join, normalize, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('.', import.meta.url));
const port = Number(process.env.PORT || 8080);
const types: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml',
};

const server = createServer((req, res) => {
  const urlPath = decodeURIComponent(new URL(req.url || '/', 'http://localhost').pathname);
  let rel = normalize(urlPath).replace(/^(\.\.[/\\])+/, '').replace(/^[/\\]/, '');
  if (rel === '' || rel.endsWith('/')) rel += 'index.html';
  if (rel === 'index.html') rel = join('game', 'index.html');
  let file = resolve(root, rel);
  // Game tinggal di game/: modul yang dimuat relatif dari halaman
  // (mis. /src/main.js) dilayani dari sana bila tidak ada di root repo.
  if ((!existsSync(file) || !statSync(file).isFile()) && !rel.startsWith('game/')) {
    const underGame = resolve(root, 'game', rel);
    if (existsSync(underGame) && statSync(underGame).isFile()) file = underGame;
  }
  if (!file.startsWith(root) || !existsSync(file) || !statSync(file).isFile()) {
    res.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' });
    res.end('tidak ditemukan\n');
    return;
  }
  res.writeHead(200, { 'content-type': types[extname(file)] || 'application/octet-stream' });
  createReadStream(file).pipe(res);
});

server.listen(port, () => {
  console.log(`KUNANG dimainkan di http://localhost:${port}`);
});
