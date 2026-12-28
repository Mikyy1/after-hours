// ukur.js — ukur per bagian. Di tempat pemain berdiri, gambar yang sama persis digambar berulang-ulang dengan satu bagian dimatikan bergantian.
// Selisihnya adalah harga bagian itu di HP ini. Browser tidak memberi waktu GPU, jadi tiap putaran ditutup dengan membaca satu piksel: hasilnya baru keluar setelah GPU benar-benar selesai.
import {Game} from './game.js';import {TANGGA} from './laju.js';import {Au} from './audio.js';import {kepala} from './rekam.js';
const ko=v=>v.toFixed(1).replace('.',','),tidur=ms=>new Promise(r=>setTimeout(r,ms)),bingkai=()=>new Promise(requestAnimationFrame);
// [nama, yang dimatikan atau diubah]
const BAGIAN=[['Tanpa bangunan dan jalan',x=>x.uji.dunia=1],['Tanpa orang',x=>x.uji.orang=1],['Tanpa kendaraan, pintu, dan benda',x=>x.uji.benda=1],['Tanpa daun dan rumput',x=>x.uji.daun=1],['Tanpa langit',x=>x.uji.langit=1],['Tanpa bayangan orang dan benda',x=>x.kB=0],['Bangunan polos tanpa cahaya dan tekstur',x=>x.uji.polos=1],['Rincian jauh digambar semua',x=>x.Q={...x.Q,rn:0}],['Semua yang tertutup tembok ikut digambar',x=>x.pvs=null],['Ketajaman separuh (0,5)',x=>x.dyn=.5],['Ketajaman 0,7',x=>x.dyn=.7]];
Object.assign(Game.prototype,{
  async ukurBagian(){const G=this,x=G.gfx,gl=x.gl,L=G.laju;if(!G.playing||G.busy||L.beku)return;if(L.rk)L.rk.lepas();
    const el=document.createElement('div');el.className='rkm';document.querySelector('#stage').append(el);const total=BAGIAN.length+7;let ke=0;const maju=async t=>{el.textContent=`Mengukur ${++ke} dari ${total}: ${t}`;await bingkai();await bingkai()};
    G.lock++;L.beku=1;const n0=L.n,lv0=L.lv,B=[],px=new Uint8Array(4);let sebar=null;const pulih=()=>{x.uji=null;x.Q=Q0;x.pvs=pv0;x.wv=wv0;x.tangga(TANGGA[0])},Q0=x.Q,pv0=x.pvs,wv0=x.wv;
    try{
      // satu keadaan dunia yang dibekukan, dipakai untuk semua putaran
      x.tangga(TANGGA[0]);let S0=null;const asli=x.render;x.render=S=>{S0=S};try{G.draw()}finally{delete x.render;x.render=asli}
      const S={...S0,cam:{...S0.cam,snap:0}},baca=()=>{gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px)};
      const putar=async f=>{x.uji={};f?.(x);for(let i=0;i<3;i++)x.render(S);baca();let t=performance.now();x.render(S);baca();const satu=performance.now()-t,k=Math.max(2,Math.min(24,Math.round(260/satu)));await tidur(30);t=performance.now();for(let i=0;i<k;i++)x.render(S);baca();const ms=(performance.now()-t)/k,s={...x.stats};pulih();return{ms,s}};
      await maju('semua');const a=await putar(),a2=await putar(),dasar=Math.min(a.ms,a2.ms);B.push(['Semua bagian',dasar,0],['Isi gambar',`${Math.round(a.s.tri/1e3)} ribu segitiga, ${a.s.draw} perintah, ${x.lm.length} orang, ${x.cv.width}x${x.cv.height}`]);
      for(const[nm,f]of BAGIAN){await maju(nm.toLowerCase());const r=await putar(f);B.push([nm,r.ms,dasar-r.ms])}
      // susunan titik seperti di versi 1.0.0, dibuat sementara: pembanding untuk perbaikan di 1.0.1
      await maju('susunan titik lama');sebar=x.sebar();const r=await putar(x=>x.wv=sebar.v);B.push(['Susunan titik lama (1.0.0)',r.ms,dasar-r.ms]);sebar.buang();sebar=null;
      // laju sesungguhnya, termasuk kerja browser menampilkan gambar dan tombol
      const laju=async f=>{L.n=1;f?.();await tidur(350);const T=[];let t0=0;await new Promise(r=>{const q=t=>{if(t0)T.push(t-t0);t0=t;if(T.length>=4&&T.reduce((a,b)=>a+b,0)>1300)r();else requestAnimationFrame(q)};requestAnimationFrame(q)});return T.reduce((a,b)=>a+b,0)/T.length};
      for(const l of[0,3,7]){await maju('laju di tingkat '+l);B.push([`Jarak frame nyata, tingkat ${l}`,await laju(()=>x.tangga(TANGGA[l]))])}
      const st=document.querySelector('#hud');await maju('laju tanpa tombol dan tulisan');st.style.visibility='hidden';B.push(['Jarak frame nyata tanpa HUD, tingkat 0',await laju(()=>x.tangga(TANGGA[0]))]);st.style.visibility='';
      await maju('laju tanpa gambar 3D');const gb=G.draw;G.draw=()=>{};try{B.push(['Jarak frame nyata tanpa gambar 3D',await laju()])}finally{delete G.draw;if(G.draw!==gb)G.draw=gb}
    }catch(e){console.error('ukur',e);B.push(['Berhenti karena',e.message])}
    finally{sebar?.buang();pulih();L.n=n0;L.pasang(lv0);L.beku=0;G.lock--;el.remove()}
    G.hasilRekam=['AFTER HOURS, ukur per bagian',...await kepala(G),`Tempat: ${G.usaha?.dalam?.nama||G.room?.name||'Luar ruangan'} (${G.P.x.toFixed(0)}, ${G.P.z.toFixed(0)}, arah ${Math.round(G.cam.yaw*57.3)}), jam ${String(Math.floor(G.S.min/60)).padStart(2,'0')}.${String(Math.floor(G.S.min%60)).padStart(2,'0')}, ${G.tier}`,...B.map(([n,v,d])=>typeof v==='string'?`${n}: ${v}`:`${n}: ${ko(v)} ms${d?` (${d>0?'hemat':'tambah'} ${ko(Math.abs(d))})`:''}`)].join('\n');Au.p('ok');G.tunjukRekam('Hasil ukur per bagian')}
});
