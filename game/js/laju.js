// laju.js — penjaga kelancaran: jarak antarframe yang rata, dan mutu gambar bertingkat yang menyesuaikan kemampuan HP
//
// Layar HP bisa 60, 90, 120, atau 144 Hz. Tanpa pengatur, game yang sanggup 65 FPS di layar 144 Hz menampilkan frame dengan jarak 7, 14, 21 ms bergantian:
// angkanya tinggi tetapi terasa patah-patah. Di sini frame selalu ditampilkan tiap N kali penyegaran layar, N dipilih dari kemampuan HP yang terukur.
//
// GPU yang butuh 17,4 ms untuk jatah 16,7 ms tidak langsung kelihatan: frame-nya menumpuk di antrean dulu, lalu satu dari tiga puluh frame telat. Rata-ratanya tetap 57 FPS, tetapi patah-patah.
// Karena itu yang diawasi panjang antreannya, bukan hanya jumlah frame yang telat.
import {clamp} from './core.js';import {sibuk} from './chars.js';
const TGT={auto:72,60:61,30:31,max:1e3};
// Tangga mutu, pengali terhadap kualitas yang dipilih pemain. Hanya gambar 3D yang berubah: tulisan dan tombol digambar browser, jadi selalu setajam semula.
// d resolusi, r ambang rincian jauh, j jarak perabot dan benda, u kepadatan daun dan rumput, b bayangan orang dan kendaraan, o orang jauh lebih sederhana, a bayangan sudut (SSAO)
export const TANGGA=[{d:1,r:1,j:1,u:1,b:1,o:0,a:1},{d:.9,r:1.1,j:1,u:1,b:1,o:0,a:0},{d:.8,r:1.3,j:1,u:.9,b:1,o:0,a:0},{d:.7,r:1.5,j:.9,u:.8,b:1,o:0,a:0},{d:.62,r:1.8,j:.8,u:.65,b:1,o:1,a:0},{d:.54,r:2.1,j:.7,u:.5,b:0,o:1,a:0},{d:.47,r:2.4,j:.6,u:.4,b:0,o:1,a:0},{d:.4,r:2.8,j:.5,u:.3,b:0,o:1,a:0}];
// High dan Ultra punya SSAO. Itu yang dibuang paling dulu, sebelum resolusi: hampir tidak kelihatan, tetapi mahal di GPU HP karena peta kedalaman 4 sampel harus disalin tiap frame
const SUDUT=[TANGGA[0],{...TANGGA[0],a:0},...TANGGA.slice(1,7)];
export const tanggaUntuk=Q=>Q?.ssao?SUDUT:TANGGA;
const BAWAH=TANGGA.length-1,INGAT='ah.laju',TUNGGU=[2e4,6e4,18e4,48e4],bobot=q=>(q.a?1.2:1)*Math.pow(q.d,1.4);
export class Laju{
  constructor(G){this.G=G;this.vp=16.67;this.sr=[];this.n=1;this.min=1;this.last=0;this.tr=0;this.win=[];this.tw=0;this.ok=0;this.gj=0;this.ban={};this.larang={};this.cpu=0;this.gpu=0;this.pg=0;this.ps=[];this.pt=0;this.up=0;this.lv=0;this.tg=TANGGA;this.nk=null;this.sabar=5;this.qd=0;this.cp=0;this.gc=0;this.rm={};this.buta=0;const gl=G.gfx.gl;this.gl=gl;this.tq=gl.getExtension('EXT_disjoint_timer_query_webgl2');this.qs=[];this.fr=0;this.hist=new Float32Array(120);this.hi=0;try{this.simpanan=JSON.parse(localStorage.getItem(INGAT))||{}}catch(e){this.simpanan={}}}
  // kualitas dasar berganti: mulai lagi dari tingkat yang terakhir cocok untuk kualitas itu. Percobaan naik yang dulu gagal juga diingat, supaya tidak diulang tiap kali game dibuka
  baru(){this.tg=tanggaUntuk(this.G.gfx.Q);this.gpu=0;this.ban={};this.larang={};this.ok=this.jl=this.gj=this.qd=0;this.sabar=5;this.rm={};this.buta=this.kb=0;this.tn=-1e9;this.uk=this.nk=null;const s=clamp(this.simpanan[this.G.tier]|0,0,BAWAH),k=this.simpanan[this.G.tier+'k']|0;if(s&&k)this.larang[s-1]={k,t:performance.now()+TUNGGU[Math.min(k,4)-1]};this.cap=this.G.S.set.cap;this.gc=0;this.min=this.batas();this.n=this.awalLaju();this.pasang(this.G.S.set.adap===0?0:s)}
  // laju yang terakhir cocok, supaya HP yang hanya sanggup 30 FPS tidak tersendat dulu beberapa detik tiap kali game dibuka
  awalLaju(){const T=this.simpanan[this.G.tier+'t']||0,n=Math.max(this.min,Math.ceil(T/this.vp-.1));if(n>this.min){/* 40 FPS baru mungkin sejak layarnya 120 Hz: cepat dicoba */const t=performance.now()+(this.vp<10&&T>30?5e3:6e4);this.ban[n-1]=t;this.buta=t}if(T>20&&this.vp>15)this.minta(120);return n}
  // Layar 120 Hz memberi pilihan di antara 60 dan 30: 40 FPS dengan jarak yang tetap rata. Hanya diminta kalau 60 tidak tertahan; di luar aplikasi Android tidak berpengaruh
  minta(hz){if(this.G.S.set.cap==='30'||this.hz===hz)return;this.hz=hz;this.G.mintaLayar?.(hz)}
  pasang(l){if(this.gpu)this.gpu*=bobot(this.tg[l])/bobot(this.tg[this.lv]);this.lv=l;this.G.gfx.tangga(this.tg[l]);this.ps.length=0;this.pg=0;this.win=[];this.tw=0}
  // Periode layar: selisih rAF terkecil yang konsisten. Selisih di atas 21 ms bukan sifat layarnya, melainkan browser yang menunggu GPU:
  // dulu itu dikira layar 30 Hz, lalu game merasa sudah lancar dan berhenti menyesuaikan diri
  layar(d){if(d<3||d>21.5)return;this.sr.push(d);if(this.sr.length<90)return;const a=this.sr.sort((x,y)=>x-y),v=a[Math.floor(a.length*.22)];this.sr=[];const L=[1000/165,1000/144,1000/120,1000/90,1000/60];let b=L[4],e=9;for(const p of L){const q=Math.abs(p-v)/p;if(q<e){e=q;b=p}}const w=e<.10?b:v;if(Math.abs(w-this.vp)/this.vp>.08){this.vp=w;this.atur(true)}}
  batas(){const c=this.G.S.set.cap||'auto';return Math.max(1,Math.ceil(1000/this.vp/(TGT[c]||72)-.12))}
  atur(awal){this.min=this.batas();if(awal||this.n<this.min){/* pemain baru saja mengganti batas FPS: coba dari yang tertinggi */if(this.cap!==this.G.S.set.cap){this.cap=this.G.S.set.cap;delete this.simpanan[this.G.tier+'t'];this.ban={}}this.n=awal?this.awalLaju():this.min;this.ok=0;this.win=[];this.tw=0;this.nk=null}}
  // true = saatnya menggambar. t adalah stempel waktu rAF
  giliran(t){const d=t-this.last;this.last=t;this.layar(d);const m=this.batas();if(m!==this.min)this.atur(true);const T=this.n*this.vp,e=t-this.tr;if(e<T-this.vp*.5)return 0;const ms=e;this.tr=t;this.ms=ms;
    // waktu permainan dibulatkan ke kelipatan penyegaran layar: gerak jadi rata walau stempel waktunya bergetar
    const k=clamp(Math.round(ms/this.vp),1,40);this.dt=Math.min(.2,k*this.vp/1000);this.hist[this.hi++%120]=ms;if(ms<700)this.catat(ms,T);return 1}
  // Permainan dihitung paling besar 1/20 detik per langkah. Pada FPS rendah satu gambar mewakili beberapa langkah: jalannya game tetap secepat biasanya dan tabrakan tetap teliti.
  // Kalau perhitungannya sendiri yang berat, jumlah langkah dibatasi supaya tidak saling mengejar.
  langkah(){let n=clamp(Math.ceil(this.dt/.0501),1,4);if(n>1&&this.up>0)n=Math.max(1,Math.min(n,Math.floor(this.ms*.5/this.up)));return n}
  // Seberapa penuh GPU dibanding jatah satu frame. Sekitar 1 = selesai tepat waktu; menuju 2 atau 3 = sudah tertinggal, frame telat tinggal menunggu giliran
  antre(T){return this.gpu?this.gpu/T*1.7:this.pg/T}
  // HP yang jalur gambarnya memang panjang (antreannya tinggi walau GPU santai) memakai ambangnya sendiri
  get ambang(){return Math.max(1.6,this.qd*1.35)}
  catat(ms,T){if(this.beku)return;/* sedang diukur per bagian (ukur.js) */const W=this.win;W.push(ms);this.tw+=ms;const rt=this.tw/W.length;if(W.length<5||this.tw<(rt>T*1.5?750:1000))return;const G=this.G,adap=G.S.set.adap!==0;this.win=[];this.tw=0;
    // selama mesh orang baru masih dipahat pekerja latar, CPU memang sedang ramai sebentar: jangan dihitung sebagai ketidakmampuan HP
    if(sibuk()>0&&(this.sb=(this.sb||0)+1)<4)return;this.sb=0;const miss=W.reduce((a,b)=>a+(b>T+this.vp*.6?1:0),0)/W.length;this.miss=miss;this.rt=rt;const now=performance.now();if(G.menuOn||!G.playing||document.visibilityState==='hidden')return;
    // Di HP yang hanya mengantrekan dua gambar, antreannya tidak pernah tampak panjang: beberapa frame telat ditambah GPU yang sibuk sudah cukup jadi tanda
    const q=this.antre(T),santai=this.cpu>=T*.85,penuh=!santai&&q>this.ambang,sibukG=!santai&&!penuh&&miss>.025&&q>1.2;this.q=q;if(this.nk&&this.batalkah(miss,penuh||sibukG,now))return;
    if(miss>.16){this.ok=0;if(adap&&this.turun(rt/T))return;if((this.jl=(this.jl||0)+1)<(miss>.45?2:3))return;this.jl=0;
      // sudah di tingkat yang pantas untuk laju ini dan masih terlambat: pindah ke laju yang sanggup ditahan
      if(this.n*this.vp<(this.lv>=BAWAH||!adap||this.cpu>T*.85?48:31)&&this.n<9)this.pelan(now,rt);return}
    this.jl=0;
    // Perhitungannya sendiri yang terlalu sering melewati jatah: menurunkan gambar tidak menolong, laju yang lebih rendah menolong
    this.gc=miss>.025&&this.cp>T*.8&&T<28?this.gc+1:Math.max(0,this.gc-1);if(this.gc>=5){this.gc=0;this.pelan(now);return}
    // Antrean penuh walau hampir semua frame masih tepat waktu: turun sekarang, jangan menunggu patah-patahnya terasa. Dengan frame telat butuh 2 detik, tanpa itu 3 detik
    if(adap&&(penuh||sibukG)){this.ok=0;this.gj+=penuh&&miss>.02?2:1;if(this.gj>=3){this.gj=0;if(!this.turun(1,1)){/* di dasar dan antreannya tetap panjang tanpa frame telat: memang begitu jalur gambar HP ini */if(penuh&&miss<.02)this.qd=q;/* 30 FPS yang rata lebih enak daripada 58 FPS yang tersendat tiap detik */else if(miss>.02&&this.n*this.vp<31)this.pelan(now)}}return}
    this.gj=0;if(miss<.03&&q<Math.max(1.4,this.qd*1.2))this.ok++;else this.ok=0;if(this.ok>=2)this.uk=null;if(this.ok%25===24)this.sabar=Math.max(5,this.sabar*.7);
    // makin sering terpaksa turun, makin lama menunggu sebelum naik lagi: gambar yang bolak-balik tajam dan buram lebih mengganggu daripada tetap sedikit kurang tajam
    if(this.ok>=20)this.rm[this.n]=this.lv;/* tingkat yang terbukti tenang di laju ini: tempat pulang sesudah gangguan sebentar */
    if(this.ok>=(this.pulang(now)?3:q&&q<.7?5:this.sabar)&&!this.nk&&this.naik(T,q,now,adap))return;if(this.ok===6&&!this.nk)this.ingat()}
  ingat(){try{const s=this.simpanan,t=this.G.tier,k=Math.min(4,this.larang[this.lv-1]?.k|0),T=Math.round(this.n*this.vp);if(s[t]!==this.lv||(s[t+'k']|0)!==k||s[t+'t']!==T){s[t]=this.lv;s[t+'k']=k;s[t+'t']=T;localStorage.setItem(INGAT,JSON.stringify(s))}}catch(e){}}
  // Laju turun satu kali penyegaran layar. Jatah per gambar jadi jauh lebih longgar, jadi mutunya boleh langsung naik lagi dan larangan dari laju sebelumnya tidak berlaku
  pelan(now,rt=0){const adap=this.G.S.set.adap!==0,T0=this.n*this.vp;this.larangLaju(now);this.n++;this.uk=null;this.larang={};this.sabar=5;this.gj=0;this.buta=Math.max(this.buta,now+45e3);const T=this.n*this.vp;let l=this.lv;if(adap&&(!rt||rt<T*.9)){const f=(rt||T0*1.05)/bobot(this.tg[l]);while(l>0&&f*bobot(this.tg[l-1])<T*.8)l--}this.pasang(l);if(this.vp>15)this.minta(120)}
  larangLaju(now){const b=this.br??={},k=b[this.n]=now-(this.bt?.[this.n]||-1e9)<9e5?Math.min((b[this.n]||0)+1,3):0;(this.bt??={})[this.n]=now;this.ban[this.n]=now+(this.n*this.vp<28?[3e4,9e4,24e4,6e5]:[9e3,2e4,45e3,9e4])[k]}
  // Turun tingkat. Untuk mengejar laju tinggi mutunya hanya boleh turun sedikit; gambar yang jelas di 30 FPS lebih enak daripada buram di 60.
  // Kalau dari atas sampai bawah hampir tidak ada bedanya, yang berat bukan GPU: kembali ke tingkat semula dan jangan dicoba lagi beberapa lama
  turun(s,antre=0){const T=this.n*this.vp,now=performance.now(),e=this.tg===SUDUT?1:0;if(this.cpu>T*.85||now<(this.sia||0))return false;const bw=T<12?2+e:T<28?3+e:BAWAH;if(this.lv>=bw){const u=this.uk;if(!antre&&u&&this.lv-u.lv>=3&&this.rt>u.rt*.93){this.sia=now+6e4;this.uk=null;this.pasang(u.lv)}return false}
    if(!antre)this.uk??={lv:this.lv,rt:this.rt};this.nk=null;if(now-this.tn<6e4)this.sabar=Math.min(30,this.sabar*1.7);this.pasang(Math.min(bw,this.lv+(s>2.2?3:s>1.45?2:1)));return true}
  // Naik lewat percobaan singkat. Tanpa pengukur waktu GPU tidak ada cara pasti untuk tahu HP-nya sanggup atau tidak, jadi dicoba saja: antrean yang memanjang ketahuan sebelum ada frame telat, lalu dibatalkan.
  // Yang gagal tidak diulang selama 20 detik, lalu 1, 3, dan 8 menit, kecuali tempatnya jelas lebih ringan
  naik(T,q,now,adap){/* di bawah 30 FPS lajunya dulu yang dinaikkan, baru ketajamannya */if((T>34||this.rm[this.n-1]!=null)&&this.cobaLaju(q,now,adap))return true;let l=this.lv-1;const kini=bobot(this.tg[this.lv]),tahan=i=>{const b=this.larang[i];return b&&now<b.t&&!(q&&b.q&&q<b.q*.8)||this.gpu&&this.gpu*bobot(this.tg[i])/kini>T*.88};
    if(adap&&l>=0&&!tahan(l)){/* kembali ke tingkat yang tadinya tenang, atau GPU jelas santai: langsung beberapa tingkat */const h=this.rm[this.n];while(l>0&&!tahan(l-1)&&(l>h||q&&q*bobot(this.tg[l-1])/kini<.75))l--;this.nk={lv:this.lv,l,q,t:now};this.ok=0;this.pasang(l);return true}
    return this.cobaLaju(q,now,adap)}
  // ada tempat pulang yang lebih baik dari sekarang?
  pulang(now){const h=this.rm[this.n];return h<this.lv||this.rm[this.n-1]!=null&&now>(this.ban[this.n-1]||0)}
  // laju satu tingkat lebih tinggi, langsung di mutu yang menurut perkiraan muat
  cobaLaju(q,now,adap){const n=this.n-1,T1=n*this.vp,g=this.beban,e=this.tg===SUDUT?1:0,bw=T1<12?2+e:T1<28?3+e:BAWAH,kini=bobot(this.tg[this.lv]);if(n<this.min||now<(this.ban[n]||0)||this.cpu>T1*(T1<12?.8:.62)||this.cp>T1*(T1<12?1.05:.8))return false;
    let m=this.lv;const h=this.rm[n];if(h!=null&&adap)m=h;else if(g){const muat=i=>g*bobot(this.tg[i])/kini<T1*(this.gpu?.85:1.1);while(adap&&m<bw&&!muat(m))m++;if(!muat(m)){/* di laju rendah GPU sengaja melambat, jadi perkiraannya bisa terlalu pesimis: sesekali dicoba juga, dengan jarak 1,5, 4, lalu 10 menit */if(this.lv>1||this.gpu||now<this.buta)return false;this.buta=now+[9e4,24e4,6e5][Math.min(this.kb++,2)]}}else if(m)return false;
    this.nk={lv:this.lv,n:this.n,q,t:now};this.ok=0;this.n=n;this.pasang(m);return true}
  // hasil percobaan naik: true kalau dibatalkan
  batalkah(miss,berat,now){const c=this.nk,u=now-c.t;if(!berat&&miss<=.10){if(u>12e3||u>2400&&miss<.03&&this.q&&this.q<1.25){this.nk=null;this.tn=now;if(c.l!=null)delete this.larang[c.l];else this.kb=0}return false}if(c.n){const n=this.n;delete this.rm[n];this.larangLaju(now);this.n=Math.max(c.n,n)}else{const b=this.larang[c.l]??={k:0};b.q=c.q;b.t=now+TUNGGU[Math.min(b.k++,3)];this.rm[this.n]=c.lv}this.nk=null;this.ok=this.gj=0;this.sabar=Math.min(30,this.sabar*1.7);this.pasang(c.lv);return true}
  // perkiraan beban GPU: pengukur waktu kalau browser memberinya, kalau tidak dari pagar (lama sampai GPU selesai setelah perintah dikirim, termasuk menunggu antrean)
  get beban(){return this.gpu||this.pg}
  mulai(){this.c0=performance.now();if(this.tq&&this.fr++%5===0&&this.qs.length<3){const q=this.gl.createQuery();this.gl.beginQuery(this.tq.TIME_ELAPSED_EXT,q);this.qa=q}}
  selesai(){const now=performance.now(),c=now-this.c0;this.rk?.frame(this.ms,c,this.beban,this.lv,this.n*this.vp);/* rk: perekam performa (rekam.js) */this.cpu+=(c-this.cpu)*(c>this.cpu?.12:.05);/* batas 3% frame terberat */this.cp=this.cp?Math.max(0,this.cp+(c>this.cp?.62:-.02)):c*1.3;if(!this.tq){if(!this.pj&&now-this.pt>85){this.pt=now;this.pagar()}return}if(this.qa){this.gl.endQuery(this.tq.TIME_ELAPSED_EXT);this.qs.push(this.qa);this.qa=null}const q=this.qs[0];if(q&&this.gl.getQueryParameter(q,this.gl.QUERY_RESULT_AVAILABLE)){this.qs.shift();const v=this.gl.getQueryParameter(q,this.gl.QUERY_RESULT)/1e6;this.gl.deleteQuery(q);if(!this.gl.getParameter(this.tq.GPU_DISJOINT_EXT)&&v>0&&v<400)this.gpu=this.gpu?this.gpu+(v-this.gpu)*.12:v}}
  // WebView di HP tidak memberi waktu GPU. Sebagai gantinya satu pagar dipasang di akhir frame, lalu dilihat kapan GPU melewatinya. Diambil nilai tengah dari lima yang terakhir supaya satu jeda kebetulan tidak dihitung
  pagar(){const gl=this.gl,s=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0);if(!s)return;this.pj=1;gl.flush();const t0=performance.now(),lv=this.lv,P=this.ps,cek=()=>{const d=performance.now()-t0;if(gl.isContextLost())return;if(gl.getSyncParameter(s,gl.SYNC_STATUS)===gl.SIGNALED||d>600){gl.deleteSync(s);this.pj=0;if(lv!==this.lv)return;P.push(d);if(P.length>5)P.shift();if(P.length>2)this.pg=P.slice().sort((a,b)=>a-b)[P.length>>1]}else setTimeout(cek,d<6?1:3)};setTimeout(cek,1)}
  // rata-rata dan 1% terburuk dari 120 frame terakhir
  angka(){const a=[...this.hist.slice(0,Math.min(this.hi,120))].sort((x,y)=>x-y);if(!a.length)return[0,0];const m=a.reduce((x,y)=>x+y,0)/a.length;return[1000/m,1000/a[Math.floor(a.length*.97)]]}
}
