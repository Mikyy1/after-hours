// Uji aplikasi Android sungguhan di emulator: pasang, intro, sentuh, suara, pindah aplikasi, offline, pembaruan, rollback, dan simpanan.
// node uji/uji-emulator.mjs <apk uji> <folder paket uji> <folder keluaran> [apk rilis]
// Angka kecepatan dari sini tidak berarti apa-apa untuk HP: emulator menggambar dengan CPU.
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync, spawn } from 'node:child_process';
import { Halaman, tidur } from './peramban.mjs';
import { adb, buangDialog, coba, sh, siapkanEmulator, tanpaBatasWaktu } from './emulator.mjs';
import { jalankan } from './server-github.mjs';
import { lacakGalat, periksaBahan } from './bahan.mjs';

const [apk, paket, keluar, apkRilis] = process.argv.slice(2);
const PKG = 'id.afterhours.game.uji', ACT = 'id.afterhours.game.MainActivity', PORT = 9222;
fs.mkdirSync(keluar, { recursive: true });
const T0 = Date.now(), dtk = () => ((Date.now() - T0) / 1000).toFixed(0).padStart(4);
const ringkas = [];
let gagal = 0;
const hasil = (ok, nama, ket = '') => { if (!ok) gagal++; const b = `${ok ? 'LULUS' : 'GAGAL'}  ${nama}${ket ? '  [' + ket + ']' : ''}`; ringkas.push(b); console.log(`HASIL ${dtk()}s ${b}`); };
const info = t => console.log(`INFO  ${dtk()}s ${t}`);
const foto = n => { fs.writeFileSync(path.join(keluar, n + '.png'), execFileSync('adb', ['exec-out', 'screencap', '-p'], { maxBuffer: 1 << 28 })); };
const catatan = () => coba(() => adb('logcat', '-d', '-v', 'raw', '-s', 'AfterHours:I'));
const bersihLog = () => adb('logcat', '-c');
const tungguLog = async (pola, detik, nama) => { const s = Date.now() + detik * 1000; while (Date.now() < s) { const m = catatan().match(pola); if (m) return m; await tidur(1000); } throw Error(`tidak muncul: ${nama || pola}`); };
const mulai = () => adb('shell', 'am', 'start', '-W', '-n', `${PKG}/${ACT}`);
const tutupPaksa = () => adb('shell', 'am', 'force-stop', PKG);
const berkas = f => coba(() => adb('shell', 'run-as', PKG, 'cat', 'files/' + f));
const status = () => { try { return JSON.parse(berkas('game/active_version.json')); } catch { return {}; } };
const depan = () => /mCurrentFocus=.*?AFTER|mCurrentFocus=[^\n]*id\.afterhours/.test(sh('dumpsys window | grep mCurrentFocus'));

let p = null;
const sambung = async () => {
  p?.tutup();
  const pid = sh(`pidof ${PKG}`).split(' ')[0];
  coba(() => adb('forward', '--remove', `tcp:${PORT}`));
  adb('forward', `tcp:${PORT}`, `localabstract:webview_devtools_remote_${pid}`);
  p = await Halaman.sambung(PORT, x => x.url.includes('appassets'), 60);
  return p;
};
const siapLog = async detik => {
  const s = Date.now() + detik * 1000;
  for (let hilang = 0; Date.now() < s;) {
    const m = catatan().match(/siap: versi ([\d.]+) dalam (\d+) ms/); if (m) return m;
    hilang = coba(() => sh(`pidof ${PKG}`)) ? 0 : hilang + 1;
    if (hilang > 5) throw Error('proses aplikasi berhenti sebelum game siap');
    await tidur(1000);
  }
  throw Error('tidak muncul: game siap');
};
// Resolusi gambar diturunkan selama uji: tanpa kartu grafis, satu gambar bisa lebih dari empat detik dan Android menganggap aplikasinya macet.
// beku: penjaga kelancaran tidak mengubah tingkatnya sendiri selama uji
const ringankan = () => p.nilai(() => { G.laju.beku = 1; G.gfx.dyn = .35; });
const judul = async () => { await p.sampai(() => { document.querySelector('#skip')?.click(); return !!document.querySelector('#title #m-baru'); }, 120, 'halaman depan'); await ringankan(); };
const kerapatan = () => +sh('wm density').match(/(\d+)\s*$/)[1] / 160; // baris terakhir = kerapatan yang sedang dipakai
const ketuk = async s => { const r = await p.nilai(s => { const e = document.querySelector(s); if (!e) return null; e.scrollIntoView?.({ block: 'nearest' }); const b = e.getBoundingClientRect(); return [b.x + b.width / 2, b.y + b.height / 2]; }, s); if (!r) throw Error('tidak ada ' + s); const k = kerapatan(); adb('shell', 'input', 'tap', Math.round(r[0] * k), Math.round(r[1] * k)); };
// Emulator menggambar sekitar satu gambar per detik, jadi satu ketukan kadang dibatalkan Chrome karena halaman telat menjawab. Diulang sampai ada hasilnya.
const ketukSampai = async (s, f, nama) => { for (let i = 1; i <= 8; i++) { if (i > 1) buangDialog(); await ketuk(s); for (let j = 0; j < 14; j++) { await tidur(500); try { if (await p.nilai(f)) return i; } catch (e) { if (p.putus) throw e; } } } throw Error('sentuhan tidak berefek: ' + nama); };
// layar pembaruan: tombolnya baru ada kalau tidak sedang bekerja
const layarPb = async () => { if (!await p.nilai(() => !!document.querySelector('.pbr'))) { await p.nilai(() => document.querySelector('#vrs').click()); await p.sampai(() => !!document.querySelector('.pbr h3'), 30, 'layar pembaruan'); } };
const tekanPb = (n, detik = 90) => p.sampai(n => { const b = document.querySelector(`[data-pb=${n}]`); b?.click(); return !!b; }, detik, 'tombol ' + n, n);
const teksPb = () => p.nilai(() => [document.querySelector('.pbr h3')?.textContent, document.querySelector('.pbr p')?.textContent].join(' | '));
// waktu periksa terakhir dilupakan, pilihan "unduh otomatis di semua jaringan" dipertahankan
const lupaPeriksa = () => sh(`run-as ${PKG} sh -c 'echo "{\\"otomatis\\":\\"semua\\"}" > files/cache/pembaruan.json'`);
const pola = v => v.replace(/\./g, '\\.');
// Menunggu versi terunduh dan disusun; di jaringan yang dihitung kuotanya aplikasi bertanya dulu, jadi tombol Unduh ditekan
const tungguTerpasang = async (v, detik = 150) => { const s = Date.now() + detik * 1000, r = new RegExp(`versi ${pola(v)} siap, menunggu`); while (Date.now() < s) { const m = catatan().match(r); if (m) return m; if (p && !p.putus) await p.nilai(() => { document.querySelector('[data-pb=unduh]')?.click(); }).catch(() => {}); await tidur(1500); } throw Error(`versi ${v} tidak selesai diunduh`); };
const uid = () => sh(`dumpsys package ${PKG} | grep -m1 -oE "(userId|appId)=[0-9]+"`).split('=')[1];
const suara = () => coba(() => sh(`dumpsys audio | grep -E "u/pid:${uid()}/"`)).split('\n').filter(b => /AudioPlaybackConfiguration/.test(b)).map(b => (b.match(/type:(\S+)/)?.[1] || '?') + ' ' + (b.match(/state:(\w+)/)?.[1] || '?'));
// BAGIAN=A,G menjalankan sebagian saja; A dan C selalu ikut karena menyiapkan simpanan yang dipakai bagian lain
const pilih = process.env.BAGIAN?.split(',').filter(Boolean);
const bagian = async (nama, f) => {
  if (pilih?.length && !'AC'.includes(nama[0]) && !pilih.includes(nama[0])) return;
  info('--- ' + nama); buangDialog(); try { await f(); } catch (e) { hasil(false, nama, e.message.slice(0, 300)); coba(() => foto('gagal-' + nama.replace(/[^a-z0-9]+/gi, '-').slice(0, 40))); info('catatan terakhir: ' + catatan().trim().split('\n').slice(-8).join(' || ')); info('macet: ' + coba(() => adb('logcat', '-d', '-b', 'crash', '-v', 'raw')).split('\n').slice(-60).join(' | ').slice(0, 3000));
    if (nama[0] === 'A') {
      console.log('=== crash ===\n' + coba(() => adb('logcat', '-d', '-b', 'crash', '-v', 'time')).split('\n').slice(0, 160).join('\n'));
      console.log('=== aplikasi ===\n' + coba(() => adb('logcat', '-d', '-b', 'main,system', '-v', 'time')).split('\n').filter(b => /AfterHours|chromium|cr_|libc |AndroidRuntime|lowmemorykiller|WebView|ActivityManager|ActivityTaskManager|id\.afterhours/.test(b) && !/ziparchive|PackageManager|nativeloader|dex2oat|Davey|AppsFilter|NetworkFactory/.test(b)).slice(-200).join('\n'));
      selesai(); } }
};
function selesai() {
  fs.writeFileSync(path.join(keluar, 'ringkasan.txt'), ringkas.join('\n') + `\n\n${gagal} gagal dari ${ringkas.length}\n`);
  fs.writeFileSync(path.join(keluar, 'catatan.txt'), catatan());
  console.log(`HASIL ${dtk()}s ${gagal} gagal dari ${ringkas.length}`);
  // kalau aplikasi pernah telat menjawab, tampilkan apa yang sedang dikerjakan thread utamanya
  coba(() => { adb('root'); adb('wait-for-device'); for (const f of sh('ls /data/anr').split(/\s+/).filter(Boolean).slice(0, 4)) { const t = sh('cat /data/anr/' + f); if (/afterhours/.test(t)) console.log('=== ' + f + '\n' + t.split('\n').slice(0, 12).join('\n') + '\n' + (t.match(/"main" prio[\s\S]*?\n\n/)?.[0] || '').slice(0, 5000)); } });
  p?.tutup(); github.tutup();
  process.exit(gagal ? 1 : 0);
}

const github = jalankan(paket, 8099);
const terbitkan = (v, f = 'latest.json') => { github.latest = fs.readFileSync(path.join(paket, v, f)); };
const V = fs.readdirSync(paket).filter(x => /^\d/.test(x)).sort();
const [V1, V2, V3, V4] = V, V0 = JSON.parse(fs.readFileSync(path.resolve(import.meta.dirname, '../game/versi.json'))).versi;

info(`perangkat: ${sh('getprop ro.product.model')}, Android ${sh('getprop ro.build.version.release')}, ${sh('wm size')}, ${sh('wm density')}`);
info('WebView: ' + coba(() => sh('dumpsys webviewupdate | grep -m3 -E "Current WebView|versionName|version"')));
await siapkanEmulator();
coba(() => sh('settings put secure show_ime_with_hard_keyboard 1'));
tanpaBatasWaktu(PKG);

await bagian('A. pasang dan buka pertama kali', async () => {
  coba(() => adb('uninstall', PKG));
  adb('install', '-r', '-g', apk);
  bersihLog();
  const rekam = spawn('adb', ['shell', 'screenrecord', '--time-limit', '14', '--bit-rate', '12000000', '/sdcard/intro.mp4']);
  await tidur(900);
  const t = Date.now();
  console.log(mulai());
  for (const [i, d] of [2, 5, 9, 15, 25].entries()) { await tidur(d * 1000 - (i ? [2, 5, 9, 15, 25][i - 1] * 1000 : 0)); coba(() => foto(`00-buka-${String(d).padStart(2, '0')}s`)); info(`${d} dtk: ` + sh('dumpsys window | grep mCurrentFocus') + ', pid ' + coba(() => sh(`pidof ${PKG}`))); }
  const m = await siapLog(240);
  hasil(m[1] === V0, 'pertama kali dibuka sampai game siap', `versi ${m[1]}, ${((Date.now() - t) / 1000).toFixed(0)} dtk di emulator`);
  await new Promise(r => { rekam.on('exit', r); setTimeout(r, 15000); });
  coba(() => adb('pull', '/sdcard/intro.mp4', path.join(keluar, 'intro.mp4')));
  await sambung(); await p.sampai(() => { document.querySelector('#skip')?.click(); return !!document.querySelector('#title #m-baru'); }, 120, 'halaman depan'); await tidur(2500);
  foto('01-halaman-depan');
  const h = await p.nilai(() => ({ url: location.href, w: innerWidth, h: innerHeight, gl: G.gfx.gl instanceof WebGL2RenderingContext, gpu: G.gpu, tier: G.tier, app: document.documentElement.classList.contains('app'), ua: navigator.userAgent.match(/Chrome\/\S+/)?.[0], bilah: getComputedStyle(document.documentElement).getPropertyValue('--cl') }));
  info(JSON.stringify(h));
  hasil(h.gl, 'WebGL 2.0 berjalan', `${h.ua}, ${h.gpu}`);
  hasil(h.w > h.h && /landscape|ROTATION_90|rotation=1|mCurrentRotation=ROTATION_90/i.test(sh('dumpsys window displays | grep -iE "mCurrentRotation|mRotation|orientation" | head -5')), 'layar penuh mendatar', `${h.w}x${h.h} px CSS`);
  hasil(h.app && h.url === `https://appassets.androidplatform.net/game/${V0}/index.html`, 'game dimuat dari penyimpanan HP', h.url);
  const b = await p.nilai(periksaBahan); await ringankan();
  // Penerjemah gambar milik emulator kadang melaporkan galat 1281 untuk satu lapisan tekstur padahal isinya sampai, jadi yang dinilai isinya.
  hasil(!b.rusak.length, 'semua bahan dan peta cahaya sampai ke mesin gambar', `format ${b.format}, tekstur paling besar ${b.batas}, galat ${b.sebelum}/${b.galat}, rusak ${JSON.stringify(b.rusak).slice(0, 600)}`);
  if (b.rusak.length) { // cari panggilan yang ditolak
    const { identifier } = await p.kirim('Page.addScriptToEvaluateOnNewDocument', { source: `(${lacakGalat})()` });
    await p.kirim('Page.reload'); await tidur(4000); await judul(); await tidur(60000);
    for (const x of await p.nilai(() => window.__gl)) info('galat gambar ' + JSON.stringify(x));
    await p.kirim('Page.removeScriptToEvaluateOnNewDocument', { identifier });
    await p.kirim('Page.reload'); await tidur(4000); await judul();
  }
  const f = sh(`run-as ${PKG} sh -c "ls files files/game files/game/versions files/saves"`);
  hasil(/versions/.test(f) && f.includes(V0) && /settings/.test(f), 'susunan folder', f.replace(/\s+/g, ' '));
});

await bagian('B. sentuhan sungguhan dan papan ketik', async () => {
  const kali = [];
  kali.push(await ketukSampai('#m-baru', () => !!document.querySelector('#md-bebas'), 'Main')); await tidur(1500);
  kali.push(await ketukSampai('#md-bebas', () => !document.querySelector('#md-bebas') || document.querySelector('#md-bebas').classList.contains('on'), 'Free Mode')); await tidur(1500);
  if (await p.nilai(() => !!document.querySelector('#ml'))) kali.push(await ketukSampai('#ml', () => !!document.querySelector('#pk'), 'Buka Free Mode')); await tidur(1500);
  kali.push(await ketukSampai('#pk', () => !!document.querySelector('#nm'), 'Pakai karakter ini')); await tidur(1500);
  hasil(true, 'tombol menu bisa disentuh', 'ketukan per tombol: ' + kali.join(', '));
  await ketukSampai('#nm', () => document.activeElement?.id === 'nm', 'kolom nama');
  // game diberi tahu tinggi papan ketik lewat pesan "papan"; ditunggu karena emulator lambat menampilkannya
  await p.nilai(async () => { const { dengar } = await import(new URL('js/app.js', location.href)); window.__papan = 0; dengar('papan', m => { window.__papan = Math.max(window.__papan, m.tinggi); }); });
  await p.sampai(() => window.__papan > 0, 25, 'papan ketik').catch(() => {}); await tidur(4000);
  const ime = /mInputShown=true|mImeShowing=true|isInputViewShown=true/.test(sh('dumpsys input_method | grep -E "mInputShown|mImeShowing|isInputViewShown" | head -5'));
  const g = await p.nilai(() => { const b = document.querySelector('#nm').getBoundingClientRect(); return { papan: window.__papan, atas: b.top, bawah: b.bottom, geser: document.querySelector('#stage').style.translate, h: innerHeight, fokus: document.activeElement?.id }; });
  foto('02-papan-ketik'); info('papan ketik ' + JSON.stringify({ ime, ...g }));
  hasil(g.fokus === 'nm' && g.papan > 0 && g.atas >= 0 && g.bawah <= g.h - g.papan, 'kolom nama tetap terlihat di atas papan ketik', `papan ketik ${ime ? 'tampil' : 'tidak tampil'} setinggi ${g.papan.toFixed(0)}, kolom di ${g.atas.toFixed(0)}-${g.bawah.toFixed(0)} dari ${g.h}`);
  sh('input keyevent KEYCODE_MOVE_END'); sh('input text Uji');
  await p.sampai(() => /Uji$/.test(document.querySelector('#nm').value), 20, 'nama').catch(() => {}); const nama = await p.nilai(() => document.querySelector('#nm').value); hasil(/Uji$/.test(nama), 'mengetik nama', nama);
  sh('input keyevent BACK'); const lepas = await p.sampai(() => !document.querySelector('#stage').style.translate, 20, 'panggung turun').catch(() => false); hasil(lepas, 'panggung kembali setelah papan ketik ditutup');
  await ketukSampai('#ok', () => !document.querySelector('#ok'), 'Mulai');
  await p.sampai(() => { document.querySelector('#skip')?.click(); return G.playing && !G.lock; }, 120, 'Free Mode mulai');
  await tidur(3000); foto('03-free-mode');
  const a = await p.nilai(() => { const j = document.querySelector('#joy').getBoundingClientRect(); return { x: G.P.x, z: G.P.z, yaw: G.cam.yaw, jx: j.x + j.width / 2, jy: j.y + j.height / 2, W: innerWidth, H: innerHeight }; });
  const k = kerapatan(), jx = Math.round((a.jx > 5 ? a.jx : a.W * .16) * k), jy = Math.round((a.jy > 5 ? a.jy : a.H * .72) * k);
  sh(`input swipe ${jx} ${jy} ${jx} ${Math.round(jy - 70 * k)} 6000`);
  sh(`input swipe ${Math.round(a.W * .62 * k)} ${Math.round(a.H * .4 * k)} ${Math.round(a.W * .8 * k)} ${Math.round(a.H * .4 * k)} 900`);
  const b = await p.nilai(() => ({ x: G.P.x, z: G.P.z, yaw: G.cam.yaw }));
  hasil(Math.hypot(b.x - a.x, b.z - a.z) > .15, 'tongkat gerak', `berpindah ${Math.hypot(b.x - a.x, b.z - a.z).toFixed(2)} m`);
  hasil(Math.abs(b.yaw - a.yaw) > .02, 'geser kamera', `berputar ${(b.yaw - a.yaw).toFixed(2)} rad`);
});

await bagian('C. simpanan ditulis ke berkas aplikasi', async () => {
  if (!await p.nilai(() => G.playing)) { // B dilewati: mulai Free Mode lewat fungsi game
    await p.nilai(async () => { const { newFree } = await import(new URL('js/bebas.js', location.href)); const f = newFree('Uji'); f.bb.mulai = 0; f.min = 700; localStorage.setItem('jamkosong.bebas', JSON.stringify(f)); localStorage.setItem('jamkosong.mode', 'bebas'); G.noSave = 1; location.reload(); });
    await tidur(3000); await sambung(); await judul(); await p.nilai(() => document.querySelector('#m-lanjut').click()); await p.sampai(() => G.playing && !G.lock, 120, 'Free Mode mulai');
  }
  await p.nilai(() => { G.S.uang = 98765; G.S.inv.roti = 3; G.save(); }); await tidur(1500);
  const s = JSON.parse(berkas('saves/free/save.json'));
  hasil(s.uang === 98765 && s.inv.roti === 3 && /Uji$/.test(s.nama), 'Free Mode tersimpan di files/saves/free', `${s.nama}, Rp${s.uang}`);
  // simpanan Story Mode dibuat dari fungsi game sendiri
  await p.nilai(async () => { const { newSave } = await import(new URL('js/game.js', location.href)); const c = newSave('Maya'); Object.assign(c, { beat: 4, uang: 43210, tokoh: 'maya', min: 500 }); localStorage.setItem('jamkosong.save', JSON.stringify(c)); }); await tidur(1200);
  const c = JSON.parse(berkas('saves/story/save.json'));
  hasil(c.nama === 'Maya' && c.beat === 4 && c.uang === 43210, 'Story Mode tersimpan di files/saves/story');
});

await bagian('N. ukur per bagian dan tombol Salin', async () => {
  // alat yang dipakai pemain untuk mencari bagian terberat di HP-nya: harus selesai tanpa merusak WebGL, dan hasilnya bisa disalin lewat aplikasi
  await p.nilai(() => { G.laju.beku = 0; G.hasilRekam = null; G.ukurBagian(); });
  await p.sampai(() => /ukur per bagian/.test(G.hasilRekam || '') && !!document.querySelector('[data-salin]'), 600, 'hasil ukur per bagian');
  const r = await p.nilai(() => ({ t: G.hasilRekam, hilang: G.gfx.gl.isContextLost(), pvs: !!G.gfx.pvs, uji: G.gfx.uji, dyn: G.gfx.dyn })); foto('21-ukur-per-bagian'); info(r.t.replace(/\n/g, ' | '));
  hasil(/Semua bagian: [\d,]+ ms/.test(r.t) && /Susunan titik lama \(1\.0\.0\): [\d,]+ ms/.test(r.t) && /tingkat 7: [\d,]+ ms/.test(r.t) && !/Berhenti karena/.test(r.t), 'ukur per bagian selesai', `${r.t.split('\n').length} baris`);
  hasil(!r.hilang && r.pvs && !r.uji, 'gambar kembali normal setelah diukur', JSON.stringify({ ...r, t: undefined }));
  await ringankan(); await ketukSampai('[data-salin]', () => /Tersalin/.test(document.body.textContent), 'Salin hasil');
  const v = await p.nilai(async () => { const { tanya } = await import(new URL('js/app.js', location.href)); return (await tanya('tempel', {}, 15000))?.v; });
  hasil(v === r.t, 'hasilnya tersalin ke papan klip HP', `${v?.length} huruf`);
  await p.nilai(() => { G.ui.close(); });
});

await bagian('D. pindah aplikasi, suara, dan tombol kembali', async () => {
  const s1 = suara(); info('suara saat main: ' + JSON.stringify(s1));
  const t1 = await p.nilai(() => G.time);
  sh('input keyevent HOME'); await tidur(7000);
  const s2 = suara(); info('suara di latar: ' + JSON.stringify(s2));
  hasil(s1.some(x => /started/.test(x)), 'suara menyala saat main', s1.join(', '));
  hasil(!s2.some(x => /started/.test(x)), 'suara berhenti saat aplikasi di latar', s2.join(', ') || 'tidak ada');
  const pid = sh(`pidof ${PKG}`);
  mulai(); await tidur(5000);
  const s3 = suara(); info('suara setelah kembali: ' + JSON.stringify(s3));
  const r = await p.nilai(async () => { const a = G.time; await new Promise(r => setTimeout(r, 2500)); return { jalan: G.time - a, playing: G.playing, t: G.time }; });
  hasil(sh(`pidof ${PKG}`) === pid && r.playing && r.jalan > .05, 'permainan dilanjutkan, bukan dimulai ulang', `waktu game ${t1.toFixed(1)} lalu ${r.t.toFixed(1)}`);
  hasil(s3.filter(x => /started/.test(x)).length <= Math.max(1, s1.filter(x => /started/.test(x)).length) && s3.some(x => /started/.test(x)), 'suara kembali dan tidak dobel', s3.join(', '));
  await p.nilai(() => { G.lock = 0; });
  sh('input keyevent BACK'); await p.sampai(() => !!G.menuOn, 45, 'menu terbuka'); await tidur(2500); foto('04-menu');
  sh('input keyevent BACK'); await p.sampai(() => !G.menuOn, 45, 'menu tertutup');
  hasil(true, 'tombol kembali membuka dan menutup menu');
});

await bagian('E. WebGL kehilangan konteks', async () => {
  bersihLog();
  await p.nilai(() => { G.gfx.gl.getExtension('WEBGL_lose_context').loseContext(); });
  await tungguLog(/kehilangan konteks/, 20);
  await tidur(3000); await sambung(); await judul();
  const l = await p.nilai(() => document.querySelector('#m-lanjut small')?.textContent);
  hasil(/Uji/.test(l || ''), 'game memuat ulang sendiri dan simpanan tetap ada', l);
});

await bagian('F. keluar dan buka lagi tanpa internet', async () => {
  for (let i = 0; i < 4 && depan(); i++) { sh('input keyevent 4 4'); await tidur(5000); }
  await tidur(4000); hasil(!depan(), 'tombol kembali di halaman depan menutup aplikasi');
  sh('svc wifi disable'); sh('svc data disable'); await tidur(3000); tutupPaksa(); bersihLog(); mulai();
  const m = await siapLog(240); await sambung(); await judul(); await tidur(2500);
  const r = await p.nilai(() => ({ on: navigator.onLine, v: document.querySelector('#vrs')?.textContent, c: G.sv.cerita?.uang, b: G.sv.bebas?.uang, roti: G.sv.bebas?.inv.roti }));
  info(JSON.stringify(r)); foto('05-offline'); info('bilah status tampil: ' + coba(() => sh('dumpsys window | grep -iE "statusBars.*visible=" | head -3')).replace(/\s+/g, ' ').slice(0, 300));
  hasil(m[1] === V0, 'game terbuka tanpa internet', `${m[2]} ms`);
  hasil(r.c === 43210 && r.b === 98765 && r.roti === 3, 'simpanan lama kedua mode terbaca tanpa internet');
  for (const mode of ['bebas', 'cerita']) {
    await p.nilai(m => { const s = G.sv[m]; localStorage.setItem('jamkosong.mode', m); document.querySelector('#m-baru').click(); }, mode); await p.sampai(m => !!document.querySelector('#md-' + m), 20, 'mode', mode);
    await p.nilai(m => { document.querySelector('#md-' + m).click(); }, mode); await tidur(900); await p.nilai(() => document.querySelector('#ml')?.click());
    await p.sampai(() => !!document.querySelector('#lj,[data-a=lanjut]'), 30, 'lanjutkan'); await p.nilai(() => document.querySelector('#lj,[data-a=lanjut]').click());
    await p.sampai(() => G.playing, 90, 'main ' + mode); await tidur(2500);
    const g = await p.nilai(() => ({ nama: G.S.nama, uang: G.S.uang, beat: G.S.beat })); foto(`06-offline-${mode}`);
    hasil(mode === 'bebas' ? g.uang === 98765 : g.uang === 43210 && g.nama === 'Maya', `${mode === 'bebas' ? 'Free' : 'Story'} Mode bisa dimainkan tanpa internet`, JSON.stringify(g));
    await p.nilai(() => { G.save(); location.reload(); }); await tidur(2500); await sambung(); await judul();
  }
  await layarPb(); await p.sampai(() => document.querySelector('.pbr h3').textContent === 'Sedang offline', 30, 'offline').catch(() => {}); await tidur(8000); foto('07-layar-offline'); const t = await teksPb(); hasil(/^Sedang offline/.test(t), 'layar pembaruan: offline', t);
});

await bagian(`G. pembaruan ${V0} ke ${V1}`, async () => {
  terbitkan(V1, 'latest-palsu.json');
  sh('svc wifi enable'); sh('svc data enable'); await tidur(9000);
  if (await p.nilai(() => G.playing)) { await p.nilai(() => { G.save(); location.reload(); }); await tidur(3000); await sambung(); await judul(); }
  await layarPb(); await tekanPb('periksa');
  await p.sampai(() => /ditolak/.test(document.querySelector('.pbr p')?.textContent), 90, 'ditolak').catch(() => {}); await tidur(2500); foto('08-tanda-tangan-palsu');
  const t = await teksPb(); hasil(/ditolak/.test(t) && !github.minta.some(x => /after-hours-/.test(x)), 'manifes bertanda tangan palsu ditolak, tidak ada yang diunduh', t);
  terbitkan(V1); github.terkirim = 0; github.lambat = 700;
  await tekanPb('periksa'); await p.sampai(() => /Mengunduh|tersedia|siap/.test(document.querySelector('.pbr h3')?.textContent || ''), 90, 'pembaruan ditemukan'); await tidur(1500); foto('09-tersedia'); info(await teksPb());
  await p.nilai(() => { document.querySelector('[data-po=semua]').click(); }); // unduh otomatis di semua jaringan
  await tungguTerpasang(V1); github.lambat = 0; await tidur(2500);
  const besar = fs.statSync(path.join(paket, V1, 'paket.zip')).size;
  hasil(github.terkirim < besar / 4, 'hanya bagian yang berubah diunduh', `${(github.terkirim / 1024).toFixed(0)} KB dari paket ${(besar / 1024 / 1024).toFixed(1)} MB`);
  hasil(status().active === V0 && status().pending === V1, 'versi yang sedang dimainkan tidak disentuh', JSON.stringify(status()));
  foto('10-siap-dipasang'); bersihLog();
  for (let i = 0; i < 8 && !p.putus; i++) { buangDialog(); await ketuk('[data-pb=terapkan]').catch(() => {}); for (let j = 0; j < 12 && !p.putus; j++) await tidur(500); } await tidur(800); foto('11-memasang');
  const m = await siapLog(240); await sambung(); await judul(); await tidur(2500);
  const r = await p.nilai(() => ({ v: window.__versiUji, url: location.pathname, b: G.sv.bebas?.uang, c: G.sv.cerita?.uang, beat: G.sv.cerita?.beat, toast: document.querySelector('#toasts')?.textContent }));
  foto('12-berhasil');
  hasil(m[1] === V1 && r.v === V1, 'versi baru berjalan', JSON.stringify(r));
  hasil(r.b === 98765 && r.c === 43210 && r.beat === 4, 'simpanan sama setelah pembaruan');
  hasil(status().previous === V0 && sh(`run-as ${PKG} sh -c "ls files/game/versions"`).includes(V0), 'versi sebelumnya dipertahankan', sh(`run-as ${PKG} sh -c "ls files/game/versions files/saves/backup"`).replace(/\s+/g, ' '));
});

await bagian(`H. pembaruan rusak ${V2} (modul salah tulis) dikembalikan`, async () => {
  const dasar = status().active; terbitkan(V2); tutupPaksa(); bersihLog(); lupaPeriksa();
  mulai(); await siapLog(240); await sambung(); await tungguTerpasang(V2);
  tutupPaksa(); bersihLog(); mulai();
  await tungguLog(new RegExp(`versi ${pola(V2)} dibatalkan`), 200, 'rollback');
  const m = await siapLog(240); await sambung(); await judul(); await tidur(3000); foto('13-rollback');
  const r = await p.nilai(() => ({ b: G.sv.bebas?.uang, c: G.sv.cerita?.uang, toast: document.querySelector('#toasts')?.textContent, vrs: document.querySelector('#vrs')?.textContent }));
  hasil(m[1] === dasar && status().active === dasar, 'kembali ke versi sebelumnya tanpa membuka ulang aplikasi', `${dasar}, ` + JSON.stringify(r));
  hasil(r.b === 98765 && r.c === 43210, 'simpanan tetap setelah rollback');
  await layarPb(); await tidur(8000); foto('14-layar-dibatalkan'); const t = await teksPb(); hasil(/dibatalkan/.test(t), 'layar pembaruan: dibatalkan', t);
});

await bagian(`I. pembaruan ${V3} yang merusak simpanan lalu gagal`, async () => {
  const dasar = status().active; terbitkan(V3); tutupPaksa(); lupaPeriksa(); bersihLog(); mulai(); await siapLog(240);
  await sambung(); await tungguTerpasang(V3); tutupPaksa(); bersihLog(); mulai();
  await tungguLog(/simpanan dipulihkan dari cadangan/, 200, 'simpanan dipulihkan');
  const m = await siapLog(240); await sambung(); await judul(); await tidur(2000);
  const r = await p.nilai(() => ({ b: G.sv.bebas?.uang, roti: G.sv.bebas?.inv.roti, c: G.sv.cerita?.uang }));
  hasil(m[1] === dasar && r.b === 98765 && r.roti === 3 && r.c === 43210, 'simpanan yang sempat dirusak versi baru dipulihkan', JSON.stringify(r));
});

await bagian(`J. unduhan ${V4} terputus: aplikasi dimatikan di tengah`, async () => {
  const dasar = status().active; terbitkan(V4); github.lambat = 220; github.terkirim = 0; tutupPaksa(); lupaPeriksa(); bersihLog(); mulai(); await siapLog(240);
  for (let i = 0; i < 90 && github.terkirim < 700000; i++) await tidur(1000);
  const awal = github.terkirim; tutupPaksa(); github.lambat = 0;
  hasil(awal > 300000 && status().active === dasar && !status().pending, 'versi aktif utuh setelah aplikasi dimatikan saat mengunduh', `${(awal / 1024).toFixed(0)} KB terunduh, ${JSON.stringify(status())}`);
  github.terkirim = 0; github.putusSetelah = 150000; github.putusKali = 2;
  lupaPeriksa(); bersihLog(); mulai(); await siapLog(240);
  const l = await tungguLog(new RegExp(`versi ${pola(V4)}: (\\d+) byte diunduh`), 150, 'selesai mengunduh'), semua = JSON.parse(fs.readFileSync(path.join(paket, V4, 'baru.json'))).byte;
  hasil(+l[1] < semua, 'dilanjutkan dan tahan putus sambungan', `sisa ${(l[1] / 1024).toFixed(0)} KB dari ${(semua / 1024).toFixed(0)} KB, dikirim server ${(github.terkirim / 1024).toFixed(0)} KB`);
  await tungguTerpasang(V4, 60);
  tutupPaksa(); bersihLog(); mulai(); const m = await siapLog(240); hasil(m[1] === V4, `versi ${V4} berjalan saat game dibuka kembali`);
  await sambung(); await judul(); const r = await p.nilai(() => ({ b: G.sv.bebas?.uang, c: G.sv.cerita?.uang })); hasil(r.b === 98765 && r.c === 43210, 'simpanan tetap');
});

await bagian('K. mesin WebView berhenti mendadak', async () => {
  const dasar = status().active; if (!p || p.putus) { await sambung(); await judul(); } bersihLog();
  p.kirim('Page.crash', {}, 4000).catch(() => {});
  await tungguLog(/mesin WebView berhenti/, 60); const m = await siapLog(240); await sambung(); await judul();
  hasil(m[1] === dasar, 'game dibuka lagi sendiri', `versi ${m[1]}`);
});

await bagian('L. penyimpanan HP penuh', async () => {
  github.latest = null; adb('uninstall', PKG); adb('install', '-r', '-g', apk); tanpaBatasWaktu(PKG);
  bersihLog(); mulai(); await siapLog(240); await sambung(); await judul();
  const kosong = () => Math.floor(+sh('df -k /data | tail -1').split(/\s+/)[3] / 1024), awal = kosong();
  sh(`dd if=/dev/zero of=/data/local/tmp/isi bs=1048576 count=${Math.max(0, awal - 16)} 2>/dev/null; sync`);
  try {
    info(`ruang kosong ${awal} MB, disisakan ${kosong()} MB`); terbitkan(V1); bersihLog(); await layarPb(); await tekanPb('periksa');
    const s = Date.now() + 120000; let l; while (Date.now() < s && !(l = catatan().match(/pembaruan [\d.]+ gagal: (\S+), ([^\n]*)/))) { await p.nilai(() => { document.querySelector('[data-pb=unduh]:not([data-k])')?.click(); }); await tidur(2000); }
    await tidur(2500); foto('15-penyimpanan-penuh'); const t = await teksPb();
    hasil(l?.[1] === 'ruang' && /penuh/.test(t), 'pembaruan berhenti baik-baik saat ruang kurang', `${l?.[2]}; ${t}`);
    hasil(status().active === V0 && !status().pending, 'versi aktif tetap jalan', JSON.stringify(status()));
  } finally { sh('rm -f /data/local/tmp/isi'); }
});

if (apkRilis) await bagian('M. APK rilis (kode dirampingkan, bukan varian uji)', async () => {
  const R = 'id.afterhours.game'; coba(() => adb('uninstall', R)); adb('install', '-r', apkRilis); tanpaBatasWaktu(R); bersihLog();
  adb('shell', 'am', 'start', '-W', '-n', `${R}/${ACT}`); const m = await siapLog(240); await tidur(6000); foto('20-apk-rilis');
  hasil(m[1] === V0, 'APK rilis terbuka sampai siap', `${m[2]} ms`);
  // Di emulator ber-Android "userdebug", Android sendiri membuka pintu pemeriksaan WebView untuk semua aplikasi; di HP biasa hanya aplikasi yang bisa di-debug.
  hasil(!/DEBUGGABLE/.test(sh(`dumpsys package ${R} | grep -E "^ *(pkgF|f)lags="`)), 'APK rilis tidak bisa di-debug', sh(`dumpsys package ${R} | grep -m1 -E "flags="`).trim() + ', emulator ' + sh('getprop ro.build.type'));
  hasil(/run-as: package not debuggable|not debuggable/.test((() => { try { return adb('shell', `run-as ${R} ls 2>&1`); } catch (e) { return String(e.stdout) + e.message; } })()), 'data aplikasi rilis tidak bisa dibaca dari luar');
});

selesai();
