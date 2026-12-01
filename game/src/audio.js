// Semua bunyi game disintesis langsung dengan WebAudio — tanpa file suara.
// Musik: arpeggio malam yang pelan di atas denyut bass; efek: tembakan,
// ledakan, tangkapan ember, power-up, kena hit, dan jingle ganti wave.

const NOTE = {
  C4: 261.63, D4: 293.66, E4: 329.63, G4: 392.0, A4: 440.0,
  C5: 523.25, D5: 587.33, E5: 659.25, G5: 783.99, A5: 880.0,
  C3: 130.81, G3: 196.0, A3: 220.0, E3: 164.81, F3: 174.61,
};

// Pola malam: dua baris arpeggio yang saling menjawab, nada dasar A minor.
const MELODY = [
  NOTE.A4, NOTE.C5, NOTE.E5, NOTE.G5, NOTE.E5, NOTE.C5, NOTE.A4, NOTE.E5,
  NOTE.G4, NOTE.C5, NOTE.E5, NOTE.A5, NOTE.G5, NOTE.E5, NOTE.C5, NOTE.G4,
];
const BASSLINE = [NOTE.A3, NOTE.A3, NOTE.F3, NOTE.G3, NOTE.C3, NOTE.E3, NOTE.G3, NOTE.A3];
const STEP_SECONDS = 0.21;

export function createAudio() {
  const api = {
    ctx: null,
    master: null,
    musicGain: null,
    sfxGain: null,
    muted: false,
    musicOn: false,
    step: 0,
    timer: null,
    ensure() {
      if (api.ctx) {
        if (api.ctx.state === 'suspended') void api.ctx.resume();
        return true;
      }
      const Ctor = window.AudioContext || window.webkitAudioContext;
      if (!Ctor) return false;
      api.ctx = new Ctor();
      api.master = api.ctx.createGain();
      api.master.gain.value = 0.9;
      api.master.connect(api.ctx.destination);
      api.musicGain = api.ctx.createGain();
      api.musicGain.gain.value = 0.16;
      api.musicGain.connect(api.master);
      api.sfxGain = api.ctx.createGain();
      api.sfxGain.gain.value = 0.5;
      api.sfxGain.connect(api.master);
      return true;
    },
    setMuted(muted) {
      api.muted = muted;
      if (api.master) api.master.gain.value = muted ? 0 : 0.9;
    },
    startMusic() {
      if (!api.ensure() || api.musicOn) return;
      api.musicOn = true;
      api.step = 0;
      const tick = () => {
        if (!api.musicOn || !api.ctx) return;
        const now = api.ctx.currentTime + 0.05;
        const i = api.step % MELODY.length;
        api.pluck(MELODY[i], now, STEP_SECONDS * 0.92, 0.5, 'triangle');
        if (api.step % 2 === 0) {
          const b = BASSLINE[Math.floor(api.step / 2) % BASSLINE.length];
          api.pluck(b, now, STEP_SECONDS * 1.8, 0.9, 'sine');
        }
        if (api.step % 16 === 15) api.pluck(NOTE.E5, now + STEP_SECONDS, STEP_SECONDS, 0.25, 'sine');
        api.step += 1;
      };
      tick();
      api.timer = window.setInterval(tick, STEP_SECONDS * 1000);
    },
    stopMusic() {
      api.musicOn = false;
      if (api.timer !== null) {
        window.clearInterval(api.timer);
        api.timer = null;
      }
    },
    pluck(freq, when, dur, vol, wave) {
      const osc = api.ctx.createOscillator();
      const gain = api.ctx.createGain();
      osc.type = wave;
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0, when);
      gain.gain.linearRampToValueAtTime(vol, when + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.001, when + dur);
      osc.connect(gain);
      gain.connect(api.musicGain);
      osc.start(when);
      osc.stop(when + dur + 0.05);
    },
    blip(freq, dur, vol, wave, slideTo) {
      if (!api.ensure()) return;
      const now = api.ctx.currentTime;
      const osc = api.ctx.createOscillator();
      const gain = api.ctx.createGain();
      osc.type = wave;
      osc.frequency.setValueAtTime(freq, now);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, now + dur);
      gain.gain.setValueAtTime(vol, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
      osc.connect(gain);
      gain.connect(api.sfxGain);
      osc.start(now);
      osc.stop(now + dur + 0.02);
    },
    noise(dur, vol, lowpass) {
      if (!api.ensure()) return;
      const now = api.ctx.currentTime;
      const len = Math.max(1, Math.floor(api.ctx.sampleRate * dur));
      const buf = api.ctx.createBuffer(1, len, api.ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const src = api.ctx.createBufferSource();
      src.buffer = buf;
      const filter = api.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = lowpass;
      const gain = api.ctx.createGain();
      gain.gain.setValueAtTime(vol, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
      src.connect(filter);
      filter.connect(gain);
      gain.connect(api.sfxGain);
      src.start(now);
    },
    shoot() { api.blip(880, 0.09, 0.16, 'square', 440); },
    hitEnemy() { api.blip(320, 0.08, 0.22, 'triangle', 180); },
    explode(big) {
      api.noise(big ? 0.5 : 0.28, big ? 0.5 : 0.32, big ? 900 : 1400);
      api.blip(big ? 160 : 220, 0.3, 0.3, 'sawtooth', 40);
    },
    ember(combo) {
      const base = 660 + Math.min(combo, 8) * 55;
      api.blip(base, 0.12, 0.22, 'sine', base * 1.5);
    },
    powerup() {
      if (!api.ensure()) return;
      [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
        window.setTimeout(() => api.blip(f, 0.16, 0.22, 'triangle'), i * 70);
      });
    },
    hurt() {
      api.noise(0.3, 0.4, 700);
      api.blip(200, 0.35, 0.3, 'sawtooth', 50);
    },
    waveClear() {
      if (!api.ensure()) return;
      [392, 523.25, 659.25, 783.99].forEach((f, i) => {
        window.setTimeout(() => api.blip(f, 0.2, 0.22, 'triangle'), i * 90);
      });
    },
    gameOver() {
      if (!api.ensure()) return;
      [440, 392, 329.63, 261.63].forEach((f, i) => {
        window.setTimeout(() => api.blip(f, 0.4, 0.22, 'triangle'), i * 180);
      });
    },
    nearMiss() { api.blip(1200, 0.07, 0.12, 'sine', 1600); },
  };
  return api;
}
