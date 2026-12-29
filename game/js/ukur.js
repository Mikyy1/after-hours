// ukur.js — ukur per bagian. Di tempat pemain berdiri, gambar yang sama persis digambar berulang-ulang dengan satu bagian dimatikan bergantian.
// Selisihnya adalah harga bagian itu di HP ini. Browser tidak memberi waktu GPU, jadi tiap putaran ditutup dengan membaca satu piksel: hasilnya baru keluar setelah GPU benar-benar selesai.
// GPU HP menaikkan dan menurunkan kecepatannya sendiri, jadi tiap bagian dijepit dua ukuran gambar lengkap, sebelum dan sesudahnya, lalu dibandingkan dengan rata-rata keduanya.
import {Game} from './game.js';import {TANGGA} from './laju.js';import {Au} from './audio.js';import {kepala} from './rekam.js';
const ko=v=>v.toFixed(1).replace('.',','),tidur=ms=>new Promise(r=>setTimeout(r,ms)),bingkai=()=>new Promise(requestAnimationFrame),L0=TANGGA[0];
// [nama, yang dimatikan atau diubah, target gambarnya harus dibuat ulang?]
const BAGIAN=[['Tanpa bangunan dan jalan',x=>x.uji.dunia=1],['Tanpa orang',x=>x.uji.orang=1],['Tanpa kendaraan, pintu, dan benda',x=>x.uji.benda=1],['Tanpa daun dan rumput',x=>x.uji.daun=1],['Tanpa langit',x=>x.uji.langit=1],['Tanpa bayangan orang dan benda',x=>x.kB=0],['Bangunan polos tanpa cahaya dan tekstur',x=>x.uji.polos=1],['Bangunan polos, ketajaman separuh',x=>{x.uji.polos=1;x.dyn=.5}],['Semua yang tertutup tembok ikut digambar',x=>x.pvs=null],['Ketajaman separuh (0,5)',x=>x.dyn=.5],['Ketajaman 0,7',x=>x.dyn=.7]];
// pembanding untuk perubahan terakhir, supaya terbukti di HP ini membantu atau tidak. Di Low ada dua program gambar ringan; urutan dari dekat berlaku di semua kualitas
const BANDING=Q=>[!Q.nm&&['Cahaya bangunan versi 1.0.4',x=>x.uji.cahaya=1],!Q.nm&&['Warna akhir versi 1.0.4',x=>x.uji.akhir=1],['Urutan gambar versi 1.0.3',x=>x.uji.urut=1]].filter(Boolean);
// efek yang hanya ada di Medium, High, dan Ultra
const EFEK=Q=>[Q.ssao&&['Tanpa bayangan sudut (SSAO)',x=>x.kA=0],Q.msaa>1&&['Tanpa penghalus tepi',x=>x.Q={...x.Q,msaa:0},1],Q.ssao&&Q.msaa>1&&['Tanpa SSAO dan penghalus tepi',x=>{x.kA=0;x.Q={...x.Q,msaa:0}},1],Q.bloom&&['Tanpa pendar cahaya (bloom)',x=>x.Q={...x.Q,bloom:0},1]].filter(Boolean);
Object.assign(Game.prototype,{
  async ukurBagian(){const G=this,x=G.gfx,gl=x.gl,L=G.laju;if(!G.playing||G.busy||L.beku)return;if(L.rk)L.rk.lepas();
    const daftar=[...EFEK(x.Q),...BANDING(x.Q),...BAGIAN],tg=L.tg||TANGGA,TK=[0,1,2,3,5,7];
    const el=document.createElement('div');el.className='rkm';document.querySelector('#stage').append(el);const total=daftar.length+TK.length+5;let ke=0;const maju=async t=>{el.textContent=`Mengukur ${++ke} dari ${total}: ${t}`;await bingkai();await bingkai()};
    G.lock++;L.beku=1;const n0=L.n,lv0=L.lv,B=[],px=new Uint8Array(4);let sebar=null,lambat=0;/* mesin uji tanpa GPU: cukup satu gambar per ukuran */const pulih=ulang=>{x.uji=null;x.Q=Q0;x.pvs=pv0;x.wv=wv0;x.tangga(L0);if(ulang)x.buangRT()},Q0=x.Q,pv0=x.pvs,wv0=x.wv;
    try{
      // satu keadaan dunia yang dibekukan, dipakai untuk semua putaran
      x.tangga(L0);let S0=null;const asli=x.render;x.render=S=>{S0=S};try{G.draw()}finally{delete x.render;x.render=asli}
      const S={...S0,cam:{...S0.cam,snap:0}},baca=()=>{gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px)};
      const putar=async(f,ulang)=>{x.uji={};f?.(x);if(ulang)x.buangRT();for(let i=0;i<(lambat?1:f?3:2);i++)x.render(S);baca();let t=performance.now();x.render(S);baca();const satu=performance.now()-t,k=lambat?1:Math.max(2,Math.min(24,Math.round(240/satu)));await tidur(20);t=performance.now();for(let i=0;i<k;i++)x.render(S);baca();const ms=(performance.now()-t)/k,s={...x.stats};pulih(ulang);return{ms,s}};
      await maju('semua');await putar();const a=await putar(),D=[a.ms];lambat=a.ms>200;let lalu=a.ms;const H=[];
      const banding=async(nm,f,ulang)=>{await maju(nm.toLowerCase());const r=await putar(f,ulang),b=await putar();D.push(b.ms);H.push([nm,r.ms,(lalu+b.ms)/2-r.ms]);lalu=b.ms};
      for(const[nm,f,ulang]of daftar)await banding(nm,f,ulang);
      // susunan titik seperti di versi 1.0.0, dibuat sementara: pembanding untuk perbaikan di 1.0.1
      sebar=x.sebar();await banding('Susunan titik lama (1.0.0)',x=>x.wv=sebar.v);sebar.buang();sebar=null;
      const u=D.slice().sort((p,q)=>p-q);B.push(['Semua bagian',`${ko(u[u.length>>1])} ms (diukur ${D.length} kali, ${ko(u[0])} sampai ${ko(u[u.length-1])})`],['Isi gambar',`${Math.round(a.s.tri/1e3)} ribu segitiga, ${a.s.draw} perintah, ${x.lm.length} orang, ${x.cv.width}x${x.cv.height}`],...H);
      // laju sesungguhnya, termasuk kerja browser menampilkan gambar dan tombol; antrean = lama sampai GPU selesai setelah perintah dikirim
      const laju=async(f,tiap)=>{L.n=1;f?.();L.ps.length=0;L.pg=0;await tidur(300);const T=[];let t0=0;await new Promise(r=>{const q=t=>{if(t0)T.push(t-t0);t0=t;tiap?.(t);if(T.length>=4&&T.reduce((a,b)=>a+b,0)>1200)r();else requestAnimationFrame(q)};requestAnimationFrame(q)});return`${ko(T.reduce((a,b)=>a+b,0)/T.length)} ms${L.beban?`, antrean ${ko(L.beban)}`:''}`};
      for(const l of TK){await maju('laju di tingkat '+l);B.push([`Jarak frame nyata, tingkat ${l}`,await laju(()=>x.tangga(tg[l]))])}
      const K=document.querySelector('#joy i');await maju('laju sambil stik digerakkan');B.push(['Jarak frame nyata sambil stik digerakkan, tingkat 0',await laju(()=>x.tangga(L0),t=>K.style.transform=`translate(${(Math.sin(t/90)*20).toFixed(1)}px,${(Math.cos(t/70)*16).toFixed(1)}px)`)]);K.style.transform='';
      const st=document.querySelector('#hud');await maju('laju tanpa tombol dan tulisan');st.style.visibility='hidden';B.push(['Jarak frame nyata tanpa HUD, tingkat 0',await laju(()=>x.tangga(L0))]);st.style.visibility='';
      await maju('laju tanpa gambar 3D');const gb=G.draw;G.draw=()=>{};try{B.push(['Jarak frame nyata tanpa gambar 3D',await laju()])}finally{delete G.draw;if(G.draw!==gb)G.draw=gb}
    }catch(e){console.error('ukur',e);B.push(['Berhenti karena',e.message])}
    finally{sebar?.buang();pulih(1);L.n=n0;L.pasang(lv0);L.beku=0;G.lock--;el.remove()}
    G.hasilRekam=['AFTER HOURS, ukur per bagian',...await kepala(G),`Tempat: ${G.usaha?.dalam?.nama||G.room?.name||'Luar ruangan'} (${G.P.x.toFixed(0)}, ${G.P.z.toFixed(0)}, arah ${Math.round(G.cam.yaw*57.3)}), jam ${String(Math.floor(G.S.min/60)).padStart(2,'0')}.${String(Math.floor(G.S.min%60)).padStart(2,'0')}, ${G.tier}`,...B.map(([n,v,d])=>typeof v==='string'?`${n}: ${v}`:`${n}: ${ko(v)} ms (${d>0?'hemat':'tambah'} ${ko(Math.abs(d))})`)].join('\n');Au.p('ok');G.tunjukRekam('Hasil ukur per bagian')}
});
