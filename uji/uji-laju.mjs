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

/**
 * o: tetap, piksel, ao (ms GPU), driver, cpu, K, hz, cap, adap, skala(detik), detik
 * gc: [tiap berapa frame, tambahan ms]; maksHz: layar bisa dinaikkan kalau diminta; dvfs: GPU melambat sendiri saat santai; ingat: simpanan dari jalan sebelumnya dipakai
 */
function hp(o) {
  T = 0; antreanTimer.length = 0; if (!o.ingat) simpanan = {};
  const r = acak(7), K = o.K || 3, selesai = [], F = [];
  let vs = 1000 / (o.hz || 60), nanti = null, no = 0, laju = 1;
  let pagar = null, t = 0, utas = 0, gpu = 0, js = 0, ganti = -1, lalu = '';
  const gl = { getExtension: () => null, SYNC_STATUS: 1, SIGNALED: 2, isContextLost: () => false, flush() {}, fenceSync: () => ({ f: pagar }), getSyncParameter: s => s.f.t != null && T >= s.f.t ? 2 : 0, deleteSync() {} };
  const G = { mintaLayar(hz) { if (o.maksHz) nanti = [T + 400, 1000 / Math.min(o.maksHz, hz || 60)]; }, S: { set: { cap: o.cap || 'max', adap: o.adap } }, playing: true, tier: o.ao ? 'high' : 'low', gfx: { gl, Q: { ssao: o.ao ? 1 : 0 }, dyn: 1, tangga(q) { this.dyn = q.d; } } };
  const L = new Laju(G); L.baru();
  const murni = () => { const q = (L.tg || TANGGA)[L.lv]; return (o.tetap * (1 - .05 * L.lv) + (o.piksel + (q.a === 0 ? 0 : o.ao || 0)) * q.d * q.d) * (o.skala?.(t / 1000) ?? 1) * (1 + (r() - .5) * .12); };
  const beban = () => {
    let g = murni(); if (!o.dvfs) return g;
    const jatah = L.n * L.vp, mau = Math.min(1, Math.max(.35, g / (.85 * jatah)));
    laju += (mau - laju) * (mau > laju ? .25 : .05); if (g / laju > jatah * 1.02) laju = Math.min(1, laju * 1.15);
    return g / laju;
  };
  while (t < (o.detik || 60) * 1000) {
    if (nanti && t > nanti[0]) { vs = nanti[1]; nanti = null; }
    t += vs;
    for (;;) { antreanTimer.sort((a, b) => a[0] - b[0]); if (!antreanTimer.length || antreanTimer[0][0] > t) break; const [w, f] = antreanTimer.shift(); T = Math.max(w, js > w && w > t - vs ? Math.min(js, t) : w); f(); }
    T = t; while (selesai.length && selesai[0] <= t) selesai.shift();
    if (js > t + .2 || selesai.length >= K || !L.giliran(t)) continue;
    const cpu = (o.cpu || 6.4) * (1 + (r() - .5) * .35) + (o.gc && ++no % o.gc[0] === 0 ? o.gc[1] : 0); L.c0 = t; js = t + cpu; pagar = {};
    utas = Math.max(js - cpu * .35, utas) + (o.driver ?? 3); gpu = Math.max(utas, gpu) + beban(); pagar.t = gpu; selesai.push(gpu);
    T = js; L.selesai(); T = t;
    if (lalu !== L.lv + '/' + L.n) { lalu = L.lv + '/' + L.n; ganti++; }
    F.push([t, L.ms, L.n]);
  }
  const m = F.filter(a => a[0] > (o.mantap ?? 20) * 1000), telat = m.filter(a => a[1] > a[2] * L.vp + L.vp * .6).length / m.length * 100;
  return { fps: 1000 * m.length / m.reduce((a, b) => a + b[1], 0), telat, lv: L.lv, n: L.n, ganti };
}

// Beban dari "Ukur per bagian" kedua HP di versi 1.0.2, ditambah kerja browser menggabungkan layar
const GT = { tetap: 6.5, piksel: 7.9, ao: 3 };
const HOT = { tetap: 11.7, piksel: 13.1, driver: 5, cpu: 9.4, gc: [25, 9], cap: '60', dvfs: 1, detik: 120 };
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
uji('HOT 60i, layar 60 Hz: 30 FPS rata dengan resolusi penuh', HOT, h => h.fps > 29.5 && h.fps < 33 && h.telat < 1 && h.lv <= 1);
uji('HOT 60i dibuka lagi: langsung di setelan yang cocok', { ...HOT, ingat: 1, mantap: 0 }, h => h.telat < 1 && h.ganti <= 1);
uji('HOT 60i, layar bisa 120 Hz: 40 FPS rata', { ...HOT, maksHz: 120, mantap: 45 }, h => h.fps > 38 && h.telat < 1 && h.lv <= 2);
uji('HOT 60i di tempat ringan: 60 FPS', { ...HOT, skala: () => .45, cpu: 6.5, gc: null }, h => h.fps > 59 && h.telat < 1);
uji('GT 20 Pro, High, layar 120 Hz: tetap 60 FPS, tidak dipaksakan', { ...GT, dvfs: 1, hz: 120, detik: 120 }, h => h.fps > 58.5 && h.telat < 2 && h.lv <= 2);
uji('GT 20 Pro, Low, layar 120 Hz: 120 FPS', { tetap: 4.2, piksel: 2.2, cpu: 5, dvfs: 1, hz: 120 }, h => h.fps > 118 && h.telat < 1.5);
uji('gangguan 5 detik, lalu kembali ke 60 FPS', { ...GT, dvfs: 1, skala: t => t > 40 && t < 45 ? 6 : 1, detik: 160, mantap: 95 }, h => h.fps > 59 && h.telat < 1.5);
console.log(gagal ? `\n${gagal} uji penyesuai kualitas gagal.` : '\nPenyesuai kualitas lulus semua.');
process.exit(gagal ? 1 : 0);
