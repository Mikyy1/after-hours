// pemain.js — pemain otomatis untuk menguji Story Mode. Dimasukkan ke halaman game oleh uji-cerita.mjs.
// Ia memakai jalan yang sama dengan pemain: stik, tombol aksi, dialog, pilihan, kuis, basket, duel, kembalian.
// Yang dibantu hanya kebutuhan badan (supaya tidak pingsan) dan jeda adegan yang dipercepat; dunia tidak digambar.
(() => {
  const setT = window.setTimeout.bind(window), setI = window.setInterval.bind(window), CEPAT = 6;
  window.setTimeout = (f, ms = 0, ...a) => setT(f, ms / CEPAT, ...a);
  window.setInterval = (f, ms = 0, ...a) => setI(f, Math.max(1, ms / CEPAT), ...a);
  const napas = () => new Promise(r => setT(r, 0)), $ = s => document.querySelector(s), acak = Math.random;
  const HARI = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'];

  const B = window.PEMAIN = {
    pilih: 'awal', // jawaban dialog: 'awal', 'akhir', atau 'acak'
    kuis: true, // jawab kuis dan kembalian dengan benar
    zona: [.41, .59], // bagian meteran basket tempat tombol dilepas; layar menyala di .396 sampai .604
    masalah: [], misi: [], jejak: [], waktu: 0
  };
  const jam = B.jam = () => `H${G.S.day} ${HARI[G.S.day % 7]} ${String(G.S.min / 60 | 0).padStart(2, '0')}.${String(G.S.min % 60 | 0).padStart(2, '0')}`;
  const ingat = t => { B.jejak.push(`${jam()} ${t} @${G.P.x.toFixed(0)},${G.P.z.toFixed(0)}`); if (B.jejak.length > 30) B.jejak.shift(); };
  const lapor = B.lapor = t => { const s = `${jam()} [${G.quests.beat?.id || '-'}] ${t}`, k = s.replace(/^.*?\[/, '').replace(/[\d.,]+/g, '#'); if (!B.masalah.some(m => m.k === k)) B.masalah.push({ k, s, jejak: B.jejak.slice(-6) }); };

  // ---------- jawaban layar ----------
  const PASTI = /^(Antar pesanan|Gas$|Tidur sampai pagi|Siap, gue bantu)/; // pilihan yang meneruskan cerita
  const sudah = new Map();
  let KUNCI = null;
  const siap = B.siap = import(new URL('./js/data.js', document.baseURI).href).then(m => { KUNCI = {}; for (const k in m.QUIZ) for (const [t, o, a] of m.QUIZ[k]) KUNCI[t] = o[a]; });
  const tekanLayar = (e, t) => e.dispatchEvent(new PointerEvent(t, { bubbles: true, cancelable: true, pointerId: 7, pointerType: 'touch' }));
  const jawab = () => {
    const M = $('#modal'), C = $('#ch'), D = $('#dlg');
    if (!M.hidden && !M.classList.contains('bye') && M.firstChild) {
      const O = [...M.querySelectorAll('.opt button')], baru = M._isi !== M.firstChild;
      if (O.length) { // kuis
        if (!baru) return;
        M._isi = M.firstChild;
        const t = KUNCI?.[M.querySelector('h4')?.textContent];
        (O.find(o => (o.textContent === t) === B.kuis) || O[0]).click();
      } else if ($('#sl')) { // hormat bendera
        const x = parseFloat($('#sl').style.left) || 50;
        tekanLayar(window, 'pointerup');
        if (x > 54) tekanLayar($('#s0'), 'pointerdown'); else if (x < 46) tekanLayar($('#s1'), 'pointerdown');
      } else if ($('#ck')) { // uang kembalian
        if (!baru) return;
        M._isi = M.firstChild;
        const m = [...M.querySelectorAll('p')].map(e => e.textContent).join(' ').match(/Total Rp([\d.]+), bayar Rp([\d.]+)/);
        let sisa = +m[2].replace(/\./g, '') - +m[1].replace(/\./g, '');
        if (B.kuis) for (const b of M.querySelectorAll('[data-d]')) while (sisa >= +b.dataset.d) { b.click(); sisa -= +b.dataset.d; }
        $('#ck').click();
      } else (M.querySelector('.btns .btn.y') || M.querySelector('.btns .btn') || M.querySelector('button'))?.click();
    } else if (!C.hidden) {
      const L = [...C.querySelectorAll('button')], teks = L.map(b => b.textContent), k = teks.join('|'), n = sudah.get(k) || 0;
      if (!L.length) return;
      sudah.set(k, n + 1);
      const pasti = teks.findIndex(t => PASTI.test(t)), awal = B.pilih === 'awal' ? 0 : B.pilih === 'akhir' ? L.length - 1 : Math.floor(acak() * L.length);
      L[pasti >= 0 ? pasti : (awal + n) % L.length].click(); // pertanyaan yang diulang (sidang) dicoba jawaban berikutnya
    } else if (!D.hidden) D.click();
  };

  // ---------- waktu ----------
  // jalankan permainan sampai syaratnya benar; maks dalam detik permainan
  const jalan = B.sampai = async (benar, maks = 60) => {
    let t = 0, n = 0;
    while (!benar()) {
      if (++n % 4 === 0) for (const m of G.npcs) { const jauh = (m.a.x - G.P.x) ** 2 + (m.a.z - G.P.z) ** 2 > 49; m.a._v = jauh ? false : undefined; if (jauh) m.a._b = 0; } // rangka orang jauh tidak perlu dihitung
      for (let i = 0; i < 5 && !(i && benar()); i++) {
        const s = G.S.min, h = G.S.day, sibuk = G.busy || G.quests.running;
        G.pf = 2; G.crowd?.tick(); G.update(.05); t += .05; B.waktu += .05; B.tiap?.(.05);
        if (!sibuk && !G.busy && G.S.day === h && G.S.min < s - .01) lapor(`jam mundur dari ${s.toFixed(0)} ke ${G.S.min.toFixed(0)}`);
      }
      const n0 = G.S.need;
      for (const k of ['lapar', 'haus', 'energi', 'bersih']) if (n0[k] < 45) n0[k] = 80;
      if (n0.wc > 70) n0.wc = 10;
      jawab();
      await napas();
      if (t > maks) return false;
    }
    return true;
  };
  const tenang = B.tenang = (maks = 400) => jalan(() => !G.lock && !G.modal && !G.quests.running && !G.fight && !G.mini, maks);

  // ---------- bergerak ----------
  const rute = (x, y, z) => { const P = G.P; for (const [a, b] of [[0, 0], [0, .6], [0, -.6], [.6, 0], [-.6, 0]]) { const L = G.nav.path(P.x + a, P.y, P.z + b, x, y, z); if (L?.length) return L; } return []; };
  const bukaPintu = () => {
    const P = G.P;
    for (const c of G.doors) {
      if (c.open || Math.hypot(c.x - P.x, c.z - P.z) > 1.45 || Math.abs(c.y - 1.1 - P.y) > 1.2) continue;
      if ((c.x - P.x) * Math.sin(G.cam.yaw) + (c.z - P.z) * Math.cos(G.cam.yaw) < -.1) continue;
      if (c.lock && !G.has(c.lock)) { B.kunci = c.name || c.id; return; }
      G.findAct();
      const k = (G.aksi || []).findIndex(e => e.a === c);
      if (k >= 0) G.interact(k); else G.setDoor(c, 1, 0, P);
      return;
    }
  };
  const mintaGerbang = async () => {
    G.findAct();
    const k = (G.aksi || []).findIndex(e => e.a?.type === 'gate');
    if (k < 0) return 'gerbang tertutup dan tombolnya tidak ada, yang ditawarkan: ' + ((G.aksi || []).map(e => e.label).join(' | ') || 'tidak ada');
    G.interact(k);
    await jalan(() => !G.busy, 40); await jalan(() => G.gate.open, 1.2);
    return G.gate.open ? '' : 'gerbang tetap tertutup';
  };
  // berjalan dengan stik mengikuti jalan yang ada; hasil '' berarti sampai
  const ke = B.ke = async (x, y, z, o = {}) => {
    const P = G.P, I = G.ui.in, tol = o.tol ?? .55, sampai = () => o.cukup?.() || Math.hypot(x - P.x, z - P.z) < tol && Math.abs(y - P.y) < 1.4;
    ingat(`jalan ke ${x.toFixed(0)},${z.toFixed(0)}`); B.kunci = null;
    for (let u = 0; u < 7; u++) {
      const L = rute(x, y, z);
      if (!L.length) return 'tidak ada jalan';
      L.push([x, y, z]);
      let i = 0, bx = P.x, bz = P.z, t = 0, mandek = false;
      I.run = true;
      B.tiap = dt => {
        if (G.busy || P.act) { I.mx = I.my = 0; return; }
        while (i < L.length - 1 && Math.hypot(L[i][0] - P.x, L[i][2] - P.z) < .42) i++;
        const d = Math.hypot(L[i][0] - P.x, L[i][2] - P.z);
        G.cam.yaw = Math.atan2(L[i][0] - P.x, L[i][2] - P.z); I.mx = 0; I.my = d < .05 ? 0 : -1; t += dt;
        if (t > .3 && (t * 20 | 0) % 6 === 0) bukaPintu();
        if (t > 2.2) { mandek = Math.hypot(P.x - bx, P.z - bz) < .35; bx = P.x; bz = P.z; t = 0; }
      };
      const cukup = await jalan(() => sampai() || mandek || B.kunci, 150);
      B.tiap = null; I.mx = I.my = 0;
      if (sampai()) return '';
      if (B.kunci) return 'terkunci: ' + B.kunci;
      if (!cukup) return 'terlalu lama';
      const g = G.K.acts.find(a => a.type === 'gate' && Math.abs(a.x - P.x) < 5 && Math.abs(a.z - P.z) < 3);
      if (g && !G.gate.open) { const e = await mintaGerbang(); if (e) return e; } else { const s = acak() < .5 ? 1 : -1; B.tiap = () => { I.mx = s; I.my = -.2; }; await jalan(() => false, .6); B.tiap = null; I.mx = I.my = 0; }
    }
    return `macet di ${P.x.toFixed(1)},${P.z.toFixed(1)}`;
  };
  const tekan = async (cari, nama) => {
    for (let i = 0; i < 14; i++) {
      if (G.busy) return 'ada layar lain';
      G.findAct();
      const k = (G.aksi || []).findIndex(cari);
      if (k >= 0) { ingat('tekan ' + G.aksi[k].label); G.interact(k); return ''; }
      await jalan(() => false, .25);
    }
    return `tombol "${nama}" tidak muncul, yang ada: ${(G.aksi || []).map(a => a.label).join(', ') || 'tidak ada'}`;
  };
  const hadap = (x, z) => { G.P.yaw = G.cam.yaw = Math.atan2(x - G.P.x, z - G.P.z); };
  const bicara = B.bicara = async id => {
    const n = G.byId[id], kaki = () => n.a.y - (n.sit ? .44 : 0), dekat = () => Math.hypot(n.a.x - G.P.x, n.a.z - G.P.z) < 1.25 && Math.abs(kaki() - G.P.y) < 1.2;
    if (!await jalan(() => !n.hide, 30)) return n.name + ' tidak ada di dunia';
    let e = '';
    for (let i = 0; i < 6; i++) {
      if (!dekat()) { e = await ke(n.a.x, kaki(), n.a.z, { tol: 1.1, cukup: dekat }); if (e && !dekat()) continue; }
      hadap(n.a.x, n.a.z);
      e = await tekan(a => a.n === n, 'Bicara dengan ' + n.name);
      if (!e || G.busy) return e;
    }
    return e;
  };
  const pakai = B.pakai = async (a, nama) => {
    const r = a.r || 1.4, ada = () => { if (G.busy) return false; G.findAct(); return (G.aksi || []).some(c => c.a === a); };
    let e = '';
    for (let i = 0; i < 5; i++) {
      if (Math.hypot(a.x - G.P.x, a.z - G.P.z) > r * .8 || !ada()) { e = await ke(a.x, a.y - 1, a.z, { tol: .75, cukup: () => Math.hypot(a.x - G.P.x, a.z - G.P.z) < r * .85 && Math.abs(a.y - 1 - G.P.y) < 1.3 && ada() }); if (/terkunci|gerbang|tidak ada jalan/.test(e)) return e; }
      hadap(a.x, a.z);
      e = await tekan(c => c.a === a, nama || a.id || a.type);
      if (!e || G.busy) return e;
    }
    return e;
  };
  const ambil = async e => { await ke(e.x, e.y, e.z, { tol: .9 }); hadap(e.x, e.z); return tekan(c => c.label === e.label, e.label); };

  // ---------- kegiatan ----------
  const kursi = () => G.K.acts.find(a => a.type === 'sit' && a.seat === G.mySeat);
  const wajib = () => G.pk === 'pel' && G.S.kelas[G.S.day + ':' + G.pj] === undefined;
  const belajar = B.belajar = async () => {
    if (G.P.seat !== G.mySeat) { const e = await pakai(kursi(), 'Duduk di bangkumu'); if (e) return lapor('tidak bisa duduk di kelas: ' + e); await tenang(); }
    if (wajib() && G.P.seat === G.mySeat) { await tekan(c => /^Ikuti pelajaran/.test(c.label), 'Ikuti pelajaran'); await tenang(); }
    await jalan(() => false, .5);
  };
  const tidur = B.tidur = async () => {
    const h = G.S.day;
    while (G.S.min < 900 && G.S.day === h) { const f = G.pk + G.pj; if (wajib() && G.nearSchool(80) && G.P.z < 69) await belajar(); await jalan(() => G.S.min >= 900 || G.pk + G.pj !== f, 700); }
    const e = await pakai(G.actById.kasur, 'Tidur');
    if (e) return lapor('tidak bisa tidur: ' + e), false;
    await jalan(() => G.S.day > h && !G.lock, 150);
    return G.S.day > h;
  };
  const basket = B.basket = async () => {
    if (!await jalan(() => !!G.mini, 20)) return;
    const el = $('#act');
    let tahan = false;
    B.tiap = () => {
      const m = parseFloat(el.style.getPropertyValue('--m')) || 0, t = el.textContent;
      if (/^Tahan/.test(t) && !tahan) { tekanLayar(el, 'pointerdown'); tahan = true; } else if (tahan && m > B.zona[0] && m < B.zona[1]) { tekanLayar(window, 'pointerup'); tahan = false; } else if (/^Tunggu/.test(t)) tahan = false;
    };
    if (!await jalan(() => !G.mini, 120)) lapor('basket tidak selesai');
    B.tiap = null;
  };
  const duel = async () => {
    let t = 0, n = 0;
    B.tiap = dt => { if ((t += dt) > .24 && G.fight && !G.fight.over) { t = 0; tekanLayar($(n++ % 5 === 4 ? '#fk' : '#fp'), 'pointerdown'); tekanLayar(window, 'pointerup'); } };
    if (!await jalan(() => !G.fight, 120)) lapor('duel tidak selesai');
    B.tiap = null;
  };
  const kantin = B.kantin = async () => { for (let n = 0; G.quests.jobOn && n < 20; n++) { const e = G.quests.extra.find(e => e.w); if (e) await ambil(e); await jalan(() => !G.P.act, 4); await jalan(() => false, .1); } };
  const kumpulkan = async selesai => {
    for (let n = 0; !selesai() && n < 24; n++) {
      const e = G.quests.extra.filter(e => !e.w).sort((a, b) => Math.hypot(a.x - G.P.x, a.z - G.P.z) - Math.hypot(b.x - G.P.x, b.z - G.P.z))[0];
      if (!e) { await jalan(() => false, .4); continue; }
      const s = await ambil(e);
      if (s) lapor(`benda tidak bisa diambil: ${e.label}, ${s}`);
      await jalan(() => !G.P.act && !G.busy, 20);
    }
  };
  const buntuti = async () => {
    const I = G.ui.in, P = G.P, L = G.byId.laras, Q = G.quests;
    let jalur = null, i = 0, t = 0;
    B.tiap = dt => {
      const q = Q.tl, d = Math.hypot(L.a.x - P.x, L.a.z - P.z);
      I.mx = I.my = 0;
      if (!q || G.busy) return;
      if ((t -= dt) <= 0) { t = 1; jalur = G.nav.path(P.x, P.y, P.z, L.a.x, L.a.y, L.a.z); i = 0; }
      I.run = d > 17;
      if (q.st === 'nengok' || !jalur || d < (q.st === 'tunggu' ? 14 : 9)) return;
      while (i < jalur.length - 1 && Math.hypot(jalur[i][0] - P.x, jalur[i][2] - P.z) < .5) i++;
      G.cam.yaw = Math.atan2(jalur[i][0] - P.x, jalur[i][2] - P.z); I.my = -1;
    };
    if (!await jalan(() => Q.beat?.id !== 'ikuti' || Q.running, 420)) lapor('membuntuti tidak selesai');
    B.tiap = null; I.mx = I.my = 0;
  };

  // satu misi, dikerjakan dengan cara yang diminta misinya
  const kerjakan = async b => {
    const Q = G.quests, S = G.S, on = b.on, f = S.flags, lanjut = () => Q.running || Q.beat !== b;
    let e = '';
    ingat('misi ' + b.id);
    if (G.mini) await basket();
    if (b.id === 'mandi') e = await pakai(G.actById['mandi-rumah'], 'Mandi');
    else if (b.id === 'karto3') await kumpulkan(() => S.side.daun?.done != null);
    else if (b.id === 'ikuti') await buntuti();
    else if (b.id === 'patungan') {
      if (G.pk === 'ist' && !f.dk1 && S.kerja !== S.day) { e = await bicara('yuli'); await tenang(60); await kantin(); } else if (G.pk === 'ist' && !f.dk2) { e = await bicara('reno'); let diam = 0; await jalan(() => !!G.mini || (diam = G.lock ? 0 : diam + 1) > 90, 60); if (G.mini) await basket(); } else if (!f.dk3 && S.kerjaW !== S.day && S.min >= 900) e = await pakai(G.actById['jaga-warung'], 'Bantu jaga warung'); else return 'tunggu';
    } else if (typeof on === 'string' && on.startsWith('npc:')) e = await bicara(on.slice(4));
    else if (typeof on === 'string' && on.startsWith('act:')) e = await pakai(G.actById[on.slice(4)], b.label);
    else if (on === 'seat') { if (G.P.seat === G.mySeat) e = await tekan(c => /^Ikuti pelajaran/.test(c.label), 'Ikuti pelajaran'); else e = await pakai(kursi(), 'Duduk di bangkumu'); } else if (on === 'reach') { const t = Q.tpos(b.tgt); e = await ke(t.x, t.y, t.z, { tol: Math.min(1.2, (b.r || 2.2) * .5), cukup: lanjut }); }
    if (e && !lanjut() && !G.busy) lapor(e);
    await jalan(lanjut, b.id === 'patungan' ? .5 : 1.5);
    if (b.id === 'reno') { await jalan(() => !!G.fight || Q.beat !== b, 200); if (G.fight) await duel(); }
    // sesudah tombolnya selesai, pemicu misi diperiksa game beberapa kali per detik: beri waktu, lalu tunggu adegannya habis
    for (let i = 0; i < 2; i++) { if (!await tenang()) return lapor(`adegan tidak selesai, lock ${G.lock}, layar ${G.modal}, berjalan ${Q.running}`); if (i || await jalan(() => Q.running || Q.beat !== b, b.id === 'patungan' ? .3 : .8) && !Q.running) return; }
  };

  // mainkan ceritanya sampai tamat atau sampai misi `berhenti`
  B.main = async ({ berhenti = null, detik = 900 } = {}) => {
    await siap;
    const Q = G.quests, ep = G.S.ep, t0 = performance.now();
    let kini = null, diam = 0;
    while (G.S.ep === ep && diam < 7) {
      const b = Q.beat;
      if (!b || b.id === berhenti) break;
      if (performance.now() - t0 > detik * 1e3) { lapor('waktu uji habis'); break; }
      if (b !== kini) { kini = b; diam = 0; B.misi.push([b.id, jam()]); }
      if (Q.running || G.lock || G.modal) { if (!await tenang()) lapor('adegan tidak selesai'); continue; }
      const w = Q.why(b), S = G.S;
      if (w === 'day' || w === 'day2' || w === 'late' || (w === 'time' || w === 'phase') && Q.nanti?.(b) === null) { if (!await tidur()) diam++; continue; }
      if (w || b.id === 'patungan' && await kerjakan(b) === 'tunggu') {
        if (Q.beat !== b) continue;
        if (wajib()) { await belajar(); continue; }
        const m = S.min, f = G.pk + G.pj;
        await jalan(() => G.pk + G.pj !== f || Q.beat !== b || !!w && !Q.why(b), 1500);
        if (S.min === m && Q.beat === b && !!Q.why(b) === !!w) { diam++; if (diam === 3) lapor(`jam berhenti padahal misinya belum bisa jalan (${w || 'menunggu'}). Tulisan misi: ${$('#quest').textContent}`); }
        continue;
      }
      if (b.id !== 'patungan') await kerjakan(b);
      if (Q.beat === b && !Q.running) diam++;
    }
    if (diam >= 7) lapor('misi tidak bisa diselesaikan. Tulisan misi: ' + $('#quest').textContent);
    return { ep: G.S.ep, tamat: !!G.S.eps?.[ep]?.tamat, misi: B.misi, masalah: B.masalah, jam: jam() };
  };
})();
