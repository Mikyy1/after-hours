// Dijalankan di dalam halaman game: apakah semua bahan (tembok, lantai, aspal, ...) dan peta cahaya benar-benar sampai ke mesin gambar?
// Warna rata-ratanya dibaca balik dari GPU, lalu dibandingkan dengan gambar aslinya. Mesin gambar yang menolak sebuah tekstur tidak memberi pesan apa pun; dunianya hanya jadi hitam.
export const periksaBahan = async () => {
  const gl = G.gfx.gl, dasar = new URL('tex/', location.href).href, sebelum = gl.getError();
  const s = { pr: gl.getParameter(gl.CURRENT_PROGRAM), va: gl.getParameter(gl.VERTEX_ARRAY_BINDING), fb: gl.getParameter(gl.FRAMEBUFFER_BINDING), vp: gl.getParameter(gl.VIEWPORT), at: gl.getParameter(gl.ACTIVE_TEXTURE), cm: gl.getParameter(gl.COLOR_WRITEMASK) };
  const nyala = [gl.BLEND, gl.DEPTH_TEST, gl.CULL_FACE, gl.SCISSOR_TEST, gl.STENCIL_TEST].filter(x => gl.isEnabled(x)); nyala.forEach(x => gl.disable(x)); gl.colorMask(true, true, true, true);
  const sh = (t, q) => { const o = gl.createShader(t); gl.shaderSource(o, q); gl.compileShader(o); return o; };
  const buat = (jenis, ambil) => { const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, '#version 300 es\nvoid main(){gl_Position=vec4(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.,0.,1.);}')); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, `#version 300 es\nprecision highp float;precision mediump sampler2DArray;uniform ${jenis} uT;uniform float uL,uM;out vec4 o;void main(){vec2 u=gl_FragCoord.xy/64.;o=${ambil};}`)); gl.linkProgram(pr); return pr; };
  const PL = buat('sampler2DArray', 'textureLod(uT,vec3(u,uL),uM)'), P2 = buat('sampler2D', 'textureLod(uT,u,uM)');
  const fb = gl.createFramebuffer(), tx = gl.createTexture(), N = 64, d = new Uint8Array(N * N * 4);
  gl.bindVertexArray(null); gl.activeTexture(gl.TEXTURE0); const dua = gl.getParameter(gl.TEXTURE_BINDING_2D);
  gl.bindTexture(gl.TEXTURE_2D, tx); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, N, N); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tx, 0); gl.bindTexture(gl.TEXTURE_2D, dua); gl.viewport(0, 0, N, N);
  const rata = (pr, unit, l, m) => { gl.useProgram(pr); gl.uniform1i(gl.getUniformLocation(pr, 'uT'), unit); gl.uniform1f(gl.getUniformLocation(pr, 'uL'), l); gl.uniform1f(gl.getUniformLocation(pr, 'uM'), m); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.readPixels(0, 0, N, N, gl.RGBA, gl.UNSIGNED_BYTE, d); const r = [0, 0, 0, 0]; for (let i = 0; i < d.length; i++) r[i & 3] += d[i]; return r.map(v => Math.round(v / (N * N))); };
  const gpu = Array.from({ length: 32 }, (_, l) => [0, 2, 5].map(m => rata(PL, 0, l, m))), cahaya = rata(P2, 6, 0, 2).slice(0, 2), galat = gl.getError();
  gl.deleteTexture(tx); gl.deleteFramebuffer(fb); gl.deleteProgram(PL); gl.deleteProgram(P2);
  gl.useProgram(s.pr); gl.bindVertexArray(s.va); gl.bindFramebuffer(gl.FRAMEBUFFER, s.fb); gl.viewport(...s.vp); gl.activeTexture(s.at); gl.colorMask(...s.cm); nyala.forEach(x => gl.enable(x));
  const buka = async (f, w, h) => { const b = await createImageBitmap(await (await fetch(dasar + f)).blob(), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }), c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d', { willReadFrequently: true }); g.imageSmoothingQuality = 'high'; g.drawImage(b, 0, 0, w, h); return (x, y, w, h, k) => { const a = g.getImageData(x, y, w, h).data; let t = 0; for (let i = k; i < a.length; i += 4) t += a[i]; return Math.round(t / (w * h)); }; };
  const asli = [];
  for (let k = 0; k < 8; k++) { const a = await buka(`m${k}.webp`, 256, 256); for (let q = 0; q < 4; q++) asli.push([a(0, q * 64, 64, 64, 0), a(0, q * 64, 64, 64, 1), a(0, q * 64, 64, 64, 2), a(192, q * 64, 64, 64, 0)]); }
  const c = await buka('cahaya.webp', 256, 1024), langit = [c(0, 0, 256, 512, 0), c(0, 512, 256, 512, 0)];
  const jauh = (a, b) => Math.max(...a.map((v, i) => Math.abs(v - b[i])));
  const rusak = asli.map((a, l) => [l, Math.max(...gpu[l].map(g => jauh(g, a))), a, gpu[l]]).filter(x => x[1] > 26);
  if (jauh(cahaya, langit) > 12) rusak.push(['peta cahaya', jauh(cahaya, langit), langit, cahaya]);
  return { sebelum, galat, format: G.fam?.name || '', batas: gl.getParameter(gl.MAX_TEXTURE_SIZE), cahaya: [cahaya, langit], rusak };
};

// Dipasang sebelum halaman dimuat ulang: menanyai mesin gambar sesudah tiap panggilan, supaya ketahuan panggilan mana yang ditolaknya.
export const lacakGalat = () => {
  window.__gl = [];
  const P = WebGL2RenderingContext.prototype, tanya = P.getError;
  for (const k of Object.getOwnPropertyNames(P)) {
    const d = Object.getOwnPropertyDescriptor(P, k);
    if (typeof d.value !== 'function' || /^(get|is|fenceSync|clientWaitSync)/.test(k)) continue;
    P[k] = function (...a) {
      const r = d.value.apply(this, a), e = tanya.call(this);
      if (e && window.__gl.length < 30) window.__gl.push([k, e, a.map(x => x?.byteLength != null ? 'data ' + x.byteLength : typeof x === 'object' ? x?.constructor?.name : x).join(','), Error().stack.split('\n').slice(2, 5).map(s => s.trim().split('/').pop()).join(' < ')]);
      return r;
    };
  }
};
