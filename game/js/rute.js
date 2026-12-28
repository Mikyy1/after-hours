// rute.js — denah lalu lintas dan angkutan umum: lajur, tikungan, putar balik, halte, dan spesifikasi armada.
// Dipakai bersama oleh pembuat dunia (letak marka, halte, pintu peron), kendaraan, angkutan umum, dan peta. Satuan meter; x timur, z selatan; lajur kiri.
import {PI} from './core.js';
// Jalan Panjang: penampang melintang terhadap x
export const JP={cx:178,wi:162.2,w0:165.8,w1:172.0,bw:174.5,md0:176,md1:180,be:181.5,e0:184,e1:190.2,ei:193.8,nl:167.5,nd:170.45,sl:188.5,sd:185.55,z0:-150,z1:262,ut:-22,ub:136,ur:10.5};
export const SKL={z0:74,z1:81,mid:77.5,east:75.75,west:79.25,bumps:[36.5,60.5],zebra:[45,51],x0:-58};
const busur=(cx,cz,r,a0,a1,n=12)=>Array.from({length:n+1},(_,i)=>{const a=a0+(a1-a0)*i/n;return[cx+Math.sin(a)*r,cz+Math.cos(a)*r]});
// jalur sebagai garis patah; s = jarak dari awal
export class Jalur{constructor(id,P,o={}){this.id=id;const Q=[P[0]];for(const p of P.slice(1)){const q=Q[Q.length-1];if(Math.hypot(p[0]-q[0],p[1]-q[1])>.05)Q.push(p)}this.P=Q;this.S=[0];for(let i=1;i<Q.length;i++)this.S.push(this.S[i-1]+Math.hypot(Q[i][0]-Q[i-1][0],Q[i][1]-Q[i-1][1]));this.L=this.S.at(-1);this.tutup=!!o.tutup;this.lanjut=o.lanjut||[];this.lampu=o.lampu||[]}
  // titik dan arah pada jarak s; petunjuk indeks i mempercepat pencarian berurutan. Koordinat disimpan di larik angka supaya tidak ada sampah memori tiap frame
  siap(){const n=this.P.length;this.X=new Float64Array(n);this.Z=new Float64Array(n);this.U=new Float64Array(n);this.W=new Float64Array(n);this.T=Float64Array.from(this.S);for(let i=0;i<n;i++){this.X[i]=this.P[i][0];this.Z[i]=this.P[i][1]}for(let i=0;i<n-1;i++){const l=this.T[i+1]-this.T[i];this.U[i]=(this.X[i+1]-this.X[i])/l;this.W[i]=(this.Z[i+1]-this.Z[i])/l}}
  di(s,o){if(!this.T)this.siap();const T=this.T,n=T.length-2;if(this.tutup){const L=this.L;s=s-Math.floor(s/L)*L}let i=o.i|0;if(i>n||T[i]>s)i=0;while(i<n&&T[i+1]<s)i++;o.i=i;const u=this.U[i],w=this.W[i],t=s-T[i];o.x=this.X[i]+u*t;o.z=this.Z[i]+w*t;o.ux=u;o.uz=w;return o}
  // jarak s yang paling dekat dengan titik dunia
  cari(x,z,s0=0,s1=1e9){let b=0,bd=1e9;for(let i=0;i<this.P.length-1;i++){if(this.S[i+1]<s0||this.S[i]>s1)continue;const a=this.P[i],c=this.P[i+1],dx=c[0]-a[0],dz=c[1]-a[1],l=dx*dx+dz*dz,t=Math.min(1,Math.max(0,((x-a[0])*dx+(z-a[1])*dz)/l)),d=(a[0]+dx*t-x)**2+(a[1]+dz*t-z)**2;if(d<bd){bd=d;b=this.S[i]+t*Math.sqrt(l)}}return b}}
const T=JP,R=8;
// tikungan kiri dari jalan sekolah ke Jalan Panjang (utara), dan sebaliknya dari Jalan Panjang ke jalan sekolah (barat)
const kiriU=busur(T.nl-R,SKL.east-R,R,0,PI/2,12),kiriB=busur(T.nl-6.4,SKL.west+6.4,6.4,PI/2,PI,12);
const putU=busur(T.cx,T.ut,T.ur,PI*1.5,PI/2,24),putS=busur(T.cx,T.ub,T.ur,PI/2,-PI/2,24),putB=[[-27,SKL.west],[-29.6,79.9],[-31.4,81.6],...busur(-33.6,79.05,3.75,PI*.05,-PI*1.0,18).map(p=>p),[-31,75.25],[-27,SKL.east]];
export const JALUR={
  timur:new Jalur('timur',[[SKL.x0,SKL.east],...kiriU,[T.nl,T.z0]],{lanjut:['selatan']}),
  utara:new Jalur('utara',[[T.nl,T.z1],[T.nl,T.z0]],{lanjut:['selatan']}),
  utaraD:new Jalur('utaraD',[[T.nd,T.z1],[T.nd,T.z0]],{lanjut:['selatanD']}),
  selatan:new Jalur('selatan',[[T.sl,T.z0],[T.sl,T.z1]],{lanjut:['barat','utara']}),
  selatanD:new Jalur('selatanD',[[T.sd,T.z0],[T.sd,T.z1]],{lanjut:['utaraD']}),
  barat:new Jalur('barat',[[T.nl,T.z1],...kiriB,[SKL.x0,SKL.west]],{lanjut:['timur']}),
  tjU:new Jalur('tjU',[[T.bw,T.z1],[T.bw,T.z0]],{lanjut:['tjS']}),
  tjS:new Jalur('tjS',[[T.be,T.z0],[T.be,T.z1]],{lanjut:['tjU']}),
  // trayek angkot: putaran tertutup pangkalan barat -> sekolah -> Jalan Panjang utara -> putar di kolong tol -> selatan -> putar balik -> kembali
  angkot:new Jalur('angkot',[[-27,SKL.east],...kiriU,...putU,...putS,...kiriB,...putB],{tutup:1})};
// kendaraan di jalur a harus menunggu di jarak s kalau ada yang berada di jendela [jalur, dari, sampai] (jarak sepanjang jalur itu)
const J=JALUR,cr=(j,x,z,a,b)=>J[j].cari(x,z,a,b);
{const g=J.timur.cari(T.nl-R,SKL.east),zU=cr('utara',T.nl,SKL.east-R),zUa=zU-26,zUb=zU+5;const w=[['utara',zUa,zUb],['angkot2',0,0]];J.timur.lampu.push({s:g-1.2,w:[['utara',zUa,zUb],['barat',zUa,J.barat.cari(T.nl,SKL.west+7)]]});
 const ga=J.angkot.cari(T.nl-R,SKL.east,0,260);J.angkot.lampu.push({s:ga-1.2,w:J.timur.lampu[0].w});
 // putar balik utara dan selatan: dahulukan busway dan arus lawan
 const pu=J.angkot.cari(T.nl,T.ut),ps=J.angkot.cari(T.sl,T.ub);const zs=(j,z)=>j.endsWith('S')||j.startsWith('sel')?z-T.z0:T.z1-z;
 J.angkot.lampu.push({s:pu-.6,w:[['tjU',zs('tjU',-8),zs('tjU',-36)],['tjS',zs('tjS',-60),zs('tjS',-28)],['selatanD',zs('selatanD',-52),zs('selatanD',-22)],['selatan',zs('selatan',-52),zs('selatan',-18)],['utaraD',zs('utaraD',-4),zs('utaraD',-36)]]});
 J.angkot.lampu.push({s:ps-.6,w:[['tjS',zs('tjS',116),zs('tjS',149)],['tjU',zs('tjU',172),zs('tjU',142)],['utaraD',zs('utaraD',166),zs('utaraD',136)],['utara',zs('utara',166),zs('utara',132)],['barat',zs('utara',166),zs('utara',132)],['selatanD',zs('selatanD',118),zs('selatanD',149)]]})}
export const zS=z=>z-T.z0,zU=z=>T.z1-z;
// ---------- halte busway di median ----------
export const HALTE=[{id:'kedoya',n:'Kedoya',z:-3,akses:1},{id:'kebonjeruk',n:'Kebon Jeruk',z:64,akses:2},{id:'kelapadua',n:'Kelapa Dua',z:124,akses:-1}];
export const PLT={h:1.0,p:13,x0:T.md0,x1:T.md1}; // tinggi peron, setengah panjang
// ---------- titik henti di tepi jalan (angkot dan bus kota) ----------
// sisi: titik tunggu di trotoar; s dihitung per jalur
export const HENTI=[
  {id:'h_sekolah',n:'SMA Cakrawala Nusa',x:57.4,z:72.2,j:{timur:1,angkot:1}},
  {id:'h_ruko',n:'Ruko Cakrawala',x:127,z:72.2,j:{timur:1,angkot:1}},
  {id:'h_kemanggisan',n:'Pasar Bunga',x:164,z:40,j:{timur:1,angkot:1,utara:1}},
  {id:'h_masjid',n:'Masjid Jami Al-Falah',x:192.2,z:30,j:{selatan:1,angkot:1}},
  {id:'h_kelurahan',n:'Kelurahan',x:192.2,z:104,j:{selatan:1,angkot:1}},
  {id:'h_srengseng',n:'Simpang Srengseng',x:164,z:120,j:{barat:1,utara:1,angkot:1}},
  {id:'h_gang',n:'Gang Mawar',x:30,z:82.6,j:{barat:1,angkot:1}},
  {id:'h_pangkalan',n:'Pangkalan Cakrawala',x:-20,z:82.6,j:{barat:1,angkot:1}}];
for(const h of HENTI){h.s={};for(const j in h.j){const P=J[j];let a=0,b=1e9;if(j==='angkot'){const u=J.angkot;if(h.z<74&&h.x<160)b=200;else if(h.x>160&&h.x<170&&h.z<74){a=190;b=330}else if(h.x>190){a=300;b=520}else a=500}h.s[j]=P.cari(h.x,h.z,a,b)}}
// ---------- armada ----------
// koordinat lokal: +z depan, +x sisi kiri (trotoar), -x sisi kanan (median). kursi: [x, y, z, arah]; berdiri: [x, z]; kotak: penghalang interior [x0,z0,x1,z1]
const seri=(a,b,n)=>Array.from({length:n},(_,i)=>a+(b-a)*i/(n-1));
export const ARMADA={
  angkot:{nama:'Angkot M 24',mesh:'d:angkotB',pintu:[{x:.80,z:.12,w:.95,sisi:1,geser:-.98}],L:4.0,W:1.60,H:1.86,lantai:.46,sp:6.6,ongkos:5000,jongkok:1,as:2.1,
    kursi:[...seri(-1.42,.42,5).map(z=>[-.56,.30,z,PI/2]),...seri(-1.42,-.62,3).map(z=>[.56,.30,z,-PI/2])],supir:[-.36,-.02,1.02],masuk:[1.55,.12]},
  bus:{nama:'Bus Kota 213',mesh:'d:busB',pintu:[{x:1.12,z:2.75,w:.92,sisi:1},{x:1.12,z:-2.35,w:.92,sisi:1}],L:8.4,W:2.24,H:2.95,lantai:.72,sp:7.4,ongkos:4000,as:4.4,
    kursi:[...[1.35,.55,-.25,-1.05].flatMap(z=>[[.78,.27+.0,z,0],[.36,.27,z,0]]),...[1.75,.95,.15,-.65,-1.45,-2.25].flatMap(z=>[[-.78,.27,z,0],[-.36,.27,z,0]]),...[-.78,-.36,.06,.48].map(x=>[x,.27,-3.55,0])],
    berdiri:[[.70,1.93],[.64,-1.60]],tiang:[[.10,2.2],[.10,-1.75],[-.12,-3.1],[.95,2.2],[.95,-1.80]],supir:[-.62,.27,3.06],kotak:[[-1.07,2.55,-.14,4.1],[-1.07,-2.55,-.17,2.05],[.17,-1.45,1.07,1.65],[-1.07,-4.1,.72,-3.22]],masuk:[1.9,0],bas:[-1.02,-4.05,1.02,3.95]},
  busway:{nama:'Transjakarta 8',mesh:'d:buswayB',pintu:[{x:-1.27,z:2.6,w:1.5,sisi:-1},{x:-1.27,z:-2.6,w:1.5,sisi:-1}],L:12,W:2.5,H:3.25,lantai:1.0,sp:9.2,ongkos:3500,as:6.0,
    kursi:[...seri(-4.7,4.1,12).map(z=>[.88,.55,z,-PI/2]),...seri(-.95,.95,3).map(z=>[-.88,.55,z,PI/2]),...[-.75,-.25,.25,.75].map(x=>[x,.55,-5.35,0])],
    berdiri:[[-.93,1.62],[-.93,-1.62],[-.92,3.60],[-.92,-3.60],[.31,.2]],tiang:[[-.60,1.78],[-.60,3.42],[-.60,-1.78],[-.60,-3.42]],supir:[-.62,.75,4.86],kotak:[[-1.2,4.35,.55,5.9],[.62,-4.98,1.2,4.38],[-1.2,-1.22,-.62,1.22],[-1.2,-5.9,1.2,-5.02]],masuk:[-1.95,0],bas:[-1.17,-5.85,1.17,5.8]}};
