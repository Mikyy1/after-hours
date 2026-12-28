// Uji paket game sebelum dirilis: isi folder lengkap, tidak butuh internet, dan benar-benar bisa dimainkan di Chrome.
// node uji/uji-paket.mjs [folder game]     CHROME=/jalur/chrome kalau google-chrome tidak ada di PATH
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import os from 'node:os';
import { spawn } from 'node:child_process';
import { Halaman, tidur } from './peramban.mjs';
import { periksaBahan } from './bahan.mjs';

const akar = path.resolve(import.meta.dirname, '..'), game = path.resolve(process.argv[2] || path.join(akar, 'game'));
let gagal = 0;
const hasil = (ok, nama, ket = '') => { if (!ok) gagal++; console.log(`${ok ? 'LULUS' : 'GAGAL'}  ${nama}${ket ? '  ' + ket : ''}`); };

// ---------- 1. isi folder ----------
const berkas = [];
(function jelajah(d) { for (const f of fs.readdirSync(d)) { const p = path.join(d, f); fs.statSync(p).isDirectory() ? jelajah(p) : berkas.push(path.relative(game, p).split(path.sep).join('/')); } })(game);
const baca = f => fs.readFileSync(path.join(game, f), 'utf8');
const info = JSON.parse(baca('versi.json'));
hasil(/^\d+\.\d+\.\d+$/.test(info.versi) && Number.isInteger(info.native) && Array.isArray(info.catatan) && info.catatan.length > 0, 'versi.json', `versi ${info.versi}, butuh aplikasi ${info.native}`);

const dipakai = new Set(), hilang = [], antre = ['js/main.js'];
const impor = /(?:from\s*|import\s*|import\()\s*['"](\.[^'"]+)['"]|new URL\(\s*['"](\.[^'"]+)['"]/g;
for (const m of baca('index.html').matchAll(/(?:src|href)="(\.\/[^"]+)"/g)) { const f = path.posix.normalize(m[1]); dipakai.add(f); if (!berkas.includes(f)) hilang.push('index.html → ' + f); if (f.endsWith('.js')) antre.push(f); }
while (antre.length) {
  const f = antre.pop();
  if (!berkas.includes(f)) { hilang.push(f); continue; }
  if (dipakai.has('+' + f)) continue;
  dipakai.add('+' + f);
  for (const m of baca(f).matchAll(impor)) { const t = m[1] || m[2]; if (!t.endsWith('/')) antre.push(path.posix.normalize(path.posix.join(path.posix.dirname(f), t))); }
}
hasil(!hilang.length, 'semua modul dan berkas yang disebut ada', hilang.join(', ') || `${berkas.length} berkas`);
const luar = [];
for (const f of berkas.filter(f => /\.(js|css|html)$/.test(f))) for (const m of baca(f).matchAll(/https?:\/\/[^"'` )<>\\]+/g)) if (!/^https?:\/\/(www\.w3\.org|localhost)/.test(m[0])) luar.push(`${f}: ${m[0]}`);
hasil(!luar.length, 'tidak ada alamat internet di dalam game', luar.slice(0, 3).join(' | '));

// ---------- 2. jalankan di Chrome, dengan aturan yang sama seperti di aplikasi Android ----------
const kt = fs.readFileSync(path.join(akar, 'android/app/src/main/kotlin/id/afterhours/game/LayarGame.kt'), 'utf8');
const csp = [...kt.slice(kt.indexOf('val CSP =')).split('\n\n')[0].matchAll(/"([^"]*)"/g)].map(m => m[1]).join('');
if (!csp.includes("default-src 'none'")) throw Error('CSP tidak terbaca dari LayarGame.kt');
const JENIS = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.webp': 'image/webp', '.woff2': 'font/woff2', '.txt': 'text/plain' };
let simpanan = { n: 0, kunci: {} };
const tak = [];
const server = http.createServer((q, r) => {
  const u = decodeURIComponent(q.url.split('?')[0]);
  if (u === '/simpanan/semua.json') { r.writeHead(200, { 'content-type': 'application/json' }); return r.end(JSON.stringify(simpanan)); }
  const f = path.join(game, u.replace(/^\/game\/[\d.]+\//, ''));
  if (!u.startsWith(`/game/${info.versi}/`) || !f.startsWith(game + path.sep) || !fs.existsSync(f)) { if (u !== '/favicon.ico') tak.push(u); r.writeHead(404); return r.end(); }
  const e = path.extname(f);
  r.writeHead(200, { 'content-type': JENIS[e] || 'application/octet-stream', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff', ...(e === '.html' ? { 'content-security-policy': csp } : {}) });
  fs.createReadStream(f).pipe(r);
}).listen(0, '127.0.0.1');
await new Promise(r => server.once('listening', r));
const alamat = `http://127.0.0.1:${server.address().port}/game/${info.versi}/index.html`;

const profil = fs.mkdtempSync(path.join(os.tmpdir(), 'ah-chrome-')), portCdp = 9300 + Math.floor(Math.random() * 500);
const chrome = spawn(process.env.CHROME || 'google-chrome', ['--headless=new', `--remote-debugging-port=${portCdp}`, `--user-data-dir=${profil}`, '--no-sandbox', '--no-first-run', '--disable-background-networking', '--disable-component-update', '--disable-sync', '--disable-default-apps', '--disable-features=Translate,OptimizationHints,MediaRouter,AutofillServerCommunication', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required', '--host-resolver-rules=MAP * ~NOTFOUND , EXCLUDE 127.0.0.1', '--window-size=844,390', 'about:blank'], { stdio: 'ignore' });
chrome.on('error', e => { console.log('GAGAL  Chrome tidak bisa dijalankan: ' + e.message); process.exit(1); });

const p = await Halaman.sambung(portCdp);
const salah = [], keluar = new Set();
p.pada('Runtime.exceptionThrown', e => salah.push(e.exceptionDetails.exception?.description?.split('\n')[0] || e.exceptionDetails.text));
p.pada('Runtime.consoleAPICalled', e => { if (e.type === 'error') salah.push('konsol: ' + e.args.map(a => a.value ?? a.description ?? '').join(' ').slice(0, 200)); });
p.pada('Network.requestWillBeSent', e => { const u = new URL(e.request.url); if (/^https?:$/.test(u.protocol) && u.hostname !== '127.0.0.1') keluar.add(e.request.url); });
await p.kirim('Network.enable');
await p.kirim('Emulation.setDeviceMetricsOverride', { width: 844, height: 390, deviceScaleFactor: 1, mobile: true });
await p.kirim('Emulation.setTouchEmulationEnabled', { enabled: true });
await p.kirim('Page.addScriptToEvaluateOnNewDocument', { source: `window.__pesan=[];window.AHApp={postMessage:s=>{window.__pesan.push(JSON.parse(s))}};addEventListener('securitypolicyviolation',e=>console.error('CSP menolak '+e.violatedDirective+' '+e.blockedURI))` });

const buka = async (isi, n) => { simpanan = { n, kunci: Object.fromEntries(Object.entries(isi).map(([k, v]) => [k, typeof v === 'string' ? v : JSON.stringify(v)])) }; await p.kirim('Page.navigate', { url: alamat }); await tidur(300); };
const siap = () => p.sampai(() => window.__pesan?.some(m => m.t === 'siap'), 120, 'game siap');
const depan = () => p.sampai(() => !!document.querySelector('#title #m-baru'), 90, 'halaman depan');

try {
  // pemain baru: langsung ke opening, lalu halaman depan
  const t0 = Date.now();
  await buka({}, 0);
  await siap();
  hasil(true, 'pertama kali dibuka sampai siap', `${((Date.now() - t0) / 1000).toFixed(1)} dtk, WebGL ${await p.nilai(() => G.gfx.gl instanceof WebGL2RenderingContext ? '2.0' : '?')}`);
  const huruf = await p.nilai(async () => { await document.fonts.ready; return [...document.fonts].filter(f => f.status === 'loaded').map(f => f.family.replace(/"/g, '')); });
  hasil(huruf.includes('Sora') && huruf.includes('Plus Jakarta Sans'), 'huruf dimuat dari dalam paket', huruf.join(', '));
  await p.nilai(() => document.querySelector('#skip')?.click());
  await depan();
  const bahan = await p.nilai(periksaBahan);
  hasil(!bahan.rusak.length && !bahan.galat && !bahan.sebelum, 'semua bahan dan peta cahaya sampai ke mesin gambar', bahan.rusak.length ? JSON.stringify(bahan.rusak).slice(0, 300) : `format ${bahan.format}, galat ${bahan.sebelum}/${bahan.galat}`);

  // simpanan lama
  let n = 100;
  for (const s of JSON.parse(fs.readFileSync(path.join(import.meta.dirname, 'simpanan-lama.json')))) {
    await buka({ ...s.kunci, 'jamkosong.mode': s.mode, 'jamkosong.intro': '1' }, n += 1000);
    await siap(); await depan();
    await p.nilai(() => document.querySelector('#m-lanjut').click());
    await p.sampai(() => G.playing, 60, 'permainan mulai');
    const beda = await p.nilai(h => Object.entries(h).filter(([k, v]) => k.split('.').reduce((o, x) => o?.[x], G.S) !== v).map(([k, v]) => `${k} seharusnya ${v}, terbaca ${k.split('.').reduce((o, x) => o?.[x], G.S)}`), s.harap);
    for (const [k, v] of Object.entries(s.tetap || {})) { const o = await p.nilai(k => JSON.parse(localStorage.getItem(k)), k); for (const x in v) if (o[x] !== v[x]) beda.push(`${k}.${x} berubah`); }
    hasil(!beda.length, `simpanan lama: ${s.nama}`, beda.join('; '));
  }

  // main baru di kedua mode, jalan beberapa detik, lalu simpan
  for (const mode of ['cerita', 'bebas']) {
    await buka({ 'jamkosong.intro': '1' }, n += 1000);
    await siap(); await depan();
    // Story Mode sudah terpilih, jadi ketukan pertama langsung membukanya
    for (const s of ['#m-baru', `#md-${mode}`, ...(mode === 'cerita' ? ['[data-a=mulai]'] : ['#ml']), '#pk', '#ok']) { await p.sampai(s => !!document.querySelector(s), 30, s, s); await p.nilai(s => document.querySelector(s).click(), s); await tidur(450); }
    await p.sampai(() => { document.querySelector('#skip')?.click(); return G.playing; }, 90, 'mulai ' + mode);
    await tidur(2500);
    // mesin GitHub menggambar pelan, jadi ditunggu sampai waktunya cukup, paling lama satu menit
    const r = await p.nilai(async bebas => {
      const a = [G.P.x, G.P.z], t = G.time, gerak = () => Math.hypot(G.P.x - a[0], G.P.z - a[1]);
      if (bebas) { G.lock = 0; G.ui.in.my = -1; G.ui.in.mx = .4; }
      for (let i = 0; i < 300 && (G.time - t < .3 || bebas && gerak() < .3); i++) await new Promise(r => setTimeout(r, 200));
      G.ui.in.my = G.ui.in.mx = 0; G.save();
      return { gerak: gerak(), waktu: G.time - t, simpan: __pesan.filter(m => m.t === 'simpan').map(m => m.k) };
    }, mode === 'bebas');
    // Story Mode dibuka dengan adegan, jadi gerak karakter hanya diwajibkan di Free Mode
    const b = mode === 'bebas';
    hasil(r.waktu > .2 && (!b || r.gerak > .1) && r.simpan.includes(b ? 'jamkosong.bebas' : 'jamkosong.save'), `${b ? 'Free' : 'Story'} Mode baru`, `waktu berjalan${b ? `, karakter bergerak ${r.gerak.toFixed(2)} m` : ''}, tersimpan`);
  }

  // Pagi hari yang berjalan biasa, tanpa melompati waktu: semua orang datang sesuai jadwalnya dan misi yang mencari seseorang tidak buntu.
  // Dulu tokoh yang sedang tidak ada di dunia hanya dicek saat waktu dilompati, jadi sekolah kosong dan jam berhenti menunggu Bimo selamanya.
  for (const mode of ['cerita', 'bebas']) {
    // simpanannya dibuat tepat di malam sebelum misi "Temui Bimo", jadi tidak ada adegan lain yang ikut berjalan
    const k = mode === 'bebas' ? 'jamkosong.bebas' : 'jamkosong.save', s = JSON.parse(fs.readFileSync(path.join(import.meta.dirname, 'simpanan-lama.json'))).findLast(s => s.mode === mode && s.kunci[k]), isi = s.kunci[k];
    const simpan = { ...(typeof isi === 'string' ? JSON.parse(isi) : isi), day: 0, min: 1300, cuaca: 'cerah', side: {}, baju: 'seragam', ...(mode === 'cerita' ? { ep: 0, beat: 14, bid: 'bimo2', bd: 0, eps: {} } : {}) };
    await buka({ [k]: simpan, 'jamkosong.mode': mode, 'jamkosong.intro': '1' }, n += 1000);
    await siap(); await depan();
    await p.nilai(() => document.querySelector('#m-lanjut').click());
    await p.sampai(() => G.playing && !G.lock, 60, 'permainan mulai');
    const r = await p.nilai(async bebas => {
      const S = G.S, Q = G.quests; G.draw = () => {}; G.noSave = 1;
      if (!bebas && Q.beat?.id !== 'bimo2') throw Error('misi yang terbuka ' + Q.beat?.id);
      await G.sleepNight();
      const langkah = async sampai => { for (let i = 0; i < 9000 && S.min < sampai && !G.held; i++) { S.need.lapar = S.need.haus = S.need.energi = 80; S.need.wc = 10; G.pf = 2; G.update(.05); if (i % 8 === 7) await new Promise(r => setTimeout(r, 0)); } };
      await langkah(430);
      // yang baru saja berangkat masih boleh di jalan
      for (let i = 0; i < 80; i++) G.update(.05);
      const L = G.npcs.filter(m => m.plan && m.role.r !== 'usaha' && m.over === undefined), sek = L.filter(m => ['murid', 'figuran', 'geng', 'guru', 'staf'].includes(m.role.r));
      return { jam: S.min, tahan: !!G.held, sibuk: G.busy, sekolah: sek.filter(m => !m.hide).length, dari: sek.length, kurang: L.filter(m => { if (!m.hide) return false; const w = m.plan(); return w && !w.exit; }).map(m => m.name), bimo: !G.byId.bimo.hide };
    }, mode === 'bebas');
    hasil(r.bimo && r.sekolah === r.dari && r.kurang.length <= 2 && (mode === 'bebas' || r.tahan), `pagi biasa di ${mode === 'bebas' ? 'Free' : 'Story'} Mode: semua orang datang`, `jam ${Math.floor(r.jam / 60)}.${String(Math.floor(r.jam % 60)).padStart(2, '0')}, warga sekolah ${r.sekolah} dari ${r.dari}, Bimo ${r.bimo ? 'ada' : 'TIDAK ADA'}${r.sibuk ? ', masih ada adegan atau jendela terbuka' : ''}${r.kurang.length ? ', belum datang: ' + r.kurang.slice(0, 6).join(', ') : ''}`);
  }

  // Berantem sungguhan di Story Mode: tombolnya disentuh, pukulannya harus kena, lawannya bisa dikalahkan, dan cerita lanjut.
  // Dulu tiap pukulan dibatalkan di frame yang sama, dan tidak ketahuan karena uji cerita menganggap duelnya selalu menang.
  {
    const s = JSON.parse(fs.readFileSync(path.join(import.meta.dirname, 'simpanan-lama.json'))).findLast(s => s.mode === 'cerita' && s.kunci['jamkosong.save']), isi = s.kunci['jamkosong.save'];
    await buka({ 'jamkosong.save': { ...(typeof isi === 'string' ? JSON.parse(isi) : isi), day: 1, min: 606, cuaca: 'cerah', side: {}, baju: 'seragam', ep: 0, beat: 15, bid: 'reno', bd: 0, eps: {}, pos: [90, 0, 13, 1] }, 'jamkosong.mode': 'cerita', 'jamkosong.intro': '1' }, n += 1000);
    await siap(); await depan();
    await p.nilai(() => document.querySelector('#m-lanjut').click());
    await p.sampai(() => G.playing && !G.lock, 60, 'permainan mulai');
    await p.nilai(() => { G.draw = () => {}; G.noSave = 1; if (G.quests.beat?.id !== 'reno') throw Error('misi yang terbuka ' + G.quests.beat?.id); const a = G.byId.reno.a; G.warp(a.x - 1, 0, a.z + .3, 1.4); G.talk(G.byId.reno); });
    const lewati = (cukup, dtk) => p.nilai(async (f, dtk) => { const ok = (0, eval)('(' + f + ')'), t = performance.now(); while (!ok() && performance.now() - t < dtk * 1e3) { const c = document.querySelector('#ch:not([hidden]) button'); if (c) c.click(); else if (!document.querySelector('#dlg').hidden) document.querySelector('#dlg').click(); await new Promise(r => setTimeout(r, 60)); } return ok(); }, cukup.toString(), dtk);
    const mulai = await lewati(() => !!G.fight, 60);
    const T = await p.nilai(() => ['#fp', '#fk'].map(q => { const r = document.querySelector(q).getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }));
    let tekan = 0, darah = null;
    for (; mulai && tekan < 400; tekan++) {
      const [x, y] = T[tekan % 5 === 4 ? 1 : 0];
      await p.kirim('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] }); await p.kirim('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await tidur(70);
      const d = await p.nilai(() => G.fight && !G.fight.over ? G.fight.foes.map(f => Math.round(f.hp)) : null); if (!d) break; darah = d;
    }
    const lanjut = await lewati(() => G.quests.beat?.id === 'log' && !G.lock && !G.fight, 60), r = await p.nilai(() => ({ menang: !!G.S.flags.menangReno, misi: G.quests.beat?.id, hud: document.querySelector('#hud').className, tombol: document.querySelector('#fight').hidden && !document.querySelector('#walk').hidden }));
    hasil(mulai && r.menang && lanjut && r.tombol && !/duel|off/.test(r.hud), 'berantem lawan geng Reno: pukulan kena, menang, cerita lanjut', mulai ? `${tekan} kali tekan, darah lawan terakhir ${darah?.join(' dan ')}, ${r.menang ? 'menang' : 'KALAH'}, misi berikutnya ${r.misi}` : 'duelnya tidak pernah mulai');
  }

  // Beban gambar: titik yang disediakan GPU harus pas dengan yang dipakai (GPU Mali lama menyiapkan seluruh rentang indeks tiap gambar),
  // semua tingkat kualitas adaptif harus bisa digambar, dan alat ukur per bagian harus selesai.
  {
    const r = await p.nilai(async () => {
      delete G.draw; const x = G.gfx, gl = x.gl, idx = new Map(), hit = [0, 0, 0];
      const hitung = (c, o, n) => { const b = gl.getParameter(gl.ELEMENT_ARRAY_BUFFER_BINDING); let I = idx.get(b); if (!I) { I = new Uint32Array(gl.getBufferParameter(gl.ELEMENT_ARRAY_BUFFER, gl.BUFFER_SIZE) / 4); gl.getBufferSubData(gl.ELEMENT_ARRAY_BUFFER, 0, I); idx.set(b, I); } const s = new Set(); let lo = 4e9, hi = 0; for (let i = o / 4; i < o / 4 + c; i++) { const v = I[i]; s.add(v); if (v < lo) lo = v; if (v > hi) hi = v; } hit[0] += (hi - lo + 1) * n; hit[1] += s.size * n; hit[2]++; };
      G.lock = 0; G.warp(49, 0, 33, 1.57); for (let i = 0; i < 30; i++) { G.update(.05); G.draw(); }
      const runs = x.runs; x.runs = function (L, st) { for (const c of L) if (c.q ?? c.n) hitung(c.q ?? c.n, c.off, 1); return runs.call(this, L, st); };
      G.draw(); delete x.runs;
      const L = G.laju, T = [], lv = L.lv, px = new Uint8Array(4 * 64);
      while (gl.getError());
      for (let l = 0; l < 8; l++) { L.pasang(l); G.update(.01); G.draw(); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.readPixels(x.cv.width >> 1, x.cv.height >> 1, 8, 8, gl.RGBA, gl.UNSIGNED_BYTE, px); const e = gl.getError(); T.push({ l, w: x.W, h: x.H, tri: Math.round(x.stats.tri), galat: e, terang: px.reduce((a, b, i) => a + (i % 4 < 3 ? b : 0), 0) }); }
      L.pasang(lv);
      return { sedia: hit[0], pakai: hit[1], gambar: hit[2], T };
    });
    hasil(r.gambar > 5 && r.sedia <= r.pakai * 1.05, 'titik yang disediakan GPU pas dengan yang dipakai', `${(r.sedia / 1e6).toFixed(2)} juta disediakan, ${(r.pakai / 1e6).toFixed(2)} juta dipakai`);
    const rusak = r.T.filter(t => t.galat || t.terang < 100), turun = r.T.every((t, i) => !i || t.w <= r.T[i - 1].w && t.tri <= r.T[i - 1].tri * 1.02);
    hasil(!rusak.length && turun, 'delapan tingkat kualitas adaptif', rusak.length ? JSON.stringify(rusak) : r.T.map(t => `${t.w}x${t.h}`).join(', ') + `; segitiga ${r.T[0].tri} sampai ${r.T[7].tri}`);
    // HUD yang jadi satu lapisan selebar layar membuat browser mengecat ulang seluruhnya tiap stik bergeser
    let lapis = []; p.pada('LayerTree.layerTreeDidChange', e => { if (e.layers) lapis = e.layers; });
    await p.kirim('LayerTree.enable'); await p.nilai(() => { document.querySelector('#joy i').style.transform = 'translate(9px,-6px)'; }); await tidur(2500);
    const [lw, lh] = await p.nilai(() => { document.querySelector('#joy i').style.transform = ''; return [innerWidth, innerHeight]; });
    const lebar = lapis.filter(l => l.drawsContent && l.width * l.height > lw * lh * .6).length, kecil = lapis.filter(l => l.drawsContent && l.width * l.height < lw * lh * .35).length; await p.kirim('LayerTree.disable');
    hasil(lebar <= 2 && kecil >= 8, 'HUD terbagi jadi lapisan kecil', `${kecil} lapisan kecil, ${lebar} selebar layar (halaman dan gambar 3D)`);
    await p.nilai(() => { G.noSave = 1; G.hasilRekam = null; window.__t0 = performance.now(); G.ukurBagian(); });
    await p.sampai(() => /ukur per bagian/.test(G.hasilRekam || '') && !G.laju.beku, 420, 'ukur per bagian').catch(() => {});
    const u = await p.nilai(() => ({ teks: G.hasilRekam || '', dtk: (performance.now() - __t0) / 1e3, lock: G.lock }));
    hasil(/Susunan titik lama/.test(u.teks) && !/Berhenti karena/.test(u.teks) && !u.lock, 'ukur per bagian selesai', `${u.dtk.toFixed(0)} dtk`);
  }
} catch (e) { hasil(false, 'uji bermain', e.message); }
hasil(!salah.length, 'tidak ada kesalahan JavaScript atau CSP', [...new Set(salah)].slice(0, 4).join(' | '));
hasil(!keluar.size, 'tidak ada permintaan ke internet', [...keluar].slice(0, 3).join(' '));
hasil(!tak.length, 'tidak ada berkas yang tidak ditemukan', [...new Set(tak)].slice(0, 4).join(' '));

p.tutup(); chrome.kill(); server.close();
await tidur(300);
fs.rmSync(profil, { recursive: true, force: true, maxRetries: 5, retryDelay: 300 });
console.log(gagal ? `\n${gagal} pemeriksaan gagal, paket ini tidak boleh dirilis.` : '\nPaket game lulus semua pemeriksaan.');
process.exit(gagal ? 1 : 0);
