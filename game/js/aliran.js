// aliran.js — interior dimuat hanya saat dibutuhkan: isi toko terdekat dibangun di pekerja (isiw.js), dinaikkan ke GPU dicicil per frame,
// dan dibuang lagi saat pemain menjauh. Cangkang ruangan dan bentuk kasarnya selalu ada di mesh dunia, jadi pintu toko tidak pernah menganga kosong.
import {bangunIsi} from './isi.js';import './barang.js';
const DEKAT=25,JAUH=36,MAKS=6;
const bersih=t=>({id:t.id,nama:t.nama,tpl:t.tpl,hw:t.hw,D:t.D,H:t.H,T:t.T,g:t.g,gn:t.gn,seed:t.seed,v:t.v,gaya:t.gaya,sign:t.sign,cangkang:t.cangkang,kiri:t.kiri,lampu:t.lampu});
export class Aliran{
  constructor(G){this.G=G;this.T=G.K.toko;this.kerja=null;this.t=0;this.pakai=new Map();const K=G.K,m=K.B.atlas.map;this.peta={};for(const k in m)this.peta[k]={uv:m[k].uv};
    for(const t of this.T)if(t.cangkang)t.lampu=K.lamps.filter(l=>l[3]===t.g&&l[0]>t.bb[0]-.2&&l[0]<t.bb[3]+.2&&l[2]>t.bb[2]-.2&&l[2]<t.bb[5]+.2);
    try{this.w=new Worker(new URL('./isiw.js',import.meta.url),{type:'module'});this.w.onmessage=e=>this.terima(e.data);this.w.onerror=()=>this.tanpa();this.w.postMessage({peta:this.peta})}catch(e){this.w=null}}
  // peramban tanpa pekerja modul: bangun langsung di benang utama, satu toko per kesempatan
  tanpa(){this.w=null;const k=this.kerja;this.kerja=null;if(k)this.minta(k)}
  minta(id){const t=this.T.find(t=>t.id===id);this.kerja=id;this.t0=performance.now();if(this.w)this.w.postMessage({id,t:bersih(t)});else setTimeout(()=>{try{this.terima({id,d:bangunIsi(bersih(t),this.peta)})}catch(e){this.terima({id,err:String(e)})}},0)}
  terima(m){this.kerja=null;if(m.err){console.warn('isi toko',m.id,m.err);this.gagal=(this.gagal||new Set()).add(m.id);return}this.lama=performance.now()-this.t0;if(!this.pakai.has(m.id))return;this.G.gfx.isiBaru(m.id,m.d);this.pakai.get(m.id).ada=1}
  jarak(t,x,z){const b=t.bb;return Math.hypot(Math.max(b[0]-x,0,x-b[3]),Math.max(b[2]-z,0,z-b[5]))}
  // semua isi toko di sekitar titik ini sudah siap digambar?
  siap(x,z,r=12){return this.T.every(t=>this.jarak(t,x,z)>r||this.G.gfx.isi?.get(t.id)?.siap||this.gagal?.has(t.id))}
  update(dt){const G=this.G,g=G.gfx;g.isiCicil();this.t-=dt;if(this.t>0&&!G.camSnap)return;this.t=.22;const e=G.shot?G.cam.eye:null,x=e?e[0]:G.P.x,z=e?e[2]:G.P.z,L=[];
    for(const t of this.T){const d=t.jrk=this.jarak(t,x,z);if(d<DEKAT)L.push(t);else if(d>JAUH&&this.pakai.has(t.id)){this.pakai.delete(t.id);g.isiLepas(t.id)}}
    L.sort((a,b)=>a.jrk-b.jrk);L.length=Math.min(L.length,MAKS);for(const t of L)if(!this.pakai.has(t.id)&&!this.gagal?.has(t.id))this.pakai.set(t.id,{ada:0});
    if(this.pakai.size>MAKS+2){const J=[...this.pakai.keys()].map(id=>this.T.find(t=>t.id===id)).sort((a,b)=>b.jrk-a.jrk);while(this.pakai.size>MAKS+2){const t=J.shift();this.pakai.delete(t.id);g.isiLepas(t.id)}}
    if(!this.kerja){const t=L.find(t=>this.pakai.has(t.id)&&!this.pakai.get(t.id).ada);if(t)this.minta(t.id)}}
}
