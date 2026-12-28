// GitHub tiruan untuk uji di emulator: Pages (/pages), rilis yang dialihkan (/repo -> /gudang), dan gangguan yang bisa diatur.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

export function jalankan(folder, port) {
  const s = { latest: null, putusSetelah: 0, putusKali: 0, lambat: 0, tanpaRentang: false, mati: false, minta: [], terkirim: 0 };
  const server = http.createServer(async (q, r) => {
    const u = decodeURIComponent(q.url.split('?')[0]);
    s.minta.push(u + (q.headers.range ? ' ' + q.headers.range : ''));
    if (s.mati) { r.writeHead(503); return r.end(); }
    if (u === '/pages/latest.json' || u === '/gudang/latest.json') {
      if (!s.latest) { r.writeHead(404); return r.end(); }
      const etag = `"${crypto.createHash('sha1').update(s.latest).digest('hex')}"`;
      if (q.headers['if-none-match'] === etag) { r.writeHead(304, { etag }); return r.end(); }
      r.writeHead(200, { 'content-type': 'application/json', etag }); return r.end(s.latest);
    }
    if (u.startsWith('/repo/')) { r.writeHead(302, { location: `http://${q.headers.host}/gudang/${u.slice(6)}` }); return r.end(); }
    // /gudang/v1.0.1/after-hours-1.0.1.zip -> <folder>/1.0.1/paket.zip
    const m = u.match(/^\/gudang\/v([\d.]+)\/(after-hours|berkas)-/);
    const f = m && path.join(folder, m[1], m[2] === 'berkas' ? 'berkas.json' : 'paket.zip');
    if (!f || !fs.existsSync(f)) { r.writeHead(404); return r.end(); }
    const isi = fs.readFileSync(f);
    let a = 0, z = isi.length, kode = 200;
    const kepala = { 'content-type': 'application/octet-stream', 'accept-ranges': 'bytes' };
    const t = !s.tanpaRentang && q.headers.range?.match(/bytes=(\d+)-(\d*)/);
    if (t) { a = +t[1]; if (t[2]) z = Math.min(z, +t[2] + 1); kode = 206; kepala['content-range'] = `bytes ${a}-${z - 1}/${isi.length}`; }
    kepala['content-length'] = z - a;
    r.writeHead(kode, kepala);
    const putus = u.includes('after-hours-') && s.putusKali > 0 && s.putusKali--;
    for (let p = a; p < z; p += 16384) {
      if (r.destroyed) return;
      if (putus && p - a >= s.putusSetelah) return r.destroy();
      const b = isi.subarray(p, Math.min(z, p + 16384));
      if (!r.write(b)) await Promise.race([new Promise(k => r.once('drain', k)), new Promise(k => r.once('close', k))]);
      s.terkirim += b.length;
      if (s.lambat) await new Promise(k => setTimeout(k, s.lambat));
    }
    r.end();
  });
  server.listen(port, '0.0.0.0');
  s.tutup = () => server.close();
  return s;
}
