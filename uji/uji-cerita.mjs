// Uji Story Mode: pemain otomatis memainkan seluruh episode, lalu keadaan-keadaan yang dulu pernah merusak cerita diulang satu per satu.
// node uji/uji-cerita.mjs [folder game]     CHROME=/jalur/chrome kalau google-chrome tidak ada di PATH
// Ini uji di browser tanpa layar. Lolos di sini belum berarti sudah dicoba di HP.
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import os from 'node:os';
import { spawn } from 'node:child_process';
import { Halaman, tidur } from './peramban.mjs';

const akar = path.resolve(import.meta.dirname, '..'), game = path.resolve(process.argv[2] || path.join(akar, 'game'));
const pemain = fs.readFileSync(path.join(import.meta.dirname, 'pemain.js'), 'utf8');
let gagal = 0;
const hasil = (ok, nama, ket = '') => { if (!ok) gagal++; console.log(`${ok ? 'LULUS' : 'GAGAL'}  ${nama}${ket ? '  ' + ket : ''}`); };

const JENIS = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.webp': 'image/webp', '.woff2': 'font/woff2' };
const server = http.createServer((q, r) => {
  const f = path.join(game, decodeURIComponent(q.url.split('?')[0]));
  if (!f.startsWith(game + path.sep) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': JENIS[path.extname(f)] || 'application/octet-stream', 'cache-control': 'no-store' });
  fs.createReadStream(f).pipe(r);
}).listen(0, '127.0.0.1');
await new Promise(r => server.once('listening', r));
const alamat = `http://127.0.0.1:${server.address().port}/index.html?keep`;

const profil = fs.mkdtempSync(path.join(os.tmpdir(), 'ah-cerita-')), portCdp = 9300 + Math.floor(Math.random() * 500);
const chrome = spawn(process.env.CHROME || 'google-chrome', ['--headless=new', `--remote-debugging-port=${portCdp}`, `--user-data-dir=${profil}`, '--no-sandbox', '--no-first-run', '--disable-background-networking', '--disable-component-update', '--disable-sync', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--mute-audio', '--window-size=844,390', 'about:blank'], { stdio: 'ignore' });
chrome.on('error', e => { console.log('GAGAL  Chrome tidak bisa dijalankan: ' + e.message); process.exit(1); });

const p = await Halaman.sambung(portCdp), salah = [];
p.pada('Runtime.exceptionThrown', e => salah.push(e.exceptionDetails.exception?.description?.split('\n')[0] || e.exceptionDetails.text));
p.pada('Runtime.consoleAPICalled', e => { if (e.type === 'error') salah.push('konsol: ' + e.args.map(a => a.value ?? a.description ?? '').join(' ').slice(0, 200)); });
await p.kirim('Emulation.setDeviceMetricsOverride', { width: 844, height: 390, deviceScaleFactor: 1, mobile: true });
await p.kirim('Emulation.setTouchEmulationEnabled', { enabled: true });

// buka game dengan simpanan tertentu (null = pemain baru) lalu masuk ke Story Mode lewat tombolnya
let no = 0;
const buka = async simpan => {
  if (!no) { await p.kirim('Page.navigate', { url: alamat.replace('index.html?keep', 'versi.json') }); await tidur(500); }
  await p.nilai(s => { if (window.G) G.noSave = 1; localStorage.clear(); localStorage.setItem('jamkosong.intro', '1'); if (s) { localStorage.setItem('jamkosong.save', typeof s === 'string' ? s : JSON.stringify(s)); localStorage.setItem('jamkosong.mode', 'cerita'); } }, simpan);
  await masuk(!simpan);
};
const masuk = async baru => {
  await p.kirim('Page.navigate', { url: `${alamat}&n=${++no}` });
  await p.sampai(n => location.search.endsWith('n=' + n) && !!document.querySelector('#title #m-baru'), 120, 'halaman depan', no);
  for (const s of baru ? ['#m-baru', '#md-cerita', '[data-a=mulai]', '#pk', '#ok'] : ['#m-lanjut']) { await p.sampai(s => !!document.querySelector(s), 30, s, s); await p.nilai(s => document.querySelector(s).click(), s); await tidur(450); }
  await p.sampai(() => { document.querySelector('#skip')?.click(); return G.playing; }, 90, 'permainan mulai');
  await p.nilai(() => { G.draw = () => {}; });
  await p.nilai(pemain);
  await p.nilai(() => PEMAIN.siap.then(() => 1));
};
// pekerjaan panjang di halaman: dijalankan tanpa ditunggu, lalu hasilnya diambil
const kerja = async (f, detik, ...arg) => {
  await p.nilai(`window.__h=null;(${f})(${arg.map(a => JSON.stringify(a)).join(',')}).then(h=>window.__h={h},e=>window.__h={e:String(e.stack||e)});1`);
  await p.sampai(() => !!window.__h, detik, 'uji selesai');
  const r = await p.nilai(() => window.__h);
  if (r.e) throw Error(r.e);
  return r.h;
};
const uraikan = L => L.map(m => `${m.s} || ${m.jejak.join(' > ')}`).join('\n        ');

try {
  // ---------- 1. episode penuh dari pemain baru sampai tamat ----------
  let t0 = Date.now();
  await buka(null);
  await p.nilai(() => {
    // seolah aplikasi ditutup di setiap langkah adegan: simpanannya harus tetap keadaan tepat sebelum adegan dimulai
    const Q = G.quests, U = window.__uji = { langkah: 0, bocor: [], simpan: {}, sesudah: {} };
    let awal = null, id = null;
    const periksa = () => {
      if (!Q.running || !G.playing) return;
      G.save();
      const s = localStorage.getItem('jamkosong.save');
      if (Q.beat && id !== Q.beat.id) { id = Q.beat.id; awal = s; if (JSON.parse(s).bid !== id) U.bocor.push(id + ': misi yang tersimpan ' + JSON.parse(s).bid); } else if (s !== awal && !U.bocor.some(b => b.startsWith(id))) U.bocor.push(id + ': simpanan berubah di tengah adegan');
      U.langkah++;
    };
    for (const [o, n] of [[G.ui, 'say'], [G.ui, 'fade'], [G.ui, 'info'], [G, 'ask'], [G, 'wait']]) { const f = o[n]; o[n] = function (...a) { periksa(); return f.apply(this, a); }; }
    const d = Q.done.bind(Q);
    Q.done = b => { periksa(); d(b); };
    // simpanan di awal setiap misi, dipakai bagian berikutnya
    let kini = null;
    setInterval(() => { const b = Q.beat; if (b && b.id !== kini && !Q.running && !G.lock) { kini = b.id; G.save(); U.simpan[b.id] = localStorage.getItem('jamkosong.save'); } }, 5);
  });
  const e1 = await kerja(async () => { const r = await PEMAIN.main({ detik: 1500 }); return { ...r, urut: G.quests.eps[0].beats.map(b => b.id), uji: __uji }; }, 1600);
  const urut = e1.misi.map(m => m[0]), lewat = e1.urut.filter(id => !urut.includes(id) && id !== 'laras');
  hasil(e1.tamat && e1.ep === 1, 'Episode 1 dimainkan dari awal sampai tamat', `${e1.misi.length} misi, ${e1.jam}, ${((Date.now() - t0) / 1000).toFixed(0)} dtk`);
  hasil(!lewat.length, 'semua misi dilalui berurutan', lewat.join(', '));
  hasil(!e1.masalah.length, 'tidak ada yang tersendat sepanjang episode', uraikan(e1.masalah));
  hasil(!e1.uji.bocor.length && e1.uji.langkah > 300, 'aplikasi ditutup di tengah adegan tidak menggandakan hadiah atau hari', e1.uji.bocor.join('; ') || `${e1.uji.langkah} langkah adegan diperiksa`);
  const simpan = Object.fromEntries(Object.entries(e1.uji.simpan).map(([k, v]) => [k, JSON.parse(v)]));
  // tulisan misi yang dibaca di bawah adalah cerita utamanya, jadi quest sampingan yang kebetulan sedang dilacak dilepas dulu
  const ubah = (id, o, f = {}) => { const s = structuredClone(simpan[id]); Object.assign(s, { track: null }, o); Object.assign(s.flags, f); return s; };

  // ---------- 2. benar-benar ditutup di tengah adegan, lalu dilanjutkan ----------
  const inti = `s=>({rep:Math.round(s.rep),poin:s.poin,uang:s.uang,hadir:s.hadir,laras:s.rel.laras,petunjuk:s.clue.length,hari:s.day})`;
  for (const [id, sesudah, langkah] of [['sidang', 'bimo5', 45], ['pulang3', 'patungan0', 3]]) {
    await buka(simpan[id]);
    const putus = await kerja(async n => {
      let k = 0; const Q = G.quests;
      for (const [o, m] of [[G.ui, 'say'], [G.ui, 'fade'], [G, 'ask'], [G, 'wait']]) { const f = o[m]; o[m] = function (...a) { if (Q.running && ++k === n) { G.save(); G.noSave = 1; } return f.apply(this, a); }; }
      PEMAIN.main({ berhenti: null, detik: 200 });
      while (!G.noSave) await new Promise(r => setTimeout(r, 0));
      return JSON.parse(localStorage.getItem('jamkosong.save')).bid;
    }, 300, langkah);
    await masuk(false);
    const r = await kerja(async (b, kode) => { const x = await PEMAIN.main({ berhenti: b, detik: 200 }); return { b: G.quests.beat?.id, ...(0, eval)(kode)(G.S), masalah: x.masalah }; }, 300, sesudah, inti);
    const h = (0, eval)(inti)(simpan[sesudah]), beda = Object.keys(h).filter(k => h[k] !== r[k]);
    hasil(putus === id && r.b === sesudah && !beda.length, `ditutup di tengah misi ${id} lalu dilanjutkan`, beda.map(k => `${k} ${r[k]}, seharusnya ${h[k]}`).join('; ') || uraikan(r.masalah) || `hasil sama dengan yang tidak ditutup`);
  }

  // ---------- 3. duduk sebelum bel ----------
  await buka(ubah('siang', { min: 612 }));
  const siang = await kerja(async () => { await PEMAIN.pakai(G.K.acts.find(a => a.type === 'sit' && a.seat === G.mySeat), 'Duduk'); await PEMAIN.sampai(() => G.S.min >= 632, 120); G.findAct(); const k = G.aksi.findIndex(a => /^Ikuti/.test(a.label)); if (k >= 0) G.interact(k); await PEMAIN.tenang(); return { k, b: G.quests.beat.id, jam: PEMAIN.jam() }; }, 200);
  hasil(siang.k >= 0 && siang.b === 'karto', 'sudah duduk sebelum bel: misi pelajaran tetap jalan', `${siang.b}, ${siang.jam}`);

  // ---------- 4. kerja kantin terpotong ----------
  await buka(ubah('patungan', { min: 592, pos: [88, 1.4, 25, 0] }));
  await kerja(async () => { await PEMAIN.bicara('yuli'); await PEMAIN.sampai(() => !!G.quests.jobOn && !G.lock, 60); await PEMAIN.sampai(() => false, 3); G.save(); G.noSave = 1; }, 200);
  await masuk(false);
  const kantin = await kerja(async () => { await PEMAIN.bicara('yuli'); await PEMAIN.sampai(() => !!G.quests.jobOn && !G.lock, 30); const lagi = !!G.quests.jobOn; await PEMAIN.kantin(); await PEMAIN.sampai(() => false, 1); return { lagi, dk1: G.S.flags.dk1 }; }, 200);
  hasil(kantin.lagi && kantin.dk1 === 1, 'kerja kantin yang terpotong bisa diulang di hari yang sama', JSON.stringify(kantin));

  // ---------- 5. terlambat dan gagal: jam tidak boleh berhenti dengan tujuan yang mustahil ----------
  await buka(ubah('kinan2', { min: 1062, pos: [60.6, 0, 87.4, 0] }));
  const malam = await kerja(async () => { const m = G.S.min; await PEMAIN.sampai(() => false, 10); const t = document.querySelector('#quest').textContent, maju = G.S.min - m; await PEMAIN.tidur(); const r = await PEMAIN.main({ berhenti: 'ikuti', detik: 200 }); return { maju, t, b: G.quests.beat.id, masalah: r.masalah }; }, 300);
  hasil(malam.maju > 3 && /tidur/.test(malam.t) && malam.b === 'ikuti', 'sekolah sudah tutup: disuruh pulang, besok ceritanya lanjut', `${malam.t} ${uraikan(malam.masalah)}`);
  await buka(ubah('patungan', { min: 1221, kerja: simpan.patungan.day, pos: [37.4, .2, 113.8, 0] }, { dk2: 1, dk3: 1 }));
  const besok = await kerja(async () => { const m = G.S.min; await PEMAIN.sampai(() => false, 30); const t = document.querySelector('#quest').textContent, maju = G.S.min - m; const r = await PEMAIN.main({ berhenti: 'laras2', detik: 250 }); return { maju, t, b: G.quests.beat.id, hari: G.S.day, masalah: r.masalah }; }, 350);
  hasil(besok.maju > 10 && /Besok: kantin/.test(besok.t) && besok.b === 'laras2', 'bantuan kantin gagal: jam tetap jalan dan bisa diulang besok', `${besok.t} ${uraikan(besok.masalah)}`);

  // ---------- 6. cerita yang bergeser sampai Senin tetap tamat ----------
  await buka(ubah('pulang4', { day: 4 }));
  const geser = await kerja(async () => { const t = document.querySelector('#quest'); await PEMAIN.sampai(() => false, 1); const a = t.textContent; const r = await PEMAIN.main({ detik: 400 }); return { a, tamat: r.tamat, hari: G.S.day, masalah: r.masalah }; }, 500);
  hasil(geser.tamat && /Senin sidang/.test(geser.a) && !geser.masalah.length, 'sidang jatuh di hari Senin: tetap tamat', `${geser.a}, selesai hari ke-${geser.hari} ${uraikan(geser.masalah)}`);

  // ---------- 7. gerbang pagi hari dan basket ----------
  await buka(ubah('patungan', { day: 1, min: 330, pos: [37.4, .2, 113.8, 0] }));
  const pagi = await kerja(async () => {
    await PEMAIN.sampai(() => G.S.min >= 432, 400);
    const luar = G.npcs.filter(n => ['murid', 'figuran', 'geng', 'guru', 'staf'].includes(n.role?.r) && !n.hide && n.a.z > 69.7).map(n => n.name), tanpa = [];
    for (let x = 44.6; x <= 51.5; x += .75) { G.P.x = x; G.P.y = 0; G.P.z = 70.7; G.P.yaw = G.cam.yaw = Math.PI; await PEMAIN.sampai(() => false, .3); G.findAct(); if (!G.aksi.some(a => a.a?.type === 'gate')) tanpa.push(x.toFixed(1)); }
    return { luar, tanpa };
  }, 300);
  hasil(!pagi.luar.length, 'semua warga sekolah sudah masuk sesudah gerbang ditutup', pagi.luar.join(', '));
  hasil(!pagi.tanpa.length, 'tombol gerbang muncul di sepanjang gerbang', pagi.tanpa.length ? 'tidak ada di x ' + pagi.tanpa.join(', ') : '');
  const basket = await kerja(async () => { const L = []; G.S.min = 600; for (const z of [[.399, .45], [.41, .59], [.555, .603]]) { PEMAIN.zona = z; for (let i = 0; i < 2; i++) { let n = null; G.basket().then(r => n = r); await PEMAIN.basket(); await PEMAIN.sampai(() => n != null, 3); L.push(n); } } return L; }, 300);
  hasil(basket.every(n => n >= 4), 'basket: melepas selagi meteran menyala memasukkan bola', basket.join(', ') + ' dari 5');

  // ---------- 8. setiap misi di setiap jam: petunjuknya jujur dan jam tidak pernah mundur ----------
  const matriks = await kerja(async () => {
    const Q = G.quests, S = G.S, salah = [], TEMPAT = { rumah: [37.4, .2, 113.8], sekolah: [48, 0, 40] };
    let n = 0;
    const flags = { ...S.flags, dk1: 0, dk2: 0, dk3: 0 }, catat = (b, t) => { if (salah.length < 12) salah.push(`${b.id} hari ${S.day} jam ${(S.min / 60).toFixed(2)}: ${t}`); };
    for (const [tempat, [x, y, z]] of Object.entries(TEMPAT)) for (const hari of [2, 4, 5, 6]) for (let m = 330; m < 1375; m += 15) {
      S.day = hari; S.min = m; S.bd = 0; S.kelas = {}; S.flags = { ...flags }; S.kerja = S.kerjaW = -1; Object.assign(G.P, { x, y, z });
      const f = G.phase(); G.pk = f.k; G.pj = f.jam; Q.t = 9;
      Q.ep.beats.forEach((b, i) => {
        S.beat = i; n++; Q.tick();
        const w = Q.why(b), menyuruh = /Buka menu Misi untuk melewati waktu/.test(document.querySelector('#quest').textContent), h = Q.html(), tombol = /id="wt"/.test(h);
        if (Q.waitTo != null && !(Q.waitTo > m)) catat(b, `lewati waktu ke ${Q.waitTo}, padahal sudah lewat`);
        if (menyuruh && !tombol) catat(b, 'disuruh melewati waktu tetapi tombolnya tidak ada');
        const buka = !!b.gate || hari < 5 && (m >= 340 && m < 420 || m >= 900 && m < 1050);
        if (!w && b.kampus && m >= Q.hold && tempat === 'rumah' && !buka && (hari > 4 || m >= 1050)) catat(b, 'jam berhenti padahal sekolah terkunci');
      });
    }
    return { n, salah };
  }, 200);
  hasil(!matriks.salah.length, 'petunjuk setiap misi benar di setiap jam, hari kerja, dan akhir pekan', matriks.salah.join('\n        ') || `${matriks.n} keadaan`);
  hasil(!salah.length, 'tidak ada galat di halaman', [...new Set(salah)].slice(0, 5).join(' | '));
} catch (e) {
  hasil(false, 'uji cerita terhenti', (e.message || String(e)).slice(0, 600) + (salah.length ? ' | ' + salah.slice(0, 3).join(' | ') : ''));
}
chrome.kill('SIGKILL'); server.close();
console.log(gagal ? `\n${gagal} uji GAGAL` : '\nSemua uji cerita lulus');
process.exit(gagal ? 1 : 0);
