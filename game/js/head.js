// head.js — kepala, leher, dan otot bahu atas sebagai SATU permukaan menyambung (tidak ada tabung leher terpisah).
// Semua ciri dipahat di ruang kanonik (a, y) lalu dibengkokkan oleh parameter wajah (faces.js); UV tetap kanonik sehingga lukisan alis, kelopak, dan bibir selalu jatuh di tempatnya.
import {MB,tab} from './mesh.js';import {clamp,lerp,PI,TAU} from './core.js';import {B,EYE,ER} from './rig.js';import {TL} from './telinga.data.js';import {NETRAL} from './faces.js';import {AD,Y0 as DY0,Y1 as DY1,NY as DNY,DM,DF} from './dasar.data.js';
// tinggi, setengah lebar, depan, belakang
const PR=[[1.466,.0190,.0520,.045],[1.470,.0270,.0670,.047],[1.476,.0345,.0795,.050],[1.484,.0410,.0862,.053],[1.494,.0466,.0878,.057],[1.505,.0520,.0858,.0615],[1.514,.0562,.0872,.0655],[1.526,.0606,.0900,.070],[1.536,.0636,.0905,.0735],[1.548,.0668,.0890,.078],[1.560,.0696,.0882,.083],[1.575,.0722,.0878,.0885],[1.590,.0738,.0872,.093],[1.606,.0745,.0888,.0965],[1.620,.0745,.0918,.0985],[1.640,.0735,.0908,.0995],[1.660,.0695,.0848,.096],[1.680,.0602,.0722,.085],[1.697,.0432,.0520,.066],[1.708,.0238,.0288,.040],[1.7125,.001,.001,.001]];
const sst=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t)},gs=(d,s)=>Math.exp(-(d*d)/(s*s));
export const HTOP=1.7125,HY0=1.478;const PW=2.15,ML=1.526,MW=.0245;
const EX=EYE[0],EY=EYE[1],EZ=EYE[2],EW=.0136,RL=ER+.0011;
const step=(T,y)=>{if(y<=T[0][0])return T[0][1];for(let i=1;i<T.length;i++)if(y<T[i][0])return lerp(T[i-1][1],T[i][1],sst(T[i-1][0],T[i][0],y));return T[T.length-1][1]};
// skala lebar per ketinggian dan peta tinggi menurut parameter wajah
const wx=(y,f)=>{const j=f.jw??1,k=f.kw??1,c=f.cw??1,t=f.tw??1;return(f.fw??1)*step([[1.474,c],[1.489,c],[1.517,j],[1.545,j*.4+k*.6],[1.572,k],[1.602,1],[1.642,t]],y)};
export const wy=(y,f)=>y>=EY?EY+(y-EY)*(f.fh??1):y>=ML?EY-(EY-y)*(f.ml??1):EY-(EY-ML)*(f.ml??1)-(ML-y)*(f.cl??.87);
const base=(a,y)=>{const S=Math.sin(a),C=Math.cos(a),k=Math.pow(Math.pow(Math.abs(C),PW)+Math.pow(Math.abs(S),PW),-1/PW),yy=clamp(y,1.466,HTOP);return[S*k*tab(PR,yy,1),y,C*k*(C>0?tab(PR,yy,2):tab(PR,yy,3))-.004]};
// ---------- bentuk dasar dari model GLB (pria/wanita): selisih posisi terhadap permukaan parametrik, dibaca halus dengan Catmull-Rom ----------
const TLD=[],atob8=s=>typeof atob==='function'?Array.from(atob(s),c=>c.charCodeAt(0)):[...Buffer.from(s,'base64')];
const DD={},dec=s=>{const b=typeof atob==='function'?Uint8Array.from(atob(s),c=>c.charCodeAt(0)):new Uint8Array(Buffer.from(s,'base64'));return new Int16Array(b.buffer,b.byteOffset,b.length/2)};
const cr=(t)=>{const a=t*t,b=a*t;return[-.5*b+a-.5*t,1.5*b-2.5*a+1,-1.5*b+2*a+.5*t,.5*b-.5*a]};
export function dasar(a,y,sex){const T=DD[sex==='f'?'f':'m']??=dec(sex==='f'?DF:DM),d=Math.abs(a)*180/PI,na=AD.length,ny=DNY;let i=0;while(i<na-2&&AD[i+1]<=d)i++;const u=clamp((d-AD[i])/(AD[i+1]-AD[i])),fy=clamp((y-DY0)/(DY1-DY0))*(ny-1),j=Math.min(ny-2,Math.floor(fy)),A=cr(u),W=cr(fy-j);let x=0,q=0,z=0;for(let m=0;m<4;m++){let ii=i+m-1,sx=1;if(ii<0){ii=-ii;sx=-1}if(ii>=na)ii=na-1;for(let n=0;n<4;n++){const jj=clamp(j+n-1,0,ny-1),k=(ii*ny+jj)*3,w=A[m]*W[n];x+=T[k]*w*sx;q+=T[k+1]*w;z+=T[k+2]*w}}return[(a<0?-x:x)*1e-5,q*1e-5,z*1e-5]}
// permukaan tengkorak tanpa ciri wajah (dipakai rambut, topi, jilbab)
export function skull(a,y,f={},polos){const p=base(a,y);p[0]*=wx(y,f);p[1]=wy(y,f);if(f.sex&&!polos){const d=dasar(a,y,f.sex);p[0]+=d[0];p[1]+=d[1];p[2]+=d[2]}return p}
const fu=a=>{const t=a/PI,q=Math.abs(t);return .5+.5*Math.sign(t)*q*(1.62-.62*q)};
export const faceUV=(a,y)=>[clamp(fu(a),.002,.998),clamp((1.716-y)/.250,0,.998)*.80];
const ROW=[[1.478,1.4805,1.4845,1.4895,1.495,1.501,1.507,1.5125,1.517,1.5205,1.5232,1.5250,1.526,1.526,1.5270,1.5286,1.5312,1.5345,1.539,1.5425,1.5455,1.549,1.5525,1.5565,1.561,1.5665,1.573,1.5795,1.585,1.5893,1.5925,1.598,1.598,1.6042,1.6066,1.6095,1.6135,1.6185,1.6245,1.633,1.643,1.655,1.668,1.682,1.694,1.703,1.709,HTOP],
 [1.478,1.486,1.497,1.509,1.5195,1.526,1.526,1.5325,1.542,1.550,1.558,1.570,1.583,1.591,1.598,1.598,1.606,1.615,1.630,1.655,1.682,1.703,HTOP],[1.478,1.500,1.526,1.555,1.598,1.640,1.682,1.704,HTOP]];
const COL=[[0,1.9,3.9,6,8.3,10.9,'i',16.7,19.7,22.7,25.8,29,32.6,'o',40,43.5,47.5,52,58,65,73,82,92,104,120,139,160,180],[0,4.5,9,'i',20,27,'o',42,52,66,86,112,146,180],[0,34,70,110,146,180]];
// garis kelopak; f menentukan bukaan dan kemiringan
export function eyeCurve(x,f={}){const u=clamp((Math.abs(x)-EX)/EW,-1,1),h=f.eo??1,t=(f.et??.0010)*u;return{u,yc:EY+t,up:EY+t+.0053*h*Math.pow(Math.max(0,1-Math.pow(Math.abs(u),2.3)),.9),lo:EY+t-.0041*(.45+.55*h)*(1-u*u),in:Math.abs(u)<1}}
const CAN={eo:1,et:.0010};
// ---------- leher ----------
// tinggi, setengah lebar, z depan, z belakang: melebar mulus ke trapezius
const NK=[[1.340,.1180,.0830,-.1060],[1.372,.1150,.0740,-.1020],[1.392,.1020,.0600,-.0950],[1.408,.0835,.0480,-.0880],[1.424,.0705,.0420,-.0820],[1.442,.0620,.0395,-.0765],[1.462,.0588,.0395,-.0725],[1.485,.0600,.0410,-.0705],[1.515,.0622,.0440,-.0705]],NZ=-.014;
export function neckP(a,y,f={},off=0){const fem=f.sex==='f',nk=f.nk??(fem?.86:1),S=Math.sin(a),C=Math.cos(a),pw=2.12,k=Math.pow(Math.pow(Math.abs(C),pw)+Math.pow(Math.abs(S),pw),-1/pw),yy=clamp(y,1.340,1.515),lo=1-sst(1.385,1.43,yy);const sx=lerp(nk,lerp(nk,fem?.93:1,.8),lo),sz=lerp(1,nk,.62);
  const x=S*k*tab(NK,yy,1)*sx;let zf=tab(NK,yy,2),zb=tab(NK,yy,3);let z=NZ+C*k*(C>0?zf-NZ:NZ-zb)*sz;const X=Math.abs(x);let d=off;
  // sternokleidomastoid: dari belakang telinga ke tulang dada; cekungan di antaranya; jakun; tulang selangka
  if(C>-.35){const t=clamp((1.545-yy)/.143),xr=lerp(.060,.011,Math.pow(t,1.08))*sx,m=fem?.0017:.0031,fr=sst(-.35,.15,C);d+=fr*m*gs(X-xr,.0085)*sst(1.392,1.415,yy);d-=fr*.0016*gs(X-xr*.35,.012)*gs(yy-1.43,.03);d-=.0045*gs(X,.012)*gs(yy-1.402,.012);d+=fr*.0030*gs(yy-1.398-.10*X*.35,.0065)*sst(.012,.03,X)*(1-sst(.08,.12,X));if(!fem)d+=.0044*gs(X,.0088)*gs(yy-1.452,.0105)+.0012*gs(X,.014)*gs(yy-1.47,.02)}
  // trapezius: punggungan dari tengkuk ke bahu
  if(C<.2)d+=(fem?.0010:.0022)*gs(Math.abs(S)-.62,.22)*sst(1.51,1.45,yy)*sst(.2,-.2,C);
  const l=Math.hypot(x,z-NZ)||1;return[x+x/l*d,y,z+(z-NZ)/l*d]}
const yTop=a=>{const d=Math.abs(a)*180/PI;return d<90?lerp(1.4925,1.5110,sst(8,90,d)):lerp(1.5110,1.4960,sst(90,150,d))};
// ruang pahat: titik wajah akhir untuk (a, y0). Bentuk dasarnya hasil pemindaian model GLB (dasar.data.js), lalu setiap parameter wajah menambah selisih geometri di atasnya
export function pahat(f,eyes=1,polos=0){const ew=f.ew??1,nt=f.nt??1,nb=f.nb??1,nw=f.nw??1,lu=f.lu??1,ll=f.ll??1,lid=f.lid??.6;
  const exc=EX*(f.fw??1)+(f.ed||0); // pusat mata akhir
  const lidZ=(x,y,r=RL)=>EZ+Math.sqrt(Math.max(1.6e-5,r*r-Math.min(.0146,Math.abs((Math.abs(x)-EX)*ew))**2-(y-EY)**2));
  // garis rahang naik ke arah telinga
  const jaw=a=>{const d=Math.abs(a)*180/PI;return d<26?0:d<95?.046*Math.pow(sst(18,98,d),1.20):lerp(.046,.030,sst(95,180,d))};
  const NH=[[1.5425,0],[1.5455,.0056],[1.550,.0142],[1.5545,.0190],[1.5580,.0203],[1.5630,.0190],[1.5700,.0158],[1.5790,.0120],[1.5890,.0082],[1.5990,.0050],[1.6070,.0030],[1.6130,.0010],[1.6200,0]];
  let xo_=0,yo_=0;const feat=(a,y0)=>{xo_=yo_=0;const lift=jaw(a)*(1-sst(HY0,1.566,y0));const y=y0+lift;let[x,,z]=base(a,y);const s=x<0?-1:1;let X=Math.abs(x);if(Math.cos(a)<=0){X+=.0045*(f.ja??1)*gs(y-1.518,.014)*sst(1.72,1.20,Math.abs(a));return[s*X,y,z]}
    // hidung: batang, ujung, cuping, lubang
    const h0=tab(NH,clamp(y,1.5425,1.62),1),tipk=sst(1.578,1.561,y),nh=Math.max(0,h0)*lerp(nb,nt,tipk),sg=(y>1.5635?lerp(.0112,.0088,sst(1.5635,1.600,y)):lerp(.0100,.0116,sst(1.546,1.5575,y)))*lerp(1,nw,tipk);z+=nh*Math.exp(-Math.pow(X/sg,lerp(1.85,2.4,tipk)));
    z+=.0082*Math.sqrt(nw)*gs(X-.0136*nw,.0056)*gs(y-1.5522,.0062);z-=.0030*gs(X-.0212*nw,.0030)*gs(y-1.5535,.0085);z-=.0048*gs(X-.0064*nw,.0034)*gs(y-1.5453,.0024);z-=.0016*gs(X-.0125*nw,.0042)*gs(y-1.5640,.0040);
    // alis, pangkal hidung, rongga mata
    const br=f.br??1;z+=.0034*br*gs(X-.024,.019)*gs(y-1.6165,.0075)+.0018*br*gs(X,.013)*gs(y-1.6185,.0085);z-=.0020*gs(X,.011)*gs(y-1.6040,.0085);z-=.0054*gs(X-.0172,.0092)*gs(y-1.6030,.0092);z-=(.0034+.0012*br)*gs(X-.035,.015)*gs(y-1.6085,.0060);z-=.0026*gs(X-.030,.016)*gs(y-1.5835,.0060);
    // pipi: tulang pipi, isi pipi, cekungan
    const cb=f.cb??1,cf=f.cf??.5,hol=f.hol??.5;z+=.0044*cb*gs(X-.046,.0145)*gs(y-1.5735,.0105);X+=.0026*cb*gs(X-.064,.014)*gs(y-1.5745,.0120);z+=.0046*cf*gs(X-.035,.0155)*gs(y-1.5475,.0165);X+=.0030*cf*gs(X-.055,.014)*gs(y-1.540,.018);z-=.0036*hol*gs(X-.043,.012)*gs(y-1.543,.0130);X-=.0034*hol*gs(X-.057,.014)*gs(y-1.541,.0135);
    X-=.0024*gs(X-.068,.014)*gs(y-1.630,.0170);X=Math.max(0,X+.0045*(f.ja??1)*gs(y-1.518,.014)*sst(.70,1.15,Math.abs(a))*sst(1.72,1.20,Math.abs(a)));
    // rincian tambahan: punggung hidung, ujung hidung, rongga mata, belahan dagu, jarak hidung-bibir, dahi, asimetri kecil
    if(!polos){const hb=f.hb||0,nr=f.nr||0,dp=f.dp||0,as=f.as||[0,0,0,0];z+=.0016*hb*gs(X,.0065)*gs(y-1.5850,.0085);z-=.0016*dp*gs(X-.030,.017)*gs(y-1.6040,.0075);z-=.0016*(f.ct||0)*gs(X,.0035)*gs(y-1.4935,.0070);z+=.0022*(f.tp||0)*gs(X,.045)*gs(y-1.650,.020);yo_=.0013*nr*gs(X,.013)*gs(y-1.5570,.0075)+.0010*(f.pl||0)*gs(X,.026)*sst(1.545,1.536,y)*sst(1.505,1.520,y)+s*.0008*as[2]*gs(X-.020,.014)*gs(y-ML,.012)+s*.0007*as[3]*gs(X-.030,.020)*gs(y-1.6165,.010);xo_=.0011*as[1]*gs(X,.014)*gs(y-1.558,.018)+.0014*as[0]*gs(y-1.500,.028)}
    // lipatan senyum, bibir, dagu
    const nx=.0215+(1.553-y)*.36;z-=(.0011+.0014*(f.age||0)+.0004*cf)*gs(X-nx,.0046)*sst(1.523,1.532,y)*(1-sst(1.548,1.555,y));z+=.0034*gs(X,.027)*gs(y-1.529,.0165);
    const mk=Math.max(0,1-Math.pow(X/(MW*1.06),2.2));z+=mk*(.0058*lu*gs(y-1.5310,.0041)+.0070*ll*gs(y-1.5205,.0047));z-=.0036*mk*gs(y-ML,.0014)+.0020*gs(X-MW,.0048)*gs(y-ML,.0045);z-=.0015*gs(X,.0030)*gs(y-1.5385,.0050)-.0010*gs(X-.0060,.0030)*gs(y-1.5385,.0050);z-=.0042*gs(X,.018)*gs(y-1.5105,.0048);z+=(.0046*(f.cp??1)-.0012)*gs(X,.0165)*gs(y-1.4925,.0100);z-=.0014*gs(X-.030,.005)*gs(y-1.537,.012);
    return[s*X,y,z]};
  // titik akhir + tinggi kanonik untuk UV
  const nape=(a,x,y,z)=>{const w=sst(1.12,1.62,Math.abs(a))*(1-sst(1.508,1.565,y));if(w<=0)return[x,z];const n=neckP(a,Math.min(y,1.512),f),rn=Math.hypot(n[0],n[2]-NZ),rs=Math.hypot(x,z-NZ),g=lerp(rs,rn,w)/(rs||1);return[x*g,NZ+(z-NZ)*g]};
  const inti=(a,y0,isL,isU)=>{const p=feat(a,y0);let[x,y,z]=p;const s=x<0?-1:1,X=Math.abs(x),X0=Math.abs(base(a,y0)[0]);const fr=Math.cos(a)>.2;let cy=y;
    if(eyes&&fr){const c=eyeCurve(X0,CAN),e=eyeCurve(X0,f);if(isL)cy=y=c.in?c.lo:c.yc;else if(isU)cy=y=c.in?c.up:c.yc;const kx=1-sst(0,.010,Math.abs(X0-EX)-EW);if(y>=c.up-1e-7&&!isL)y+=(e.up-c.up)*kx*clamp(1-(y-c.up)/(1.6180-c.up));else y+=(e.lo-c.lo)*kx*clamp(1-(c.lo-y)/(c.lo-1.5780));
      const near=Math.max(0,Math.abs(X0-EX)-EW)/(X0>EX?.0135:.0080),dy=y>e.up?(y-e.up)/.0105:y<e.lo?(e.lo-y)/.0100:0,d=Math.hypot(near,dy),w=1-sst(.04,1,d);if(w>0){const cx=clamp(X0,EX-EW,EX+EW),yy=clamp(y,e.lo,e.up),lz=lidZ(cx,yy);const I=e.in?1:0,puff=I*(.0010*gs(y-e.up-.0020,.0022)+(1-lid)*.0017*gs(y-e.up-.0050,.0042)-lid*.0010*gs(y-e.up-.0044,.0011)+.0007*gs(e.lo-.0025-y,.0025));z=lerp(z,lz+puff-near*.0002,w)}}
    // bengkokkan ke bentuk wajah
    let xo=X*wx(cy,f);const we=eyes?sst(.0300,.0165,Math.hypot(X-EX,(cy-EY)*1.25)):0;if(we>0)xo=lerp(xo,exc+(X-EX)*ew,we);xo*=1+((f.lw??1)-1)*gs(cy-ML,.013)*gs(X,.036);const yo=wy(y,f)+(f.nl||0)*gs(X,.022)*gs(cy-1.551,.0095);
    let xs=s*xo+xo_,ys=yo+yo_;if(!polos){const dd=dasar(a,y0,f.sex),ne=Math.max(0,Math.abs(X0-EX)-EW)/(X0>EX?.0125:.0080),dy=y0>EY?Math.max(0,y0-EY-.0045)/.0100:Math.max(0,EY-.0035-y0)/.0095,m=fr?sst(.05,1.1,Math.hypot(ne,dy)):1;xs+=dd[0]*m;ys+=dd[1]*m;z+=dd[2]*m}
    const nq=nape(a,xs,ys,z);return{p:[nq[0],ys,nq[1]],c:[s*X0,y,z],cy}};
  return{inti,lidZ,exc,jaw}}
export function buildHead(f,q=0,noear=0){const m=new MB();m.morphs();const q3=q>2;q=Math.min(q,2);const rows=q3?[1.478,1.53,1.60,1.67,HTOP]:ROW[q],n0=q3?[0,60,120,180]:COL[q];const fem=f.sex==='f',ew=f.ew??1,nt=f.nt??1,nb=f.nb??1,nw=f.nw??1,lu=f.lu??1,ll=f.ll??1,lid=f.lid??.6,fat=f.fat||0;
  const ang=x=>{let a=0,b=1.4;for(let i=0;i<30;i++){const c=(a+b)/2;base(c,EY)[0]<x?a=c:b=c}return a};
  const half=n0.map(c=>c==='i'?ang(EX-EW):c==='o'?ang(EX+EW):c*PI/180),cols=[...half.slice(1).reverse().map(a=>-a),...half];const nc=cols.length;const rl=rows.findIndex((y,i)=>y===EY&&rows[i+1]===EY),rm=rows.findIndex((y,i)=>y===ML&&rows[i+1]===ML);const eyes=rl>=0;
  const{inti,lidZ,exc}=pahat(f,eyes),pt=(i,j)=>inti(cols[i],rows[j],eyes&&j===rl,eyes&&j===rl+1);
  const LIP=j=>j===rm?-1:j===rm+1?1:0;
  // ekspresi: 0 kedip, 1 buka mulut, 2 senyum, 3 alis (dihitung di ruang kanonik)
  const morph=(o,a,j)=>{const[x,y,z]=o.c,X=Math.abs(x),s=Math.sign(x)||1;if(Math.cos(a)<=.05)return null;
    let bl=[0,0,0];if(eyes&&X>EX-EW-.004&&X<EX+EW+.004){const e=eyeCurve(x,f),isU=j===rl+1,isL=j===rl;if(e.in&&!isL&&(isU||y>=e.up-1e-6)){const k=isU?1:Math.max(0,1-(y-e.up)/.0085),ny=y+(e.lo+.0004-e.up)*Math.pow(k,1.3);const zz=isU?lidZ(x,ny,RL+.0003):lerp(z,Math.max(z,lidZ(x,ny,RL+.0010)),k);bl=[0,ny-y,k>0?zz-z:0]}else if(e.in&&(isL||y<e.lo)){const k=isL?1:Math.max(0,1-(e.lo-y)/.006);bl=[0,.0005*k,.0002*k]}}
    const low=LIP(j)===-1||(LIP(j)===0&&y<ML-1e-5),mx=Math.max(0,1-Math.pow(X/MW,2)),far=1-sst(.030,.066,X);let J;if(low){const c=X<MW?lerp(.32,1,Math.pow(mx,.8)):.32;const dn=sst(ML,ML-.016,y);J=lerp(c,1,dn*(X<.035?1:.6))*far}else J=X<MW?-.06*mx*gs(y-ML,.010)+.32*(1-Math.pow(mx,.5))*gs(y-ML,.007):.32*gs(y-ML,.010)*far;const op=[-x*.05*J,-.0165*J,-.0055*Math.max(0,J)*(1+2.5*clamp((ML-y)/.05))];
    const cn=gs(X-MW,.0125)*gs(y-ML,.0125),ck=gs(X-.042,.0165)*gs(y-1.560,.0165),mid=gs(X,.016)*gs(y-ML,.010);const sm=[s*(.0062*cn+.0012*ck),.0056*cn+.0036*ck-.0008*mid+(eyes&&j===rl?.0010*(eyeCurve(x,f).in?1:0):0),-.0030*cn+.0040*ck-.0012*mid];
    const b=gs(X-.026,.022)*gs(y-1.6185,.0115)*(y>1.606?1:sst(1.602,1.607,y)),inn=gs(X-.013,.012)*gs(y-1.6185,.012)*(y>1.606?1:0);const bw=[-s*.0012*inn,.0052*b+.0030*inn,.0008*b];return[bl,op,sm,bw]};
  // ---------- satu kisi: bahu atas -> leher -> bawah rahang -> wajah -> ubun-ubun ----------
  const NY=[[1.352,1.374,1.392,1.406,1.418,1.430,1.443,1.457,1.472,1.485],[1.360,1.390,1.412,1.436,1.462,1.483],[1.370,1.410,1.460]][q],UJ=q3?0:[4,2,1][q],nn=NY.length+1+UJ;
  const NW=y=>y<1.396?[B.chest]:y<1.446?[B.chest,B.neck,sst(1.392,1.444,y)]:[B.neck,B.head,.72*sst(1.448,1.505,y)];
  const PT=[];for(let j=0;j<rows.length;j++){PT[j]=[];for(let i=0;i<nc;i++)PT[j][i]=pt(i,j)}
  const under=(i,k)=>{const a=cols[i],J=PT[0][i].p,yt=yTop(a),T=neckP(a,yt,f),t=(k+1)/(UJ+1),C=Math.max(0,Math.cos(a)),fr=C*C; // k=-1 leher, UJ rahang
    const P1=[lerp(T[0],J[0],.10),yt+.0075*fr-.0085*fat*fr,T[2]+.0035*fr+.004*fat*fr],P2=[J[0]*lerp(1.0,.80,sst(.02,.5,fr)),J[1]-.0030*fr-.0005-.0055*fat*fr,lerp(J[2],T[2],.42*fr+.15*(1-fr))],u=1-t;const w=[u*u*u,3*u*u*t,3*u*t*t,t*t*t];return[0,1,2].map(c=>T[c]*w[0]+P1[c]*w[1]+P2[c]*w[2]+J[c]*w[3])};
  const N=nn+rows.length;m.grid(nc,N,(i,j)=>{const a=cols[i],aa=Math.abs(a);
      if(j<nn){const u=faceUV(a,0)[0],C=Math.max(0,Math.cos(a));if(j<NY.length){const y=NY[j],p=neckP(a,y,f);return{p,u,v:.7640+.0780*(1.500-y)/.150,ao:(1-.30*C*sst(1.446,1.490,y))*(1-.10*sst(1.41,1.38,y)),b:NW(y)}}
        const k=j-NY.length-1,p=under(i,k),t=(k+1)/(UJ+1),J=PT[0][i];const mm=t>.2?morph(J,a,0):null;return{p,u,v:.7655-.0015*t+.0040*(1-t),ao:1-(.42-.12*t)*C-.10*(1-C),b:[B.neck,B.head,lerp(.72,1,Math.pow(t,.7))],m:mm?mm.map(r=>r.map(v=>v*t)):null}}
      const r=j-nn,o=PT[r][i],p=o.p,[u,v]=faceUV(a,o.cy),X=Math.abs(o.c[0]),y=o.cy;let ao=1-.24*sst(1.494,1.478,y)*Math.max(0,Math.cos(a));if(o.c[2]>.03)ao*=1-.30*gs(X-.0168,.0075)*gs(y-1.6015,.009)-.14*gs(X-.034,.012)*gs(y-1.6075,.004)-.24*gs(X,.013*nw)*gs(y-1.5420,.0042)-.20*gs(X,.016)*gs(y-1.5108,.005)-.18*gs(X-.0215*nw,.004)*gs(y-1.552,.007);return{p,u,v,ao,b:[B.head],m:morph(o,a,r)}},
    {s:0,flip:0,diag:1,skip:(i,j)=>{const r=j-nn;if(r<0)return false;if(eyes&&r===rl){const c=(cols[i]+cols[i+1])/2,x=Math.abs(base(c,EY)[0]);return Math.cos(c)>.2&&x>EX-EW&&x<EX+EW}if(rm>=0&&r===rm){const c=(cols[i]+cols[i+1])/2;return Math.cos(c)>.2&&Math.abs(base(c,ML)[0])<MW}return false}});
  // jarak jauh: mata berupa lempeng kecil di celah kelopak, supaya wajah tidak tampak terpejam
  if(!eyes&&q===2&&!q3)for(const s of[-1,1])m.grid(5,3,(i,j)=>{const u=i/2-1,x=EX+u*EW*.96,e=eyeCurve(x,f),y=lerp(e.lo,e.up,j/2)+(j-1)*.0006,dx=(x-EX)/ER,dy=(y-EY)/ER;return{p:[s*x,wy(y,f),Math.max(skull(Math.atan2(x,.07),y,f)[2],EZ+ER)+.0042-.0030*u*u],u:.0742+s*dx*.0715,v:.9245-dy*.0715,ao:.9,b:[B.head],s:14}},{s:14,flip:s>0?0:1});
  if(eyes){ // tepi kelopak, bulu mata, bola mata
    for(const s of[-1,1]){const idx=[];for(let i=0;i<nc;i++){const x=base(cols[i],EY)[0];if(Math.cos(cols[i])>.2&&Math.sign(x)===s&&Math.abs(x)>EX-EW-1e-6&&Math.abs(x)<EX+EW+1e-6)idx.push(i)}
      for(const up of[0,1]){const j=rl+up;m.grid(idx.length,2,(k,r)=>{const i=idx[k],o=PT[j][i],p=o.p.slice(),mm=morph(o,cols[i],j);if(r){p[2]-=.0044;p[1]+=up?.0009:-.0006}return{p,u:.62,v:up?.925:.965,ao:up?.55:.80,b:[B.head],m:mm}},{s:0,flip:up?0:1});
        if(q===0)m.grid(idx.length,2,(k,r)=>{const i=idx[k],o=PT[j][i],p=o.p.slice(),mm=morph(o,cols[i],j),u=(Math.abs(o.c[0])-EX)/EW;const L=(up?(fem?.0058:.0030):(fem?.0014:.0006))*(f.lash??1)*(.45+.55*sst(-1,.4,u))*(1-.5*sst(.8,1,u));p[2]+=.0003;if(r){p[2]+=L*.8;p[1]+=up?L*.42:-L*.55;p[0]+=s*L*.42*u}return{p,ao:.5,b:[B.head],m:mm,l:0}},{s:15,flip:up?0:1})}}
    const N2=[[10,9],[6,6]][q]||[6,6];for(const s of[-1,1])m.grid(N2[0]+1,N2[1]+1,(i,j)=>{const a=(i/N2[0]-.5)*2.6,e=(j/N2[1]-.5)*2.3;const d=[Math.sin(a)*Math.cos(e),Math.sin(e),Math.cos(a)*Math.cos(e)];const cor=.0011*Math.max(0,1-(d[0]*d[0]+d[1]*d[1])/.17);return{p:[s*exc+d[0]*ER,wy(EY,f)+d[1]*ER,EZ+d[2]*(ER+cor)],u:.0742+d[0]*.0715*1.02,v:.9245-d[1]*.0715*1.02,ao:1-.35*sst(.25,.55,d[1]),b:[s>0?B.eyL:B.eyR],s:14}},{s:14})}
  if(rm>=0){ // rongga mulut: gigi, lidah
    const idx=[];for(let i=0;i<nc;i++){const x=base(cols[i],ML)[0];if(Math.cos(cols[i])>.2&&Math.abs(x)<MW*1.05)idx.push(i)}
    m.grid(idx.length,5,(k,r)=>{const i=idx[k],jj=r<2?rm+1:rm,o=PT[jj][i],p=o.p.slice(),a=cols[i],mm=morph(o,a,jj);p[2]-=[.0016,.0050,.0085,.0050,.0016][r];p[1]+=[.0010,.0010,0,-.0010,-.0010][r];const w=[1,1,.55,1,1][r];return{p,u:.31+o.c[0]/MW*.14,v:.86+.13*r/4,ao:1,b:[B.head],m:mm.map((e,z)=>z===1&&r===2?[e[0],e[1]*w-.0005,-.008]:e)}},{s:0,flip:1})}
  // ---------- telinga: bentuk dari model GLB, ukuran dan bukaan mengikuti parameter wajah ----------
  if(!noear){const T=TL[0][q?1:0],E=TLD[q?1:0]??={p:dec(T.p),i:new Uint16Array(dec(T.i).buffer.slice(0)),a:Uint8Array.from(atob8(T.a))},es=(f.es??1)*(fem?1.0:1.0),ea=.55+.45*(f.ea??1),AN=fem?[.0700,1.5868,-.0205]:[.0745,1.5712,-.0262],c=[.0790,1.5712,-.0262],ang0=PI/2+.27,s0=skull(ang0,fem?1.582:1.569,NETRAL[fem?'f':'m']),s1=skull(ang0,fem?1.582:1.569,f),dx=s1[0]-s0[0],dy=wy(1.575,f)-1.575,dz=(s1[2]-s0[2])*.5;
    for(const s of[-1,1]){const v0=m.p.length/3,i0=m.i.length;for(let k=0;k<T.n;k++){let x=E.p[k*3]*1e-5-c[0],y=E.p[k*3+1]*1e-5+1.6-c[1],z=E.p[k*3+2]*1e-5-c[2];const out=sst(-.006,.010,x);x*=1+(ea-1)*.9*out;x+=(ea-1)*.32*Math.max(0,-z)*out;const w=out*.5+.5;m.v([s*(AN[0]+dx+x*es+.0002),AN[1]+dy+y*es,AN[2]+dz+z*es],0,E.a[k]/255*.95+.02,.506,.836,[B.head])}for(let t=0;t<E.i.length;t+=3)s>0?m.i.push(v0+E.i[t],v0+E.i[t+1],v0+E.i[t+2]):m.i.push(v0+E.i[t],v0+E.i[t+2],v0+E.i[t+1]);m.smooth(v0,i0)}}
  return m}
