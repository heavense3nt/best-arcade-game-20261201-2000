// KUNANG: Panen Bintang — semua angka penyeimbang dan tampilan game.
// Satu tempat untuk mengubah rasa permainan tanpa menyentuh logika lain.

export const VIEW = {
  width: 1280,
  height: 720,
  // Arena permainan di dalam kanvas; HUD digambar di pita atas.
  hudHeight: 64,
  floor: 700,
};

export const PALETTE = {
  skyTop: '#0b1030',
  skyMid: '#131a4a',
  skyBottom: '#1d2358',
  ground: '#0a0d24',
  star: '#f4f1de',
  ember: '#ffc53d',
  emberCore: '#fff3c4',
  playerBody: '#ffe066',
  playerWing: '#cfe8ff',
  playerGlow: '#ffd166',
  bullet: '#ffe9a8',
  shard: '#b8c4d8',
  shardEdge: '#6e7ea6',
  weaver: '#ff7a59',
  splitter: '#c77dff',
  diver: '#ff4d6d',
  boss: '#8d99ae',
  bossCore: '#ff5964',
  shield: '#7bdff2',
  text: '#f8f5e6',
  dimText: '#aab3d6',
  danger: '#ff5964',
  panel: 'rgba(8, 12, 34, 0.82)',
  panelEdge: '#3d4a7a',
};

export const PLAYER = {
  radius: 20,
  speed: 340,
  // Tembakan: jeda antar peluru (detik), kecepatan peluru, radius peluru.
  fireInterval: 0.16,
  bulletSpeed: 620,
  bulletRadius: 5,
  // Setelah kena hit: kebal sesaat + berkedip.
  invulnerableFor: 2.0,
  startLives: 3,
  maxLives: 5,
};

export const SCORING = {
  shard: 50,
  weaver: 80,
  splitter: 120,
  miniShard: 30,
  diver: 150,
  boss: 1000,
  ember: 10,
  nearMiss: 25,
  waveClear: 100,
  // Tiap ember yang ditangkap berurutan menaikkan pengali sampai batas ini.
  comboMax: 8,
  comboWindow: 3.0,
};

// Jenis musuh: kecepatan jatuh, nyawa, radius, skor, dan warna.
export const ENEMIES = {
  shard: { fall: 95, hp: 1, radius: 18, score: 50, wobble: 24 },
  weaver: { fall: 80, hp: 2, radius: 20, score: 80, wobble: 90 },
  splitter: { fall: 70, hp: 2, radius: 24, score: 120, wobble: 16 },
  miniShard: { fall: 150, hp: 1, radius: 11, score: 30, wobble: 40 },
  diver: { fall: 60, hp: 2, radius: 19, score: 150, wobble: 0 },
  boss: { fall: 26, hp: 26, radius: 64, score: 1000, wobble: 30 },
};

// Power-up: peluang jatuh dari musuh yang hancur, dan durasinya (detik).
export const POWERUPS = {
  dropChance: 0.12,
  kinds: ['triple', 'shield', 'magnet', 'slow'],
  duration: { triple: 12, shield: 0, magnet: 10, slow: 6 },
  labels: {
    triple: 'TEMBAKAN TRIPLE',
    shield: 'PERISAI',
    magnet: 'MAGNET EMBER',
    slow: 'WAKTU LAMBAT',
  },
};

// Wave ke-n memakai anggaran spawn ini; makin tinggi makin ramai dan cepat.
export function waveBudget(wave) {
  return {
    shards: 4 + wave * 2,
    weavers: wave >= 2 ? 1 + Math.floor(wave / 2) : 0,
    splitters: wave >= 3 ? Math.floor(wave / 2) : 0,
    divers: wave >= 4 ? Math.floor((wave - 2) / 2) : 0,
    boss: wave % 5 === 0 ? 1 : 0,
    emberRate: 0.9 + wave * 0.08,
    speedScale: 1 + (wave - 1) * 0.07,
  };
}

export const STORAGE_KEY = 'kunang-panen-bintang-best';
