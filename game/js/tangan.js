// tangan.js — tangan dengan 15 ruas jari yang bergerak sendiri-sendiri: mesh, matriks tiap ruas, kumpulan pose jari, dan genggaman yang dicari dari bentuk benda.
// Bingkai tangan (tangan kiri, sisi +x): titik nol di pergelangan, jari ke -y, punggung tangan ke +x, jempol ke +z. Tangan kanan adalah cerminannya.
import {clamp,lerp,PI} from './core.js';import {LODS,KUKU,SENDI,SUMBU,IKAT,RENGGANG,RAD,LENGAN,NA} from './tangan.data.js';
const D=PI/180,TAU=PI*2,HX=.212,HY=.862;export const BJ=32,PT=62; // ruas jari mulai tulang 32 (kiri) dan 47 (kanan); 62/63 = puntiran lengan bawah
const st=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t)};
// ---------- mesh ----------
const by=s=>{const b=atob(s),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return u.buffer},DC=[];
const lod=q=>DC[q]||(DC[q]=(L=>({n:L.n,m:new Int16Array(by(L.m)),f:new Int16Array(by(L.f)),s:new Int8Array(by(L.s)),w:new Uint8Array(by(L.w)),a:new Uint8Array(by(L.a)),i:new Uint16Array(by(L.i))}))(LODS[q]));
// tulang jari b (0 = telapak, 1..15 = ruas) -> nomor tulang di shader; detail jauh ikut telapak saja
const nb=(b,s,q)=>b===0||q>1?(s>0?13:14):BJ+(s>0?0:15)+b-1;
export function buatTangan(m,s,f,q){const L=lod(q),P=f?L.f:L.m,v0=m.p.length/3;for(let i=0;i<L.n;i++){const x=P[i*3]*1e-5,y=P[i*3+1]*1e-5,z=P[i*3+2]*1e-5,k=m.v([s*(HX+x),HY+y,z],0,(L.a[i*2]/255)**1,(z-x*.8)*10,y*10,[nb(L.w[i*3],s,q),nb(L.w[i*3+1],s,q),q>1?0:L.w[i*3+2]/255],L.a[i*2+1]/127,26);m.n[k*4]=s*L.s[i*3]/127;m.n[k*4+1]=L.s[i*3+1]/127;m.n[k*4+2]=L.s[i*3+2]/127}
  for(let t=0;t<L.i.length;t+=3)s>0?m.i.push(v0+L.i[t],v0+L.i[t+1],v0+L.i[t+2]):m.i.push(v0+L.i[t],v0+L.i[t+2],v0+L.i[t+1]);
  // kuku: lembar tipis di punggung ruas ujung (fold negatif = warna kuku di shader)
  if(q<1)for(const k of KUKU){const G=f?k.f:k.m;m.grid(4,4,(i,j)=>{const p=G[j*4+i];return{p:[s*(HX+p[0]),HY+p[1],p[2]],u:i*.02,v:j*.02,b:[nb(k.b,s,q)],ao:.98,f:j===3?-.62:-1}},{s:0,l:26,flip:s>0?1:0})}}
// lengan telanjang dari ketinggian y0 (atas) sampai pergelangan; profil diambil dari model dasar
export function buatLengan(m,s,f,q,y0,X,W,th=1){const R=LENGAN.filter((r,i)=>r[0]<=y0+1e-6&&(q<2||i%3===0||i===LENGAN.length-1)&&(q!==1||i%2===1||i===0)),n=q===0?NA:q===1?10:q===2?6:5,k=f?.86:1;const rr=(r,a)=>{const x=((a/TAU)%1+1)%1*NA,i=Math.floor(x),t=x-i;return lerp(r[3+i%NA],r[3+(i+1)%NA],t)};
  m.grid(n+1,R.length,(i,j)=>{const r=R[R.length-1-j],a=i/n*TAU+PI,y=r[0],at=st(1.17,1.22,y),rad=rr(r,a)*k*lerp(1,th,st(.88,.96,y))*(1-.13*at),S=Math.sin(a),C=Math.cos(a),wr=st(.93,.875,y);const cx=lerp(X(y),s*HX,wr)+s*r[1]*k*(1-at),cz=lerp(-.008,0,wr)+r[2]*k*(1-at);const inn=clamp(-S);return{p:[cx+s*S*rad,y,cz+C*rad],u:i/n*rad*TAU*10,v:y*10,ao:y>1.2?lerp(1,.5,st(1.2,1.26,y)):1-.16*inn*st(1.0,1.2,y),b:W(y),f:y>1.09&&y<1.15?.25*clamp(-C):0}},{s:0,l:26,flip:s>0?0:1})}
// tali jam: mengikuti permukaan kulit pergelangan dengan jarak off
export function buatTali(m,s,f,X,W,y0,y1,q,o){const k=f?.86:1,n=q?12:20,L=LENGAN,at=y=>{let i=0;while(i<L.length-2&&L[i+1][0]>y)i++;const t=clamp((L[i][0]-y)/(L[i][0]-L[i+1][0]));return L[i].map((v,j)=>lerp(v,L[i+1][j],t))},Y=[[y0,.0002],[y0+.0006,.0020],[y1-.0006,.0020],[y1,.0002]].map(([y,d])=>[at(y),d]);
  m.grid(n+1,4,(i,j)=>{const[r,d]=Y[j],a=i/n*TAU+PI,x=((a/TAU)%1)*NA,u=Math.floor(x),v=x-u,S=Math.sin(a),C=Math.cos(a),y=r[0],rad=lerp(r[3+u%NA],r[3+(u+1)%NA],v)*k+d,wr=st(.93,.875,y);return{p:[lerp(X(y),s*HX,wr)+s*r[1]*k+s*S*rad,y,lerp(-.008,0,wr)+r[2]*k+C*rad],u:i*.1,v:j*.05,b:W(y)}},{...o,flip:s>0?0:1})}
// ---------- kerangka jari ----------
// sikap satu tangan = 21 sudut (radian): jempol [seberang, tekuk CMC, jauh, MCP, IP], lalu telunjuk..kelingking [MCP, PIP, DIP, renggang]
export const NS=21;
const nz=v=>{const l=1/Math.hypot(...v);return v.map(x=>x*l)};
const siap=k=>{const P=SENDI[k],A=[],t=nz([P[0][2][0]-P[0][1][0],P[0][2][1]-P[0][1][1],P[0][2][2]-P[0][1][2]]);A[0]=nz([1-t[0]*t[0],-t[0]*t[1],-t[0]*t[2]]);return{P:P.flat(2),j:A[0]}};
const SD={m:siap('m'),f:siap('f')},AF=SUMBU.slice(1).flat(2);
const Q=new Float64Array(9);
// putar sumbu (x,y,z) sudut t -> Q (baris)
const R=(x,y,z,t,o=Q)=>{const c=Math.cos(t),s=Math.sin(t),k=1-c;o[0]=c+x*x*k;o[1]=x*y*k-z*s;o[2]=x*z*k+y*s;o[3]=y*x*k+z*s;o[4]=c+y*y*k;o[5]=y*z*k-x*s;o[6]=z*x*k-y*s;o[7]=z*y*k+x*s;o[8]=c+z*z*k;return o};
const mm=(a,b,o)=>{for(let i=0;i<3;i++)for(let j=0;j<3;j++)o[i*3+j]=a[i*3]*b[j]+a[i*3+1]*b[3+j]+a[i*3+2]*b[6+j];return o};
const T1=new Float64Array(9),T2=new Float64Array(9),T3=new Float64Array(9),T4=new Float64Array(9);
// matriks 3x4 (baris) = induk x geser(p) x R x geser(-p). p dalam koordinat ikat badan
const rantai=(F,io,ip,R3,px,py,pz)=>{const tx=px-R3[0]*px-R3[1]*py-R3[2]*pz,ty=py-R3[3]*px-R3[4]*py-R3[5]*pz,tz=pz-R3[6]*px-R3[7]*py-R3[8]*pz;for(let r=0;r<3;r++){const a=F[ip+r*4],b=F[ip+r*4+1],c=F[ip+r*4+2],d=F[ip+r*4+3];F[io+r*4]=a*R3[0]+b*R3[3]+c*R3[6];F[io+r*4+1]=a*R3[1]+b*R3[4]+c*R3[7];F[io+r*4+2]=a*R3[2]+b*R3[5]+c*R3[8];F[io+r*4+3]=a*tx+b*ty+c*tz+d}};
const TMP=new Float32Array(24);
// H: matriks tangan 4x4 (kolom). s: +1 kiri, -1 kanan. h: 21 sudut. F: keluaran 3x4 per ruas mulai o
let _F,_o,_s,_P;
const mirR=(x,y,z,t,out)=>_s>0?R(x,y,z,t,out):R(x,-y,-z,t,out);
const ruas=(b,ip,R3,pi)=>{const io=_o+(b-1)*12,P=_P;let ii=_o+(ip-1)*12;if(ip===0){for(let i=0;i<12;i++)_F[io+i]=TMP[i];ii=io}rantai(_F,io,ii,R3,_s*(HX+P[pi]),HY+P[pi+1],P[pi+2])};
export function solveJari(H,s,h,F,o,k='m'){const S=SD[k],q=TMP,j=S.j;for(let r=0;r<3;r++)for(let c=0;c<4;c++)q[r*4+c]=H[c*4+r];_F=F;_o=o;_s=s;_P=S.P;
  // jempol
  mm(mirR(0,-1,0,h[0],T1),mirR(0,0,-1,h[2],T2),T3);mm(T3,mirR(1,0,0,h[1],T1),T4);ruas(1,0,T4,0);ruas(2,1,mirR(j[0],j[1],j[2],h[3],T1),3);ruas(3,2,mirR(j[0],j[1],j[2],h[4],T1),6);
  for(let d=1;d<5;d++){const b=1+3*d,i=5+(d-1)*4,p=d*12,a=(d-1)*9,I=IKAT[d];mm(mirR(1,0,0,-(h[i+3]-RENGGANG[d]*D),T1),mirR(AF[a],AF[a+1],AF[a+2],h[i]-I[0]*D,T2),T3);ruas(b,0,T3,p);ruas(b+1,b,mirR(AF[a+3],AF[a+4],AF[a+5],h[i+1]-I[1]*D,T1),p+3);ruas(b+2,b+1,mirR(AF[a+6],AF[a+7],AF[a+8],h[i+2]-I[2]*D,T1),p+6)}}
// setengah puntiran pergelangan dititipkan ke lengan bawah supaya kulit tidak terpelintir di satu titik
export function solvePuntir(Fo,s,tw,F,o){const q=TMP;for(let r=0;r<3;r++)for(let c=0;c<4;c++)q[r*4+c]=Fo[c*4+r];F.set(q.subarray(0,12),o);rantai(F,o,o,R(0,1,0,tw*.5,T1),s*.207,.98,-.003)}
// ---------- pose jari ----------
const J=(j,...f)=>{const h=new Float32Array(NS);for(let i=0;i<5;i++)h[i]=j[i]*D;f.forEach((e,d)=>{for(let k=0;k<4;k++)h[5+d*4+k]=(e[k]??RENGGANG[d+1]*[.55,.7,.6,.5][d])*D});return h};
export const JARI={
  rileks:J([0,0,0,6,10],[16,27,13],[23,33,16],[27,37,18],[29,36,17]),
  lemas:J([4,2,0,10,16],[26,34,18],[32,41,21],[36,45,23],[38,43,21]),
  lurus:J([-14,-14,0,-6,-8],[2,4,3,2],[2,4,3,.5],[3,5,3,-1.5],[4,6,4,-5]),
  rapat:J([10,4,-10,8,8],[2,3,2,-1],[2,3,2,0],[2,3,2,1],[3,4,3,2]),
  buka:J([-20,-16,0,-4,2],[6,15,8,10],[10,19,10,2],[14,22,12,-7],[16,20,11,-19]),
  cawan:J([18,0,0,10,14],[26,20,10,3],[29,23,12,1],[32,25,13,-3],[34,24,12,-8]),
  kepal:J([44,14,6,34,46],[84,98,56,1],[87,101,58,0],[89,101,58,0],[88,96,56,0]),
  longgar:J([22,8,2,20,24],[46,60,32,3],[52,66,35,1],[56,69,36,-2],[56,66,34,-6]),
  tunjuk:J([42,16,6,34,42],[4,7,5,2],[78,92,50,0],[84,96,54,0],[84,92,52,0]),
  dua:J([46,20,8,36,40],[2,5,4,9],[3,6,4,-3],[84,96,54,0],[84,92,52,0]),
  tiga:J([50,24,8,38,40],[2,5,4,9],[3,6,4,0],[4,8,5,-9],[82,92,52,0]),
  jempol:J([-22,-26,-8,-14,-18],[80,96,56,1],[85,100,58,0],[88,100,58,0],[86,95,56,0]),
  ok:J([34,16,4,16,26],[48,46,22,2],[14,20,11,1],[9,16,9,-6],[8,14,8,-15]),
  cubit:J([36,18,4,12,14],[48,40,18,2],[52,46,22,1],[52,50,26,-2],[50,48,24,-6]),
  lentik:J([30,14,2,10,12],[42,40,18,2],[34,34,18,1],[22,26,14,-6],[10,16,9,-15]),
  garuk:J([10,4,0,14,18],[30,52,30,6],[34,56,32,1],[36,56,32,-5],[36,50,28,-12]),
  saku:J([-6,-4,0,4,6],[10,14,8,1],[12,16,9,0],[14,18,10,-1],[16,18,10,-3]),
  doa:J([-8,-10,0,-2,0],[4,6,4,1],[4,6,4,0],[5,6,4,-1],[6,7,4,-3]),
  kait:J([10,4,0,12,16],[30,72,38,2],[34,76,40,1],[38,78,40,-2],[40,74,38,-5]),
  silang:J([6,0,0,8,10],[22,24,12,3],[26,28,14,1],[30,30,15,-3],[33,30,15,-7])};
export const campur=(o,a,b,t)=>{for(let i=0;i<NS;i++)o[i]=a[i]+(b[i]-a[i])*t;return o};
// ---------- genggaman: jari ditekuk sampai menyentuh permukaan benda ----------
const ID=new Float32Array([1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]);ID[12]=0;
const FK=new Float32Array(15*12),AP=(F,o,x,y,z)=>[F[o]*x+F[o+1]*y+F[o+2]*z+F[o+3],F[o+4]*x+F[o+5]*y+F[o+6]*z+F[o+7],F[o+8]*x+F[o+9]*y+F[o+10]*z+F[o+11]];
// posisi sendi (bingkai tangan) untuk sikap h: [jari][0..3]
export function posisi(h,k='m'){solveJari(ID,1,h,FK,0,k);const P=SENDI[k];return P.map((c,d)=>c.map((p,i)=>{if(i===0)return p;const q=AP(FK,(3*d+Math.min(i,3)-1)*12,HX+p[0],HY+p[1],p[2]);return[q[0]-HX,q[1]-HY,q[2]]}))}
// jarak bertanda ke bentuk: {t:'sil'|'kotak'|'bola'|'elips', c, y (sumbu panjang), x, r, h | b:[..]}
const crs=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
export function bingkai(g){const y=nz(g.y||[0,0,1]);let x=g.x||(Math.abs(y[0])>.8?[0,0,1]:[1,0,0]);const d=dot(x,y);x=nz(x.map((v,i)=>v-y[i]*d));return[x,y,crs(x,y)]}
const jarak=(g,B,p)=>{const v=[p[0]-g.c[0],p[1]-g.c[1],p[2]-g.c[2]],a=dot(v,B[0]),b=dot(v,B[1]),c=dot(v,B[2]);if(g.t==='bola')return Math.hypot(a,b,c)-g.r;if(g.t==='kotak'){const q=[Math.abs(a)-g.b[0],Math.abs(b)-g.b[1],Math.abs(c)-g.b[2]];return Math.hypot(Math.max(q[0],0),Math.max(q[1],0),Math.max(q[2],0))+Math.min(Math.max(...q),0)}if(g.t==='elips'){const k=Math.hypot(a/g.b[0],b/g.b[1],c/g.b[2]);return(k-1)*Math.min(...g.b)}const q=Math.hypot(a,c)-g.r,e=Math.abs(b)-(g.h||1);return Math.min(Math.max(q,e),0)+Math.hypot(Math.max(q,0),Math.max(e,0))};
export function genggam(g){const B=bingkai(g),h=new Float32Array(g.awal?JARI[g.awal]:JARI.lurus),rd=RAD,pen=.0012;const seg=(P,d,k,n=5)=>{let m=9;for(let i=0;i<=n;i++){const t=i/n,p=[0,1,2].map(j=>lerp(P[d][k][j],P[d][k+1][j],t));m=Math.min(m,jarak(g,B,p)-lerp(rd[d][k],rd[d][k+1],t))}return m};
  const skip=g.bebas||[];for(let d=1;d<5;d++){const i=5+(d-1)*4;if(skip[d]){const f=skip[d];for(let k=0;k<4;k++)if(f[k]!=null)h[i+k]=f[k]*D;continue}const mx=g.maks||[88,102,60],lo=g.min||[4,g.pip||10,4];if(g.sp)h[i+3]=g.sp[d-1]*D;
    // tiap ruas ditarik ke permukaan, menembus dihukum berat, dan ruas ujung menekuk sebanding ruas tengah seperti urat jari manusia
    const E=()=>{const P=posisi(h);let e=0;for(let k=0;k<3;k++){const p=[0,1,2].map(j=>(P[d][k][j]+P[d][k+1][j])/2),r=(rd[d][k]+rd[d][k+1])/2,q=jarak(g,B,p)-r;e+=Math.min(Math.abs(q),.03)*[14,30,34][k];e+=Math.max(0,-seg(P,d,k,4)-pen)*(k?230:120)}const t=jarak(g,B,P[d][3])-rd[d][3];e+=Math.min(Math.abs(t),.03)*22;return e+((h[i+2]-h[i+1]*.62)**2)*.35+((h[i]-h[i+1]*.75)**2)*.05};
    let b=1e9,bh=null;for(const s0 of[[30,35,20],[55,60,35],[75,80,45],[20,60,36]]){for(let k=0;k<3;k++)h[i+k]=clamp(s0[k],lo[k],mx[k])*D;let e=E(),z=12*D;while(z>.8*D){let ok=false;for(let k=0;k<3;k++)for(const s of[z,-z]){const o=h[i+k];h[i+k]=clamp(o+s,lo[k]*D,mx[k]*D);const q=E();if(q<e-1e-7){e=q;ok=true;break}h[i+k]=o}if(!ok)z*=.5}if(e<b){b=e;bh=[h[i],h[i+1],h[i+2]]}}h[i]=bh[0];h[i+1]=bh[1];h[i+2]=bh[2]}
  // jempol: cari sikap yang bantalannya menempel di sisi seberang tanpa menembus
  if(g.jempol)for(let k=0;k<5;k++)h[k]=g.jempol[k]*D;else{const tg=g.tj,E=()=>{const P=posisi(h),b=P[0][3],a=P[0][2];let e=Math.abs(jarak(g,B,b)-rd[0][3]*.92)*60+Math.max(0,-seg(P,0,1)-.001)*140+Math.max(0,-seg(P,0,2)-.001)*140+Math.max(0,-seg(P,0,0)-.012)*60;if(tg)e+=Math.hypot(b[0]-tg[0],b[1]-tg[1],b[2]-tg[2])*(g.wj||9);for(let d=1;d<3;d++)for(const q of[P[0][3],P[0][2]])for(let k=1;k<4;k++){const l=Math.hypot(q[0]-P[d][k][0],q[1]-P[d][k][1],q[2]-P[d][k][2]);e+=Math.max(0,.0185-l)*60}
      return e+(h[0]*h[0]*.10+h[1]*h[1]*.16+h[2]*h[2]*.30+h[3]*h[3]*.08+h[4]*h[4]*.06)*.25};const lim=[[-40,48],[-38,42],[-28,64],[-15,58],[-20,70]];let b=1e9,bh=null;for(const s0 of[[0,0,0,10,10],[10,6,34,16,20],[30,10,20,20,20],[-14,-10,10,4,6],[-10,0,50,20,30]]){for(let k=0;k<5;k++)h[k]=s0[k]*D;let e=E(),z=14*D;while(z>.6*D){let ok=false;for(let k=0;k<5;k++)for(const s of[z,-z]){const o=h[k];h[k]=clamp(o+s,lim[k][0]*D,lim[k][1]*D);const q=E();if(q<e-1e-7){e=q;ok=true;break}h[k]=o}if(!ok)z*=.55}if(e<b){b=e;bh=h.slice(0,5)}}h.set(bh,0);h.galat=b}
  return h}
// menjepit benda kecil di antara ujung jempol dan telunjuk (dan jari tengah): tiap jari dicari sampai bantalannya menyentuh titik c dari sisi masing-masing
export function jepit(g){const h=new Float32Array(JARI[g.awal||'cubit']),c=g.c,r=g.r||.004,n=nz(g.n||[-.35,.35,-.87]);// n: arah dari jempol ke telunjuk
  const cari=(ix,lim,d,sd)=>{const tg=c.map((v,i)=>v+n[i]*sd*(r+RAD[d][3]*.86)),E=()=>{const P=posisi(h),t=P[d][3],e=Math.hypot(t[0]-tg[0],t[1]-tg[1],t[2]-tg[2]);let q=e*40;ix.forEach((k,i)=>{const m=(lim[i][0]+lim[i][1])/2*D,w=(lim[i][1]-lim[i][0])/2*D;q+=((h[k]-m)/w)**2*.03});return q};let e=E(),z=16*D;while(z>.4*D){let ok=false;ix.forEach((k,i)=>{for(const s of[z,-z]){const o=h[k];h[k]=clamp(o+s,lim[i][0]*D,lim[i][1]*D);const q=E();if(q<e-1e-7){e=q;ok=true;break}h[k]=o}});if(!ok)z*=.6}};
  cari([0,1,2,3,4],[[-10,60],[-20,40],[-22,24],[-5,50],[-8,60]],0,-1);cari([5,6,7,8],[[10,78],[14,78],[2,42],[-6,12]],1,1);if(g.tengah){cari([9,10,11,12],[[10,84],[14,84],[2,46],[-6,8]],2,1)}return h}
// ---------- cara memegang tiap benda (bingkai tangan kiri; tangan kanan dicerminkan) ----------
// g/j: bentuk untuk mencari sikap jari; c: titik asal benda; Y: sumbu +y benda; Z: sumbu +z benda
const sil=(r,x={})=>({g:{t:'sil',c:[-.0285-r,-.080,.002],y:[0,.10,1],r,h:.11,pip:18,tj:[-.0285-r*1.95,-.078+r*.30,.026],wj:14,...x.g},c:x.c||[-.0285-r,-.080,.002],Y:[0,.10,1],Z:x.Z||[-1,0,0]});
const LP={
  botol:sil(.0322),kaleng:sil(.031),gelas:sil(.0325),bottle:{...sil(.032),c:[-.0605,-.087,-.070]},cup:{...sil(.037),c:[-.0655,-.086,-.058]},
  kotak:{g:{t:'kotak',c:[-.0555,-.080,.002],y:[0,.10,1],x:[-1,0,0],b:[.0265,.062,.019],pip:16,tj:[-.092,-.066,.030],wj:14},c:[-.0555,-.080,.002],Y:[0,.10,1],Z:[0,-1,.1]},
  plastik:{g:{t:'sil',c:[-.0400,-.092,.004],y:[0,.10,1],r:.0115,h:.02,pip:40,tj:[-.074,-.082,.020],wj:14},c:[-.0400,-.0975,-.050],Y:[0,.10,1],Z:[-1,0,0]},
  hp:{g:{t:'kotak',bebas:[,[16,12,6,8]],c:[-.0435,-.1000,.010],y:[0,-.42,.907],x:[0,.907,.42],b:[.036,.074,.0050],pip:22,maks:[60,96,56]},jempol:[-2,2,6,10,24],c:[-.0435,-.1000,.010],Y:[0,-.42,.907],Z:[-1,0,0]},
  hpd:{g:{t:'kotak',bebas:[,[17,12,6,8]],c:[-.0445,-.1120,.028],y:[0,-.42,.907],x:[0,.907,.42],b:[.036,.074,.0050],pip:16,maks:[52,90,50]},jempol:[2,6,4,14,28],c:[-.0445,-.1120,.028],Y:[0,-.42,.907],Z:[-1,0,0]},
  telepon:{g:{t:'kotak',bebas:[,[17,13,7,8]],c:[-.0445,-.0950,.004],y:[0,-.55,.835],x:[0,.835,.55],b:[.036,.074,.0050],pip:20,maks:[56,92,52]},jempol:[-14,-10,4,6,14],c:[-.0445,-.0950,.004],Y:[0,-.55,.835],Z:[-1,0,0]},
  keripik:{g:{t:'elips',c:[-.0590,-.088,.000],y:[0,.05,1],x:[0,1,-.05],b:[.058,.090,.031],pip:12},c:[-.0590,-.088,.000],Y:[0,.05,1],Z:[-1,0,0]},
  cilok:{g:{t:'elips',c:[-.0600,-.084,.004],y:[0,.05,1],b:[.036,.075,.034],pip:18},c:[-.0600,-.084,.012],Y:[0,.05,1],Z:[-1,0,0]},
  roti:{g:{t:'elips',c:[-.0560,-.112,.020],y:[-.10,-.62,.78],x:[-.99,0,-.12],b:[.021,.066,.034],pip:26},c:[-.0560,-.118,.030],Y:[-.10,-.62,.78],Z:[-.99,0,-.12]},
  keping:{j:{c:[-.0710,-.1180,.0400],r:.0030},c:[-.0790,-.1300,.0470],Y:[-.10,.75,.55],Z:[-.60,-.55,.55]},
  sendok:{j:{c:[-.0670,-.1180,.0330],r:.0030,tengah:1,n:[-.30,.45,-.84]},c:[-.0620,-.1100,.0340],Y:[-.56,-.82,-.10],Z:[-.80,.55,.0]},
  pena:{j:{c:[-.0670,-.1220,.0300],r:.0038,tengah:1,n:[-.30,.45,-.84]},c:[-.0670,-.1220,.0300],Y:[.52,.70,.49],Z:[-.80,.55,.0]},
  tusuk:{j:{c:[-.0700,-.1160,.0380],r:.0025},c:[-.0700,-.1160,.0380],Y:[-.45,-.40,.80],Z:[-1,0,0]},
  mangkuk:{p:'cawan',c:[-.0480,-.078,.004],Y:[-1,0,0],Z:[0,0,1]},
  mangkukS:{g:{t:'sil',c:[-.0915,-.082,.004],y:[0,.05,1],r:.0640,h:.04,pip:14,tj:[-.120,-.030,.030],wj:8},c:[-.0915,-.082,.004],Y:[0,.05,1],Z:[-1,0,0]},
  kertas:{p:'cawan',c:[-.0440,-.086,.004],Y:[-1,0,0],Z:[0,0,1]},
  gagang:{g:{t:'sil',c:[-.0410,-.088,.002],y:[0,.14,1],r:.0125,h:.3,pip:46,tj:[-.074,-.086,.018],wj:14},c:[-.0410,-.088,.002],Y:[0,.14,1],Z:[-1,0,0]},
  can:{g:{t:'sil',c:[-.0390,-.088,.002],y:[0,.14,1],r:.0100,h:.3,pip:50,tj:[-.070,-.086,.018],wj:14},c:[-.1270,-.0920,-.0280],Y:[1,0,0],Z:[0,.14,1]},
  aduk:{g:{t:'sil',c:[-.0385,-.088,.002],y:[0,.14,1],r:.0090,h:.3,pip:52,tj:[-.068,-.086,.018],wj:14},c:[-.0385,-.102,-.098],Y:[0,.14,1],Z:[-1,0,0]},
  setang:{g:{t:'sil',c:[-.0440,-.092,.002],y:[0,.10,1],r:.0165,h:.3,pip:40,tj:[-.080,-.084,.020],wj:14},c:[-.0440,-.092,.002],Y:[0,.10,1],Z:[-1,0,0]},
  setir:{g:{t:'sil',c:[-.0430,-.092,.002],y:[0,.10,1],r:.0150,h:.3,pip:42,tj:[-.078,-.086,.022],wj:14},c:[-.0430,-.092,.002],Y:[0,.10,1],Z:[-1,0,0]},
  sampah:{g:{t:'bola',c:[-.0640,-.098,.012],r:.031,pip:30},c:[-.0640,-.098,.012],Y:[0,0,1],Z:[-1,0,0]},
  kamera:{g:{t:'kotak',c:[-.0600,-.080,.004],y:[0,.0,1],x:[-1,0,0],b:[.030,.045,.05],pip:20},c:[-.0600,-.080,-.041],Y:[0,0,1],Z:[0,-1,0]},
};
const LC={};
// {h: 21 sudut, M: letak benda di bingkai tangan kiri (kolom X,Y,Z,titik)}
export function pegang(n){let e=LC[n];if(e)return e;const q=LP[n];if(!q)return null;const h=q.p?new Float32Array(JARI[q.p]):q.j?jepit(q.j):genggam(q.jempol?{...q.g,jempol:q.jempol}:q.g);const Y=nz(q.Y);let Z=q.Z;const d=dot(Z,Y);Z=nz(Z.map((v,i)=>v-Y[i]*d));return LC[n]={h,X:crs(Y,Z),Y,Z,c:q.c,n}}
// titik p pada benda -> titik di bingkai tangan kiri
export const padaBenda=(n,p)=>{const e=pegang(n);return[0,1,2].map(i=>e.c[i]+e.X[i]*p[0]+e.Y[i]*p[1]+e.Z[i]*p[2])};
export const daftarPegang=Object.keys(LP);
const A4=new Float32Array(16);
// matriks benda di dunia untuk tangan kiri/kanan. H: matriks tulang tangan 4x4, o: geser tambahan sepanjang sumbu benda
export function letak(H,s,n,out,o){const e=pegang(n),c=o?[0,1,2].map(i=>e.c[i]+e.X[i]*o[0]+e.Y[i]*o[1]+e.Z[i]*o[2]):e.c,a=A4;for(let i=0;i<3;i++){const m=i===0?s:1;a[i]=s*m*e.X[i];a[4+i]=m*e.Y[i];a[8+i]=m*e.Z[i]}a[12]=s*(HX+c[0]);a[13]=HY+c[1];a[14]=c[2];a[3]=a[7]=a[11]=0;a[15]=1;for(let i=0;i<4;i++)for(let r=0;r<3;r++)out[i*4+r]=H[r]*a[i*4]+H[4+r]*a[i*4+1]+H[8+r]*a[i*4+2]+(i===3?H[12+r]:0);out[3]=out[7]=out[11]=0;out[15]=1;return out}
// jarak kulit tiap ruas jari ke permukaan benda, untuk alat uji (tools/ujijari.mjs)
export function ukurPegang(n){const q=LP[n],g=q.g||q.j&&{t:'bola',c:q.j.c,r:q.j.r};if(!g)return null;const e=pegang(n),B=bingkai(g),P=posisi(e.h);return P.map((c,d)=>[0,1,2].map(k=>{let m=9;for(let i=1;i<=5;i++){const t=i/5,p=[0,1,2].map(j=>lerp(c[k][j],c[k+1][j],t));m=Math.min(m,jarak(g,B,p)-lerp(RAD[d][k],RAD[d][k+1],t))}return m}))}
