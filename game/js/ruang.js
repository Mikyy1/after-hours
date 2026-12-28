// ruang.js — jarak antar orang. Semua orang yang terlihat (NPC, calon penumpang, pemain) dicatat di kisi 2 m tiap frame. Dari situ:
//  tempat()   mencari titik berdiri yang benar-benar kosong dengan jarak pribadi, sudah menghitung tempat yang dipesan orang yang masih di jalan
//  pesan()    membagi titik kumpul jadi formasi ngobrol (2-4 orang menghadap pusat) atau memindah orang ke tempat lain
//  hindar()   membelokkan orang yang berjalan sebelum papasan, memakai perkiraan jarak terdekat dari kecepatan keduanya
//  update()   giliran bicara tiap kelompok, dan merenggangkan yang terlanjur berdiri terlalu dekat
import {clamp,angDiff,PI,TAU} from './core.js';
import {diJalan} from './traffic.js';
const S2=.5,hyp=Math.hypot,sin=Math.sin,cos=Math.cos;
export const JP_=.95,DEKAT=.58,PAPAS=.56; // jarak pribadi saat berdiri, batas terlalu dekat, jarak pusat ke pusat saat berpapasan
const SOSIAL=new Set(['talk','ngobrol','idle','phone','tawa','keren','istirahat','minum','ngemil','silang']);
const SUDUT=[PI*.93,PI*.42,-PI*.50];
// sesama pegawai di lorong dapur atau balik meja kasir: boleh berselisih lebih rapat
const sempit=(a,b)=>a&&b&&a.pk&&b.pk&&a.tk===b.tk&&(a.peran==='staf'||b.peran==='staf');
export class Ruang{
  constructor(G){this.G=G;this.dts=.016;this.K=new Map();this.pool=[];this.np=0;this.kl=[];this.t=0}
  static k(i,j){return(i+512)*1024+j+512}
  // satu kali per frame: siapa di mana dan bergerak ke mana
  segarkan(dt){for(const L of this.K.values())L.length=0;this.np=0;const G=this.G,add=(a,n)=>{const e=this.pool[this.np]||(this.pool[this.np]={});this.np++;e.a=a;e.n=n;e.x=a.x;e.z=a.z;e.y=a.y;if(a._rx==null||hyp(a.x-a._rx,a.z-a._rz)>1.5||dt<=0){a._vx=a._vz=0}else{const k=Math.min(1,dt*10);a._vx+=((a.x-a._rx)/dt-a._vx)*k;a._vz+=((a.z-a._rz)/dt-a._vz)*k}a._rx=a.x;a._rz=a.z;const q=Ruang.k(Math.floor(a.x*S2),Math.floor(a.z*S2));let L=this.K.get(q);if(!L)this.K.set(q,L=[]);L.push(e)};
    for(const n of G.npcs)if(!n.hide&&!n.a.hide&&(!n.ghost||n.ruang))add(n.a,n);if(!G.P.hide&&!G.ride&&!G.angkut?.di)add(G.P,null)}
  dekat(x,z,r,f){const i0=Math.floor((x-r)*S2),i1=Math.floor((x+r)*S2),j0=Math.floor((z-r)*S2),j1=Math.floor((z+r)*S2);for(let i=i0;i<=i1;i++)for(let j=j0;j<=j1;j++){const L=this.K.get(Ruang.k(i,j));if(L)for(const e of L)f(e)}}
  // ada orang (atau tempat yang sudah dipesan orang) di sekitar titik ini?
  terisi(x,y,z,r,me,kec){const G=this.G,r2=r*r;for(const n of G.npcs){if(n===me||kec&&kec.includes(n))continue;const s=n.rs;if(s&&(!n.hide||n.req||n.path)&&Math.abs(s[1]-y)<1.2&&(s[0]-x)**2+(s[2]-z)**2<r2)return n;if(n.hide||n.path||n.ghost&&!n.ruang)continue;const a=n.a;if(Math.abs(a.y-y)<1.2&&(a.x-x)**2+(a.z-z)**2<r2)return n}const P=G.P;return!P.hide&&Math.abs(P.y-y)<1.2&&(P.x-x)**2+(P.z-z)**2<Math.min(r2,.64)?{a:P}:null}
  // lantai yang bisa dipijak, tidak menempel tembok, dan terlihat dari titik asal
  pijak(x,y,z,ox,oz){const N=this.G.nav,q=N.key(x,y,z);if(q<0)return null;const c=N.xyz(q);if(hyp(c[0]-x,c[2]-z)>.40||Math.abs(c[1]-y)>.25||N.clr[q]<.30)return null;if(N.cost[q]>=6&&N.cost[q]%6===0&&N.cost[q]>6)return null;if(ox!=null){const dx=x-ox,dz=z-oz,l=hyp(dx,dz);if(l>.2&&this.G.ph.ray(ox,y+.9,oz,dx/l,0,dz/l,l)<l-.02)return null}if(c[1]<1.4&&diJalan(x,z)||this.G.ph.kena({x,y:c[1],z},.2,1.4,.35))return null;return c[1]}
  tempat(x,y,z,o={}){const r=o.r||JP_,u=o.u??Math.random();if(!this.terisi(x,y,z,r,o.me)&&(!o.cek||this.pijak(x,y,z)!=null))return[x,y,z];for(let i=0;i<46;i++){const a=i*2.39996+u*TAU,R=.75+Math.sqrt(i/46)*(o.maks||3.4),X=x+sin(a)*R,Z=z+cos(a)*R;if(o.sah&&!o.sah(X,Z))continue;const h=this.pijak(X,y,Z,x,z);if(h==null||this.terisi(X,y,Z,r,o.me))continue;return[X,h,Z]}return null}
  // ---------- kelompok ngobrol ----------
  keluar(n){const g=n.kl;if(!g)return;const i=g.L.indexOf(n);if(i>=0)g.L.splice(i,1);n.kl=null;if(g.bicara===n)g.bicara=null;if(!g.L.length)this.kl.splice(this.kl.indexOf(g),1);n.mate=null}
  pesan(n,w){const p=w.p,k=p[0].toFixed(1)+','+p[2].toFixed(1)+','+p[1].toFixed(0)+(w.talk?'t':''),R=n.role.r,tetap=['jual','toko','staf','ibu'].includes(R)||w.main||w.prop||!SOSIAL.has(w.a)||['kerja','geng'].includes(R)&&!SOSIAL.has(w.a);
    if(n.ck===k&&n.rs&&n.cp&&!this.terisi(n.rs[0],n.rs[1],n.rs[2],DEKAT,n))return{...w,p:n.cp};
    this.keluar(n);n.ck=k;let q=null,g=null;
    if(w.talk||w.a==='sikap'){const t=this.terisi(p[0],p[1],p[2],.6,n,n.mate?[n.mate]:null);if(!t)q=p}
    else if(tetap){if(!this.terisi(p[0],p[1],p[2],.6,n))q=p}
    else{// bergabung dengan kelompok yang sudah ada di titik ini
      for(const c of this.kl){if(c.L.length>=4||Math.abs(c.y-p[1])>.5||hyp(c.x-p[0],c.z-p[2])>1.7)continue;for(let i=0;i<3&&!q;i++){if(c.slot[i+1])continue;const a=c.a+SUDUT[i],rr=i?.70:.60,X=c.x+sin(a)*rr,Z=c.z+cos(a)*rr;if(this.pijak(X,c.y,Z,c.x,c.z)==null||this.terisi(X,c.y,Z,.66,n))continue;q=[X,p[1],Z,Math.atan2(c.x-X,c.z-Z)+(i===0?.10:0)];g=c;c.slot[i+1]=n}if(q)break}
      if(!q&&!this.terisi(p[0],p[1],p[2],JP_,n))q=p}
    if(!q){const t=this.tempat(p[0],p[1],p[2],{me:n,r:tetap?.8:1.15,u:n.u});q=t?[t[0],p[1],t[2],tetap?p[3]:(p[3]??0)+(n.u-.5)*.8]:[p[0],p[1],p[2],p[3]]}
    if(!g&&!tetap&&!w.talk&&w.a!=='sikap'){const y=q[3]??0;g={x:q[0]+sin(y)*.60,z:q[2]+cos(y)*.60,y:q[1],a:y+PI,L:[],slot:[n],t:0,bicara:null};this.kl.push(g)}
    if(g){g.L.push(n);n.kl=g}n.cp=q;n.rs=[q[0],q[1],q[2]];return{...w,p:q}}
  // ---------- menghindar ----------
  // u: arah tujuan, sp: laju. Hasil di this.o = [arah x, arah z, pengali laju]
  hindar(n,ux,uz,sp){const o=this.o||(this.o=[0,0,1]),a=n.a;let av=0,lj=1,mundur=0;const vx=ux*sp,vz=uz*sp;this.dekat(a.x,a.z,3.0,e=>{if(e.a===a||Math.abs(e.y-a.y)>1.2||e.n?.sit)return;const px=e.x-a.x,pz=e.z-a.z,d=hyp(px,pz);if(d>3.1||d<1e-4)return;const jx=e.a._vx||0,jz=e.a._vz||0,fw=(px*ux+pz*uz)/d,sd=px*uz-pz*ux;// sd>0: orangnya di kiri
      const rx=vx-jx,rz=vz-jz,v2=rx*rx+rz*rz,t=v2>.02?(px*rx+pz*rz)/v2:0,ber=hyp(jx,jz)>.35,R=sempit(n,e.n)?.30:PAPAS+(e.n?.09:.12)+(ber?0:.05);
      if(d<R+.06&&fw>-.2){av+=(sd>0?-1:1)*1.5*(1-d/(R+.3));if(fw>.55)lj=Math.min(lj,.35)}
      if(t<=0||t>2.6||fw<-.1)return;const cx=px-rx*t,cz=pz-rz*t,c=hyp(cx,cz);if(c>R+.22)return;
      // searah dan lebih lambat: ikuti dulu, baru menyalip
      const arah=ber?(jx*ux+jz*uz)/hyp(jx,jz):0;if(arah>.7&&d<1.25)lj=Math.min(lj,clamp((d-.62)/.6,.15,1));
      // berhadapan lurus: dua-duanya ke kiri, seperti lalu lintas di sini
      const cs=cx*uz-cz*ux,kiri=arah<-.5&&Math.abs(sd)<.34?1:Math.abs(cs)<.05?(n.u<.5&&arah>-.3?-1:1):cs>0?-1:1;av+=kiri*(1-t/2.6)*(1.25-c/(R+.3))*(ber?1.05:1.45);if(t<.55&&c<R*.7)lj=Math.min(lj,.5)});
    // jangan menembus tengah kelompok yang sedang mengobrol
    for(const g of this.kl){if(g.L.length<2||Math.abs(g.y-a.y)>1||n.kl===g)continue;const px=g.x-a.x,pz=g.z-a.z,d=hyp(px,pz);if(d>3.4||d<.05)continue;const fw=(px*ux+pz*uz);if(fw<.1)continue;const sd=px*uz-pz*ux;if(Math.abs(sd)<1.18)av+=(sd>0?-1:1)*(1.18-Math.abs(sd))*clamp(1.6-d*.35,.3,1.3)}
    if(av){av=clamp(av,-1.35,1.35);const coba=s=>{const x=ux+uz*s,z=uz-ux*s,l=hyp(x,z)||1;return[x/l,z/l]},bebas=q=>{const N=this.G.nav,k=N.key(a.x+q[0]*.55,a.y,a.z+q[1]*.55);if(k<0||N.clr[k]<.22)return false;const c=N.xyz(k);return hyp(c[0]-a.x-q[0]*.55,c[2]-a.z-q[1]*.55)<.45};let q=coba(av);if(!bebas(q)){const r=coba(-av);if(bebas(r))q=r;else{q=coba(av*.3);lj=Math.min(lj,.5)}}ux=q[0];uz=q[1]}
    o[0]=ux;o[1]=uz;o[2]=lj;return o}
  // tubuh tidak boleh saling masuk: geser posisi orang yang berjalan keluar dari lingkar badan orang lain.
  // Kalau jalannya buntu karena orang yang berdiri (n.mdk = lama tertahan), yang berdiri menepi; pegawai di lorong dapur boleh berselisih rapat
  pisah(n){const a=n.a;let kena=0;this.dekat(a.x,a.z,1,e=>{if(e.a===a||!e.n||Math.abs(e.y-a.y)>1.2||e.n.sit)return;const x=a.x-e.a.x,z=a.z-e.a.z,q=x*x+z*z,sp=sempit(n,e.n)||n.pk&&e.n.pk&&n.tk===e.n.tk&&n.mdk>.9,m=sp?(n.mdk>2.2?.14:.33):.46;if(q>=(m+.05)*(m+.05)||q<=1e-6)return;const l=Math.sqrt(q);
      if(n.hx!=null&&-(x*n.hx+z*n.hz)>l*.35){kena=1;const b=e.n;if(b.geserO){if(n.mdk>1&&!(b.tgs>this.G.time)){b.tgs=this.G.time+4;b.geserO()}}else if(!b.path&&!b.hold&&!b.main&&(sp||n.mdk>.8)){const sd=x*n.hz-z*n.hx,s=Math.abs(sd)<.02?(n.u<.5?1:-1):sd>0?-1:1,k=.62*this.dts,A=e.a;this.G.ph.geser(A,(n.hz*s*.96+n.hx*.15)*k,(-n.hx*s*.96+n.hz*.15)*k,.2,1.5,.35,1)}}
      if(q<m*m){const d=m-l;this.G.ph.geser(a,x/l*d,z/l*d,.2,1.5,.35,1)}});n.mdk=kena?(n.mdk||0)+this.dts:Math.max(0,(n.mdk||0)-this.dts*2)}
  // ---------- tiap frame ----------
  update(dt){this.dts=Math.min(.05,dt);this.segarkan(dt);const G=this.G,e=G.cam.eye;if(!G.playing)return;
    for(const g of this.kl){if(g.L.length<2)continue;if(hyp(g.x-e[0],g.z-e[2])>30)continue;g.t-=dt;const H=g.L.filter(n=>!n.path&&!n.req&&!n.hide&&!n.hold&&!n.a.payung);if(H.length<2){if(g.bicara){g.bicara=null;for(const n of H)n.mate=null}continue}if(g.t>0&&g.bicara&&H.includes(g.bicara))continue;
      const B=H.filter(n=>n!==g.bicara),b=B[Math.random()*B.length|0],hen=Math.random()<.16;g.bicara=b;g.t=hen?1.6+Math.random()*2.5:2.4+Math.random()*4.2;const L=H.filter(n=>n!==b);for(const n of H){n.mate=n===b?L[Math.random()*L.length|0]:b;if(n.want?.a==='phone'&&n!==b&&n.a.anim==='phone')continue;n.a.play(n===b&&!hen?'ngobrol':'dengar',6)}if(!hen){b.a.talk=Math.min(g.t*.85,3.6);if(Math.random()<.22)setTimeout(()=>{for(const n of L)if(!n.a.mood){n.a.mood=1;setTimeout(()=>{if(n.a.mood===1)n.a.mood=0},1700)}},900)}}
    // terlanjur terlalu dekat: yang datang belakangan mencari tempat baru
    this.t-=dt;if(this.t>0)return;this.t=.45;for(let i=0;i<this.np;i++){const E=this.pool[i],n=E.n;if(!n||n.path||n.req||n.sit||n.hold||n.ghost&&!n.ruang||n.main||hyp(E.x-e[0],E.z-e[2])>34)continue;let c=null;this.dekat(E.x,E.z,DEKAT,q=>{if(q.n&&q.n!==n&&!q.n.sit&&!q.n.path&&!q.n.main&&Math.abs(q.y-E.y)<1&&hyp(q.x-E.x,q.z-E.z)<DEKAT&&G.npcs.indexOf(q.n)<G.npcs.indexOf(n))c=q});if(!c)continue;if(n.geserO){n.geserO();continue}n.ck=null;n.rs=null;n.key='';n.wt=0}}
}
