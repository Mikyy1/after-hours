// app.js — jembatan ke aplikasi Android AFTER HOURS. Di browser biasa dan di Claude berkas ini tidak melakukan apa-apa.
//
// Aplikasi menyuntikkan window.AHApp hanya untuk alamat game sendiri. Pesannya JSON: {t:'jenis', i:nomor?, ...}.
// Daftar lengkap pesannya ada di documentation/jembatan.md. Berkas ini dimuat paling awal dan harus selesai sebelum simpanan dibaca.
const J=window.AHApp,PD={},TG=new Map();let no=0;
export const diApp=!!J;
export const kirim=(t,o)=>{try{J?.postMessage(JSON.stringify({t,...o}))}catch(e){console.warn('jembatan',e)}};
export const tanya=(t,o,ms=4000)=>new Promise(r=>{if(!J)return r(null);const i=++no,w=setTimeout(()=>{TG.delete(i);r(null)},ms);TG.set(i,v=>{clearTimeout(w);r(v)});kirim(t,{i,...o})});
export const dengar=(t,f)=>{(PD[t]??=[]).push(f)};
if(J){
  const E=document.documentElement;E.classList.add('app');
  J.onmessage=e=>{let m;try{m=JSON.parse(e.data)}catch{return}const f=m.i&&TG.get(m.i);if(f){TG.delete(m.i);f(m);return}for(const g of PD[m.t]||[])try{g(m)}catch(x){console.error('jembatan '+m.t,x)}};
  // ---------- simpanan ----------
  // Tiap tulisan game ke localStorage disalin saat itu juga ke berkas aplikasi. Nomor urut 'ah.n' menentukan mana yang lebih baru.
  const L=localStorage,S=Storage.prototype,tulis=S.setItem,hapus=S.removeItem,A='jamkosong.',N='ah.n',urut=()=>+L.getItem(N)||0,naik=()=>{const v=urut()+1;tulis.call(L,N,v);return v},milik=k=>String(k).startsWith(A),semua=()=>{const a=[];for(let i=0;i<L.length;i++)if(milik(L.key(i)))a.push(L.key(i));return a};
  S.setItem=function(k,v){tulis.call(this,k,v);if(this===L&&milik(k))kirim('simpan',{k,v:String(v),n:naik()})};
  S.removeItem=function(k){const ada=this===L&&milik(k)&&L.getItem(k)!=null;hapus.call(this,k);if(ada)kirim('hapus',{k,n:naik()})};
  try{const d=await(await fetch('/simpanan/semua.json',{cache:'no-store'})).json(),K=Object.keys(d.kunci),n=urut();
    if(K.length&&d.n>=n){for(const k of semua())if(!(k in d.kunci))hapus.call(L,k);for(const k of K)if(L.getItem(k)!==d.kunci[k])tulis.call(L,k,d.kunci[k]);tulis.call(L,N,d.n)}
    else for(const k of semua())kirim('simpan',{k,v:L.getItem(k),n:naik()})}
  catch(e){console.warn('simpanan aplikasi tidak terbaca, memakai yang di WebView',e)}
  // ---------- layar ----------
  // lubang kamera: sebagian WebView tidak mengisi env(safe-area-inset-*)
  dengar('tepi',m=>{E.style.setProperty('--cl',m.kiri+'px');E.style.setProperty('--cr',m.kanan+'px')});
  // papan ketik menutup bagian bawah layar penuh: geser panggung sampai kolom isiannya terlihat
  dengar('papan',m=>{const s=document.querySelector('#stage'),a=document.activeElement;if(!s)return;let y=0;if(m.tinggi>0&&a?.matches('input,textarea')){s.style.translate='';const b=a.getBoundingClientRect();y=Math.max(0,Math.min(b.top-8,b.bottom+14-(innerHeight-m.tinggi)))}s.style.translate=y?`0 ${-y}px`:'';if(!m.tinggi&&a?.matches('input,textarea'))a.blur()});
  dengar('kembali',()=>{if(window.AHKembali?.()!=='ok')kirim('keluar',{tanya:1})});
  // ---------- kesalahan sebelum game siap: aplikasi perlu tahu supaya versi yang rusak bisa dikembalikan ----------
  let siap=0;window.AHSiap=ms=>{if(siap)return;siap=1;kirim('siap',{ms:Math.round(ms||0)})};
  // pasti: game tidak akan pernah siap. Kesalahan lain hanya dicatat; kalau ternyata game tetap siap, versinya dianggap sehat
  const gagal=(p,pasti)=>{if(!siap)kirim('gagal',{pesan:String(p||'kesalahan tanpa pesan').slice(0,400),pasti:pasti?1:0})};window.AHGagal=p=>gagal(p,1);
  addEventListener('error',e=>{if(e.message&&!/ResizeObserver/.test(e.message))gagal(`${e.message} (${(e.filename||'').split('/').pop()}:${e.lineno||0})`)});addEventListener('unhandledrejection',e=>{const p=e.reason?.message||e.reason;if(/import|module|script/i.test(String(p)))gagal(p)});
}
