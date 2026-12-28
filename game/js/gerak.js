// gerak.js — bahasa tubuh. Tiap orang punya satu Diri: tumpuan kaki yang benar-benar berpindah (kaki dihitung dengan IK dua ruas supaya telapak tetap menapak),
// sikap tangan yang berganti sesuai kebiasaannya, isyarat saat bicara menurut isi kalimat, anggukan saat menyimak, dan gerak kecil saat menunggu.
import {clamp,lerp,smooth,PI,TAU} from './core.js';import {SK} from './sikap.data.js';
const sin=Math.sin,cos=Math.cos,R_=45;
const IL=[9,10,11,51,12,39,40,41],IR=[15,16,17,52,18,42,43,44]; // bahu xyz, puntiran, siku, pergelangan xyz
const mir=v=>[v[0],-v[1],-v[2],-v[3],v[4],v[5],-v[6],-v[7]];
// kidal: sikap tangan kanan dicerminkan ke kiri dan sebaliknya
const CM={};for(const n in SK){const s=SK[n];CM[n]={...(s.R?{L:mir(s.R)}:{}),...(s.L?{R:mir(s.L)}:{}),jl:s.jr,jr:s.jl}}
const put=(p,kiri,v,w=1)=>{const I=kiri?IL:IR;for(let i=0;i<8;i++)p[I[i]]+=(v[i]-p[I[i]])*w;const f=kiri?12:18;p[f+1]*=1-w;p[f+2]*=1-w};
// menaruh satu sikap ke pose; w = kadar, s: 'LR' | 'L' | 'R'
export const sikap=(p,n,w=1,s='LR',c=0)=>{const S=c?CM[n]:SK[n];if(!S)return;if(S.L&&s!=='R'){put(p,1,S.L,w);if(w>.5&&S.jl)p.jl=S.jl}if(S.R&&s!=='L'){put(p,0,S.R,w);if(w>.5&&S.jr)p.jr=S.jr}};
// ---------- kaki: IK dua ruas ----------
const LA=.417,LB=.416;
// pinggul di (px,-dr,pz) miring rl dan putar yw; kaki f = {x,z,y: angkat, a: arah, t: jinjit}
export function kaki(p,px,pz,dr,rl,yw,fl,fr){p[0]=0;p[1]=yw;p[2]=rl;p[R_]=px;p[R_+1]=-dr;p[R_+2]=pz;const cy=cos(yw),sy=sin(yw),cz=cos(rl),sz=sin(rl);tungkai(p,1,fl,21,24,33,px,pz,dr,rl,yw,cy,sy,cz,sz);tungkai(p,-1,fr,27,30,36,px,pz,dr,rl,yw,cy,sy,cz,sz)}
function tungkai(p,s,f,th,sh,ft,px,pz,dr,rl,yw,cy,sy,cz,sz){const hx=s*.088,hy=-.035,x=hx*cz-hy*sz,y=hx*sz+hy*cz,Hx=px+cy*x-.004*sy,Hy=.95-dr+y,Hz=pz-sy*x-.004*cy;
  let dx=f.x-Hx,dy=.082+(f.y||0)+(f.t||0)*.055-Hy,dz=f.z-(f.t||0)*.012-Hz;const ax=cy*dx-sy*dz,az=sy*dx+cy*dz;dx=ax*cz+dy*sz;dy=-ax*sz+dy*cz;dz=az;// ke bingkai pinggul
  const ay=f.a-yw,ca=cos(ay),sa=sin(ay),ex=ca*dx-sa*dz,ez=sa*dx+ca*dz,D=clamp(Math.sqrt(ex*ex+dy*dy+ez*ez),.35,.8325),k=PI-Math.acos(clamp((LA*LA+LB*LB-D*D)/(2*LA*LB),-1,1)),ph=Math.atan2(LB*sin(k),LA+LB*cos(k)),C=D*cos(ph),z=Math.asin(clamp(ex/C,-.6,.6)),r=Math.atan2(ez,dy)-Math.atan2(-D*sin(ph),-C*cos(z));
  let q=r;while(q>PI)q-=TAU;while(q<-PI)q+=TAU;p[th]=q;p[th+1]=ay;p[th+2]=z;p[sh]=k;p[sh+1]=p[sh+2]=0;p[ft]=-(q+k)+(f.t||0)*.55;p[ft+1]=0;p[ft+2]=-z-rl;p.toe[s>0?0:1]=-(f.t||0)*.55}
// ---------- sikap berdiri ----------
// w: tumpuan (-1 kanan .. 1 kiri), kaki kiri & kanan [x,z,arah,jinjit]
const TEGAK=[
  {w:.08,l:[.098,0,.16,0],r:[-.098,.012,-.18,0]},
  {w:.92,l:[.080,-.01,.14,0],r:[-.128,.070,-.42,0]},
  {w:-.92,l:[.128,.070,.42,0],r:[-.080,-.01,-.14,0]},
  {w:.80,l:[.084,0,.12,0],r:[-.120,-.055,-.38,.28]},
  {w:-.80,l:[.120,-.055,.38,.28],r:[-.084,0,-.12,0]},
  {w:-.30,l:[.098,.125,.22,0],r:[-.092,-.055,-.26,0]},
  {w:.30,l:[.092,-.055,.26,0],r:[-.098,.125,-.22,0]},
  {w:.02,l:[.066,0,.10,0],r:[-.066,.005,-.10,0]}];
const TS=[0,1,2,1,2,5,6,0,3,4],TW=[7,1,2,3,4,7,0,1,2];
// ---------- isyarat: [waktu, sikap] per tangan; kep = gerak kepala, tb = gerak badan ----------
const kepN=(n,a)=>u=>[a*Math.max(0,sin(u*n*PI*2))*(1-u*.4),0,0];
const IS={
  jelas:{d:2.3,L:[[0,'jelasA'],[.45,'jelasB'],[1.2,'jelasA'],[2,'jelasA']],R:[[0,'jelasA'],[.5,'jelasB'],[1.15,'jelasA'],[2,'jelasB']],bt:.09},
  satu:{d:1.7,R:[[0,'satuB'],[.4,'satuA'],[1,'satuB'],[1.4,'satuA']],bt:.09},
  kiri:{d:1.6,L:[[0,'satuKiriA']],bt:.08},
  potong:{d:1.7,R:[[0,'potongA']],bt:.20,bf:2.2,kep:kepN(3,.07)},
  dada:{d:1.6,R:[[0,'dada']],bt:.03,kep:()=>[.05,0,.03]},
  bahu:{d:1.5,L:[[0,'bahu']],R:[[0,'bahu']],bt:.02,kep:u=>[0,0,.13*sin(u*PI)],ang:.55},
  tunjuk:{d:1.6,R:[[0,'tunjukSamping']],bt:.04,kep:()=>[0,-.42,0],tb:()=>[0,-.10,0]},
  tunjukD:{d:1.7,R:[[0,'tunjukDepan']],bt:.03},
  tolak:{d:1.5,R:[[0,'tolak']],lb:.20,lf:2.4,kep:u=>[0,.16*sin(u*TAU*2),0]},
  geleng:{d:1.2,kep:u=>[.02,.20*sin(u*TAU*2.2)*(1-u*.5),0]},
  angguk:{d:1.1,kep:kepN(2,.15)},angguk1:{d:.7,kep:kepN(1,.13)},
  hitung:{d:2.4,L:[[0,'hitung']],R:[[0,'hitung']],bt:.07,bf:1.4,kep:()=>[.12,.03,0]},
  jempol:{d:1.7,R:[[0,'jempolan']],bt:.03,kep:kepN(1,.10)},
  ok:{d:1.5,R:[[0,'okTangan']],bt:.03,kep:kepN(1,.09)},
  lambai:{d:2.0,R:[[0,'lambaiA'],[.35,'lambaiB'],[.65,'lambaiA'],[.95,'lambaiB'],[1.25,'lambaiA'],[1.55,'lambaiB']],kep:()=>[-.04,0,-.05]},
  tepuk:{d:1.6,L:[[0,'tepuk']],R:[[0,'tepuk']],bt:.10,bf:3.4},
  // menunggu, merapikan diri
  garuk:{d:2.4,R:[[0,'garukA'],[.45,'garukB'],[.65,'garukA'],[.85,'garukB'],[1.05,'garukA'],[1.25,'garukB'],[1.5,'garukA'],[1.9,'garukA']],kep:()=>[.10,-.08,-.10]},
  tengkuk:{d:2.5,R:[[0,'tengkuk']],bt:.05,bf:1.1,kep:u=>[.12,.12+.08*sin(u*7),.04]},
  kerudung:{d:2.0,R:[[0,'kerudung']],bt:.04,bf:1.6,kep:()=>[.05,.06,0]},
  kacamata:{d:1.4,R:[[0,'kacamata']],kep:()=>[.05,0,0]},
  kerah:{d:2.0,R:[[0,'kerah']],bt:.04,bf:1.8,kep:()=>[-.04,.10,.03]},
  baju:{d:2.0,L:[[0,'ujungbaju']],R:[[0,'ujungbaju']],bt:.09,bf:1.5,kep:()=>[.26,0,0],tb:()=>[.05,0,0]},
  jam:{d:2.0,L:[[0,'jam']],kep:()=>[.30,.18,0],tb:()=>[.03,.05,0]},
  menguap:{d:2.6,R:[[0,'mulut']],kep:u=>[-.12*sin(u*PI),0,0],tb:u=>[-.05*sin(u*PI),0,0],mlt:.55},
  regang:{d:3.2,L:[[0,'regangA']],R:[[0,'regangA']],kep:u=>[-.16*sin(u*PI),0,0],tb:u=>[-.14*sin(u*PI),.05*sin(u*TAU),0]},
  toleh:{d:2.8,kep:u=>[-.02,.62*sin(u*PI)*(u<.5?1:1),0],tb:u=>[0,.14*sin(u*PI),0]},toleh2:{d:2.8,kep:u=>[-.02,-.62*sin(u*PI),0],tb:u=>[0,-.14*sin(u*PI),0]},
};
export const ISYARAT=Object.keys(IS);
// isi kalimat -> isyarat yang cocok
const NADA=[[/\b(halo|hai|oy|oi|woi|pagi|siang|sore|malam)\b/i,['lambai']],[/\b(nggak|enggak|gak|ga|jangan|bukan|ogah|tidak|nanti dulu|belum)\b/i,['tolak','geleng']],[/\b(satu|dua|tiga|empat|lima|pertama|kedua|ketiga)\b/i,['hitung']],[/\b(sana|situ|sini|sebelah|gerbang|lapangan|kantin|jalan|depan|belakang)\b/i,['tunjuk']],[/\b(mantap|bagus|keren|hebat|jago|setuju)\b/i,['jempol']],[/\b(siap|oke|beres|sip)\b/i,['ok','angguk1']],[/\b(gue|gua|saya|aku|bapak|ibu)\b/i,['dada','satu']],[/\?/,['bahu','satu','jelas']],[/!/,['potong','jelas']]],UM=['jelas','satu','kiri','potong','jelas','satu'];
const ac=a=>a[Math.random()*a.length|0];
// kebiasaan tangan saat diam menurut orangnya
const biasa=g=>{const L=['gantung','gantung','gantung2'];if(g.celana)L.push('sakuR','sakuL',...(g.f?[]:['saku2']));if(g.tas)L.push('taliR','taliL','tali2');if(g.f)L.push('pegangsiku','depan','peluk');else L.push('pinggangR','silang');if(g.dewasa)L.push('belakang','depan','silang2','pinggangL');else L.push('silang','silang2');return L};
const dua={saku2:['sakuL','sakuR'],tali2:['taliL','taliR'],pinggang2:['pinggangL','pinggangR'],paha:['pahaL','pahaR'],pahaL2:['pahaL','mejaR2'],meja:['mejaL','mejaR']};
const taruh=(p,n,w,c)=>{const d=dua[n];if(d){sikap(p,'gantung',w);sikap(p,d[0],w,'L');sikap(p,d[1],w,'R')}else{const S=SK[n];if(S&&!(S.L&&S.R))sikap(p,'gantung',w,'LR',c);sikap(p,n,w,'LR',c)}};
// letak satu telapak kaki di antara dua sikap; diangkat sedikit selama berpindah
const pindah=(o,a,b,k,lb)=>{k=clamp(k);const e=smooth(k),j=Math.abs(b[0]-a[0])+Math.abs(b[1]-a[1])>.014;o.x=(a[0]+(b[0]-a[0])*e)*lb;o.z=a[1]+(b[1]-a[1])*e;o.a=a[2]+(b[2]-a[2])*e;o.t=a[3]+(b[3]-a[3])*e;o.y=j&&k>0&&k<1?sin(k*PI)*.030:0};
const TT=['gantung'];// menenteng keranjang atau kresek: lengan menggantung
export class Diri{
  constructor(a){this.a=a;const r=(((a.id*7919)%1000)+.5)/1000,g=a.gaya||{};this.r=r;this.kd=r>.88?1:0;this.lb=(g.f?.86:1)*(.92+r*.22);this.am=.75+.5*((r*7.3)%1);this.S=TEGAK[0];this.D=TEGAK[0];this.u=1;this.dur=1;this.nx=1+r*6;this.L=biasa(g);this.tg=this.L[(r*37|0)%this.L.length];this.tn=3+((r*13)%1)*9;this.is=null;this.iu=0;this.iw=0;this.jd=1.2+r*2;this.kd2=0;this.h=[0,0,0];this.b=[0,0,0];this.lh=0;this.lv=0;this.ln=2+r*4;this.fl={x:.1,z:0,y:0,a:.16,t:0};this.fr={x:-.1,z:0,y:0,a:-.16,t:0};this.nada=null;this.lw=0;this.lb2=0;this.boleh=n=>g.celana||!/^saku/.test(n)}
  // mulai satu isyarat; c = dicerminkan
  isyarat(n,c){if(!IS[n])return;this.is=IS[n];this.nm=n;this.iu=0;this.ic=c??this.kd}
  ucap(t){const q=[];for(const[r,L]of NADA)if(r.test(t))q.push(ac(L));this.nada=q;this.jd=Math.min(this.jd,.12+Math.random()*.25)}
  // kaki: pindah tumpuan, melangkah kecil kalau letak kaki berubah
  tumpu(p,dt,rapi){const T=this.a.t;this.nx-=dt;if(this.u<1)this.u=Math.min(1,this.u+dt/this.dur);else{this.S=this.D;if(this.nx<0&&!rapi){const L=this.a.gaya?.f?TW:TS;let d;do d=TEGAK[ac(L)];while(d===this.S);this.D=d;this.u=0;this.dur=1.25+Math.random()*.7;this.nx=5+Math.random()*11}else if(rapi&&this.S!==TEGAK[0]){this.D=TEGAK[0];this.u=0;this.dur=1}}
    const A=this.S,B=this.D,u=this.u,lb=this.lb;pindah(this.fl,A.l,B.l,(u-.12)/.38,lb);pindah(this.fr,A.r,B.r,(u-.52)/.38,lb);const w0=A.w,w1=B.w,e=smooth(u);let w=lerp(w0,w1,e);if(A!==B)w+=(-.75*sin(clamp((u-.05)/.5)*PI)+.75*sin(clamp((u-.46)/.5)*PI))*.8;
    const g=sin(T*.53+this.r*9)*.5+sin(T*.31+this.r*4)*.5,W=clamp(w+g*.07,-1.1,1.1)*this.am,q=Math.abs(W);kaki(p,W*.050+g*.004,-.004+sin(T*.41+this.r*5)*.006,.008+q*.011,W*.062,-W*.07,this.fl,this.fr);
    // tulang punggung mengimbangi miringnya pinggul; bahu ikut turun-naik
    p[3]=.022+sin(T*1.7)*.010+q*.012;p[4]=W*.06+sin(T*.37+this.r*3)*.025;p[5]=-W*.098;this.W=W}
  ganti(n){if(n===this.tg)return;const g=/^gantung/;if(!g.test(n)&&!g.test(this.tg)||n==='belakang'||this.tg==='belakang'){const k=n==='belakang'||this.tg==='belakang';this.lw=k?.85:.62;this.lb2=k?.80:.05}this.tg=n}
  // tangan saat diam
  santai(p,dt,L){if(this.fp)L=FP;else if(this.a.tenteng)L=TT;this.tn-=dt;if(this.tn<0){this.tn=6+Math.random()*13;const Q=L||this.L;let n;let i=0;do n=ac(Q);while(n===this.tg&&++i<4);this.ganti(n)}else if(L&&!L.includes(this.tg))this.ganti(ac(L));
    // pindah sikap selalu lewat lengan menggantung dulu, sedikit membuka kalau dari atau ke belakang punggung, supaya tangan tidak menyeberang lewat badan
    if(this.lw>0){this.lw-=dt;sikap(p,'gantung');const b=this.lb2;p[11]+=b;p[17]-=b}else taruh(p,this.tg,1,this.kd&&!dua[this.tg]);
    const T=this.a.t,o=this.r*6;if(/^gantung/.test(this.tg)){p[9]+=sin(T*.61+o)*.022-this.W*.02;p[15]+=sin(T*.57+o+2)*.022+this.W*.02;p[12]-=.03*(1+sin(T*.43+o));p[18]-=.03*(1+sin(T*.47+o+1));p[41]+=sin(T*.5+o)*.05;p[44]+=sin(T*.46+o+1)*.05}else{p[12]+=sin(T*.8+o)*.015;p[18]+=sin(T*.8+o+.4)*.015}this.alir(p,dt)}
  // perpindahan antar sikap tangan memakai pegasnya sendiri yang lebih pelan daripada pegas badan
  alir(p,dt){const A=this.ap??=new Float32Array(16),V=this.av??=new Float32Array(16),T=this.a.t,ps=this.a.pose;if(!(Math.abs(T-(this.at??-9))<.4)){for(let i=0;i<8;i++){A[i]=ps[IL[i]];A[8+i]=ps[IR[i]]}V.fill(0)}this.at=T;const w=4.8,h=Math.min(dt,.2),e=Math.exp(-w*h);for(let k=0;k<16;k++){const i=k<8?IL[k]:IR[k-8],x=A[k]-p[i],m=(V[k]+w*x)*h;V[k]=(V[k]-w*m)*e;A[k]=p[i]+(x+m)*e;p[i]=A[k]}}
  // pandangan: melirik sekitar kalau tidak sedang menatap seseorang
  kepala(p,dt,am=1){const T=this.a.t;this.ln-=dt;if(this.ln<0){this.ln=1.6+Math.random()*4.5;const m=this.a.look?.10:.42;this.lh=(Math.random()*2-1)*m*am;this.lv=(Math.random()-.55)*.12*am}p[6]=-.012-sin(T*1.7)*.006+this.lv;p[7]=this.lh+sin(T*.29+this.r*7)*.03;p[8]=this.W*.030+sin(T*.23+this.r*5)*.025}
  lapis(p,dt){const S=this.is;if(S){this.iu+=dt;if(this.iu>S.d)this.is=null}const E=this.is;this.iw=E?smooth(clamp(this.iu/.38))*smooth(clamp((E.d-this.iu)/.45)):0;if(!E){if(this.a.mltI){this.a.mlt=null;this.a.mltI=0}return}
    const u=this.iu,T=this.a.t,c=this.ic,w=this.iw;for(const s of['L','R']){const K=E[s];if(!K)continue;let i=0;while(i<K.length-1&&K[i+1][0]<=u)i++;const a=K[i],b=K[i+1],ki=c?s==='R':s==='L',q=k=>c?CM[k[1]]:SK[k[1]],kk=ki?'L':'R',va=q(a)[kk];if(!va)continue;let v=va;if(b){const t=smooth(clamp((u-a[0])/(b[0]-a[0]))),vb=q(b)[kk]||va;v=TP;for(let j=0;j<8;j++)v[j]=va[j]+(vb[j]-va[j])*t}
      put(p,ki,v,w);if(this.tg==='belakang')p[(ki?IL:IR)[2]]+=(ki?1:-1)*3.4*w*(1-w);const J=ki?'jl':'jr',jj=q(a)[J];if(w>.35&&jj)p[J]=jj;
      const I=ki?IL:IR,f=E.bf||1.35,bt=(E.bt||0)*w;if(bt){const z=sin(T*f*TAU+(ki?.6:0));p[I[4]]+=z*bt;p[I[0]]-=z*bt*.35;p[I[5]]+=sin(T*f*TAU-.9)*bt*.7}if(E.lb){p[I[3]]+=sin(T*E.lf*TAU)*E.lb*w*.5;p[I[6]]+=sin(T*E.lf*TAU-.5)*E.lb*w;p[I[7]]+=sin(T*E.lf*TAU-.8)*E.lb*w*.6}
      if(E.ang)p[I[2]]+=(ki?1:-1)*E.ang*w*.35}
    const m=c?-1:1;if(E.kep){const h=E.kep(clamp(u/E.d));p[6]=lerp(p[6],h[0]+p[6]*.4,w);p[7]=lerp(p[7],h[1]*m+p[7]*.3,w);p[8]=lerp(p[8],h[2]*m,w)}if(E.tb){const h=E.tb(clamp(u/E.d));p[3]+=h[0]*w;p[4]+=h[1]*w*m;p[5]+=h[2]*w*m}if(E.mlt&&!this.a.talk){this.a.mlt=E.mlt*sin(clamp(u/E.d)*PI);this.a.mltI=1}}
  // --- dipanggil dari ANIM ---
  diam(p,dt,L){this.tumpu(p,dt);this.santai(p,dt,L);this.kepala(p,dt)}
  bicara(p,dt,L){this.tumpu(p,dt);this.santai(p,dt,L||this.BC||(this.BC=BC.filter(this.boleh)));this.kepala(p,dt,.5);const T=this.a.t;p[6]+=sin(T*2.3)*.022+sin(T*3.7)*.014;p[8]+=sin(T*1.3)*.03;p[7]+=sin(T*.8)*.05;this.omongI(dt)}
  omong(p,dt){const T=this.a.t;p[6]+=sin(T*2.3)*.022+sin(T*3.7)*.014;p[8]+=sin(T*1.3)*.03;this.omongI(dt)}
  omongI(dt){this.jd-=dt;if(this.jd<0&&!this.is){const n=this.nada?.length?this.nada.shift():ac(UM);this.isyarat(n,Math.random()<.22?1-this.kd:this.kd);this.jd=(IS[n]?.d||1.5)+.25+Math.random()*1.1}}
  simak(p,dt,L){this.tumpu(p,dt);this.santai(p,dt,L||this.SM||(this.SM=SM.filter(this.boleh)));this.kepala(p,dt,.35);p[8]+=.05*sin(this.a.t*.37+this.r*8);this.angguk(dt)}
  angguk(dt){this.jd-=dt;if(this.jd<0&&!this.is){this.isyarat(ac(['angguk','angguk1','angguk1','angguk']));this.jd=1.8+Math.random()*3.2}}
  // berhenti melangkah: mulai lagi dari sikap seimbang
  jalan(){if(this.S!==TEGAK[0]||this.u<1){this.S=this.D=TEGAK[0];this.u=1}this.nx=2+this.r*5;if(this.is&&(this.is.L||this.is.R)&&this.iw<.5)this.is=null}
}
const FP=['gantung','gantung2'],TP=new Float32Array(8),BC=['gantung','gantung2','pinggangR','sakuL','gantung'],SM=['silang','gantung2','pegangsiku','sakuR','sakuL','depan','dagu','silang2','pinggangL','gantung'];
const NG=['garuk','tengkuk','jam','toleh','toleh2','toleh','kerah','baju','menguap','regang','toleh2'];
// gerak kecil saat menunggu, disesuaikan dengan yang dipakai orangnya
export const tunggu=g=>{const L=NG.slice();if(g.hijab){L.push('kerudung','kerudung');L.splice(L.indexOf('garuk'),1);L.splice(L.indexOf('tengkuk'),1)}if(g.kacamata)L.push('kacamata','kacamata');return ac(L)};
