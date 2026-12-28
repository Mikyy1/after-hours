// Klien kecil Chrome DevTools Protocol tanpa paket tambahan: dipakai untuk Chrome di komputer dan WebView di Android.
export const tidur = ms => new Promise(r => setTimeout(r, ms));

export class Halaman {
  static async sambung(port, cocok = () => true, detik = 30) {
    const akhir = Date.now() + detik * 1000;
    let salah;
    while (Date.now() < akhir) {
      try {
        const daftar = await (await fetch(`http://127.0.0.1:${port}/json`)).json();
        const h = daftar.find(x => (x.type === 'page' || x.type === 'webview') && cocok(x));
        if (h) {
          const ws = new WebSocket(h.webSocketDebuggerUrl);
          await new Promise((r, j) => { ws.onopen = r; ws.onerror = () => j(Error('websocket ditolak')); });
          const p = new Halaman(ws);
          await p.kirim('Runtime.enable');
          await p.kirim('Page.enable');
          return p;
        }
      } catch (e) { salah = e; }
      await tidur(500);
    }
    throw Error('halaman tidak ditemukan: ' + (salah?.message || 'daftar kosong'));
  }

  constructor(ws) {
    this.ws = ws; this.no = 0; this.tunggu = new Map(); this.pendengar = new Map(); this.putus = false;
    ws.onmessage = e => {
      const m = JSON.parse(e.data);
      if (m.id) { const t = this.tunggu.get(m.id); this.tunggu.delete(m.id); m.error ? t?.[1](Error(m.error.message)) : t?.[0](m.result); return; }
      for (const f of this.pendengar.get(m.method) || []) f(m.params);
    };
    ws.onclose = () => { this.putus = true; for (const [, t] of this.tunggu) t[1](Error('halaman tertutup')); this.tunggu.clear(); };
  }

  pada(nama, f) { const a = this.pendengar.get(nama) || []; a.push(f); this.pendengar.set(nama, a); }

  kirim(method, params = {}, ms = 120000) {
    if (this.putus) return Promise.reject(Error('halaman tertutup'));
    return new Promise((r, j) => {
      const id = ++this.no, w = setTimeout(() => { this.tunggu.delete(id); j(Error(method + ' tidak dijawab')); }, ms);
      this.tunggu.set(id, [v => { clearTimeout(w); r(v); }, e => { clearTimeout(w); j(e); }]);
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }

  /** Jalankan fungsi di halaman; hasilnya harus bisa dijadikan JSON. */
  async nilai(f, ...arg) {
    const kode = typeof f === 'function' ? `(${f})(${arg.map(a => JSON.stringify(a) ?? 'undefined').join(',')})` : f;
    const r = await this.kirim('Runtime.evaluate', { expression: kode, awaitPromise: true, returnByValue: true, userGesture: true });
    if (r.exceptionDetails) throw Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text);
    return r.result.value;
  }

  async sampai(f, detik = 60, nama = '', ...arg) {
    const akhir = Date.now() + detik * 1000;
    let salah;
    while (Date.now() < akhir) {
      try { const v = await this.nilai(f, ...arg); if (v) return v; salah = null; } catch (e) { salah = e; if (this.putus) throw e; }
      await tidur(400);
    }
    throw Error(`terlalu lama menunggu ${nama || String(f).slice(0, 80)}${salah ? ': ' + salah.message : ''}`);
  }

  tutup() { this.ws.close(); }
}
