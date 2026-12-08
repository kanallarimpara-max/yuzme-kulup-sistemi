// "Özür" Reels'inin müziği, tamamen kodla üretilir (telif yok).
// 0-3 sn hüzünlü piyano (özür videosu havası), 2,8 sn'de plak cızırtısı ve bant yavaşlaması,
// 3 sn'de darbe ve phonk tarzı ritim: 808 bas kayışları, inek çanı melodisi, el çırpma, hızlı zil.
// Soru karesinde ritim susar, son karede tek darbe ve kısa bir bölüm daha.
// Kullanım: node scripts/tanitim/ozur-muzik.mjs <çıkış.wav> <saniye>
import { writeFileSync } from 'node:fs';

const [file, secArg, dropArg, askArg, endArg] = process.argv.slice(2);
const SEC = Number(secArg || 13); const RATE = 44100; const N = Math.round(SEC * RATE);
const L = new Float32Array(N); const R = new Float32Array(N);
const BEAT = 60 / 140; const DROP = Number(dropArg || 4);
const T_ASK = Number(askArg || 15.8); const T_END = Number(endArg || 18);
const hz = (m) => 440 * 2 ** ((m - 69) / 12);
let seed = 7; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647 * 2 - 1; };
const add = (t0, len, fn, pan = 0) => {
  const a = Math.max(0, Math.round(t0 * RATE)); const b = Math.min(N, Math.round((t0 + len) * RATE));
  for (let i = a; i < b; i += 1) { const v = fn((i - a) / RATE); L[i] += v * (1 - pan) ; R[i] += v * (1 + pan); }
};

// Piyano: birkaç harmonik, hızlı vuruş, yavaş sönüm. stop: bant yavaşlaması başlangıcı.
const piano = (t0, m, vel, stop = Infinity) => {
  const f = hz(m); let ph = 0;
  add(t0, 3.2, (t) => {
    const abs = t0 + t; const slow = abs > stop ? Math.max(0, 1 - (abs - stop) / 0.22) : 1;
    ph += 2 * Math.PI * f * slow / RATE;
    const env = Math.min(1, t / 0.004) * Math.exp(-t * 1.6) * vel * (abs > stop + 0.22 ? 0 : 1);
    return env * (Math.sin(ph) + 0.45 * Math.sin(2 * ph) + 0.18 * Math.sin(3 * ph) + 0.08 * Math.sin(5 * ph));
  }, (m % 2 ? 0.15 : -0.15));
};
const STOP = DROP - 0.22;
[[0.0, [57, 60, 64]], [0.95, [53, 57, 60]], [1.9, [55, 59, 62]], [2.85, [52, 56, 59]]].forEach(([t, ch]) => {
  ch.forEach((m, k) => piano(t + k * 0.03, m, 0.11, STOP)); piano(t, ch[0] - 12, 0.1, STOP);
});
[[0.0, 76], [0.48, 72], [0.95, 74], [1.43, 72], [1.9, 71], [2.38, 69], [2.85, 68], [3.33, 71]].forEach(([t, m]) => piano(t, m, 0.09, STOP));

// Plak cızırtısı: süpürülen bant geçiren gürültü.
add(STOP, 0.24, (t) => { const k = t / 0.24; const s = Math.sin(2 * Math.PI * (300 + 2600 * Math.sin(k * Math.PI * 2.5) ** 2) * t); return rnd() * 0.35 * s * Math.sin(k * Math.PI); });

// Davul parçaları
const kick = (t0, v = 1) => add(t0, 0.5, (t) => { const f = 45 + 120 * Math.exp(-t * 35); return Math.sin(2 * Math.PI * f * t) * Math.exp(-t * 7) * 0.9 * v; });
const clap = (t0) => { let lp = 0; add(t0, 0.25, (t) => { const n = rnd(); lp += (n - lp) * 0.5; const burst = [0, 0.01, 0.02].some((d) => t >= d && t < d + 0.008) ? 1 : 0; return (n - lp) * (Math.exp(-t * 18) * 0.5 + burst * 0.4); }, 0.1); };
const hat = (t0, v = 0.12) => { let prev = 0; add(t0, 0.05, (t) => { const n = rnd(); const h = n - prev; prev = n; return h * Math.exp(-t * 90) * v; }, -0.2); };
const impact = (t0) => { kick(t0, 1.3); let lp = 0; add(t0, 1.4, (t) => { const n = rnd(); lp += (n - lp) * 0.08; return lp * Math.exp(-t * 3) * 1.4 + Math.sin(2 * Math.PI * 38 * t) * Math.exp(-t * 2.2) * 0.6; }); };
// 808: kayan perdeli sinüs, hafif bozulma
const bass = (t0, len, m, glideTo = null) => add(t0, len, (t) => {
  const f = glideTo === null ? hz(m) : hz(m) + (hz(glideTo) - hz(m)) * Math.min(1, Math.max(0, (t - len * 0.55) / (len * 0.35)));
  const v = Math.sin(2 * Math.PI * f * t) * Math.min(1, t / 0.005) * Math.exp(-t * 1.1) * Math.min(1, (len - t) / 0.02);
  return Math.tanh(v * 2.6) * 0.42;
});
// İnek çanı: iki kare dalga, çabuk sönüm
const bell = (t0, m) => add(t0, 0.35, (t) => {
  const f1 = hz(m); const f2 = f1 * 1.48; const sq = (f) => (Math.sin(2 * Math.PI * f * t) > 0 ? 1 : -1);
  return (sq(f1) + sq(f2)) * 0.5 * Math.exp(-t * 9) * 0.11;
}, 0.25);

const groove = (from, to) => {
  const BELL = [81, 81, 84, 81, 79, 81, 76, 77]; const BASS = [[45, null], [45, 41], [41, null], [43, 45]];
  for (let b = 0; from + b * BEAT < to - 0.01; b += 1) {
    const t = from + b * BEAT; const bar = Math.floor(b / 4); const inBar = b % 4;
    kick(t, inBar === 0 ? 1 : 0.75);
    if (inBar === 1 || inBar === 3) clap(t);
    for (let s = 0; s < 2; s += 1) hat(t + s * BEAT / 2);
    if (inBar === 3) for (let s = 0; s < 3; s += 1) hat(t + BEAT / 2 + s * BEAT / 6, 0.09);
    for (let s = 0; s < 2; s += 1) bell(t + s * BEAT / 2, BELL[(b * 2 + s) % 8]);
    if (inBar === 0) { const [m, g] = BASS[bar % 4]; bass(t, Math.min(BEAT * 4, to - t), m, g); }
  }
};

impact(DROP);
groove(DROP, T_ASK);
// Soru: ritim susar, yalnız yükselen gürültü
let lpR = 0; add(T_ASK + 0.3, T_END - T_ASK - 0.3, (t) => { const n = rnd(); lpR += (n - lpR) * (0.02 + t * 0.15); return lpR * (t / (T_END - T_ASK)) * 0.6; });
impact(T_END);
groove(T_END, SEC);

// Normalleştir ve 16 bit WAV yaz
let peak = 0; for (let i = 0; i < N; i += 1) peak = Math.max(peak, Math.abs(L[i]), Math.abs(R[i]));
const g = 0.89 / peak; const buf = Buffer.alloc(44 + N * 4);
buf.write('RIFF', 0); buf.writeUInt32LE(36 + N * 4, 4); buf.write('WAVEfmt ', 8); buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(2, 22);
buf.writeUInt32LE(RATE, 24); buf.writeUInt32LE(RATE * 4, 28); buf.writeUInt16LE(4, 32); buf.writeUInt16LE(16, 34); buf.write('data', 36); buf.writeUInt32LE(N * 4, 40);
for (let i = 0; i < N; i += 1) { buf.writeInt16LE(Math.round(L[i] * g * 32767), 44 + i * 4); buf.writeInt16LE(Math.round(R[i] * g * 32767), 46 + i * 4); }
writeFileSync(file, buf);
