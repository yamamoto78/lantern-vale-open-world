// audio.js — gentle generated music and ambience (WebAudio, no audio files).
let ctx = null, master = null, muted = false, noteTimer = 0;
const SCALE = [261.6, 293.7, 329.6, 392.0, 440.0, 523.3, 587.3, 659.3];

export function startAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain(); master.gain.value = 0.16; master.connect(ctx.destination);
    startRiverNoise();
  } catch { ctx = null; }
}
function startRiverNoise() {
  const len = ctx.sampleRate * 2;
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  let last = 0;
  for (let i = 0; i < len; i++) { const white = Math.random() * 2 - 1; last = (last + 0.02 * white) / 1.02; data[i] = last * 3; }
  const src = ctx.createBufferSource(); src.buffer = buffer; src.loop = true;
  const filter = ctx.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = 420;
  const gain = ctx.createGain(); gain.gain.value = 0.05;
  src.connect(filter).connect(gain).connect(master); src.start();
}
export function pluck(freq, volume = 0.5, when = 0) {
  if (!ctx || muted) return;
  const t = ctx.currentTime + when;
  const osc = ctx.createOscillator(), gain = ctx.createGain();
  osc.type = 'triangle'; osc.frequency.value = freq;
  gain.gain.setValueAtTime(volume, t);
  gain.gain.exponentialRampToValueAtTime(0.001, t + 1.4);
  osc.connect(gain).connect(master); osc.start(t); osc.stop(t + 1.5);
}
export const chime = () => { pluck(880, 0.4); pluck(1318, 0.3, 0.12); };
export const fanfare = () => [523, 659, 784, 1046].forEach((f, i) => pluck(f, 0.45, i * 0.14));
export function toggleMute() { muted = !muted; if (master) master.gain.value = muted ? 0 : 0.16; return muted; }
export function updateMusic(dt, isNight) {
  if (!ctx || muted) return;
  noteTimer -= dt;
  if (noteTimer <= 0) {
    noteTimer = isNight ? 2.6 + Math.random() * 2 : 1.7 + Math.random() * 1.6;
    pluck(SCALE[Math.floor(Math.random() * SCALE.length)] / (isNight ? 2 : 1), 0.22);
    if (Math.random() < 0.4) pluck(SCALE[Math.floor(Math.random() * 4)], 0.1, 0.5);
  }
}
