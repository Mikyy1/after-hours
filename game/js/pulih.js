// pulih.js — jaring pengaman terakhir: mencatat posisi aman, mendeteksi pemain yang benar-benar terjepit atau terkurung, lalu mengembalikannya.
// Bukan pengganti perbaikan collision: tidak pernah aktif selama pemain masih bisa berjalan ke area lain.
import {BOUNDS} from './world.js';import {Au} from './audio.js';
const OK=12,DIR=8;
export class Pulih{
  constructor(G){this.G=G;this.aman=[];this.t=0;this.reset();this.b=null}
  reset(){this.a=null;this.dir=0;this.coba=0;this.luar=0;this.kurung=false}
  // sel navigasi di kaki pemain = bagian peta yang pasti tersambung ke gerbang sekolah
  tersambung(x,y,z){return this.G.nav.ada(x,y,z)}
  // telusuri lantai di sekitar pemain (boleh turun setinggi apa pun, naik sebatas langkah): apakah ada jalan ke area yang tersambung?
  adaJalan(){const G=this.G,P=G.P,ph=G.ph,S=.3,seen=new Set(),q=[[P.x,P.y,P.z]],p={x:0,y:0,z:0};seen.add('0,0');for(let h=0;h<q.length&&h<900;h++){const[x,y,z]=q[h];if(this.tersambung(x,y,z))return true;for(const[a,b]of[[1,0],[-1,0],[0,1],[0,-1]]){p.x=x;p.y=y;p.z=z;ph.geser(p,a*S/2,b*S/2,.25,1.6);ph.geser(p,a*S/2,b*S/2,.25,1.6);if(Math.hypot(p.x-x-a*S,p.z-z-b*S)>.12)continue;const k=Math.round((p.x-P.x)/S)+','+Math.round((p.z-P.z)/S);if(seen.has(k))continue;seen.add(k);q.push([p.x,ph.pijak(p.x,p.z,.17,y),p.z])}}return q.length>=900}
  tick(dt,mag){const G=this.G,P=G.P;if(!(P.x===P.x&&P.y===P.y&&P.z===P.z)||P.y<-1||P.x<BOUNDS[0]||P.x>BOUNDS[2]||P.z<BOUNDS[1]||P.z>BOUNDS[3]){this.kembali('Posisi dipulihkan.');return}
    if(G.busy||G.fight||P.seat||P.act||P.man){this.a=null;return}
    // tepi peta: beri tahu, jangan cuma menabrakkan
    if(mag>.3&&(P.x<-38.55||P.x>138.5)&&P.z>69.5&&P.z<85&&G.time-(this.tb||-99)>7){this.tb=G.time;G.ui.toast('Batas area. Jalan ke sana belum dibuka.')}
    // 1. terjepit: sudah mencoba banyak arah tapi tidak bergeser
    if(mag>.35){if(!this.a||Math.hypot(P.x-this.a[0],P.z-this.a[1])>.55||Math.abs(P.y-this.a[2])>.5){this.a=[P.x,P.z,P.y];this.dir=0;this.coba=0}this.coba+=dt;this.dir|=1<<((Math.round((P.dir??P.yaw)/(Math.PI*2/DIR))%DIR+DIR)%DIR);let n=0;for(let i=0;i<DIR;i++)n+=this.dir>>i&1;if(this.coba>3.5&&n>=5){this.a=null;if(!this.bisaGerak()){this.kembali('Tadi kamu terjepit. Posisi dipulihkan.');return}}}
    this.t+=dt;if(this.t<.5||!P.gr)return;this.t=0;
    if(this.tersambung(P.x,P.y,P.z)){this.luar=0;if(this.kurung)this.tombol(false);const L=this.aman[this.aman.length-1];if((!L||Math.hypot(L[0]-P.x,L[2]-P.z)>1.4)&&!G.ph.kena(P,.25,1.6)&&!(P.z>73.6&&P.z<81.4)){this.aman.push([P.x,P.y,P.z,P.yaw]);if(this.aman.length>OK)this.aman.shift()}return}
    // 2. terkurung di ruang tertutup: tawarkan jalan keluar, pemain yang memutuskan
    if(++this.luar>=8){this.luar=0;const j=this.adaJalan();if(!j!==this.kurung)this.tombol(!j)}}
  bisaGerak(){const G=this.G,P=G.P,p={};for(let d=0;d<16;d++){p.x=P.x;p.y=P.y;p.z=P.z;const a=d*Math.PI/8;for(let i=0;i<6;i++){G.ph.geser(p,Math.sin(a)*.1,Math.cos(a)*.1,.25,1.6);p.y=Math.max(p.y,G.ph.pijak(p.x,p.z,.17,p.y))}if(Math.hypot(p.x-P.x,p.z-P.z)>.4)return true}return false}
  tombol(on){this.kurung=on;let b=this.b;if(!b){b=this.b=document.createElement('button');b.id='lepas';b.textContent='Tidak ada jalan keluar? Kembali ke tempat aman';b.onclick=()=>this.kembali();document.querySelector('#hud').append(b)}b.hidden=!on}
  // kembali ke posisi aman terakhir yang bukan titik ini; kalau belum ada, ke sel navigasi terdekat
  async kembali(t='Kembali ke tempat aman terakhir.'){const G=this.G,P=G.P;if(this.sibuk)return;this.sibuk=1;let s=null;for(let i=this.aman.length-1;i>=0&&!s;i--){const a=this.aman[i];if(!(Math.hypot(a[0]-P.x,a[2]-P.z)<1&&Math.abs(a[1]-P.y)<.6)&&!G.ph.kena({x:a[0],y:a[1],z:a[2]},.25,1.6))s=a}
    if(!s){const n=G.nav;let b=1e9;for(let k=0;k<n.y.length;k++){if(n.y[k]<0||n.cost[k]>5)continue;const c=n.xyz(k),d=Math.hypot(c[0]-P.x,(c[1]-P.y)*2,c[2]-P.z);if(d<b){b=d;s=[c[0],c[1],c[2],P.yaw]}}}
    if(!s||s[0]!==s[0]){const a=G.K.spots.bangun||{x:37.4,y:.2,z:113.8,yaw:0};s=[a.x,a.y,a.z,a.yaw]}
    G.lock++;await G.ui.fade(1);if(P.seat)G.stand();G.warp(...s);P.gr=true;P.sp=0;G.lock--;this.tombol(false);this.reset();await G.ui.fade(0);Au.p('ok');G.ui.toast(t,'good');this.sibuk=0}
}
