// laju.js — penjaga kelancaran: jarak antarframe yang rata, dan resolusi adaptif yang hanya turun kalau GPU memang penyebabnya
//
// Layar HP bisa 60, 90, 120, atau 144 Hz. Tanpa pengatur, game yang sanggup 65 FPS di layar 144 Hz menampilkan frame dengan jarak 7, 14, 21 ms bergantian:
// angkanya tinggi tetapi terasa patah-patah. Di sini frame selalu ditampilkan tiap N kali penyegaran layar, N dipilih dari kemampuan HP yang terukur.
import {clamp} from './core.js';import {sibuk} from './chars.js';
const TGT={auto:72,60:61,30:31,max:1e3};
export class Laju{
  constructor(G){this.G=G;this.vp=16.67;this.sr=[];this.n=1;this.min=1;this.last=0;this.tr=0;this.win=[];this.tw=0;this.ok=0;this.ban={};this.cpu=0;this.gpu=0;this.lt=0;this.sk=1;const gl=G.gfx.gl;this.gl=gl;this.tq=gl.getExtension('EXT_disjoint_timer_query_webgl2');this.qs=[];this.fr=0;this.hist=new Float32Array(120);this.hi=0}
  // periode layar: selisih rAF terkecil yang konsisten
  layar(d){if(d<3||d>40)return;this.sr.push(d);if(this.sr.length<90)return;const a=this.sr.sort((x,y)=>x-y),v=a[Math.floor(a.length*.22)];this.sr=[];const L=[1000/165,1000/144,1000/120,1000/90,1000/60];let b=L[4],e=9;for(const p of L){const q=Math.abs(p-v)/p;if(q<e){e=q;b=p}}const w=e<.10?b:v;if(Math.abs(w-this.vp)/this.vp>.08){this.vp=w;this.atur(true)}}
  batas(){const c=this.G.S.set.cap||'auto';return Math.max(1,Math.ceil(1000/this.vp/(TGT[c]||72)-.12))}
  atur(awal){this.min=this.batas();if(awal||this.n<this.min){this.n=this.min;this.ok=0;this.win=[]}}
  // true = saatnya menggambar. t adalah stempel waktu rAF
  giliran(t){const d=t-this.last;this.last=t;this.layar(d);const m=this.batas();if(m!==this.min)this.atur(true);const T=this.n*this.vp,e=t-this.tr;if(e<T-this.vp*.5)return 0;const ms=e;this.tr=t;this.ms=ms;
    // langkah simulasi dibulatkan ke kelipatan penyegaran layar: gerak jadi rata walau stempel waktunya bergetar
    const k=clamp(Math.round(ms/this.vp),1,40);this.dt=Math.min(.05,k*this.vp/1000);this.hist[this.hi++%120]=ms;if(ms<250)this.catat(ms,T);return 1}
  catat(ms,T){const W=this.win;W.push(ms>T+this.vp*.6?1:0);this.tw+=ms;if(this.tw<1600)return;
    // selama mesh orang baru masih dipahat pekerja latar, CPU memang sedang ramai sebentar: jangan dihitung sebagai ketidakmampuan HP
    if(sibuk()>0&&(this.sb=(this.sb||0)+1)<4){this.win=[];this.tw=0;return}this.sb=0;const miss=W.reduce((a,b)=>a+b,0)/W.length;this.win=[];this.tw=0;this.miss=miss;const now=performance.now();if(this.G.menuOn||!this.G.playing||document.visibilityState==='hidden')return;
    // sering terlambat: pertama lihat apakah GPU yang berat (turunkan resolusi sedikit), kalau tidak, pindah ke laju yang sanggup ditahan
    if(miss>.16){this.ok=0;if(this.gpuBerat(T)&&this.resolusi(-1))return;if((this.jl=(this.jl||0)+1)<(miss>.45?2:3))return;this.jl=0;if(this.n*this.vp<31&&this.n<9){const b=this.br??={},k=b[this.n]=now-(this.bt?.[this.n]||0)<18e4?Math.min((b[this.n]||0)+1,3):0;(this.bt??={})[this.n]=now;this.ban[this.n]=now+[9e3,20e3,45e3,90e3][k];this.n++}}
    else{this.jl=0;if(miss<.05)this.ok++;else this.ok=0;const x=this.G.gfx;if(this.ok>=5&&x.dyn<1&&!this.gpuBerat(T*.86)){this.ok=2;this.resolusi(1)}else if(this.ok>=3&&this.n>this.min&&now>(this.ban[this.n-1]||0)&&this.muat((this.n-1)*this.vp)){this.n--;this.ok=0}}}
  // cukup longgar untuk laju di atasnya?
  muat(T){return this.cpu<T*.62&&(this.gpu?this.gpu<T*.80:true)}
  gpuBerat(T){if(this.gpu)return this.gpu>T*.82&&this.gpu>this.cpu;return this.cpu<T*.45&&!this.gagal}
  resolusi(s){const x=this.G.gfx,S=this.G.S.set;if(S.adap===0)return false;const L=[1,.9,.8],i=L.reduce((b,v,j)=>Math.abs(v-x.dyn)<Math.abs(L[b]-x.dyn)?j:b,0),j=clamp(i-s,0,2);if(j===i)return false;
    // tanpa pengukur waktu GPU: kalau turun resolusi tidak membantu, kembalikan ke penuh dan jangan dicoba lagi
    if(s<0&&!this.gpu){if(this.cb!=null&&this.cb<=(this.miss||0)+.04){this.gagal=1;x.dyn=1;return false}this.cb=this.miss}x.dyn=L[j];return true}
  mulai(){this.c0=performance.now();if(this.tq&&this.fr++%5===0&&this.qs.length<3){const q=this.gl.createQuery();this.gl.beginQuery(this.tq.TIME_ELAPSED_EXT,q);this.qa=q}}
  selesai(){const c=performance.now()-this.c0;this.rk?.frame(this.ms,c,this.gpu);/* rk: perekam performa (rekam.js) */this.cpu+=(c-this.cpu)*(c>this.cpu?.12:.05);if(this.qa){this.gl.endQuery(this.tq.TIME_ELAPSED_EXT);this.qs.push(this.qa);this.qa=null}const q=this.qs[0];if(q&&this.gl.getQueryParameter(q,this.gl.QUERY_RESULT_AVAILABLE)){this.qs.shift();const v=this.gl.getQueryParameter(q,this.gl.QUERY_RESULT)/1e6;this.gl.deleteQuery(q);if(!this.gl.getParameter(this.tq.GPU_DISJOINT_EXT)&&v>0&&v<200)this.gpu=this.gpu?this.gpu+(v-this.gpu)*.12:v}}
  // rata-rata dan 1% terburuk dari 120 frame terakhir
  angka(){const a=[...this.hist.slice(0,Math.min(this.hi,120))].sort((x,y)=>x-y);if(!a.length)return[0,0];const m=a.reduce((x,y)=>x+y,0)/a.length;return[1000/m,1000/a[Math.floor(a.length*.97)]]}
}
