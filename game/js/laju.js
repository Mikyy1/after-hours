// laju.js — penjaga kelancaran: jarak antarframe yang rata, dan mutu gambar bertingkat yang menyesuaikan kemampuan HP
//
// Layar HP bisa 60, 90, 120, atau 144 Hz. Tanpa pengatur, game yang sanggup 65 FPS di layar 144 Hz menampilkan frame dengan jarak 7, 14, 21 ms bergantian:
// angkanya tinggi tetapi terasa patah-patah. Di sini frame selalu ditampilkan tiap N kali penyegaran layar, N dipilih dari kemampuan HP yang terukur.
import {clamp} from './core.js';import {sibuk} from './chars.js';
const TGT={auto:72,60:61,30:31,max:1e3};
// Tangga mutu, pengali terhadap kualitas yang dipilih pemain. Hanya gambar 3D yang berubah: tulisan dan tombol digambar browser, jadi selalu setajam semula.
// d resolusi, r ambang rincian jauh, j jarak perabot dan benda, u kepadatan daun dan rumput, b bayangan orang dan kendaraan, o orang jauh lebih sederhana
export const TANGGA=[{d:1,r:1,j:1,u:1,b:1,o:0},{d:.9,r:1.1,j:1,u:1,b:1,o:0},{d:.8,r:1.3,j:1,u:.9,b:1,o:0},{d:.7,r:1.5,j:.9,u:.8,b:1,o:0},{d:.62,r:1.8,j:.8,u:.65,b:1,o:1},{d:.54,r:2.1,j:.7,u:.5,b:0,o:1},{d:.47,r:2.4,j:.6,u:.4,b:0,o:1},{d:.4,r:2.8,j:.5,u:.3,b:0,o:1}];
const BAWAH=TANGGA.length-1,INGAT='ah.laju';
export class Laju{
  constructor(G){this.G=G;this.vp=16.67;this.sr=[];this.n=1;this.min=1;this.last=0;this.tr=0;this.win=[];this.tw=0;this.ok=0;this.ban={};this.larang={};this.cpu=0;this.gpu=0;this.pg=0;this.up=0;this.lv=0;const gl=G.gfx.gl;this.gl=gl;this.tq=gl.getExtension('EXT_disjoint_timer_query_webgl2');this.qs=[];this.fr=0;this.hist=new Float32Array(120);this.hi=0;try{this.simpanan=JSON.parse(localStorage.getItem(INGAT))||{}}catch(e){this.simpanan={}}}
  // kualitas dasar berganti: mulai lagi dari tingkat yang terakhir cocok untuk kualitas itu
  baru(){this.gpu=this.pg=0;this.ban={};this.larang={};this.win=[];this.tw=0;this.ok=this.jl=0;this.uk=null;const s=this.simpanan[this.G.tier];this.pasang(this.G.S.set.adap===0?0:clamp(s|0,0,BAWAH))}
  pasang(l){this.lv=l;this.G.gfx.tangga(TANGGA[l]);this.tl=performance.now()}
  // Periode layar: selisih rAF terkecil yang konsisten. Selisih di atas 21 ms bukan sifat layarnya, melainkan browser yang menunggu GPU:
  // dulu itu dikira layar 30 Hz, lalu game merasa sudah lancar dan berhenti menyesuaikan diri
  layar(d){if(d<3||d>21.5)return;this.sr.push(d);if(this.sr.length<90)return;const a=this.sr.sort((x,y)=>x-y),v=a[Math.floor(a.length*.22)];this.sr=[];const L=[1000/165,1000/144,1000/120,1000/90,1000/60];let b=L[4],e=9;for(const p of L){const q=Math.abs(p-v)/p;if(q<e){e=q;b=p}}const w=e<.10?b:v;if(Math.abs(w-this.vp)/this.vp>.08){this.vp=w;this.atur(true)}}
  batas(){const c=this.G.S.set.cap||'auto';return Math.max(1,Math.ceil(1000/this.vp/(TGT[c]||72)-.12))}
  atur(awal){this.min=this.batas();if(awal||this.n<this.min){this.n=this.min;this.ok=0;this.win=[];this.tw=0}}
  // true = saatnya menggambar. t adalah stempel waktu rAF
  giliran(t){const d=t-this.last;this.last=t;this.layar(d);const m=this.batas();if(m!==this.min)this.atur(true);const T=this.n*this.vp,e=t-this.tr;if(e<T-this.vp*.5)return 0;const ms=e;this.tr=t;this.ms=ms;
    // waktu permainan dibulatkan ke kelipatan penyegaran layar: gerak jadi rata walau stempel waktunya bergetar
    const k=clamp(Math.round(ms/this.vp),1,40);this.dt=Math.min(.2,k*this.vp/1000);this.hist[this.hi++%120]=ms;if(ms<700)this.catat(ms,T);return 1}
  // Permainan dihitung paling besar 1/20 detik per langkah. Pada FPS rendah satu gambar mewakili beberapa langkah: jalannya game tetap secepat biasanya dan tabrakan tetap teliti.
  // Kalau perhitungannya sendiri yang berat, jumlah langkah dibatasi supaya tidak saling mengejar.
  langkah(){let n=clamp(Math.ceil(this.dt/.0501),1,4);if(n>1&&this.up>0)n=Math.max(1,Math.min(n,Math.floor(this.ms*.5/this.up)));return n}
  catat(ms,T){if(this.beku)return;/* sedang diukur per bagian (ukur.js) */const W=this.win;W.push(ms);this.tw+=ms;const rt=this.tw/W.length;if(W.length<5||this.tw<(rt>T*1.5?750:1500))return;const G=this.G,adap=G.S.set.adap!==0;this.win=[];this.tw=0;
    // selama mesh orang baru masih dipahat pekerja latar, CPU memang sedang ramai sebentar: jangan dihitung sebagai ketidakmampuan HP
    if(sibuk()>0&&(this.sb=(this.sb||0)+1)<4)return;this.sb=0;const miss=W.reduce((a,b)=>a+(b>T+this.vp*.6?1:0),0)/W.length;this.miss=miss;this.rt=rt;const now=performance.now();if(G.menuOn||!G.playing||document.visibilityState==='hidden')return;
    if(miss>.16){this.ok=0;/* baru saja naik dan langsung tersendat: tingkat itu belum sanggup, tunggu makin lama sebelum mencobanya lagi */if(this.nk!=null&&now-this.tl<9e3){const k=this.nk,b=this.larang[k]??={k:0};b.t=now+[15e3,40e3,9e4,18e4][Math.min(b.k++,3)];this.nk=null;if(adap){this.pasang(k+1);return}}
      if(adap&&this.turun(rt/T))return;if((this.jl=(this.jl||0)+1)<(miss>.45?2:3))return;this.jl=0;
      // sudah di tingkat yang pantas untuk laju ini dan masih terlambat: pindah ke laju yang sanggup ditahan
      if(this.n*this.vp<(this.lv>=BAWAH||!adap||this.cpu>T*.85?48:31)&&this.n<9){const b=this.br??={},k=b[this.n]=now-(this.bt?.[this.n]||0)<18e4?Math.min((b[this.n]||0)+1,3):0;(this.bt??={})[this.n]=now;this.ban[this.n]=now+[9e3,20e3,45e3,90e3][k];this.n++;this.uk=null;if(adap&&this.lv>1&&rt<this.n*this.vp*.9)this.pasang(this.lv-1)}}
    else{this.jl=0;if(miss<.05)this.ok++;else this.ok=0;if(this.ok>=2)this.uk=null;const l=this.lv-1;
      if(adap&&l>=0&&this.ok>=3&&now>(this.larang[l]?.t||0)&&this.cukup(l,T)){this.ok=0;this.nk=l;this.pasang(l);this.ingat()}
      else if(this.ok>=3&&this.n>this.min&&now>(this.ban[this.n-1]||0)&&this.muat((this.n-1)*this.vp)){this.n--;this.ok=0}else if(this.ok===6)this.ingat()}}
  ingat(){try{if(this.simpanan[this.G.tier]!==this.lv){this.simpanan[this.G.tier]=this.lv;localStorage.setItem(INGAT,JSON.stringify(this.simpanan))}}catch(e){}}
  // Turun tingkat. Untuk mengejar laju tinggi mutunya hanya boleh turun sedikit; gambar yang jelas di 30 FPS lebih enak daripada buram di 60.
  // Kalau dari atas sampai bawah hampir tidak ada bedanya, yang berat bukan GPU: kembali ke tingkat semula dan jangan dicoba lagi beberapa lama
  turun(s){const T=this.n*this.vp,now=performance.now();if(this.cpu>T*.85||now<(this.sia||0))return false;const bw=T<12?2:T<28?3:BAWAH;if(this.lv>=bw){const u=this.uk;if(u&&this.lv-u.lv>=3&&this.rt>u.rt*.93){this.sia=now+6e4;this.uk=null;this.pasang(u.lv)}return false}
    this.uk??={lv:this.lv,rt:this.rt};this.nk=null;this.pasang(Math.min(bw,this.lv+(s>2.2?3:s>1.45?2:1)));return true}
  // perkiraan beban GPU: pengukur waktu kalau browser memberinya, kalau tidak dari pagar (lama sampai GPU selesai setelah perintah dikirim)
  get beban(){return this.gpu||this.pg}
  cukup(l,T){const g=this.beban;if(!g)return this.ok>=6;const a=TANGGA[l].d/TANGGA[this.lv].d;return g*Math.pow(a,1.2)*1.04<T*.82&&this.cpu<T*.7}
  // cukup longgar untuk laju di atasnya?
  muat(T){const g=this.beban;return this.cpu<T*.62&&(g?g<T*.78:this.lv===0)}
  mulai(){this.c0=performance.now();if(this.tq&&this.fr++%5===0&&this.qs.length<3){const q=this.gl.createQuery();this.gl.beginQuery(this.tq.TIME_ELAPSED_EXT,q);this.qa=q}}
  selesai(){const c=performance.now()-this.c0;this.rk?.frame(this.ms,c,this.beban,this.lv);/* rk: perekam performa (rekam.js) */this.cpu+=(c-this.cpu)*(c>this.cpu?.12:.05);if(!this.tq){if(!this.pj&&++this.fr%9===0)this.pagar();return}if(this.qa){this.gl.endQuery(this.tq.TIME_ELAPSED_EXT);this.qs.push(this.qa);this.qa=null}const q=this.qs[0];if(q&&this.gl.getQueryParameter(q,this.gl.QUERY_RESULT_AVAILABLE)){this.qs.shift();const v=this.gl.getQueryParameter(q,this.gl.QUERY_RESULT)/1e6;this.gl.deleteQuery(q);if(!this.gl.getParameter(this.tq.GPU_DISJOINT_EXT)&&v>0&&v<400)this.gpu=this.gpu?this.gpu+(v-this.gpu)*.12:v}}
  // WebView di HP tidak memberi waktu GPU. Sebagai gantinya satu pagar dipasang di akhir frame, lalu dilihat kapan GPU melewatinya (ketelitian sekitar 2 sampai 4 ms, cukup untuk memilih tingkat)
  pagar(){const gl=this.gl,s=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0);if(!s)return;this.pj=1;gl.flush();const t0=performance.now(),cek=()=>{const d=performance.now()-t0;if(gl.isContextLost())return;if(gl.getSyncParameter(s,gl.SYNC_STATUS)===gl.SIGNALED||d>600){gl.deleteSync(s);this.pj=0;this.pg=this.pg?this.pg+(d-this.pg)*(d>this.pg?.22:.14):d}else setTimeout(cek,d<6?1:3)};setTimeout(cek,1)}
  // rata-rata dan 1% terburuk dari 120 frame terakhir
  angka(){const a=[...this.hist.slice(0,Math.min(this.hi,120))].sort((x,y)=>x-y);if(!a.length)return[0,0];const m=a.reduce((x,y)=>x+y,0)/a.length;return[1000/m,1000/a[Math.floor(a.length*.97)]]}
}
