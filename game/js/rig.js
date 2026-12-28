// rig.js — kerangka karakter: 15 tulang pose + tulang turunan (leher, tulang punggung, selangka, jari kaki, mata, dan setengah-sendi agar lekukan siku/lutut tidak penyok)
import {M4} from './core.js';
export const B={hips:0,chest:1,head:2,armL:3,foreL:4,armR:5,foreR:6,thL:7,shL:8,thR:9,shR:10,ftL:11,ftR:12,hdL:13,hdR:14,neck:15,spine:16,clL:17,clR:18,toL:19,toR:20,eyL:21,eyR:22,elL:23,elR:24,knL:25,knR:26,hpL:27,hpR:28,soL:29,soR:30,x:31};
export const NB=32;
export const EYE=[.0315,1.598,.0615],ER=.0145;
export const PIV=[];const P=(i,x,y,z)=>PIV[i]=[x,y,z];
P(0,0,.95,0);P(16,0,1.03,-.012);P(1,0,1.17,-.012);P(15,0,1.425,-.02);P(2,0,1.508,-.008);
for(const[s,cl,so,ar,el,fo,hd,hp,th,kn,sh,ft,to,ey]of[[1,17,29,3,23,4,13,27,7,25,8,11,19,21],[-1,18,30,5,24,6,14,28,9,26,10,12,20,22]]){P(cl,s*.03,1.402,-.004);P(so,s*.172,1.378,-.01);P(ar,s*.172,1.378,-.01);P(el,s*.2,1.112,-.008);P(fo,s*.2,1.112,-.008);P(hd,s*.212,.862,.0);P(hp,s*.088,.915,-.004);P(th,s*.088,.915,-.004);P(kn,s*.092,.498,.004);P(sh,s*.092,.498,.004);P(ft,s*.092,.082,-.012);P(to,s*.092,.028,.088);P(ey,s*EYE[0],EYE[1],EYE[2])}
// Semua matriks ditulis langsung ke satu Float32Array; sudut dititipkan di RR supaya tidak ada angka yang dialokasikan tiap sendi (dulu ~85 KB sampah memori per frame)
const RR=new Float64Array(3),PV=new Float64Array(96);
// tulang i = tulang p x putaran RR (urutan Y-X-Z) di sekitar titik sendinya
function J(a,i,p){const x=RR[0],y=RR[1],z=RR[2],o=i<<4,q=p<<4;if(x===0&&y===0&&z===0){for(let k=0;k<16;k++)a[o+k]=a[q+k];return}
  const cy=Math.cos(y),sy=Math.sin(y),cx=Math.cos(x),sx=Math.sin(x),cz=Math.cos(z),sz=Math.sin(z),r0=cy*cz+sy*sx*sz,r1=cx*sz,r2=cy*sx*sz-sy*cz,r4=sy*sx*cz-cy*sz,r5=cx*cz,r6=sy*sz+cy*sx*cz,r8=sy*cx,r9=-sx,r10=cy*cx,u=PV[i*3],v=PV[i*3+1],w=PV[i*3+2],tx=u-r0*u-r4*v-r8*w,ty=v-r1*u-r5*v-r9*w,tz=w-r2*u-r6*v-r10*w;
  for(let k=0;k<3;k++){const A=a[q+k],B=a[q+4+k],C=a[q+8+k],D=a[q+12+k];a[o+k]=A*r0+B*r1+C*r2;a[o+4+k]=A*r4+B*r5+C*r6;a[o+8+k]=A*r8+B*r9+C*r10;a[o+12+k]=A*tx+B*ty+C*tz+D}a[o+3]=a[o+7]=a[o+11]=0;a[o+15]=1}
export function makeBones(){const a=new Float32Array(NB*16),v=[];for(let i=0;i<NB;i++){v.push(a.subarray(i*16,i*16+16));a[i*16]=a[i*16+5]=a[i*16+10]=a[i*16+15]=1}return{a,v}}
export const HD=.018; // kepala diturunkan sepanjang leher supaya jarak dagu ke bahu wajar
for(let i=0;i<32;i++)if(PIV[i])PV.set(PIV[i],i*3);
const Q=new Float32Array(16),T=new Float32Array(16),R0=new Float32Array(16),cl=(x,a,b)=>x<a?a:x>b?b:x;
const E3=(p,i,k)=>{RR[0]=p[i*3]*k;RR[1]=p[i*3+1]*k;RR[2]=p[i*3+2]*k};
// p: 15 tulang x euler(x,y,z) + akar(x,y,z,rx,ry,rz) + puntiran lengan atas kiri dan kanan (51, 52). ex: {ly,lp: arah lirik kepala, ey,ep: mata, br: napas}. Akar disimpan di petak 31 yang tidak dipakai mesh
export function solveRig(b,p,x,y,z,yaw,s,ex,wd=1){const a=b.a;M4.trs(x,y,z,yaw,0,0,s,Q);if(wd!==1){Q[0]*=wd;Q[1]*=wd;Q[2]*=wd}M4.trs(p[45],p[46],p[47],p[49],p[48],p[50],1,T);M4.mul(Q,T,R0);a.set(R0,496);
  E3(p,0,1);J(a,0,31);RR[0]=p[3]*.45;RR[1]=p[4]*.4;RR[2]=p[5]*.45;J(a,16,0);RR[0]=p[3]*.55-ex.br*.014;RR[1]=p[4]*.6;RR[2]=p[5]*.55;J(a,1,16);
  const hx=p[6]+ex.lp,hy=p[7]+ex.ly,hz=p[8];RR[0]=hx*.38;RR[1]=hy*.4;RR[2]=hz*.45;J(a,15,1);RR[0]=hx*.62;RR[1]=hy*.6;RR[2]=hz*.55;J(a,2,15);a[44]-=a[36]*HD;a[45]-=a[37]*HD;a[46]-=a[38]*HD;if(wd!==1){a[32]/=wd;a[33]/=wd;a[34]/=wd}RR[0]=ex.ep;RR[1]=ex.ey;RR[2]=0;J(a,21,2);J(a,22,2);
  sisi(a,p,ex,1,17,29,3,23,4,13,27,7,25,8,11,19,ex.tl);sisi(a,p,ex,-1,18,30,5,24,6,14,28,9,26,10,12,20,ex.tr)}
// putaran tambahan di sumbu panjang tulang (y ikat) di sekitar titik sendinya
function PY(a,i,t){const o=i<<4,c=Math.cos(t),s=Math.sin(t),u=PV[i*3],w=PV[i*3+2],tx=u-c*u-s*w,tz=w+s*u-c*w;for(let k=0;k<3;k++){const X=a[o+k],Z=a[o+8+k];a[o+12+k]+=X*tx+Z*tz;a[o+k]=X*c-Z*s;a[o+8+k]=X*s+Z*c}}
// siku yang menekuk tetap tebal: tulang setengah-sendi dilebarkan ke depan-belakang
function TB(a,i,q){const o=i<<4,w=PV[i*3+2],d=(1-q)*w;for(let k=0;k<3;k++){a[o+12+k]+=a[o+8+k]*d;a[o+8+k]*=q}}
function sisi(a,p,ex,s1,c,so,ar,el,fo,hd,hp,th,kn,sh,ft,to,tt){const ax=p[ar*3],ay=p[ar*3+1],az=p[ar*3+2],lift=cl(-ax-.7,0,2)*.16+cl(s1*az-.45,0,2)*.28;RR[0]=0;RR[1]=-s1*cl(-ax,-.4,1.6)*.10;RR[2]=s1*(lift+ex.br*.012);J(a,c,1);RR[0]=ax*.5;RR[1]=ay*.5;RR[2]=az*.5-s1*lift*.4;J(a,so,c);RR[0]=ax;RR[1]=ay;RR[2]=az-s1*lift*.8;J(a,ar,c);const tw=p[s1>0?51:52];if(tw){PY(a,so,tw*.35);PY(a,ar,tw)}
  E3(p,fo,.5);J(a,el,ar);const fx=-p[fo*3];if(fx>.3)TB(a,el,1+.20*Math.min(fx-.3,2));E3(p,fo,1);J(a,fo,ar);E3(p,hd,1);J(a,hd,fo);E3(p,th,.5);J(a,hp,0);E3(p,th,1);J(a,th,0);E3(p,sh,.5);J(a,kn,th);E3(p,sh,1);J(a,sh,th);E3(p,ft,1);J(a,ft,sh);RR[0]=tt;RR[1]=RR[2]=0;J(a,to,ft)}
