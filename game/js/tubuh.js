// tubuh.js — tubuh sendiri di kamera orang pertama. Badan yang digambar adalah aktor pemain yang sama dengan kamera orang ketiga (tanpa kepala),
// jadi tidak ada model kedua. Kamera menempel di leher aktor, lengan sedikit terangkat saat bergerak supaya ayunan tangan masuk pandangan.
import {clamp,lerp,damp,angDiff,smooth,PI} from './core.js';
const sin=Math.sin,cos=Math.cos;
export class Tubuh{
  constructor(G){this.G=G;this.k=0;this.o=[0,1.508,0];this.pasang(G.P)}
  pasang(P){P.lapis=(q,dt)=>this.lapis(q,dt);this.P=P}
  // ditumpangkan pada pose sasaran sebelum dihaluskan: ayunan lengan versi orang pertama, lalu makan/minum
  lapis(q,dt){const G=this.G,P=this.P;P.diri.fp=G.fp||!!G.santap;const fp=G.fp&&!P.act&&!G.ride&&!P.seat&&!G.angkut?.di,mv=fp&&P.gr&&!G.carry?smooth(clamp((P.sp-.35)/1.2)):0;this.k=damp(this.k,mv,7,dt);const k=this.k;if(k>.01){const r=smooth(clamp((P.sp-2.6)/2));for(const[ar,fo,s]of[[3,4,1],[5,6,-1]]){const a=q[ar*3];q[ar*3]=lerp(a,a*lerp(.62,.80,r)-lerp(.40,.34,r),k);q[ar*3+2]=lerp(q[ar*3+2],s*lerp(.02,.05,r),k);const f=q[fo*3];q[fo*3]=lerp(f,lerp(-1.38+a*.30,-1.62+a*.22,r),k);q[fo*3+2]=lerp(q[fo*3+2],-s*lerp(.30,.36,r),k);const w=s>0?51:52;q[w]=lerp(q[w],0,k);const h=(s>0?13:14)*3;q[h]=lerp(q[h],.30,k);q[h+1]=lerp(q[h+1],s*.35,k);q[h+2]=lerp(q[h+2],s*.16,k)}
      if(P.mundur)q[1*3]-=.04*k}
    // memegang gantungan bus: lengan dibuka ke samping supaya tidak menutupi pandangan
    if(G.fp&&P.anim==='gantung'){q[15]=-1.75;q[16]=0;q[17]=-1.12;q[52]=0;q[18]=-.35;q[20]=.10;q[42]=q[43]=q[44]=0}
    if(G.santap)G.santap.lapis(q,dt)}
  // arah badan: mengikuti kamera; saat menyamping hanya berputar sebagian, saat mundur kaki melangkah mundur
  hadap(yawGerak,cam){const r=angDiff(cam,yawGerak),P=this.P;const m=Math.abs(r)>(P.mundur?1.45:1.75);P.mundur=m;const s=m?angDiff(0,r+PI):r;return cam+clamp(s,-.80,.80)}
  // titik mata dari tulang leher aktor, dihaluskan; pandangan ke bawah menggeser mata ke depan dada supaya kerah tidak memotong gambar
  mata(cy,cp,dt,snap){const P=this.P,b=P.b.v[15],s=P.sc,X=b[4]*1.508+b[8]*-.008+b[12]-P.x,Y=b[5]*1.508+b[9]*-.008+b[13]-P.y,Z=b[6]*1.508+b[10]*-.008+b[14]-P.z,o=this.o;
    if(snap||Math.abs(o[1]-Y)>1.4){o[0]=X;o[1]=Y;o[2]=Z}else{const t=1-Math.exp(-24*dt);o[0]+=(X-o[0])*t;o[1]+=(Y-o[1])*(1-Math.exp(-17*dt));o[2]+=(Z-o[2])*t}
    const q=clamp(cp,-.9,1.45),u=.092*s,f=(.100+.012*clamp(q)+.02*clamp(-q))*s,y=u*cos(q*.8)-f*sin(q)*.40,z=u*sin(q)*.55+f*(.45+.55*cos(q));return[P.x+o[0]+sin(cy)*z,P.y+o[1]+y,P.z+o[2]+cos(cy)*z]}
}
