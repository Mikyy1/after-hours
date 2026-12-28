// Menguji penyesuai kualitas (game/js/laju.js) pada HP tiruan. Tidak membuktikan kelancaran di HP asli; menjaga supaya perilakunya tidak mundur.
// node uji/uji-laju.mjs [folder game]
//
// Modelnya: utas utama (JavaScript) -> utas GPU (driver) -> GPU -> layar, paling banyak K gambar mengantre, dan rAF ditahan kalau antreannya penuh.
// Dengan beban 17,4 ms, model ini menghasilkan angka yang sama dengan rekaman Infinix GT 20 Pro di versi 1.0.2: 57,5 FPS dan antrean 41 ms.
import path from 'node:path';
import { pathToFileURL } from 'node:url';

let T = 0, simpanan = {};
const antreanTimer = [];
globalThis.performance = { now: () => T };
globalThis.localStorage = { getItem: k => simpanan[k] ?? null, setItem: (k, v) => { simpanan[k] = v; } };
globalThis.document = { visibilityState: 'visible', querySelector: () => null, querySelectorAll: () => [], createElement: () => ({ getContext: () => null, style: {} }), documentElement: { classList: { add() {} } } };
globalThis.window = globalThis;
globalThis.addEventListener = () => {};
globalThis.matchMedia = () => ({ matches: false });
globalThis.Worker = class { postMessage() {} };
globalThis.setTimeout = (f, ms) => { antreanTimer.push([T + ms, f]); };

const { Laju, TANGGA } = await import(pathToFileURL(path.resolve(process.argv[2] || 'game', 'js/laju.js')).href);
const acak = s => () => ((s = Math.imul(s ^ s >>> 15, 2246822519) ^ Math.imul(s ^ s >>> 13, 3266489917)) >>> 0) / 4294967296;

/** o: tetap, piksel, ao (ms GPU), driver, cpu, K, hz, cap, adap, skala(detik), detik */
function hp(o) {
  T = 0; antreanTimer.length = 0; simpanan = {};
  const r = acak(7), vs = 1000 / (o.hz || 60), K = o.K || 3, selesai = [], F = [];
  let pagar = null, t = 0, utas = 0, gpu = 0, js = 0, ganti = -1, lalu = '';
  const gl = { getExtension: () => null, SYNC_STATUS: 1, SIGNALED: 2, isContextLost: () => false, flush() {}, fenceSync: () => ({ f: pagar }), getSyncParameter: s => s.f.t != null && T >= s.f.t ? 2 : 0, deleteSync() {} };
  const G = { S: { set: { cap: o.cap || 'max', adap: o.adap } }, playing: true, tier: o.ao ? 'high' : 'low', gfx: { gl, Q: { ssao: o.ao ? 1 : 0 }, dyn: 1, tangga(q) { this.dyn = q.d; } } };
  const L = new Laju(G); L.baru();
  const beban = () => { const q = (L.tg || TANGGA)[L.lv]; return (o.tetap * (1 - .05 * L.lv) + (o.piksel + (q.a === 0 ? 0 : o.ao || 0)) * q.d * q.d) * (o.skala?.(t / 1000) ?? 1) * (1 + (r() - .5) * .12); };
  while (t < (o.detik || 60) * 1000) {
    t += vs;
    for (;;) { antreanTimer.sort((a, b) => a[0] - b[0]); if (!antreanTimer.length || antreanTimer[0][0] > t) break; const [w, f] = antreanTimer.shift(); T = Math.max(w, js > w && w > t - vs ? Math.min(js, t) : w); f(); }
    T = t; while (selesai.length && selesai[0] <= t) selesai.shift();
    if (js > t + .2 || selesai.length >= K || !L.giliran(t)) continue;
    const cpu = (o.cpu || 6.4) * (1 + (r() - .5) * .35); L.c0 = t; js = t + cpu; pagar = {};
    utas = Math.max(js - cpu * .35, utas) + (o.driver ?? 3); gpu = Math.max(utas, gpu) + beban(); pagar.t = gpu; selesai.push(gpu);
    T = js; L.selesai(); T = t;
    if (lalu !== L.lv + '/' + L.n) { lalu = L.lv + '/' + L.n; ganti++; }
    F.push([t, L.ms, L.n]);
  }
  const m = F.filter(a => a[0] > (o.mantap ?? 20) * 1000), telat = m.filter(a => a[1] > a[2] * L.vp + L.vp * .6).length / m.length * 100;
  return { fps: 1000 * m.length / m.reduce((a, b) => a + b[1], 0), telat, lv: L.lv, n: L.n, ganti };
}

const GT = { tetap: 6.5, piksel: 7.9, ao: 3 };
let gagal = 0;
const uji = (nama, o, syarat) => { const h = hp(o), ok = syarat(h); if (!ok) gagal++; console.log(`${ok ? 'LULUS' : 'GAGAL'}  ${nama}  ${h.fps.toFixed(1)} FPS, telat ${h.telat.toFixed(1)}%, tingkat ${h.lv}, laju tiap ${h.n}, ganti ${h.ganti} kali`); };
uji('GPU sedikit di atas jatah (rekaman GT 20 Pro, High)', GT, h => h.fps > 59 && h.telat < 1 && h.lv <= 2);
uji('makin panas sampai 35% lebih berat', { ...GT, skala: t => 1 + .35 * Math.min(1, t / 200), detik: 260 }, h => h.fps > 59 && h.telat < 1.5);
uji('HP yang hanya mengantrekan dua gambar', { ...GT, K: 2 }, h => h.fps > 58.5 && h.telat < 1.5);
uji('GPU ringan tetap di mutu penuh', { tetap: 3, piksel: 5 }, h => h.fps > 59.5 && h.lv === 0 && h.ganti === 0);
uji('jalur gambar panjang tetapi GPU santai', { tetap: 4, piksel: 5, driver: 14 }, h => h.fps > 59.5 && h.lv === 0);
uji('GPU 50 ms per gambar: stabil di 30 FPS', { tetap: 20, piksel: 30, driver: 6, cpu: 11 }, h => h.fps > 29 && h.telat < 2);
uji('GPU 75 ms per gambar: stabil di 30 FPS', { tetap: 30, piksel: 45, driver: 6, cpu: 11 }, h => h.fps > 28 && h.telat < 2);
uji('kembali tajam sesudah tempat berat', { tetap: 3, piksel: 5, skala: t => t < 15 ? 9 : 1, detik: 90, mantap: 45 }, h => h.fps > 59 && h.lv === 0);
uji('CPU yang berat bukan alasan memburamkan gambar', { tetap: 4, piksel: 4, cpu: 30 }, h => h.lv === 0);
uji('keluar masuk toko tidak bolak-balik terus', { ...GT, skala: t => (t / 25 | 0) % 2 ? .6 : 1.05, detik: 300 }, h => h.telat < 1.5 && h.ganti <= 30);
uji('kualitas adaptif dimatikan pemain', { tetap: 18, piksel: 22, adap: 0 }, h => h.lv === 0);
console.log(gagal ? `\n${gagal} uji penyesuai kualitas gagal.` : '\nPenyesuai kualitas lulus semua.');
process.exit(gagal ? 1 : 0);
