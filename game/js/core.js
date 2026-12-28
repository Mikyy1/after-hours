// core.js — matematika, pembuat mesh, fisika, dan navigasi. Tidak menyentuh DOM, jadi bisa dijalankan di Node untuk bake & tes.
export const PI=Math.PI,TAU=PI*2;
export const clamp=(x,a=0,b=1)=>x<a?a:x>b?b:x, lerp=(a,b,t)=>a+(b-a)*t, smooth=t=>t*t*(3-2*t);
export const damp=(a,b,k,dt)=>a+(b-a)*(1-Math.exp(-k*dt));
export const angDiff=(a,b)=>{let d=(b-a)%TAU;if(d>PI)d-=TAU;if(d<-PI)d+=TAU;return d};
export const dist2=(a,b,c,d)=>Math.hypot(a-c,b-d);
export function rng(s){return()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
export const hex=h=>[(h>>16&255)/255,(h>>8&255)/255,(h&255)/255];

// ---------- mat4 (kolom-mayor) ----------
export const M4={
  id:()=>new Float32Array([1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]),
  mul(a,b,o=new Float32Array(16)){for(let c=0;c<4;c++){const x=b[c*4],y=b[c*4+1],z=b[c*4+2],w=b[c*4+3];
    for(let r=0;r<4;r++)o[c*4+r]=a[r]*x+a[4+r]*y+a[8+r]*z+a[12+r]*w}return o},
  persp(fov,asp,n,f){const t=1/Math.tan(fov/2),o=new Float32Array(16);o[0]=t/asp;o[5]=t;o[10]=(f+n)/(n-f);o[11]=-1;o[14]=2*f*n/(n-f);return o},
  ortho(r,n,f){const o=new Float32Array(16);o[0]=1/r;o[5]=1/r;o[10]=-2/(f-n);o[14]=-(f+n)/(f-n);o[15]=1;return o},
  look(e,t,up=[0,1,0]){let zx=e[0]-t[0],zy=e[1]-t[1],zz=e[2]-t[2],l=1/Math.hypot(zx,zy,zz);zx*=l;zy*=l;zz*=l;
    let xx=up[1]*zz-up[2]*zy,xy=up[2]*zx-up[0]*zz,xz=up[0]*zy-up[1]*zx;l=1/Math.hypot(xx,xy,xz);xx*=l;xy*=l;xz*=l;
    const yx=zy*xz-zz*xy,yy=zz*xx-zx*xz,yz=zx*xy-zy*xx;
    return new Float32Array([xx,yx,zx,0,xy,yy,zy,0,xz,yz,zz,0,-(xx*e[0]+xy*e[1]+xz*e[2]),-(yx*e[0]+yy*e[1]+yz*e[2]),-(zx*e[0]+zy*e[1]+zz*e[2]),1])},
  // T * Ry * Rx * Rz * S
  trs(x,y,z,ry=0,rx=0,rz=0,s=1,o=new Float32Array(16)){const cy=Math.cos(ry),sy=Math.sin(ry),cx=Math.cos(rx),sx=Math.sin(rx),cz=Math.cos(rz),sz=Math.sin(rz);
    o[0]=(cy*cz+sy*sx*sz)*s;o[1]=cx*sz*s;o[2]=(-sy*cz+cy*sx*sz)*s;o[3]=0;
    o[4]=(-cy*sz+sy*sx*cz)*s;o[5]=cx*cz*s;o[6]=(sy*sz+cy*sx*cz)*s;o[7]=0;
    o[8]=sy*cx*s;o[9]=-sx*s;o[10]=cy*cx*s;o[11]=0;o[12]=x;o[13]=y;o[14]=z;o[15]=1;return o},
  inv(a){const o=new Float32Array(16),s0=a[0]*a[5]-a[1]*a[4],s1=a[0]*a[6]-a[2]*a[4],s2=a[0]*a[7]-a[3]*a[4],s3=a[1]*a[6]-a[2]*a[5],s4=a[1]*a[7]-a[3]*a[5],s5=a[2]*a[7]-a[3]*a[6],c5=a[10]*a[15]-a[11]*a[14],c4=a[9]*a[15]-a[11]*a[13],c3=a[9]*a[14]-a[10]*a[13],c2=a[8]*a[15]-a[11]*a[12],c1=a[8]*a[14]-a[10]*a[12],c0=a[8]*a[13]-a[9]*a[12],d=1/(s0*c5-s1*c4+s2*c3+s3*c2-s4*c1+s5*c0);
    o[0]=(a[5]*c5-a[6]*c4+a[7]*c3)*d;o[1]=(-a[1]*c5+a[2]*c4-a[3]*c3)*d;o[2]=(a[13]*s5-a[14]*s4+a[15]*s3)*d;o[3]=(-a[9]*s5+a[10]*s4-a[11]*s3)*d;o[4]=(-a[4]*c5+a[6]*c2-a[7]*c1)*d;o[5]=(a[0]*c5-a[2]*c2+a[3]*c1)*d;o[6]=(-a[12]*s5+a[14]*s2-a[15]*s1)*d;o[7]=(a[8]*s5-a[10]*s2+a[11]*s1)*d;o[8]=(a[4]*c4-a[5]*c2+a[7]*c0)*d;o[9]=(-a[0]*c4+a[1]*c2-a[3]*c0)*d;o[10]=(a[12]*s4-a[13]*s2+a[15]*s0)*d;o[11]=(-a[8]*s4+a[9]*s2-a[11]*s0)*d;o[12]=(-a[4]*c3+a[5]*c1-a[6]*c0)*d;o[13]=(a[0]*c3-a[1]*c1+a[2]*c0)*d;o[14]=(-a[12]*s3+a[13]*s1-a[14]*s0)*d;o[15]=(a[8]*s3-a[9]*s1+a[10]*s0)*d;return o},
  pt(m,x,y,z){return[m[0]*x+m[4]*y+m[8]*z+m[12],m[1]*x+m[5]*y+m[9]*z+m[13],m[2]*x+m[6]*y+m[10]*z+m[14]]}
};

// ---------- Pengemas atlas tulisan/gambar (deterministik: hasil sama di Node dan browser) ----------
export class Atlas{
  constructor(size=2048,h=3584){this.size=size;this.h=h;this.x=2;this.y=2;this.row=0;this.items=[];this.map={}}
  add(id,w,h,draw){ if(this.map[id])return this.map[id];
    if(this.x+w+4>this.size){this.x=2;this.y+=this.row+4;this.row=0}
    if(this.y+h>this.h)throw Error('atlas penuh '+id);
    const r={id,x:this.x,y:this.y,w,h,draw,uv:[(this.x+1)/this.size,(this.y+1)/this.h,(this.x+w-1)/this.size,(this.y+h-1)/this.h]};
    this.x+=w+4;this.row=Math.max(this.row,h);this.items.push(r);return this.map[id]=r}
}
// nomor lapisan di texture array (urutan sama dengan tools/maketex.py)
export const L={plain:0,tile:1,plaster:2,wood:3,grass:4,asphalt:5,paving:6,genteng:7,brick:8,seng:9,leaf:10,fabric:11,dirt:12,wctile:13,concrete:14,chalk:15,plafon:16,terrazzo:17,batik:18,weave:19,water:20,bark:21,parket:22,cotton:23,drill:24,fold:25,skin:26,hair:27,metal:28,court:29,vinyl:30,plastic:31,foli:236,glass:240,mirror:241,cermin:242,atlas:250};
const SC={0:1.4,1:1/.8,2:.8,3:1.5,4:.62,5:.55,6:1,7:1/1.5,8:1/.96,9:.5,10:.9,11:2.4,12:.45,13:1/.8,14:.55,15:.5,16:1/1.2,17:1.1,18:1.5,19:1.8,20:.22,21:.9,22:1/1.1,23:3,24:3,25:1,28:1.6,29:.4,30:1.8,31:1.6};

// ---------- Builder: semua geometri dunia masuk satu VBO, dipotong per chunk ----------
export class Builder{
  constructor(){this.cap=1<<16;this.n=0;this.pos=new Float32Array(this.cap*3);this.nrm=new Int8Array(this.cap*4);this.col=new Uint8Array(this.cap*4);
    this.uv=new Int16Array(this.cap*2);this.bake=new Uint8Array(this.cap*4);this.smp=null;this.chunks=new Map();this.key=null;this.cat='s';
    this.cols=[];this.occ=[];this.faces=[];this.lm=new Uint16Array(this.cap*2).fill(65535);this.lq=[];this.lmd=1;this.ins=new Map();this.T=[1,0,0,0,0];this.stack=[];this.r=rng(7);this.atlas=new Atlas();this.nocol=false;/* diam: geometri tidak dibuat, hanya tabrakan dan titik; kasar: bentuk kasar untuk tampilan jauh; nolm: tanpa lightmap (isi toko) */this.diam=0;this.kasar=null;this.nolm=0}
  record(){this.smp=new Float32Array(this.cap*3)}
  grow(k){if(this.n+k<=this.cap)return;const old=this.cap;while(this.n+k>this.cap)this.cap*=2;
    const g=(a,T,m)=>{const b=new T(this.cap*m);b.set(a);return b};
    this.pos=g(this.pos,Float32Array,3);this.nrm=g(this.nrm,Int8Array,4);this.col=g(this.col,Uint8Array,4);this.uv=g(this.uv,Int16Array,2);this.bake=g(this.bake,Uint8Array,4);{const b=new Uint16Array(this.cap*2).fill(65535);b.set(this.lm);this.lm=b}if(this.smp)this.smp=g(this.smp,Float32Array,3)}
  at(x,y,z,yaw,fn){const[c,s,tx,ty,tz]=this.T;this.stack.push(this.T);const c2=Math.cos(yaw),s2=Math.sin(yaw);
    this.T=[c*c2-s*s2,s*c2+c*s2,tx+x*c+z*s,ty+y,tz-x*s+z*c];fn(this);this.T=this.stack.pop()}
  wp(x,y,z){const T=this.T;return[T[2]+x*T[0]+z*T[1],T[3]+y,T[4]-x*T[1]+z*T[0]]}
  wyaw(a){return a+Math.atan2(this.T[1],this.T[0])}
  chunk(x,z){const g=this.cat[0]==='f'?10:this.cat==='k'||this.cat==='h'?130:20,k=this.key||this.cat+'_'+Math.floor(x/g)+','+Math.floor(z/g);let c=this.chunks.get(k);
    if(!c){c={k,cat:this.key?this.key.split(':')[0]:this.cat,idx:[],bb:[1e9,1e9,1e9,-1e9,-1e9,-1e9]};this.chunks.set(k,c)}return c}
  vert(c,x,y,z,nx,ny,nz,sway,col,layer,u,v,em=0,grp=0,sx=x,sy=y,sz=z){const T=this.T,i=this.n++,wx=T[2]+x*T[0]+z*T[1],wy=T[3]+y,wz=T[4]-x*T[1]+z*T[0];
    this.pos[i*3]=wx;this.pos[i*3+1]=wy;this.pos[i*3+2]=wz;
    const a=nx*T[0]+nz*T[1],b=-nx*T[1]+nz*T[0];this.nrm[i*4]=a*127;this.nrm[i*4+1]=ny*127;this.nrm[i*4+2]=b*127;this.nrm[i*4+3]=sway*127;
    this.col[i*4]=clamp(col[0])*255;this.col[i*4+1]=clamp(col[1])*255;this.col[i*4+2]=clamp(col[2])*255;this.col[i*4+3]=layer;
    if(layer===250||layer===236){this.uv[i*2]=u*32767;this.uv[i*2+1]=v*32767}else{this.uv[i*2]=clamp(u*256,-32767,32767);this.uv[i*2+1]=clamp(v*256,-32767,32767)}
    this.bake[i*4]=255;this.bake[i*4+1]=0;this.bake[i*4+2]=grp;this.bake[i*4+3]=em;
    const B=c.bb;if(wx<B[0])B[0]=wx;if(wy<B[1])B[1]=wy;if(wz<B[2])B[2]=wz;if(wx>B[3])B[3]=wx;if(wy>B[4])B[4]=wy;if(wz>B[5])B[5]=wz;
    if(this.smp){this.smp[i*3]=T[2]+sx*T[0]+sz*T[1];this.smp[i*3+1]=T[3]+sy;this.smp[i*3+2]=T[4]-sx*T[1]+sz*T[0]}
    return i}
  // bidang: p titik asal, u & v vektor sisi; normal = u x v
  // cermin sungguhan: bidang yang memantulkan ruangan di depannya (Gfx.pantul). Letaknya dicatat di koordinat dunia: titik tengah, arah hadap, setengah lebar, setengah tinggi
  catatCermin(p,u,v){if(this.diam)return;const[c,s,tx,ty,tz]=this.T,m=[0,1,2].map(i=>p[i]+(u[i]+v[i])/2),n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],l=Math.hypot(...n)||1;(this.mir??=[]).push([tx+m[0]*c+m[2]*s,ty+m[1],tz-m[0]*s+m[2]*c,(n[0]*c+n[2]*s)/l,n[1]/l,(-n[0]*s+n[2]*c)/l,Math.hypot(...u)/2,Math.hypot(...v)/2])}
  cermin(p,u,v,col=[.92,.95,.95]){this.catatCermin(p,u,v);return this.quad(p,u,v,col,{t:L.cermin,tess:0})}
  quad(p,u,v,col,o={}){if(this.diam)return 0;let layer=o.t??AUTO.get(col)??0;const ul=Math.hypot(...u),vl=Math.hypot(...v);if(!o.uv&&!o.fit&&layer<236){const S=o.s??SC[layer]??.5,k=Math.ceil(ul*S/110),q=Math.ceil(vl*S/110);if(k>1||q>1){for(let i=0;i<k;i++)for(let j=0;j<q;j++)this.quad([0,1,2].map(a=>p[a]+u[a]*i/k+v[a]*j/q),u.map(a=>a/k),v.map(a=>a/q),col,o);return}}let te=o.tess??1.6;if(ul<1e-4||vl<1e-4)return;
    // bidang struktur memakai lightmap (AO & cahaya per texel), sisanya cahaya per titik
    const lit=te&&!this.nolm&&layer<232&&!this.key&&ul*vl>.3&&o.lm!==0;if(lit)te=9;const swp=(layer===3||layer===28)&&vl>ul*1.15;
    const nu=te?Math.max(1,Math.min(80,Math.round(ul/te))):1,nv=te?Math.max(1,Math.min(80,Math.round(vl/te))):1;
    let nx=u[1]*v[2]-u[2]*v[1],ny=u[2]*v[0]-u[0]*v[2],nz=u[0]*v[1]-u[1]*v[0];const l=1/Math.hypot(nx,ny,nz);nx*=l;ny*=l;nz*=l;
    this.grow((nu+1)*(nv+1));const w=this.wp(p[0]+(u[0]+v[0])/2,0,p[2]+(u[2]+v[2])/2),c=this.chunk(w[0],w[2]);
    const s=(o.s??SC[layer]??.5),rnd=(layer===3||layer===0||layer===28)&&!o.fit?(Math.abs(p[0]*7.31+p[1]*3.17+p[2]*5.77+ul*11.3)%1):0,ux=u[0]/ul,uy=u[1]/ul,uz=u[2]/ul,vx=v[0]/vl,vy=v[1]/vl,vz=v[2]/vl;
    let bu=(p[0]*ux+p[1]*uy+p[2]*uz)*s,bv=(p[0]*vx+p[1]*vy+p[2]*vz)*s;bu-=Math.floor(bu);bv-=Math.floor(bv);if(o.fit){bu=0;bv=0}
    const R=o.uv,base=this.n,mu=Math.min(.14,ul*.3)/ul,mv=Math.min(.14,vl*.3)/vl;
    for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){const a=i/nu,b=j/nv,sa=clamp(a,mu,1-mu),sb=clamp(b,mv,1-mv);
      let U=R?lerp(R[0],R[2],a):bu+a*ul*s+rnd,V=R?lerp(R[3],R[1],b):bv+b*vl*s+rnd*3.3%1;if(swp){const q=U;U=V;V=q}
      this.vert(c,p[0]+u[0]*a+v[0]*b,p[1]+u[1]*a+v[1]*b,p[2]+u[2]*a+v[2]*b,nx,ny,nz,o.sway?(o.sway<0?-a:o.sway):0,col,layer,U,V,o.em||0,o.grp||0,
        p[0]+u[0]*sa+v[0]*sb,p[1]+u[1]*sa+v[1]*sb,p[2]+u[2]*sa+v[2]*sb)}
    for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){const a=base+j*(nu+1)+i,b=a+1,d=a+nu+1,e=d+1;(i+j)&1?c.idx.push(a,b,d,b,e,d):c.idx.push(a,b,e,a,e,d)}
    if(lit){const T=this.T,rt=a=>[a[0]*T[0]+a[2]*T[1],a[1],-a[0]*T[1]+a[2]*T[0]],d=o.ld??this.lmd*(this.cat==='g0'?2:9),W=Math.max(3,Math.min(1020,Math.ceil(ul*d)+1)),H=Math.max(3,Math.min(1020,Math.ceil(vl*d)+1));this.lq.push({p:this.wp(...p),u:rt(u),v:rt(v),n:rt([nx,ny,nz]),W,H,base,nu,nv})}
    else if(this.smp)this.faces.push([base,nu+1,nv+1]);return base}
  sign(p,u,v,id,o={}){const r=this.atlas.map[id];if(!r)throw Error('sign '+id);return this.quad(p,u,v,o.c||[1,1,1],{t:250,uv:r.uv,tess:0,...o})}
  coll(x0,y0,z0,x1,y1,z1,f=1){const a=this.wp(x0,y0,z0),b=this.wp(x1,y1,z1);const c=this.wp(x0,y0,z1),d=this.wp(x1,y0,z0);
    const X=[a[0],b[0],c[0],d[0]],Z=[a[2],b[2],c[2],d[2]];this.cols.push([Math.min(...X),a[1],Math.min(...Z),Math.max(...X),b[1],Math.max(...Z),f])}
  // kotak. o: t tekstur, skip sisi yang tidak terlihat (nsewtb), c2 warna per sisi, nc tanpa tabrakan, cam=1 menghalangi kamera
  box(x0,y0,z0,x1,y1,z1,col,o={}){if(this.kasar)this.ks(x0,y0,z0,x1,y1,z1,o.c2?.t||col,o.em);const dx=x1-x0,dy=y1-y0,dz=z1-z0,sk=o.skip||'',q={t:o.t,s:o.s,tess:o.tess,em:o.em,grp:o.grp},C=o.c2||{};
    if(!sk.includes('t'))this.quad([x0,y1,z1],[dx,0,0],[0,0,-dz],C.t||col,q);
    if(!sk.includes('b'))this.quad([x0,y0,z0],[dx,0,0],[0,0,dz],C.b||col,q);
    if(!sk.includes('s'))this.quad([x0,y0,z1],[dx,0,0],[0,dy,0],C.s||col,q);
    if(!sk.includes('n'))this.quad([x1,y0,z0],[-dx,0,0],[0,dy,0],C.n||col,q);
    if(!sk.includes('e'))this.quad([x1,y0,z1],[0,0,-dz],[0,dy,0],C.e||col,q);
    if(!sk.includes('w'))this.quad([x0,y0,z0],[0,0,dz],[0,dy,0],C.w||col,q);
    if(!o.nc&&!this.nocol)this.coll(x0,y0,z0,x1,y1,z1,o.cam?3:1);
    if(this.smp&&!o.no&&!(this.key||'').startsWith('d:')&&Math.max(dx*dy,dy*dz,dx*dz)>.035){const a=this.wp(x0,y0,z0),b=this.wp(x1,y1,z1),c=this.wp(x0,y0,z1),d=this.wp(x1,y0,z0);
      const X=[a[0],b[0],c[0],d[0]],Z=[a[2],b[2],c[2],d[2]];this.occ.push([Math.min(...X),a[1],Math.min(...Z),Math.max(...X),b[1],Math.max(...Z)])}}
  // catat bentuk kasar satu kotak dalam koordinat dunia
  ks(x0,y0,z0,x1,y1,z1,c,em){const dx=x1-x0,dy=y1-y0,dz=z1-z0;if(Math.max(dx*dy,dy*dz,dx*dz)<.07)return;const a=this.wp(x0,y0,z0),b=this.wp(x1,y1,z1),d=this.wp(x0,y0,z1),e=this.wp(x1,y0,z0),X=[a[0],b[0],d[0],e[0]],Z=[a[2],b[2],d[2],e[2]];this.kasar.push([Math.min(...X),a[1],Math.min(...Z),Math.max(...X),b[1],Math.max(...Z),c,em])}
  // kotak dari titik tengah-dasar
  cb(x,y,z,w,h,d,col,o){this.box(x-w/2,y,z-d/2,x+w/2,y+h,z+d/2,col,{tess:0,...o})}
  // tabung sepanjang titik-titik
  tube(pts,rad,seg,col,o={}){if(this.diam)return;const layer=o.t??0,n=pts.length;this.grow((seg+1)*n+2*(seg+2));const w=this.wp(...pts[0]),c=this.chunk(w[0],w[2]);const base=this.n;let len=0;const s=o.s??SC[layer]??1;
    for(let i=0;i<n;i++){const a=pts[Math.max(0,i-1)],b=pts[Math.min(n-1,i+1)];let d=[b[0]-a[0],b[1]-a[1],b[2]-a[2]];const l=1/Math.hypot(...d);d=d.map(k=>k*l);
      const h=Math.abs(d[1])>.9?[1,0,0]:[0,1,0];let e=[d[1]*h[2]-d[2]*h[1],d[2]*h[0]-d[0]*h[2],d[0]*h[1]-d[1]*h[0]];const m=1/Math.hypot(...e);e=e.map(k=>k*m);
      const f=[d[1]*e[2]-d[2]*e[1],d[2]*e[0]-d[0]*e[2],d[0]*e[1]-d[1]*e[0]],r=Array.isArray(rad)?rad[i]:rad,p=pts[i];if(i)len+=Math.hypot(p[0]-pts[i-1][0],p[1]-pts[i-1][1],p[2]-pts[i-1][2]);
      for(let j=0;j<=seg;j++){const t=j/seg*TAU,C=Math.cos(t),S=Math.sin(t),nx=e[0]*C+f[0]*S,ny=e[1]*C+f[1]*S,nz=e[2]*C+f[2]*S;
        this.vert(c,p[0]+nx*r,p[1]+ny*r,p[2]+nz*r,nx,ny,nz,o.sway||0,col,layer,j/seg*Math.max(1,Math.round(TAU*r*s)),len*s,o.em||0,o.grp||0,p[0]+nx*(r+.05),p[1]+ny*(r+.05),p[2]+nz*(r+.05))}}
    for(let i=0;i<n-1;i++)for(let j=0;j<seg;j++){const a=base+i*(seg+1)+j,b=a+1,d=a+seg+1,e=d+1;c.idx.push(a,b,d,b,e,d)}
    if(o.caps)for(const i of[0,n-1]){const p=pts[i],q=pts[i?n-2:1];let d=[p[0]-q[0],p[1]-q[1],p[2]-q[2]];const l=1/Math.hypot(...d);d=d.map(k=>k*l);
      const ce=this.vert(c,...p,...d,0,col,layer,.5,.5,o.em||0,o.grp||0,p[0]+d[0]*.05,p[1]+d[1]*.05,p[2]+d[2]*.05),st=this.n;for(let j=0;j<=seg;j++){const k=base+i*(seg+1)+j;const T=this.T;this.stack.push(T);this.T=[1,0,0,0,0];
        this.vert(c,this.pos[k*3],this.pos[k*3+1],this.pos[k*3+2],d[0]*T[0]+d[2]*T[1],d[1],-d[0]*T[1]+d[2]*T[0],0,col,layer,.5+.4*Math.cos(j/seg*TAU),.5+.4*Math.sin(j/seg*TAU),o.em||0,o.grp||0);this.T=this.stack.pop()}
      for(let j=0;j<seg;j++)i?c.idx.push(ce,st+j,st+j+1):c.idx.push(ce,st+j+1,st+j)}}
  cyl(x,y,z,r,h,col,o={}){const r2=o.r2??r;this.tube([[x,y,z],[x,y+h,z]],[r,r2],o.seg||10,col,{caps:1,...o});if(!o.nc&&!this.nocol&&r>.04)this.coll(x-r*.8,y,z-r*.8,x+r*.8,y+h,z+r*.8,1);
    if(this.smp&&!o.no&&r*h>.15&&!(this.key||'').startsWith('d:')){const w=this.wp(x,y,z);this.occ.push([w[0]-r*.7,w[1],w[2]-r*.7,w[0]+r*.7,w[1]+h,w[2]+r*.7])}}
  // cincin (ban, bingkai bundar) di bidang XY setempat, sumbu z
  torus(x,y,z,R,r,n,m,col,o={}){if(this.diam)return;const layer=o.t??0;this.grow((n+1)*(m+1));const w=this.wp(x,y,z),c=this.chunk(w[0],w[2]),b=this.n;for(let i=0;i<=n;i++){const a=i/n*TAU,ca=Math.cos(a),sa=Math.sin(a);for(let j=0;j<=m;j++){const e=j/m*TAU,q=Math.cos(e),k=Math.sin(e),R1=R+q*r;this.vert(c,x+ca*R1,y+sa*R1,z+k*r*(o.f||1),ca*q,sa*q,k,0,col,layer,i/n*4,j/m,0,0,x+ca*(R1+q*.03),y+sa*(R1+q*.03),z+k*(r+.03))}}for(let i=0;i<n;i++)for(let j=0;j<m;j++){const a=b+i*(m+1)+j,d=a+m+1;c.idx.push(a,d,a+1,a+1,d,d+1)}}
  // permukaan licin dari deretan penampang superelips. ax 'y' (penampang mendatar) atau 'z' (memanjang ke depan). ring: [t, pusat1, pusat2, jari1, jari2, pangkat]
  loft(R,seg,col,o={}){if(this.diam)return;const layer=o.t??0,n=R.length,Y=o.ax!=='z',s=o.s??SC[layer]??1,P=[],A=[];for(const r of R){const pw=r[5]??o.pw??2;for(let j=0;j<=seg;j++){const a=j/seg*TAU+(o.rot||0),C=Math.sin(a),S=Math.cos(a),k=1/Math.pow(Math.pow(Math.abs(C),pw)+Math.pow(Math.abs(S),pw),1/pw),u=r[1]+C*r[3]*k,v=r[2]+S*r[4]*k;P.push(Y?[u,r[0],v]:[-u+2*r[1],v,r[0]]);A.push(j/seg*TAU*(r[3]+r[4])*.5*s)}}
    this.grow(P.length+2*seg+6);const w=this.wp(...P[0]),c=this.chunk(w[0],w[2]),N=P.map(()=>[0,0,0]),F=[],q=seg+1;for(let i=0;i<n-1;i++)for(let j=0;j<seg;j++){const a=i*q+j,b=a+1,d=a+q,e=d+1;F.push([a,b,d],[b,e,d])}
    for(const f of F){const[a,b,d]=f.map(i=>P[i]),u=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],v=[d[0]-a[0],d[1]-a[1],d[2]-a[2]],m=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];for(const i of f)for(let k=0;k<3;k++)N[i][k]+=m[k]}
    for(let i=0;i<n;i++){const a=N[i*q],b=N[i*q+seg];for(let k=0;k<3;k++)a[k]=b[k]=a[k]+b[k]}const base=this.n;let len=0;for(let i=0;i<n;i++){if(i)len+=Math.hypot(R[i][0]-R[i-1][0],R[i][3]-R[i-1][3])*s;for(let j=0;j<q;j++){const k=i*q+j,p=P[k],m=N[k],l=1/(Math.hypot(...m)||1);this.vert(c,...p,m[0]*l,m[1]*l,m[2]*l,0,R[i][6]||col,layer,A[k],len,o.em||0,o.grp||0,p[0]+m[0]*l*.03,p[1]+m[1]*l*.03,p[2]+m[2]*l*.03)}}
    for(const f of F)c.idx.push(base+f[0],base+f[1],base+f[2]);for(const e of[0,n-1]){if(e?o.cap1===0:o.cap0===0)continue;const r=R[e],d=e?1:-1,nn=Y?[0,d,0]:[0,0,d],pc=Y?[r[1],r[0],r[2]]:[r[1],r[2],r[0]],ce=this.vert(c,...pc,...nn,0,r[6]||col,layer,.5,.5,o.em||0,o.grp||0),st=this.n;for(let j=0;j<=seg;j++)this.vert(c,...((e?o.cap1:o.cap0)===2?pc:P[e*q+j])/* 2 = ujungnya terbuka, jumlah titik tetap (data cahaya mengikuti urutan titik) */,...nn,0,r[6]||col,layer,(P[e*q+j][0])*s,(Y?P[e*q+j][2]:P[e*q+j][1])*s,o.em||0,o.grp||0);for(let j=0;j<seg;j++)e?c.idx.push(ce,st+j,st+j+1):c.idx.push(ce,st+j+1,st+j)}}
  // kotak dengan sudut & bibir tumpul. ax 'z' = bibir di sisi depan (sandaran kursi, bantal)
  rbox(x0,y0,z0,x1,y1,z1,r,col,o={}){if(this.kasar)this.ks(x0,y0,z0,x1,y1,z1,col,o.em);if(o.ax==='z'){return this._rb(x0,-y1,z0,x1,-y0,z1,r,col,o,(x,y,z)=>[x,-z,y])}this._rb(x0,z0,y0,x1,z1,y1,r,col,o,(x,y,z)=>[x,y,z]);if(o.coll)this.coll(x0,y0,z0,x1,y1,z1,1);if(this.smp&&!o.no&&!(this.key||'').startsWith('d:')&&Math.max((x1-x0)*(z1-z0),(x1-x0)*(y1-y0))>.05){const a=this.wp(x0,y0,z0),b=this.wp(x1,y1,z1),c=this.wp(x0,y0,z1),d=this.wp(x1,y0,z0),X=[a[0],b[0],c[0],d[0]],Zz=[a[2],b[2],c[2],d[2]];this.occ.push([Math.min(...X)+r*.3,a[1],Math.min(...Zz)+r*.3,Math.max(...X)-r*.3,b[1]-r*.3,Math.max(...Zz)-r*.3])}}
  _rb(x0,z0,y0,x1,z1,y1,r,col,o,M){if(this.diam)return;r=Math.min(r,(x1-x0)/2-.001,(z1-z0)/2-.001);const e=Math.min(o.e??r*.75,r,(y1-y0)*(o.both?.48:.8)),layer=o.t??AUTO.get(col)??0,s=o.s??SC[layer]??1,K=o.k||2,C=[[x1-r,z1-r,0],[x0+r,z1-r,1],[x0+r,z0+r,2],[x1-r,z0+r,3]],ring=[];let per=0,pp=null;for(const[cx,cz,q]of C)for(let i=0;i<=K;i++){const a=(q+i/K)*PI/2,dx=Math.cos(a),dz=Math.sin(a);if(pp)per+=Math.hypot(cx+dx*r-pp[0],cz+dz*r-pp[1]);pp=[cx+dx*r,cz+dz*r];ring.push([cx,cz,dx,dz,per])}ring.push([...ring[0].slice(0,4),per+z1-z0-2*r]);
    const m=ring.length,H=[];if(o.both)H.push([y0,1,-1],[y0+e*.3,.3,-.7],[y0+e,0,0]);else H.push([y0,0,0]);H.push([y1-e,0,0],[y1-e*.3,.3,.7],[y1,1,1]);this.grow(m*H.length+m*2+4);const w0=this.wp(...M(x0,y0,z0)),c=this.chunk(w0[0],w0[2]),base=this.n;
    const V=(x,y,z,nx,ny,nz,u,v)=>{const p=M(x,y,z),n=M(nx,ny,nz);return this.vert(c,...p,...n,0,col,layer,u,v,o.em||0,o.grp||0,p[0]+n[0]*.03,p[1]+n[1]*.03,p[2]+n[2]*.03)},T=(a,b,d)=>c.idx.push(a,d,b);
    const swp=layer===3&&(z1-z0)>(x1-x0)*1.1;for(const[y,ins,ny]of H)for(const[cx,cz,dx,dz,u]of ring){const q=r-e*ins,h=Math.sqrt(Math.max(0,1-ny*ny));V(cx+dx*q,y,cz+dz*q,dx*h,ny,dz*h,u*s,y*s)}
    for(let i=0;i<H.length-1;i++)for(let j=0;j<m-1;j++){const a=base+i*m+j,b=a+1,d=a+m,f=d+1;T(a,b,d);T(b,f,d)}
    const cap=(y,ny,q)=>{const ce=V((x0+x1)/2,y,(z0+z1)/2,0,ny,0,0,0),st=this.n;const uv=(x,z)=>swp?[z*s,x*s]:[x*s,z*s];{const t=uv((x0+x1)/2,(z0+z1)/2);this.uv[ce*2]=clamp(t[0]*256,-32767,32767);this.uv[ce*2+1]=clamp(t[1]*256,-32767,32767)}for(const[cx,cz,dx,dz]of ring){const X=cx+dx*q,Z=cz+dz*q,t=uv(X,Z);V(X,y,Z,0,ny,0,t[0],t[1])}for(let j=0;j<m-1;j++)ny>0?T(ce,st+j,st+j+1):T(ce,st+j+1,st+j)};cap(y1,1,r-e);if(o.both||o.bot)cap(y0,-1,o.both?r-e:r)}
  // bola bergelombang untuk dedaunan / benda bulat
  blob(x,y,z,rx,ry,rz,col,o={}){if(this.diam)return;const d=o.det??2,V=ico(d),s=o.seed??Math.floor(this.r()*1e4),am=o.am??.18,layer=o.t??10;this.grow(V.v.length*2);const w=this.wp(x,y,z),c=this.chunk(w[0],w[2]),base=this.n,rep=Math.max(1,Math.round(rx*TAU*1.15)),us=[];
    const put=(p,add)=>{const u=(Math.atan2(p[2],p[0])/TAU+.5)*rep+add;if(!add)us.push(u);const k=1+am*(Math.sin(p[0]*5+s)*Math.sin(p[1]*4.3+s*1.7)*Math.sin(p[2]*5.7+s*.6)+.5*Math.sin(p[0]*11+s*2.1)*Math.sin(p[2]*10+s));
      let nx=p[0]/rx,ny=p[1]/ry,nz=p[2]/rz;const l=1/Math.hypot(nx,ny,nz);nx*=l;ny*=l;nz*=l;const sh=o.flat?1:.72+.28*(p[1]*.5+.5)+(k-1)*.9;
      this.vert(c,x+p[0]*rx*k,y+p[1]*ry*k,z+p[2]*rz*k,nx,ny,nz,o.sway??.35,[col[0]*sh,col[1]*sh,col[2]*sh],layer,u,p[1]*ry*1.15+s%7*.13,o.em||0,o.grp||0,x+p[0]*rx*(k+.12),y+p[1]*ry*(k+.12),z+p[2]*rz*(k+.12))};for(const p of V.v)put(p,0);const dup={};
    for(const f of V.f){const m=Math.max(us[f[0]],us[f[1]],us[f[2]]);c.idx.push(...f.map(i=>{if(m-us[i]<rep*.5)return base+i;if(dup[i]==null){dup[i]=this.n;put(V.v[i],rep)}return dup[i]}))}
    if(this.smp&&!o.no&&rx>.35){const q=.62;this.occ.push([w[0]-rx*q,w[1]-ry*q,w[2]-rz*q,w[0]+rx*q,w[1]+ry*q,w[2]+rz*q])}}
  // atap pelana. axis 'x' = bubungan sepanjang x
  gable(x0,z0,x1,z1,y,h,axis,col,o={}){const q={t:7,tess:2.4,...o},g=o.gc||[.93,.9,.82];
    if(axis==='x'){const zm=(z0+z1)/2;this.quad([x0,y,z1],[x1-x0,0,0],[0,h,zm-z1],col,q);this.quad([x1,y,z0],[x0-x1,0,0],[0,h,zm-z0],col,q);
      this.quad([x1,y-.02,z1],[x0-x1,0,0],[0,h,zm-z1],[.55,.42,.32],{t:3,tess:3});this.quad([x0,y-.02,z0],[x1-x0,0,0],[0,h,zm-z0],[.55,.42,.32],{t:3,tess:3});
      this.tri([x0+.5,y,z1-.5],[x0+.5,y,z0+.5],[x0+.5,y+h*.92,zm],g,1);this.tri([x1-.5,y,z0+.5],[x1-.5,y,z1-.5],[x1-.5,y+h*.92,zm],g,1);this.tube([[x0,y+h,zm],[x1,y+h,zm]],.1,6,col,{t:7})}
    else{const xm=(x0+x1)/2;this.quad([x1,y,z1],[0,0,z0-z1],[xm-x1,h,0],col,q);this.quad([x0,y,z0],[0,0,z1-z0],[xm-x0,h,0],col,q);
      this.quad([x1,y-.02,z0],[0,0,z1-z0],[xm-x1,h,0],[.55,.42,.32],{t:3,tess:3});this.quad([x0,y-.02,z1],[0,0,z0-z1],[xm-x0,h,0],[.55,.42,.32],{t:3,tess:3});
      this.tri([x0+.5,y,z0+.5],[x1-.5,y,z0+.5],[xm,y+h*.92,z0+.5],g,1);this.tri([x1-.5,y,z1-.5],[x0+.5,y,z1-.5],[xm,y+h*.92,z1-.5],g,1);this.tube([[xm,y+h,z0],[xm,y+h,z1]],.1,6,col,{t:7})}
    if(this.smp){const a=this.wp(x0,y,z0),b=this.wp(x1,y,z1);this.occ.push([Math.min(a[0],b[0]),a[1]+.05,Math.min(a[2],b[2]),Math.max(a[0],b[0]),a[1]+h*.35,Math.max(a[2],b[2])])}}
  tri(a,b,d,col,both,t=2){if(this.diam)return;this.grow(6);const w=this.wp(a[0],0,a[2]),c=this.chunk(w[0],w[2]);const u=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],v=[d[0]-a[0],d[1]-a[1],d[2]-a[2]];
    let n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];const l=1/Math.hypot(...n);n=n.map(k=>-k*l);
    const cx=(a[0]+b[0]+d[0])/3,cy=(a[1]+b[1]+d[1])/3,cz=(a[2]+b[2]+d[2])/3;
    for(const s of both?[1,-1]:[1]){const N=n.map(k=>k*s),i=this.n;for(const p of[a,b,d])this.vert(c,...p,...N,0,col,t,(p[0]+p[2])*.25,p[1]*.25,0,0,lerp(p[0],cx,.2)+N[0]*.05,lerp(p[1],cy,.2),lerp(p[2],cz,.2)+N[2]*.05);s>0?c.idx.push(i,i+2,i+1):c.idx.push(i,i+1,i+2)}}
  grass(x,z,h,col,rice){const r=this.r;this.card(rice?'q':'r',rice?7:h>.3?5:4,x,0,z,(r()-.5)*.3,1,(r()-.5)*.3,h*(1.05+r()*.5),[col[0]*(.9+r()*.3),col[1]*(.92+r()*.24),col[2]*(.86+r()*.24)],1)}
  // satu kartu daun/rumput (digambar dengan instancing). k = sel atlas tanaman
  card(cls,k,x,y,z,nx,ny,nz,size,col,sway=.5){const w=this.wp(x,y,z),g=cls==='r'||cls==='q'?10:20,key=cls+'_'+Math.floor(w[0]/g)+','+Math.floor(w[2]/g);let c=this.ins.get(key);if(!c)this.ins.set(key,c={k:key,cls,a:[],bb:[1e9,1e9,1e9,-1e9,-1e9,-1e9]});const T=this.T,l=1/(Math.hypot(nx,ny,nz)||1);c.a.push([w[0],w[1],w[2],(nx*T[0]+nz*T[1])*l,ny*l,(-nx*T[1]+nz*T[0])*l,this.r(),size,this.r(),col[0],col[1],col[2],k,sway]);const B=c.bb;for(let i=0;i<3;i++){B[i]=Math.min(B[i],w[i]-size);B[i+3]=Math.max(B[i+3],w[i]+size)}}
  // semua kartu -> satu buffer; urutan diacak supaya LOD cukup memotong jumlahnya
  instances(){let n=0;for(const c of this.ins.values())n+=c.a.length;const F=new Float32Array(n*6),U=new Uint8Array(F.buffer),I=new Int8Array(F.buffer),out=[];let i=0;const r=rng(31);for(const c of this.ins.values()){const a=c.a;for(let k=a.length-1;k>0;k--){const j=Math.floor(r()*(k+1));[a[k],a[j]]=[a[j],a[k]]}out.push({k:c.k,cls:c.cls,bb:c.bb,off:i,n:a.length});for(const e of a){const b=i*24;F[i*6]=e[0];F[i*6+1]=e[1];F[i*6+2]=e[2];I[b+12]=e[3]*127;I[b+13]=e[4]*127;I[b+14]=e[5]*127;I[b+15]=(e[6]*2-1)*127;U[b+16]=clamp(e[9])*255;U[b+17]=clamp(e[10])*255;U[b+18]=clamp(e[11])*255;U[b+19]=e[12];U[b+20]=clamp(e[7]/4)*255;U[b+21]=clamp(e[13])*255;U[b+22]=255;U[b+23]=0;i++}c.a=null}return{n,buf:F,chunks:out}}
  // susun semua petak lightmap ke satu atlas
  packLM(){const Q=this.lq.slice().sort((a,b)=>b.H-a.H||b.W-a.W),S=2048;let x=1,y=1,h=0;for(const q of Q){if(x+q.W+1>S){x=1;y+=h+1;h=0}q.x=x;q.y=y;x+=q.W+1;h=Math.max(h,q.H)}const Hh=Math.ceil((y+h+1)/4)*4;for(const q of Q)for(let j=0;j<=q.nv;j++)for(let i=0;i<=q.nu;i++){const k=q.base+j*(q.nu+1)+i;this.lm[k*2]=(q.x+.5+(q.W-1)*i/q.nu)/S*65535;this.lm[k*2+1]=(q.y+.5+(q.H-1)*j/q.nv)/Hh*65535}return this.LM={w:S,h:Hh,q:this.lq}}
  finish(){this.packLM();let k=0;for(const c of this.chunks.values())k+=c.idx.length;const I=new Uint32Array(k);k=0;const out=[];
    for(const c of this.chunks.values()){I.set(c.idx,k);out.push({k:c.k,cat:c.cat,bb:c.bb,off:k*4,n:c.idx.length});k+=c.idx.length;c.idx=null}
    return{n:this.n,lm:this.lm,pos:this.pos,nrm:this.nrm,col:this.col,uv:this.uv,bake:this.bake,idx:I,chunks:out}}
}
// Batas tebal bagian (meter). Tiap potongan menyimpan bagian yang tebal lebih dulu, jadi dari jauh cukup digambar awalnya saja:
// bingkai jendela 4 cm di gedung sejauh 60 m tebalnya kurang dari setengah piksel.
export const TEBAL=[.25,.12,.06,.03];
const kelas=b=>b>=.25?0:b>=.12?1:b>=.06?2:b>=.03?3:4;
// Urutkan bagian di dalam tiap potongan menurut kelas tebalnya; urutan di dalam satu kelas tidak berubah. c.r[k] = banyaknya indeks sampai kelas k.
// Satu bagian (satu bidang, pipa, atau tutupnya) selalu dibuat dengan titik baru yang berurutan, jadi batasnya terbaca dari nomor titiknya.
function urutTebal(m){const I=m.idx,P=m.pos;let mak=0;for(const c of m.chunks)mak=Math.max(mak,c.n);const T=new Uint32Array(mak),A=[],K=[];
  for(const c of m.chunks){if('gad'.includes(c.cat)||c.cat==='g0')continue;const o=c.off/4,e=o+c.n;A.length=K.length=0;let lo=0,hi=-1;
    const tutup=()=>{let x0=1e9,y0=1e9,z0=1e9,x1=-1e9,y1=-1e9,z1=-1e9;for(let v=lo;v<=hi;v++){const x=P[v*3],y=P[v*3+1],z=P[v*3+2];if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y;if(z<z0)z0=z;if(z>z1)z1=z}const a=x1-x0,b=y1-y0,d=z1-z0;K.push(kelas(a+b+d-Math.max(a,b,d)-Math.min(a,b,d)))};
    for(let i=o;i<e;i+=3){const a=I[i],b=I[i+1],d=I[i+2],n=a<b?a<d?a:d:b<d?b:d,x=a>b?a>d?a:d:b>d?b:d;if(n>hi){if(hi>=0)tutup();A.push(i);lo=n;hi=x}else{if(n<lo)lo=n;if(x>hi)hi=x}}if(hi<0)continue;tutup();A.push(e);
    const r=[0,0,0,0,0];for(let k=0;k<K.length;k++)r[K[k]]+=A[k+1]-A[k];for(let k=1;k<5;k++)r[k]+=r[k-1];c.r=r;if(r[0]===c.n)continue;const q=[0,r[0],r[1],r[2],r[3]];
    for(let k=0;k<K.length;k++){const g=K[k];for(let i=A[k];i<A[k+1];i++)T[q[g]++]=I[i]}I.set(T.subarray(0,c.n),o)}}
// Susun ulang titik menurut urutan pemakaiannya di daftar segitiga, supaya titik milik satu potongan berdampingan di memori.
// GPU Mali keluarga Bifrost (misalnya G52) menyediakan memori untuk SEMUA titik di antara indeks terkecil dan terbesar sebuah gambar, terpakai atau tidak.
// Titik yang tersebar membuatnya menyiapkan belasan juta titik kosong per frame. Bentuk, warna, dan cahayanya tidak berubah sedikit pun.
export function rapatkan(m){for(const c of m.chunks){const o=c.off/4;let a=4e9,b=0;for(let i=o;i<o+c.n;i++){const v=m.idx[i];if(v<a)a=v;if(v>b)b=v}c.a0=a;c.a1=b}urutTebal(m);const I=m.idx,N=m.n,P=new Int32Array(N).fill(-1);let k=0;for(let i=0;i<I.length;i++){const v=I[i];let q=P[v];if(q<0)q=P[v]=k++;I[i]=q}
  const U=new Uint32Array(k);for(let v=0;v<N;v++)if(P[v]>=0)U[P[v]]=v;
  // posisi 3 angka per titik; atribut lain pas 4 bita per titik, jadi dipindah sekaligus sebagai satu bilangan
  const p=m.pos,b=new Float32Array(k*3);for(let i=0,o=0;i<k;i++){const s=U[i]*3;b[o++]=p[s];b[o++]=p[s+1];b[o++]=p[s+2]}m.pos=b;
  for(const n of['nrm','col','uv','bake','lm']){const a=m[n];if(!a)continue;const s=new Uint32Array(a.buffer,a.byteOffset,N),d=new Uint32Array(k);for(let i=0;i<k;i++)d[i]=s[U[i]];m[n]=new a.constructor(d.buffer)}
  m.n=k;return m}
// warna khas otomatis memakai bahan yang cocok (diisi kit.js)
export const AUTO=new Map();
const icoC={};
export function ico(d){if(icoC[d])return icoC[d];const t=(1+Math.sqrt(5))/2;let v=[[-1,t,0],[1,t,0],[-1,-t,0],[1,-t,0],[0,-1,t],[0,1,t],[0,-1,-t],[0,1,-t],[t,0,-1],[t,0,1],[-t,0,-1],[-t,0,1]].map(p=>{const l=1/Math.hypot(...p);return p.map(k=>k*l)});
  let f=[[0,11,5],[0,5,1],[0,1,7],[0,7,10],[0,10,11],[1,5,9],[5,11,4],[11,10,2],[10,7,6],[7,1,8],[3,9,4],[3,4,2],[3,2,6],[3,6,8],[3,8,9],[4,9,5],[2,4,11],[6,2,10],[8,6,7],[9,8,1]];
  for(let i=1;i<d;i++){const m={},g=[],mid=(a,b)=>{const k=a<b?a+'_'+b:b+'_'+a;if(m[k]!=null)return m[k];const p=[0,1,2].map(q=>v[a][q]+v[b][q]),l=1/Math.hypot(...p);v.push(p.map(q=>q*l));return m[k]=v.length-1};
    for(const[a,b,c]of f){const x=mid(a,b),y=mid(b,c),z=mid(c,a);g.push([a,x,z],[b,y,x],[c,z,y],[x,y,z])}f=g}
  return icoC[d]={v,f}}

// ---------- Fisika: kapsul tegak melawan AABB, pakai grid 2 m ----------
// Bit 4: tidak bisa dinaiki dengan melangkah; kalau jatuh tepat di atasnya badan tetap tertahan, lalu bisa turun sendiri.
// STEP: beda tinggi yang bisa dinaiki tanpa lompat. Bit collider: 1 badan, 2 kamera, 4 tidak bisa dipijak (tanaman, motor, pagar).
export const STEP=.36;
export class Phys{
  constructor(cols,b){this.b=b;this.cs=2;this.w=Math.ceil((b[2]-b[0])/2);this.h=Math.ceil((b[3]-b[1])/2);this.g=Array.from({length:this.w*this.h},()=>[]);this.dyn=[];this.stamp=0;this.cols=[];for(const c of cols)this.add(c)}
  cell(x,z){return[clamp(Math.floor((x-this.b[0])/2),0,this.w-1),clamp(Math.floor((z-this.b[1])/2),0,this.h-1)]}
  add(c){c.s=0;this.cols.push(c);const[a,b]=this.cell(c[0],c[2]),[d,e]=this.cell(c[3],c[5]);for(let j=b;j<=e;j++)for(let i=a;i<=d;i++)this.g[j*this.w+i].push(c)}
  near(x,z,r,out=[]){out.length=0;const st=++this.stamp,[a,b]=this.cell(x-r,z-r),[d,e]=this.cell(x+r,z+r);for(let j=b;j<=e;j++)for(let i=a;i<=d;i++)for(const c of this.g[j*this.w+i])if(c.s!==st){c.s=st;if(c[0]<x+r&&c[3]>x-r&&c[2]<z+r&&c[5]>z-r)out.push(c)}
    for(const c of this.dyn)if(!c.off&&c[0]<x+r&&c[3]>x-r&&c[2]<z+r&&c[5]>z-r)out.push(c);return out}
  // tinggi pijakan tertinggi yang masih bisa dinaiki
  ground(x,z,r,y,step=STEP){let g=-1e9;for(const c of this.near(x,z,r,this._t||(this._t=[])))if(c[4]<=y+(c[6]&4?.06:step)&&c[4]>g){const dx=x-clamp(x,c[0],c[3]),dz=z-clamp(z,c[2],c[5]);if(c[6]&4?dx===0&&dz===0:dx*dx+dz*dz<=r*r)g=c[4]}return Math.max(g,0)}
  // pijakan yang benar-benar muat ditempati: naik ke atas benda hanya kalau kepala tidak menembus plafon
  pijak(x,z,r,y,h=1.6){const g=this.ground(x,z,r,y);return g>y+.05&&this.ceil(x,z,.2,g,h)<g+h-.02?this.ground(x,z,r,y,.02):g}
  // dorong keluar dari dinding; mengembalikan true kalau kena
  push(p,r,h,step=STEP,st=0,hard=0){let hit=false;for(let k=0;k<3;k++){let moved=false;for(const c of this.near(p.x,p.z,r,this._u||(this._u=[]))){if(st&&c.dy||hard&&c[6]&4||c[4]<=p.y+(c[6]&4?.06:step)||c[1]>=p.y+h)continue;
      const cx=clamp(p.x,c[0],c[3]),cz=clamp(p.z,c[2],c[5]);let dx=p.x-cx,dz=p.z-cz,d=dx*dx+dz*dz;if(d>=r*r)continue;moved=hit=true;
      if(d>1e-9){d=Math.sqrt(d);p.x=cx+dx/d*r;p.z=cz+dz/d*r}else{const a=p.x-c[0],b=c[3]-p.x,e=p.z-c[2],f=c[5]-p.z,m=Math.min(a,b,e,f);if(m===a)p.x=c[0]-r;else if(m===b)p.x=c[3]+r;else if(m===e)p.z=c[2]-r;else p.z=c[5]+r}}
    if(!moved)break}return hit}
  // masih bertumpuk dengan collider? (toleransi 4 mm)
  kena(p,r,h,step=STEP,st=0){const q=r-.004;for(const c of this.near(p.x,p.z,r,this._u||(this._u=[]))){if(st&&c.dy||c[4]<=p.y+(c[6]&4?.06:step)||c[1]>=p.y+h)continue;const dx=p.x-clamp(p.x,c[0],c[3]),dz=p.z-clamp(p.z,c[2],c[5]);if(dx*dx+dz*dz<q*q)return true}return false}
  // satu langkah: dorong keluar, dan kalau terjepit di antara dua benda jangan pernah menembus — coba geser per sumbu, lalu diam
  geser(p,dx,dz,r,h,step=STEP,st=0){const x=p.x,z=p.z,was=this.kena(p,r,h,step,st),lim=Math.hypot(dx,dz)+(was?.45:.12);const ok=(a,b)=>{p.x=x+a;p.z=z+b;const hit=this.push(p,r,h,step,st);return!hit||!this.kena(p,r,h,step,st)&&Math.hypot(p.x-x,p.z-z)<=lim};
    if(ok(dx,dz))return;if(dx&&dz&&(Math.abs(dx)>Math.abs(dz)?ok(dx,0)||ok(0,dz):ok(0,dz)||ok(dx,0)))return;p.x=x;p.z=z;if(was){this.push(p,r,h,step,st,1);if(Math.hypot(p.x-x,p.z-z)>.6){p.x=x;p.z=z}}}
  ceil(x,z,r,y,h){let m=1e9;for(const c of this.near(x,z,r,this._v||(this._v=[])))if(c[1]>=y+h-.3&&c[1]<m)m=c[1];return m}
  // sinar; mask 2 = hanya penghalang kamera/pandangan. Mengembalikan jarak.
  ray(ox,oy,oz,dx,dy,dz,max,mask=2,pad=0){let best=max;const n=Math.ceil(max/1.8);const st=++this.stamp;let last=-1;const test=c=>{let t0=0,t1=best;
      for(let a=0;a<3;a++){const o=a===0?ox:a===1?oy:oz,d=a===0?dx:a===1?dy:dz,lo=c[a]-pad,hi=c[a+3]+pad;if(Math.abs(d)<1e-7){if(o<lo||o>hi)return;continue}let p=(lo-o)/d,q=(hi-o)/d;if(p>q){const s=p;p=q;q=s}if(p>t0)t0=p;if(q<t1)t1=q;if(t0>t1)return}
      if(t0<best)best=t0};
    for(let i=0;i<=n;i++){const t=Math.min(max,i*1.8);if(t>best+2)break;const[a,b]=this.cell(ox+dx*t,oz+dz*t);for(let j=-1;j<=1;j++)for(let k=-1;k<=1;k++){const x=a+k,z=b+j;if(x<0||z<0||x>=this.w||z>=this.h)continue;const id=z*this.w+x;if(id===last)continue;for(const c of this.g[id])if(c.s!==st){c.s=st;if(c[6]&mask)test(c)}}last=b*this.w+a}
    for(const c of this.dyn)if(!c.off&&c[6]&mask)test(c);return best}
}

// collider daun pintu yang sedang terbuka. Celah sempit antara daun dan tembok di belakangnya ikut ditutup supaya badan tidak terjepit di sana.
export function daunCol(ph,a,d){const w=.86*(d.sc?d.sc[0]:1),t=d.yaw+d.swing*1.62,x=d.x+Math.cos(t)*w,z=d.z-Math.sin(t)*w,c=[Math.min(d.x,x)-.03,a.col[1],Math.min(d.z,z)-.03,Math.max(d.x,x)+.03,a.col[4],Math.max(d.z,z)+.03,5];const k=c[3]-c[0]<c[5]-c[2]?0:2,o=2-k,mid=(c[o]+c[o+3])/2;let b=.62,s=0,v=0;
  for(const q of ph.near((c[0]+c[3])/2,(c[2]+c[5])/2,1.2,[])){if(q.dy||q[4]-q[1]<1.6||q[1]>c[1]+.4||q[o]>mid-.2||q[o+3]<mid+.2)continue;const g1=c[k]-q[k+3],g2=q[k]-c[k+3];if(g1>.01&&g1<b){b=g1;s=k;v=q[k+3]}if(g2>.01&&g2<b){b=g2;s=k+3;v=q[k]}}if(b<.62)c[s]=v;c.s=0;c.dy=1;return c}

// ---------- Navigasi: grid 0,5 m dua lantai + A* ----------
export class Nav{
  constructor(ph,seed,b,o={}){this.b=b;this.c=.5;this.w=Math.ceil((b[2]-b[0])/.5);this.h=Math.ceil((b[3]-b[1])/.5);const N=this.w*this.h*2;this.y=new Float32Array(N).fill(-1);this.cost=new Uint8Array(N);
    const sv=ph.dyn;ph.dyn=[];const q=[];const put=(i,j,y)=>{const k=(j*this.w+i)*2+(y>1.7?1:0);if(this.y[k]>=0)return;this.y[k]=y;q.push(i,j,y)};
    const[a,z]=this.ij(seed[0],seed[2]);put(a,z,seed[1]);const T=[];
    for(let h=0;h<q.length;h+=3){const i=q[h],j=q[h+1],y=q[h+2];for(const[di,dj]of[[1,0],[-1,0],[0,1],[0,-1]]){const u=i+di,v=j+dj;if(u<1||v<1||u>=this.w-1||v>=this.h-1)continue;const x=b[0]+(u+.5)*.5,zz=b[1]+(v+.5)*.5;
        const k0=(v*this.w+u)*2;if(this.y[k0]>=0&&this.y[k0+1]>=0)continue;
        let g=0,ok=true;ph.near(x,zz,.24,T);for(const c of T)if(!(c[6]&4)&&c[4]<=y+STEP&&c[4]>g){const dx=x-clamp(x,c[0],c[3]),dz=zz-clamp(zz,c[2],c[5]);if(dx*dx+dz*dz<.035)g=c[4]}
        if(g<y-.5)continue;for(const c of T)if(c[4]>g+(c[6]&4?.06:STEP)&&c[1]<g+1.7){const dx=x-clamp(x,c[0],c[3]),dz=zz-clamp(zz,c[2],c[5]);if(dx*dx+dz*dz<.24*.24){ok=false;break}}
        // bibir tipis di antara dua sel (bak tanaman, meja) tidak boleh terlompati
        if(ok&&g>y+.05){let yy=y;for(let s=1;s<5&&ok;s++){const mx=x-di*(.5-s*.1),mz=zz-dj*(.5-s*.1);let gg=0;for(const c of ph.near(mx,mz,.05,T)){if(c[1]>=yy+1.6)continue;if(c[4]>yy+(c[6]&4?.06:STEP)){ok=false;break}if(!(c[6]&4)&&c[4]>gg)gg=c[4]}yy=gg}}
        if(ok)put(u,v,g)}}
    ph.dyn=sv;
    for(let j=1;j<this.h-1;j++)for(let i=1;i<this.w-1;i++)for(let l=0;l<2;l++){const k=(j*this.w+i)*2+l;if(this.y[k]<0)continue;let m=0;for(const[di,dj]of[[1,0],[-1,0],[0,1],[0,-1]])if(this.y[((j+dj)*this.w+i+di)*2+l]<0)m++;this.cost[k]=m?6:0;if(o.road&&o.road(b[0]+i*.5,b[1]+j*.5))this.cost[k]+=6}
    // jarak bebas tiap sel ke penghalang terdekat: dipakai supaya jalan pintas tidak memotong sudut meja atau tembok
    this.clr=new Float32Array(N);{const sd=ph.dyn;ph.dyn=[];for(let j=0;j<this.h;j++)for(let i=0;i<this.w;i++)for(let l=0;l<2;l++){const k=(j*this.w+i)*2+l,y=this.y[k];if(y<0)continue;const x=b[0]+(i+.5)*.5,z=b[1]+(j+.5)*.5;let m=.75;for(const c of ph.near(x,z,.75,T)){if(c[4]<=y+(c[6]&4?.06:STEP)||c[1]>=y+1.6)continue;const d=Math.hypot(x-clamp(x,c[0],c[3]),z-clamp(z,c[2],c[5]));if(d<m)m=d}this.clr[k]=m}ph.dyn=sd}
    }
  // apakah titik ini bagian lantai yang tersambung ke gerbang sekolah?
  ada(x,y,z){const[i,j]=this.ij(x,z);for(let b=-1;b<2;b++)for(let a=-1;a<2;a++){const k=((j+b)*this.w+i+a)*2;for(const l of[k,k+1])if(this.y[l]>=0&&Math.abs(this.y[l]-y)<.42)return true}return false}
  ij(x,z){return[clamp(Math.floor((x-this.b[0])*2),0,this.w-1),clamp(Math.floor((z-this.b[1])*2),0,this.h-1)]}
  key(x,y,z){const[i,j]=this.ij(x,z);let best=-1,bd=1e9;for(let r=0;r<5&&best<0;r++)for(let v=-r;v<=r;v++)for(let u=-r;u<=r;u++){if(Math.max(Math.abs(u),Math.abs(v))!==r)continue;const a=i+u,b=j+v;if(a<0||b<0||a>=this.w||b>=this.h)continue;for(let l=0;l<2;l++){const k=(b*this.w+a)*2+l;if(this.y[k]<0||Math.abs(this.y[k]-y)>1.4)continue;/* titik di atas bangku atau bak tidak dipilih oleh yang berdiri di bawahnya */const d=u*u+v*v+Math.abs(this.y[k]-y)+(this.y[k]-y>STEP+.04?3:0);if(d<bd){bd=d;best=k}}}return best}
  xyz(k){const c=k>>1;return[this.b[0]+(c%this.w+.5)*.5,this.y[k],this.b[1]+(Math.floor(c/this.w)+.5)*.5]}
  // --- A* dengan tumpukan biner bertipe. buka() menyiapkan, jalan(n) mengerjakan paling banyak n simpul, jadi pencarian panjang bisa dicicil antar frame ---
  ruang(){const N=this.y.length;return{g:new Float32Array(N),from:new Int32Array(N),vis:new Uint32Array(N),dn:new Uint32Array(N),tick:0,hf:new Float32Array(65536),hk:new Int32Array(65536),n:0}}
  buka(S,x0,y0,z0,x1,y1,z1){const s=this.key(x0,y0,z0),e=this.key(x1,y1,z1);if(s<0||e<0)return false;S.tick++;S.n=0;S.s=s;S.e=e;S.it=0;S.to=[x1,z1];S.ex=(e>>1)%this.w;S.ez=Math.floor((e>>1)/this.w);S.g[s]=0;S.vis[s]=S.tick;S.from[s]=-1;this.dorong(S,s,this.taksir(S,s));return true}
  taksir(S,k){const c=k>>1,dx=Math.abs(c%this.w-S.ex),dz=Math.abs(Math.floor(c/this.w)-S.ez);let d=Math.max(dx,dz)+.41*Math.min(dx,dz);if((k&1)!==(S.e&1))d+=8;return d*1.05}
  dorong(S,k,f){const F=S.hf,K=S.hk;if(S.n>=65535)return;let i=S.n++;while(i){const p=i-1>>1;if(F[p]<=f)break;F[i]=F[p];K[i]=K[p];i=p}F[i]=f;K[i]=k}
  ambil(S){const F=S.hf,K=S.hk,r=K[0],n=--S.n;if(n){const f=F[n],k=K[n];let i=0;for(;;){let c=2*i+1;if(c>=n)break;if(c+1<n&&F[c+1]<F[c])c++;if(F[c]>=f)break;F[i]=F[c];K[i]=K[c];i=c}F[i]=f;K[i]=k}return r}
  // 0 = belum selesai, 1 = sampai, -1 = tidak ada jalan
  jalan(S,maks){const{g,from,vis,dn,tick:t,e}=S,W=this.w,Y=this.y;while(S.n){const k=this.ambil(S);if(k===e)return 1;if(dn[k]===t)continue;dn[k]=t;if(++S.it>90000)return-1;const y=Y[k],c=k>>1,gk=g[k];
      for(let d=0;d<8;d++){const dx=DX[d],dz=DZ[d]*W,q=(c+dx+dz)*2;let nk=-1;if(Y[q]>=0&&Y[q]-y<STEP+.02&&y-Y[q]<.5)nk=q;if(Y[q+1]>=0&&Y[q+1]-y<STEP+.02&&y-Y[q+1]<.5)nk=q+1;if(nk<0||dn[nk]===t)continue;
        if(d>3){const u=(c+dx)*2,w=(c+dz)*2;if(!(Y[u]>=0&&Math.abs(Y[u]-y)<.5||Y[u+1]>=0&&Math.abs(Y[u+1]-y)<.5)||!(Y[w]>=0&&Math.abs(Y[w]-y)<.5||Y[w+1]>=0&&Math.abs(Y[w+1]-y)<.5))continue}
        const v=gk+(d>3?1.41:1)*(1+this.cost[nk]*.25);if(vis[nk]===t&&g[nk]<=v)continue;vis[nk]=t;g[nk]=v;from[nk]=k;this.dorong(S,nk,v+this.taksir(S,nk))}
      if(--maks<=0)return 0}return-1}
  hasil(S){const P=[];for(let k=S.e;k>=0;k=S.from[k])P.push(k);P.reverse();
    // tarik benang: buang titik yang bisa dilewati lurus
    const out=[this.xyz(P[0])];let a=0;while(a<P.length-1){let b=Math.min(P.length-1,a+40);while(b>a+1&&!this.line(P[a],P[b]))b--;out.push(this.xyz(P[b]));a=b}out[out.length-1]=[S.to[0],this.y[S.e],S.to[1]];return out}
  path(x0,y0,z0,x1,y1,z1){const S=this.S0??=this.ruang();if(!this.buka(S,x0,y0,z0,x1,y1,z1))return null;return this.jalan(S,1e9)===1?this.hasil(S):null}
  // antrean pencarian latar: dipanggil tiap frame dengan jatah simpul tetap. cb menerima daftar titik atau null
  minta(a,cb,dulu){const r={a,cb};dulu?(this.an??=[]).unshift(r):(this.an??=[]).push(r);return r}
  cicil(jatah=700){const S=this.S1??=this.ruang();while(jatah>0){if(!this.kerja){const r=this.an?.shift();if(!r)return;if(r.batal)continue;if(!this.buka(S,...r.a)){r.cb(null);jatah-=40;continue}this.kerja=r}const it=S.it,q=this.jalan(S,jatah);jatah-=S.it-it+1;if(q){const r=this.kerja;this.kerja=null;if(!r.batal){r.cb(q===1?this.hasil(S):null)}jatah-=120}}}
  line(a,b){const A=this.xyz(a),B=this.xyz(b);if(Math.abs(A[1]-B[1])>.3)return false;const n=Math.ceil(Math.hypot(A[0]-B[0],A[2]-B[2])*7);for(let i=1;i<n;i++){const t=i/n,x=lerp(A[0],B[0],t),z=lerp(A[2],B[2],t),[u,v]=this.ij(x,z),d=Math.hypot(x-this.b[0]-(u+.5)*.5,z-this.b[1]-(v+.5)*.5);let ok=false;for(let l=0;l<2;l++){const k=(v*this.w+u)*2+l;if(this.y[k]>=0&&Math.abs(this.y[k]-A[1])<.3&&this.cost[k]%6===0&&(this.cost[k]===0||this.cost[a])&&(d<.05||this.clr[k]-d>=.21))ok=true}if(!ok)return false}return true}
}
const DX=[1,-1,0,0,1,1,-1,-1],DZ=[0,0,1,-1,1,-1,1,-1];
