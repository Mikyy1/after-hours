// Menyiapkan versi-versi tiruan untuk uji pembaruan di emulator: 1.0.1 sehat, 1.0.2 salah tulis, 1.0.3 rusak saat mulai, 1.0.4 sehat dengan 14 berkas baru.
// node uji/bikin-paket-uji.mjs <folder keluaran>   (butuh alat pengemas: ./gradlew :alat:installDist, dan AH_ED25519 kunci uji)
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';

const akar = path.resolve(import.meta.dirname, '..'), keluar = path.resolve(process.argv[2] || 'hasil/uji');
const alat = path.join(akar, 'android/alat/build/install/alat/bin/alat');
const dasar = JSON.parse(fs.readFileSync(path.join(akar, 'game/versi.json'), 'utf8'));
const [a, b, c] = dasar.versi.split('.').map(Number);
const ubah = (g, f, k) => { const p = path.join(g, f), s = fs.readFileSync(p, 'utf8'), n = k(s); if (n === s) throw Error('tidak ada yang berubah di ' + f); fs.writeFileSync(p, n); };
const TANDA = (v, s) => s.replace("console.warn('jembatan',e)", `console.warn('jembatan ${v}',e)`) + `\nwindow.__versiUji='${v}';\n`;
const daftar = [
  { t: 1, nama: 'sehat', kerja: (g, v) => { ubah(g, 'js/app.js', s => TANDA(v, s)); ubah(g, 'css/game.css', s => s + `\n/* ${v} */\n`); } },
  { t: 2, nama: 'modul salah tulis', kerja: g => ubah(g, 'js/ui.js', s => s + '\nexport const rusak = {;\n') },
  { t: 3, nama: 'gagal saat mulai dan sempat merusak simpanan', kerja: g => ubah(g, 'js/main.js', s => s.replace('async function boot(){', "async function boot(){const s=JSON.parse(localStorage.getItem('jamkosong.bebas')||'{}');s.uang=-1;s.v=999;localStorage.setItem('jamkosong.bebas',JSON.stringify(s));await new Promise(r=>setTimeout(r,1500));window.AHGagal('sengaja digagalkan untuk uji');return;")) },
  { t: 4, nama: 'sehat, banyak gambar berubah', kerja: (g, v) => { ubah(g, 'js/app.js', s => TANDA(v, s)); for (let i = 0; i < 14; i++) fs.writeFileSync(path.join(g, `tex/baru${i}.webp`), crypto.randomBytes(180000)); } },
];
fs.mkdirSync(keluar, { recursive: true });
for (const d of daftar) {
  const v = `${a}.${b}.${c + d.t}`, g = path.join(keluar, 'game-' + v), o = path.join(keluar, v);
  fs.cpSync(path.join(akar, 'game'), g, { recursive: true });
  fs.writeFileSync(path.join(g, 'versi.json'), JSON.stringify({ ...dasar, versi: v, catatan: [`Versi uji ${v}`, d.nama] }));
  d.kerja(g, v);
  const env = { ...process.env, AH_DASAR_URL: 'http://10.0.2.2:8099/repo', JAVA_TOOL_OPTIONS: '' };
  console.log(execFileSync(alat, ['kemas', g, o], { env }).toString().trim());
  console.log(execFileSync(alat, ['manifes', g, o, 'Mikyy1/after-hours'], { env }).toString().trim());
  if (d.t === 4) fs.writeFileSync(path.join(o, 'baru.json'), JSON.stringify({ byte: 14 * 180000 }));
  if (d.t === 1) { // manifes yang isinya sama tetapi ditandatangani orang lain
    const asing = execFileSync(alat, ['kunci'], { env }).toString().match(/rahasia=(\S+)/)[1];
    const l = path.join(o, 'latest.json'), asli = fs.readFileSync(l);
    execFileSync(alat, ['manifes', g, o, 'Mikyy1/after-hours'], { env: { ...env, AH_ED25519: asing } });
    fs.renameSync(l, path.join(o, 'latest-palsu.json')); fs.writeFileSync(l, asli);
  }
  fs.rmSync(g, { recursive: true });
}
