// gfx.js — renderer WebGL2 v2: PBR ringan, normal map, lightmap, bayangan lembut, probe refleksi, daun instanced, SSAO, bloom, color grading
import {M4,clamp,lerp,TEBAL} from './core.js';
// ---------- tingkat kualitas ----------
export const TIER={
  low:{h:540,rain:1000,dof:0,cube:64,tex:256,nm:0,pcf:0,sh:1024,sr:13,msaa:0,ssao:0,bloom:0,refl:0,leaf:.42,grass:.3,gd:13,dist:28,lod:1,cer:.36,rn:.5},
  medium:{h:660,rain:1800,dof:9,cube:64,tex:256,nm:1,pcf:1,sh:1024,sr:14,msaa:2,ssao:0,bloom:1,refl:0,leaf:.7,grass:.6,gd:19,dist:38,lod:0,cer:.5,rn:.25},
  high:{h:800,rain:3000,dof:14,cube:128,tex:512,nm:1,pcf:2,sh:1536,sr:17,msaa:4,ssao:1,bloom:1,refl:1,leaf:1,grass:1,gd:26,dist:50,lod:0,cer:.6,rn:.15},
  ultra:{h:1080,rain:4500,dof:20,cube:128,tex:512,nm:1,pcf:3,sh:2048,sr:20,msaa:4,ssao:2,bloom:1,refl:1,leaf:1,grass:1,gd:38,dist:75,lod:0,cer:.75,rn:.1}};
const HEAD=`#version 300 es
precision highp float;precision highp int;precision highp sampler2DShadow;precision mediump sampler2DArray;precision mediump samplerCube;
`;
// ---------- potongan shader bersama ----------
const LIGHT=`
uniform highp sampler2DShadow uSh0,uSh1;uniform sampler2D uNoise;uniform vec3 uEye,uSun,uSunC,uSky,uGnd,uLampC,uFogC,uFogS;uniform vec4 uP;uniform vec4 uBox0,uBox1;uniform vec3 uPrb;
#if REFL
uniform samplerCube uEnv;
#endif
in vec3 vS0,vS1;
float sh(){vec3 a=vS0;vec2 e=abs(a.xy-.5);if(max(e.x,e.y)<.485&&a.z<1.){float t=uP.z;
#if PCF==0
 return texture(uSh0,a);
#elif PCF==1
 return (texture(uSh0,a)*2.+texture(uSh0,a+vec3(t,t*.4,0))+texture(uSh0,a+vec3(-t*.4,t,0))+texture(uSh0,a+vec3(-t,-t*.4,0))+texture(uSh0,a+vec3(t*.4,-t,0)))/6.;
#else
 float r=texelFetch(uNoise,ivec2(gl_FragCoord.xy)&255,0).a*6.2832;mat2 m=mat2(cos(r),sin(r),-sin(r),cos(r))*t*1.75;float s=0.;
 const vec2 P[8]=vec2[8](vec2(-.33,-.94),vec2(.55,-.76),vec2(.94,.13),vec2(-.92,.3),vec2(-.2,.33),vec2(.3,.92),vec2(-.72,-.35),vec2(.32,-.2));
 for(int i=0;i<8;i++)s+=texture(uSh0,a+vec3(m*P[i],0));
 #if PCF==3
 for(int i=0;i<8;i++)s+=texture(uSh0,a+vec3(m*P[i].yx*1.7*vec2(1,-1),0));return s/16.;
 #endif
 return s/8.;
#endif
 }a=vS1;e=abs(a.xy-.5);if(max(e.x,e.y)<.5&&a.z<1.){float t=.0006;return(texture(uSh1,a+vec3(t,t,0))+texture(uSh1,a+vec3(-t,-t,0)))*.5;}return 1.;}
vec3 envB(vec3 f0,float r,float nv){vec4 q=r*vec4(-1,-.0275,-.572,.022)+vec4(1,.0425,1.04,-.04);float a=min(q.x*q.x,exp2(-9.28*nv))*q.x+q.y;vec2 k=vec2(-1.04,1.04)*a+q.zw;return f0*k.x+k.y;}
// pancaran lingkungan untuk pantulan
vec3 envR(vec3 R,vec3 w,float r,vec2 bk){vec3 sk=mix(uFogC*1.05,uSky*1.25,clamp(R.y*1.4,0.,1.));sk=mix(uGnd*.8,sk,smoothstep(-.18,.12,R.y))*bk.x+uLampC*bk.y*(.32+.2*R.y);
#if REFL
 vec3 d=R;if(uBox0.w>.5){vec3 iv=1./(R+vec3(1e-5));vec3 t=max((uBox1.xyz-w)*iv,(uBox0.xyz-w)*iv);float k=min(min(t.x,t.y),t.z);d=w+R*k-uPrb;}vec3 e=textureLod(uEnv,d,r*5.5).rgb;e=e*e*4.;return mix(e,sk,smoothstep(.45,.85,r));
#else
 return sk;
#endif
}
vec3 spec(vec3 f0,float r,vec3 N,vec3 V){vec3 H=normalize(V+uSun);float nh=max(dot(N,H),0.),lh=max(dot(uSun,H),0.),a=max(r*r,.003),a2=a*a,d=nh*nh*(a2-1.)+1.;return f0*min(a2/(d*d*max(.1,lh*lh)*(r*4.+2.)),60.);}
vec3 fog(vec3 c,vec3 V,float d){float f=1.-exp(-pow(d*uP.x,1.6));f*=1.-.42*clamp((uEye.y-V.y*d)/95.,0.,1.);float s=pow(max(dot(-V,uSun),0.),6.);return mix(c,mix(uFogC,uFogS*2.+uFogC*.6,s*.55),f);}
vec4 outc(vec3 c,float a){
#if ENC
 return vec4(sqrt(clamp(c*.25,0.,1.)),1.);
#elif HDR
 c=min(c*uP.y,vec3(60.));return vec4(c.r+c.g+c.b>=0.?c:vec3(.1),a);
#else
 c*=uP.y;return vec4(sqrt(c/(1.+c)),a);
#endif
}
vec3 pert(vec3 N,vec3 w,vec2 uv,vec2 n){vec3 p1=dFdx(w),p2=dFdy(w);vec2 a=dFdx(uv),b=dFdy(uv);vec3 q2=cross(p2,N),q1=cross(N,p1);vec3 T=q2*a.x+q1*b.x,B=q2*a.y+q1*b.y;float m=inversesqrt(max(max(dot(T,T),dot(B,B)),1e-20));return normalize(N*sqrt(max(1.-dot(n,n),.05))+(T*n.x+B*n.y)*m);}
`;
const WFS=`
in vec3 vW;in mediump vec3 vN,vC;in vec2 vUv,vLm;flat in mediump float vL,vLv;in mediump vec2 vB;in mediump float vE;
uniform sampler2DArray uTex;uniform sampler2D uAtlas,uLeaf,uLm,uAus;uniform vec4 uMat[32],uWet;uniform float uAlpha;
#if CER && !ALPHA
uniform sampler2D uCer;uniform vec4 uCk,uCn;
#endif
#if NM
uniform sampler2DArray uNm;
#endif
out vec4 o;
// riak tetes hujan di permukaan genangan: cincin yang melebar di tiap sel
vec2 riak(vec2 p,float t){vec2 r=vec2(0);for(int k=0;k<2;k++){vec2 q=p*(k==0?2.6:3.7)+float(k)*7.3,g=floor(q),f=fract(q)-.5;float h=fract(sin(dot(g,vec2(12.9898,78.233)))*43758.5453),u=fract(t*1.15+h);vec2 c=(vec2(fract(h*17.3),fract(h*91.7))-.5)*.5;f-=c;float l=length(f)+1e-4,w=l-u*.42;r+=f/l*sin(w*62.)*smoothstep(.07,0.,abs(w))*(1.-u);}return r;}
void main(){vec3 Ng=normalize(vN);vec3 V=uEye-vW;float d=length(V);V/=d;
#if CER && !ALPHA
 // cermin yang sedang dipantulkan: ambil langsung gambar pantulannya di titik layar yang sama
 if(vL>241.5&&vL<249.&&uCk.z>.5&&dot(Ng,uCn.xyz)>.95&&abs(dot(vW,uCn.xyz)-uCn.w)<.04){o=vec4(texture(uCer,gl_FragCoord.xy*uCk.xy).rgb*vC,1.);return;}
#endif
 vec4 lm=texture(uLm,vLm);float ul=step(vLm.x,.9995);vec2 bk=mix(vB,vec2(lm.r*lm.r,lm.g*lm.g*vLv),ul);
#if ALPHA
 vec4 lf=texture(uLeaf,vUv);float al1=clamp((lf.a-.42)/max(fwidth(lf.a),.02)+.5,0.,1.);if(al1<.35)discard;if(!gl_FrontFacing)Ng=-Ng;vec3 al=vC*lf.rgb*lf.rgb*4.;float ro=.55;vec4 mt=vec4(0,0,.5,0);vec3 N=Ng;
#else
 float ly=min(vL,31.);vec4 tt=vec4(.5),ta=vec4(0);if(vL>249.)ta=texture(uAtlas,vUv);else tt=texture(uTex,vec3(vUv,ly));vec4 mt=uMat[int(ly)];vec3 q=tt.rgb*2.;vec3 al=vC*q*q;if(ly==16.)al*=1.3;float ro=tt.a;vec3 N=Ng;bool at=vL>249.,gls=vL>239.&&!at;
 #if NM
 vec2 nn=texture(uNm,vec3(vUv,ly)).rg*2.-1.;float fd=clamp(1.3-d*.028,0.,1.);if(vL<232.)N=pert(Ng,vW,vUv,nn*mt.y*fd);
 // variasi makro + noda dekat lantai supaya pola tidak kelihatan berulang
 float mc=texture(uTex,vec3(vW.xz*.057+vW.y*vec2(.041,.063),14.)).g*2.-1.;al*=1.+mc*mt.w;
 if(ly==2.&&abs(Ng.y)<.3){float h=vW.y>3.6?vW.y-3.75:vW.y-.15;float g=(1.-smoothstep(0.,.42+.5*mc,h));al*=mix(vec3(1),vec3(.7,.66,.58),g*.55);ro=mix(ro,.95,g);}
 #endif
 float up=Ng.y,air=0.,luar=vL<239.&&ul>.5?(up>.5?smoothstep(.20,.62,bk.x):smoothstep(.035,.20,bk.x)):0.;
 #if NM
 // keausan: cat kelupas, lelehan jamur, retakan, tambalan, jejak ban. Lingkungan sekolah lebih terawat daripada kampung
 if(luar>.01){float skl=step(3.,vW.z)*step(vW.z,69.)*step(2.,vW.x)*step(vW.x,98.);
  if(abs(up)<.35&&(ly==2.||ly==14.||ly==8.)){float h=abs(Ng.x)>abs(Ng.z)?vW.z+vW.x*.13:vW.x+vW.z*.13;vec2 wu=vec2(h,vW.y);float big=texture(uAus,wu*.029+vW.xz*.007).a,am=luar*mix(1.,.40,skl)*(.25+1.05*big),low=exp(-max(vW.y,0.)*1.15);
   float pl=texture(uAus,wu*.21).r,kc=texture(uAus,wu*vec2(.24,.075)+vec2(.37,.13)).g,th=1.-am*.20-low*.26*am,pm=smoothstep(th,th+.02,pl)*step(ly,2.5),ed=smoothstep(th-.06,th,pl)-pm;
   al*=1.-.20*ed*am;al=mix(al,vec3(.35,.335,.31)*(.72+.56*pl*tt.g*2.),pm*.92);ro=mix(ro,.94,pm);float lk=min((kc*.85+.18*smoothstep(.35,.9,big))*am*(.60+.65*low)*1.35,.9);al*=mix(vec3(1),vec3(.36,.37,.31),lk);al*=mix(vec3(1),vec3(.60,.55,.46),low*low*(.35+.65*big)*luar*.75);}
  else if(up>.7){vec2 gp=vW.xz;float lo=texture(uAus,gp*.043).a;
   if(ly==5.){float lz=abs(vW.z-77.5),cr=texture(uAus,gp*.150).b,pt=texture(uAus,gp*vec2(.017,.026)+.31).a,tr=exp(-abs((abs(lz-1.75)-.74)*3.1)*abs((abs(lz-1.75)-.74)*3.1));float nw=smoothstep(.84,.850,pt);al*=mix(.56,.94,lo)*(1.-.80*cr*(1.-nw));al*=mix(1.,.62,nw);al*=1.-.20*tr*step(lz,3.6);al=mix(al,vec3(.24,.215,.175),smoothstep(2.7,3.5,lz)*step(lz,3.55)*.45*(1.-.5*lo));}
   else if(ly==14.){float cr=texture(uAus,gp*.105).b;al*=mix(.46,.80,lo)*(1.-.62*cr);al=mix(al,al*vec3(.80,.72,.58),smoothstep(.55,.95,texture(uAus,gp*.013+.6).a)*.6);}
   else if(ly==6.){al*=mix(.74,1.08,lo);al=mix(al,al*vec3(.62,.72,.46),smoothstep(.60,.95,lo)*.55);}
   else if(ly==29.)al*=mix(.80,1.06,lo);
   else if(ly==0.&&vW.y<.03){float pl=texture(uAus,gp*.27).r;al=mix(al*mix(.72,1.,lo),vec3(.115,.115,.118),smoothstep(.70,.80,pl)*.85);}}}
 #endif
 // basah: warna menggelap dan permukaan licin; genangan mengisi cekungan tanah yang datar
 float ba=luar*uWet.x;if(ba>.01){if(up>.5){float ser=ly==4.||ly==12.?.55:1.;
  #if NM
  float ps=texture(uAus,vW.xz*.047+.13).a+(ly==5.?(.06-.05*abs(abs(vW.z-77.5)-2.6)):0.),t0=1.02-uWet.z*.40;air=step(.96,up)*smoothstep(t0,t0+.06,ps)*step(vW.y,3.)*ba*(ly==29.?.75:1.);
  #endif
  al*=mix(1.,.56,ba);al*=mix(1.,.42,air);ro=mix(ro,.34/ser,ba*.8*ser);ro=mix(ro,.03,air);mt.z=mix(mt.z,1.05,ba);N=normalize(mix(N,Ng,max(air,ba*.45)));
  if(uWet.y>.02&&d<24.){vec2 rk=riak(vW.xz,uWet.w)*uWet.y*(.10*ba+.34*air)*smoothstep(24.,10.,d);N=normalize(N+vec3(rk.x,0.,rk.y));}}
  else{al*=mix(1.,.70,ba*.8);ro=mix(ro,.42,ba*.55);}}
 if(at){al=vC*ta.rgb*ta.rgb;ro=.62;mt=vec4(0,0,.6,0);}if(gls){al=vC*.12;ro=vL>240.5?.03:.05;mt=vec4(0,0,1.,0);}
#endif
 float nl=dot(N,uSun);float s=dot(Ng,uSun)>0.?sh():0.;
#if ALPHA
 float tr=max(-dot(Ng,uSun),0.)*.55;if(tr>0.)s=sh();vec3 dif=uSunC*s*(max(nl,0.)+tr*vec3(.9,1.1,.35));
#else
 vec3 dif=uSunC*max(nl,0.)*s;
#endif
 float dt=dot(N-Ng,vec3(.36,.8,.3));vec3 amb=(mix(uGnd,uSky,N.y*.5+.5)*bk.x+uLampC*bk.y)*(1.+dt*.95);
 vec3 L=dif+amb+vec3(.007,.0075,.0095);float met=mt.x;vec3 f0=mix(vec3(.04*mt.z),al,met);vec3 c=al*(1.-met)*L;
 float nv=clamp(dot(N,V),0.,1.);vec3 R=reflect(-V,N);float occ=clamp(max(bk.x*bk.x*1.7,bk.y*1.2),0.,1.);
 vec3 er=envR(R,vW,ro,bk);c+=er*envB(f0,ro,nv)*mix(occ,1.,met*.5)+uSunC*s*spec(f0,ro,N,V)*max(nl,0.);
#if !ALPHA
 c+=vC*(at?ta.rgb*ta.rgb:vec3(1.))*vE;float a=1.;
 if(gls){float fr=.05+.95*pow(max(1.-nv,0.),5.);if(vL>241.5){/* cermin di kejauhan: bayangan ruangan yang disederhanakan (lantai gelap, dinding terang) dengan kilau miring kaca */vec3 rm=mix(vec3(.17,.155,.14),vec3(.60,.61,.59),smoothstep(-.30,.42,R.y));float gm=fract((vW.x+vW.z)*.75+vW.y*.62-dot(uEye.xz,vec2(.11)));c=rm*(amb*.95+vec3(.02))*vC+er*.30+(smoothstep(.10,.16,gm)-smoothstep(.26,.32,gm)+.5*(smoothstep(.36,.39,gm)-smoothstep(.43,.46,gm)))*.10*(amb+vec3(.02));}
 else if(vL>240.5){c=er*vC*(ALPHA==0?1.35:1.)+uSunC*s*spec(vec3(.5),.06,N,V);}else{c=er*fr*1.1+uSunC*s*spec(vec3(.04),.05,N,V)+al*L*.35;a=clamp(uAlpha+fr*.8+dot(c,vec3(.3))*.12,0.,1.);c/=max(a,.05);}}
#else
 float a=al1;
#endif
 c=fog(c,V,d);o=outc(c,a);}`;
const WVS=`
layout(location=0)in vec3 aP;layout(location=1)in vec4 aN;layout(location=2)in vec4 aC;layout(location=3)in vec2 aU;layout(location=4)in vec4 aB;layout(location=5)in vec2 aL;
uniform mat4 uVP,uS0,uS1;
#if INST
layout(std140)uniform Benda{vec4 uOb[1020];};uniform int uBase;
#define BACA int bi=(uBase+gl_InstanceID)*5;mat4 uM=transpose(mat4(uOb[bi],uOb[bi+1],uOb[bi+2],vec4(0,0,0,1)));
#else
uniform mat4 uM;uniform vec4 uDyn,uTint;
#endif
uniform vec4 uLamps[16];uniform vec4 uT;
/* arah, warna, dan cahaya cukup presisi sedang: isi per titik yang ditulis dan dibaca GPU berkurang seperlima */out vec3 vW;out mediump vec3 vN,vC;out vec2 vUv,vLm;flat out mediump float vL,vLv;out mediump vec2 vB;out mediump float vE;out vec3 vS0,vS1;
void main(){
#if INST
 BACA vec4 uDyn=uOb[bi+3],uTint=uOb[bi+4];
#endif
 float l=floor(aC.a*255.+.5);vec4 w=uM*vec4(aP,1.);
 if(aN.w>0.){float k=aN.w*uT.y;w.x+=(sin(uT.x*1.7+w.z*.6+w.x*.3)+.5*sin(uT.x*3.1+w.x*1.3))*.09*k;w.z+=cos(uT.x*1.3+w.x*.5)*.07*k;w.y+=sin(uT.x*2.1+w.x+w.z)*.03*k;}
 else if(aN.w<0.){float k=-aN.w;float q=uT.x*4.-k*9.;w.z+=sin(q)*.22*k;w.y+=cos(q*.7)*.06*k-k*k*.18;}
 vec3 n=mat3(uM)*aN.xyz;vN=n;vW=w.xyz;vC=aC.rgb*aC.rgb*uTint.rgb;vL=l;vUv=(l>249.||l==236.)?aU/32767.:aU/256.;
 float em=floor(aB.w*255.+.5);if(uDyn.x>.5){vB=uDyn.yz;vLm=vec2(1.);vLv=1.;vE=em>127.?uT.z*(em-127.)/42.:em/38.*uDyn.w;}
 else{int g=int(aB.z*255.+.5);float lv=uLamps[g>>2][g&3];vLv=lv;vB=vec2(aB.x*aB.x,aB.y*aB.y*lv);vLm=aL;vE=em>127.?uT.z*(em-127.)/42.:em/38.*(g>0?lv:1.);}
 vec3 sn=w.xyz+normalize(n)*.03;vS0=(uS0*vec4(sn,1.)).xyz*.5+.5;vS1=(uS1*vec4(sn+normalize(n)*.12,1.)).xyz*.5+.5;vS0.z-=.0005;vS1.z-=.0012;gl_Position=uVP*w;}`;
// ---------- bangunan versi ringan, untuk Low ----------
// Cahaya dan bahannya sama dengan WFS tanpa normal map, tetapi: dihitung 16 bit (GPU Mali mengerjakan dua sekaligus), pencahayaannya sudah dikalikan
// pajanan di uniform, sudut pantul dan kilau matahari memakai bentuk yang lebih pendek, pow/exp kabut diganti pecahan yang pas (galat paling besar 0,0025),
// dan urusan basah hanya ada di varian BASAH. vF: lapisan (-1 atlas, -2 logam mengilap, -3 cermin), lampu, pantulan dasar, logam
const WVR=`
layout(location=0)in vec3 aP;layout(location=1)in vec4 aN;layout(location=2)in vec4 aC;layout(location=3)in vec2 aU;layout(location=4)in vec4 aB;layout(location=5)in vec2 aL;
uniform mat4 uVP,uS0;
#if INST
layout(std140)uniform Benda{vec4 uOb[1020];};uniform int uBase;
#endif
uniform vec4 uLamps[16],uMat[32];uniform vec4 uT;uniform float uEx;
out vec3 vW,vS0;out mediump vec3 vN,vC,vB;out vec2 vUv,vLm;flat out mediump vec4 vF;
void main(){
#if INST
 int bi=(uBase+gl_InstanceID)*5;mat4 M=transpose(mat4(uOb[bi],uOb[bi+1],uOb[bi+2],vec4(0,0,0,1)));vec4 dy=uOb[bi+3],ti=uOb[bi+4],w=M*vec4(aP,1.);
#else
 vec4 w=vec4(aP,1.);
#endif
 if(aN.w>0.){float k=aN.w*uT.y;w.x+=(sin(uT.x*1.7+w.z*.6+w.x*.3)+.5*sin(uT.x*3.1+w.x*1.3))*.09*k;w.z+=cos(uT.x*1.3+w.x*.5)*.07*k;w.y+=sin(uT.x*2.1+w.x+w.z)*.03*k;}
 else if(aN.w<0.){float k=-aN.w;float q=uT.x*4.-k*9.;w.z+=sin(q)*.22*k;w.y+=cos(q*.7)*.06*k-k*k*.18;}
#if INST
 vec3 n=normalize(mat3(M)*aN.xyz);
#else
 vec3 n=normalize(aN.xyz);
#endif
 float l=floor(aC.a*255.+.5),em=floor(aB.w*255.+.5);vN=n;vW=w.xyz;vC=aC.rgb*aC.rgb*(l>239.?1.:l==16.?5.2:4.);vUv=(l>249.||l==236.)?aU/32767.:aU/256.;
 vec4 mt=uMat[int(min(l,31.))];vF=l>249.?vec4(-1.,1.,.024,0.):l>241.5?vec4(-3.,1.,.04,0.):l>239.?vec4(-2.,1.,.04,0.):vec4(min(l,31.),1.,mt.z*.04,mt.x);
#if INST
 vC*=ti.rgb;if(dy.x>.5){vB=vec3(dy.yz,(em>127.?uT.z*(em-127.)/42.:em/38.*dy.w)*uEx);vLm=vec2(1.);}else
#endif
 {int g=int(aB.z*255.+.5);float lv=uLamps[g>>2][g&3];vF.y=lv;vB=vec3(aB.x*aB.x,aB.y*aB.y*lv,(em>127.?uT.z*(em-127.)/42.:em/38.*(g>0?lv:1.))*uEx);vLm=aL;}
 vS0=(uS0*vec4(w.xyz+n*.03,1.)).xyz*.5+.5;vS0.z-=.0005;gl_Position=uVP*w;}`;
const WFR=`
precision mediump float;
in highp vec3 vW,vS0;in vec3 vN,vC,vB;in highp vec2 vUv,vLm;flat in vec4 vF;out vec4 o;
uniform mediump sampler2DShadow uSh0,uSh1;uniform sampler2DArray uTex;uniform sampler2D uAtlas,uLm,uCer;
uniform highp vec3 uEye;uniform highp mat4 uS1;uniform highp float uKb;uniform vec3 uSun,uCm,uCg,uCs,uCl,uCf,uCd,uE0,uE1,uE2,uKc;
#if CER
uniform highp vec4 uCn;uniform highp vec4 uCk;
#endif
#if BASAH
uniform highp vec4 uWet;
vec2 riak(highp vec2 p,highp float t){vec2 r=vec2(0);for(int k=0;k<2;k++){highp vec2 q=p*(k==0?2.6:3.7)+float(k)*7.3,g=floor(q);vec2 f=vec2(q-g)-.5;highp float h=fract(sin(dot(g,vec2(12.9898,78.233)))*43758.5453);float u=fract(t*1.15+h);f-=(vec2(fract(h*17.3),fract(h*91.7))-.5)*.5;float l=length(f)+1e-3,w=l-u*.42;r+=f/l*sin(w*62.)*smoothstep(.07,0.,abs(w))*(1.-u);}return r;}
#endif
void main(){
 highp vec3 q=uEye-vW;highp float d2=dot(q,q),iv=inversesqrt(d2);vec3 N=vN;float x=min(d2*iv*uKb,1.6);
 vec2 l=texture(uLm,vLm).rg,bk=vLm.x<.9995?l*l*vec2(1.,vF.y):vB.xy;
 // bahan
 vec3 al=vC;float ro=.75,re=vF.z;
 if(vF.x>-.5){vec4 t=texture(uTex,vec3(vUv,vF.x));al*=t.rgb*t.rgb;ro=t.a;}else if(vF.x>-1.5){vec3 t=texture(uAtlas,vUv).rgb;al*=t*t;}else ro=.06;
#if BASAH
 // basah: warna menggelap dan permukaan licin
 if(vF.x>-1.5&&vLm.x<.9995){float up=N.y,ba=uWet.x*(up>.5?smoothstep(.20,.62,bk.x):smoothstep(.035,.20,bk.x));if(up>.5){float se=vF.x==4.||vF.x==12.?.55:1.;al*=1.-.44*ba;ro=mix(ro,.34/se,ba*.8*se);re=mix(re,.042,ba);if(uWet.y>.02&&d2<576.){vec2 rk=riak(vW.xz,uWet.w)*(uWet.y*.10*ba*smoothstep(24.,10.,d2*iv));N=normalize(N+vec3(rk.x,0.,rk.y));}}else{al*=1.-.24*ba;ro=mix(ro,.42,ba*.55);}}
#endif
 // matahari, langit, dan lampu
 float nl=dot(N,uSun),s=0.;
 if(nl>0.){highp vec3 a=vS0;highp vec2 e=abs(a.xy-.5);if(max(e.x,e.y)<.485&&a.z<1.)s=texture(uSh0,a);else{a=(uS1*vec4(vW+N*.15,1.)).xyz*.5+.5;a.z-=.0012;e=abs(a.xy-.5);s=max(e.x,e.y)<.5&&a.z<1.?texture(uSh1,a):1.;}s*=nl;}
 vec3 D=uCm*s,A=(uCg+uCs*(N.y*.5+.5))*bk.x+uCl*bk.y,c=al*((A+D+uKc)*(1.-vF.w)+vB.z);
 // permukaan kasar (tembok, aspal, genteng, tanah): kilaunya rata ke semua arah, jadi cukup angka tetap. Sisanya: pantulan langit menurut arah dan kilau matahari
 if(ro>.7)c+=(A+D)*.0145;
 else{vec3 V=vec3(q*iv);N*=inversesqrt(dot(N,N));float nw=dot(N,V),nv=clamp(nw,0.,1.),vs=dot(V,uSun),Ry=2.*nv*N.y-V.y,h=1.-ro,a=min(h*h,exp2(-9.28*nv))*h+.0425-.0275*ro;vec3 f=mix(vec3(re),al,vF.w),e=uE0+uE1*clamp(Ry*1.4,0.,1.);
  e=mix(uE2,e,smoothstep(-.18,.12,Ry))*bk.x+uCl*(bk.y*(.32+.2*Ry));c+=e*(f*(1.04-.572*ro-1.04*a)+(1.04*a+.022*ro-.04))*mix(clamp(max(bk.x*bk.x*1.7,bk.y*1.2),0.,1.),1.,vF.w*.5);
  if(s>0.){/* kilau kecil di cat dan logam butuh 32 bit */highp float r=ro,t=max(r*r,.003),nh=max(nw+dot(N,uSun),0.);t*=t;highp float u=nh*nh/(2.002+2.*vs)*(t-1.)+1.;c+=D*f*min(t/(u*u*max(.1,.5+.5*vs)*(r*4.+2.)),60.);}
  if(vF.x<-1.5){
#if CER
   // cermin yang sedang dipantulkan: ambil gambar pantulannya di titik layar yang sama
   if(vF.x<-2.5&&uCk.z>.5&&dot(N,vec3(uCn.xyz))>.95&&abs(dot(vW,uCn.xyz)-uCn.w)<.04){o=vec4(texture(uCer,gl_FragCoord.xy*uCk.xy).rgb*vC,1.);return;}
#endif
   if(vF.x<-2.5){float gm=fract((vW.x+vW.z)*.75+vW.y*.62-dot(uEye.xz,vec2(.11)));c=mix(vec3(.17,.155,.14),vec3(.60,.61,.59),smoothstep(-.30,.42,Ry))*A*vC+e*.30+(smoothstep(.10,.16,gm)-smoothstep(.26,.32,gm)+.5*(smoothstep(.36,.39,gm)-smoothstep(.43,.46,gm)))*.10*A;}else c=e*vC*1.35;}}
 // kabut; di dalam ruangan jaraknya terlalu dekat untuk kelihatan
 if(x>.03){float y=max(-dot(q,uSun)*iv,0.),k=x*(.16+1.0944*x)/(1.+.05575*x+.92788*x*x)*(1.-.42*clamp(vW.y*.010526,0.,1.));y*=y;y*=y*y;c=mix(c,uCf+uCd*y,k);}
#if HDR
 o=vec4(c,1.);
#else
 o=vec4(sqrt(c/(1.+c)),1.);
#endif
}`;
// ---------- daun & rumput instanced ----------
const IVS=`
layout(location=0)in vec3 iP;layout(location=1)in vec4 iN;layout(location=2)in vec4 iC;layout(location=3)in vec4 iS;
uniform mat4 uVP;uniform vec4 uT;uniform vec4 uL;uniform vec3 uEv;
#if !DEPTH
uniform mat4 uS0,uS1;uniform vec4 uLamps[16];out vec3 vW;out mediump vec3 vN,vC;out mediump vec2 vB;out vec3 vS0,vS1;out mediump float vTp;
#endif
out vec2 vUv;
void main(){vec2 c=vec2(float(gl_VertexID&1),float(gl_VertexID>>1));float r=iN.w*.5+.5;float k=floor(iC.w*255.+.5);float sz=iS.x*4.*uL.x;vec3 N=normalize(iN.xyz+vec3(0,1e-4,0));vec3 p;vec3 w=iP;
 if(k<3.5){vec3 h=normalize(vec3(sin(r*43.),cos(r*71.),sin(r*97.+1.)));vec3 t=normalize(cross(N,h)+vec3(1e-4));vec3 b=cross(N,t);float q=(fract(r*17.3)-.5)*1.9;vec3 u2=b*cos(q)+N*sin(q);float ed=abs(dot(cross(t,u2),normalize(uEv-w)));vec2 e=(c-.5)*sz*smoothstep(.10,.38,ed);p=w+t*e.x+u2*e.y;
  float f=iS.y*uT.y;p.x+=(sin(uT.x*1.7+w.z*.6+w.x*.3)+.5*sin(uT.x*3.3+w.x*1.7+r*9.))*.055*f;p.z+=cos(uT.x*1.4+w.x*.5+r*5.)*.05*f;p.y+=sin(uT.x*2.6+r*30.)*.018*f;}
 else{float a=r*6.2832;vec3 t=vec3(cos(a),0,sin(a));float fd=1.-smoothstep(uL.y*.72,uL.y,distance(w.xz,uL.zw));float hh=sz*fd;p=w+t*(c.x-.5)*sz*1.12+vec3(0,1,0)*c.y*hh;float f=c.y*c.y*uT.y;p.x+=(sin(uT.x*1.5+w.x*.45+w.z*.3)*.10+sin(uT.x*4.1+r*20.)*.022)*f*sz*1.6;p.z+=cos(uT.x*1.2+w.z*.5)*.07*f*sz*1.6;}
 vec2 cl=vec2(mod(k,4.),floor(k/4.));vUv=(cl+vec2(c.x,1.-c.y)*.984+.008)*.25;
#if !DEPTH
 vN=k<3.5?normalize(N+(p-w)*.55/max(sz,.01)):normalize(vec3(iN.x,1.,iN.z));vW=p;float dk=k<3.5?1.:mix(.72,1.2,c.y);vC=iC.rgb*iC.rgb*dk;int zb=int(iS.z*255.+.5);float sk=float(zb>>4)/15.,lk=float(zb&15)/15.;int g=int(iS.w*255.+.5);float lv=uLamps[g>>2][g&3];vTp=k<3.5?1.:.6;
 vB=vec2(sk*sk*(k<3.5?1.:mix(.7,1.,c.y)),lk*lk*lv);
 vec3 sn=p+vN*(k<3.5?.22:.03)+uL.x*0.;vS0=(uS0*vec4(sn,1.)).xyz*.5+.5;vS1=(uS1*vec4(sn,1.)).xyz*.5+.5;vS0.z-=.0012;vS1.z-=.002;
#endif
 gl_Position=uVP*vec4(p,1.);}`;
const IFS=`
in vec3 vW;in mediump vec3 vN,vC;in vec2 vUv;in mediump vec2 vB;in mediump float vTp;uniform sampler2D uLeaf;out vec4 o;
void main(){vec4 t=texture(uLeaf,vUv);float a=clamp((t.a-.42)/max(fwidth(t.a),.02)+.5,0.,1.);if(a<.35)discard;vec3 V=uEye-vW;float d=length(V);V/=d;vec3 N=normalize(vN);vec3 al=vC*t.rgb*t.rgb*4.;float nl=dot(N,uSun);float s=sh();
 vec3 dif=uSunC*s*(max(nl*.82+.18,0.)*.86+vec3(.8,.95,.4)*vTp*(pow(max(dot(-V,uSun),0.),4.)*.6+max(-nl,0.)*.26));vec3 amb=mix(uGnd,uSky,N.y*.5+.5)*vB.x+uLampC*vB.y;vec3 c=al*(dif+amb);c+=(uSunC*s*.05*pow(max(dot(N,normalize(V+uSun)),0.),18.)+uSky*vB.x*.028*pow(1.-max(dot(N,V),0.),3.))*vTp;o=outc(fog(c,V,d),a);}`;
const IDF=`in vec2 vUv;uniform sampler2D uLeaf;void main(){if(texture(uLeaf,vUv).a<.45)discard;}`;
// ---------- karakter ----------
const CVS=`
layout(location=0)in vec3 aP;layout(location=1)in vec4 aN;layout(location=2)in vec4 aC;layout(location=3)in vec2 aU;layout(location=4)in vec4 aB;
#if FACE
layout(location=6)in vec4 aM0;layout(location=7)in vec4 aM1;layout(location=8)in vec4 aM2;layout(location=9)in vec4 aM3;
#endif
layout(std140)uniform Orang{mat3x4 uB[32];vec4 uPal[16];vec4 uBd[4];vec4 uSw,uMo,uDyn,uFlash,uX;};
#if FACE||HAIR||DEPTH
#define TL(i) uB[i]
#else
layout(std140)uniform Jari{mat3x4 uJ[32];};
mat3x4 TL(int i){return i<32?uB[i]:uJ[i-32];}
#endif
uniform mat4 uVP;
#if !DEPTH
uniform mat4 uS0,uS1;flat out mediump vec4 vFl;out mediump float vFd;
out vec3 vW;out mediump vec3 vN,vC;flat out mediump vec4 vSl;flat out mediump float vRo;out vec2 vUv;out mediump vec2 vB;out vec3 vS0,vS1;out mediump float vAo;
#endif
void main(){vec3 q=aP;
#if FACE
 q+=(aM0.xyz*uMo.x+aM1.xyz*uMo.y+aM2.xyz*uMo.z+aM3.xyz*uMo.w)*.03;
#endif
 int i0=int(aB.x*255.+.5),i1=int(aB.y*255.+.5);mat3x4 m=TL(i0)*(1.-aB.z)+TL(i1)*aB.z;vec4 w=vec4(vec4(q,1.)*m,1.);w.xyz+=(uSw.xyz+vec3(sin(uSw.w+w.y*9.+w.x*5.),0.,cos(uSw.w*.83+w.y*8.+w.z*6.))*.0045)*aC.w*aC.w;
#if !DEPTH
 vFl=uFlash;vW=w.xyz;vN=vec4(aN.xyz,0.)*m;int s=int(aC.x*255.+.5);vC=uPal[s].rgb;vRo=uPal[s].a;vAo=aC.y;float ly=floor(aC.z*255.+.5);float bd=(i0<16||i0>31?0.:uBd[(i0-16)>>2][(i0-16)&3])*(1.-aB.z)+(i1<16||i1>31?0.:uBd[(i1-16)>>2][(i1-16)&3])*aB.z;vFd=s==0?aN.w:aN.w+bd;vSl=vec4(float(s),ly,aN.w,aB.w);vUv=aU/(ly>39.5?16384.:1024.);vB=uDyn.yz;vec3 sn=w.xyz+normalize(vN)*.016;vS0=(uS0*vec4(sn,1.)).xyz*.5+.5;vS1=(uS1*vec4(sn,1.)).xyz*.5+.5;vS0.z-=.0011;vS1.z-=.002;
#endif
 gl_Position=uVP*w;if(uX.x>.5&&int(aC.x*255.+.5)==11)gl_Position=vec4(2.,2.,2.,1.);}`;
const CFS=`
in vec3 vW;in mediump vec3 vN,vC;flat in mediump vec4 vSl;flat in mediump float vRo;in vec2 vUv;in mediump vec2 vB;in mediump float vAo;in mediump float vFd;uniform sampler2DArray uTex;flat in mediump vec4 vFl;uniform float uFace;
#if NM
uniform sampler2DArray uNm;
#endif
#if HAIR
uniform sampler2D uHair;
#if NM
uniform sampler2D uWn;
#endif
#endif
#if FACE
uniform sampler2D uSkin;
#if NM
uniform sampler2D uWn;
#endif
#elif !HAIR
uniform sampler2D uCloth;
#if NM
uniform sampler2D uClothN;
#endif
#endif
out vec4 o;
void main(){vec3 N=normalize(vN);vec3 V=uEye-vW;float d=length(V);V/=d;vec3 al=vC;float ro=vRo,ao=vAo*vAo;float a=1.;vec3 S=vec3(0);
#if HAIR
 bool cp=vSl.y>39.5;vec4 h=texture(uHair,vUv);a=1.;if(!cp){a=clamp((h.a-.36)/max(fwidth(h.a),.02)+.5,0.,1.);a*=smoothstep(.0,.05,vUv.y);if(a<.3)discard;}
 if(!gl_FrontFacing&&!cp)N=-N;if(dot(N,V)<0.&&!cp)N=normalize(N-V*dot(N,V)*1.05);
 // arah helai dari turunan UV: sorot rambut memanjang mengikuti alur
 vec3 p1=dFdx(vW),p2=dFdy(vW);vec2 a1=dFdx(vUv),b1=dFdy(vUv);vec3 T=normalize(cross(p2,N)*a1.y+cross(N,p1)*b1.y+vec3(1e-5));
 #if NM
 vec2 hn=texture(uWn,vUv).rg*2.-1.;N=pert(N,vW,vUv,hn*clamp(1.35-d*.10,.25,1.)*(cp?1.1:.9));
 #endif
 al*=h.rgb*(cp?2.5:2.2)*(.50+.62*ao);float sf=(h.g-.45)*1.3;
#else
 float ly=vSl.y;bool sk=ly==26.;vec2 uv=vUv;vec4 tt=texture(uTex,vec3(uv,ly));vec3 q=tt.rgb*2.;
 #if FACE
 if(vSl.x<.5){vec4 f=texture(uSkin,vUv);al*=f.rgb*f.rgb*4.;ro=mix(.34,.78,f.a);sk=true;}
 else if(vSl.x>13.5){vec4 f=texture(uSkin,vUv);al=f.rgb*f.rgb*vC;ro=.09;}
 #else
 vec4 ct=vec4(1);if(ly>39.5){ct=texture(uCloth,vUv);if(ly>41.5){vec4 bt=texture(uTex,vec3(vUv*7.3,18.));al*=bt.rgb*bt.rgb*4.;}if(ly>40.5&&ly<41.5){al=ct.rgb*ct.rgb;ro=ct.a;}else{vec3 cq=ct.rgb*2.;al*=cq*cq;ro=clamp(ro*ct.a*1.16,.3,1.);}}
 else if(sk){
  // kulit: dari tekstur cukup terang-gelapnya, supaya sisa kompresi ETC2 tidak muncul sebagai bercak merah-hijau; buku jari dan telapak sedikit lebih merah, kuku lebih licin
  float g=dot(q,vec3(.30,.52,.18));al*=g*g;ro=clamp(ro*mix(1.,tt.a*1.15,.6),.08,1.);float rd=clamp(vFd,0.,1.);al*=mix(vec3(1.),vec3(1.05,.84,.79),rd*.62);if(vFd<0.){float ku=smoothstep(.35,.8,-vFd);al=mix(al,al*vec3(1.10,.98,.97)+vec3(.030,.018,.016),ku);ro=mix(ro,.26,ku);}}
 else{al*=q*q;ro=clamp(ro*mix(1.,tt.a*1.15,.6),.08,1.);}
 #endif
 #if NM
 float fd=clamp(1.25-d*.12,0.,1.);
 #if !FACE
 if(ly>39.5){vec2 n=(texture(uClothN,vUv).rg*2.-1.)*clamp(1.35-d*.09,.25,1.)*1.15+(texture(uNm,vec3(vUv*23.,23.)).rg*2.-1.)*.30*fd;if(vFd>.01&&ly<40.5||ly>41.5){vec2 n2=(texture(uNm,vec3(vUv*vec2(1.7,2.6)+vSl.x*.37,25.)).rg*2.-1.)*min(vFd,1.5)*.62;n+=n2;ao*=1.-min(length(n2)*.30,.28);}N=pert(N,vW,vUv,n);}else
 #endif
 if(vSl.x<13.5){vec2 n1=texture(uNm,vec3(vUv*(sk?3.:1.),ly)).rg*2.-1.;vec2 n=n1*(sk?.22:.55);
 #if FACE
 if(vSl.x<.5&&vUv.y<.80)n+=(texture(uWn,vUv).rg*2.-1.)*uFace;
 #endif
 #if !FACE
 if(!sk&&vFd>0.){vec2 n2=texture(uNm,vec3(vUv*.105+vSl.x*.37,25.)).rg*2.-1.;n+=n2*vFd*1.2;ao*=1.-min(length(n2)*vFd*.16,.3);}
 #endif
 N=pert(N,vW,vUv,n*(sk?clamp(1.6-d*.16,0.,1.):fd));}
 #endif
#endif
 float nl=dot(N,uSun);float s=nl>-.35?sh():0.;float nv=clamp(dot(N,V),0.,1.);vec3 amb=mix(uGnd,uSky,N.y*.5+.5)*vB.x+uLampC*vB.y*(.72+.38*N.y);amb*=ao*1.16;amb+=vec3(.007,.0075,.0095);
#if HAIR
 vec3 dif=uSunC*s*max(nl*.7+.3,0.)*.8;vec3 c=al*(dif+amb);vec3 H=normalize(V+uSun),Hu=normalize(V+vec3(0,1,0));vec3 ks=vec3(.055)+al*1.6,am=uSky*vB.x*.6+uLampC*vB.y*.5;if(cp){float q=max(dot(N,H),0.),qu=max(dot(N,Hu),0.);c+=uSunC*s*(pow(q,70.)*.55+pow(q,16.)*.30)*ks*smoothstep(-.1,.4,nl)+am*(pow(qu,20.)*.75)*ks*ao;}else{float th=dot(T,H)+sf*.30,st=sqrt(max(1.-th*th,0.)),tu=dot(T,Hu)+sf*.30;c+=uSunC*s*(pow(st,90.)*.60+pow(st,18.)*.34)*ks*smoothstep(-.3,.4,nl)+am*pow(sqrt(max(1.-tu*tu,0.)),22.)*.80*ks*ao;}c+=al*am*pow(1.-nv,3.)*.5*ao;
#else
 vec3 dif;if(sk){vec3 wr=vec3(.30,.17,.12);dif=uSunC*mix(vec3(s),vec3(min(1.,s*1.1),s,s),.6)*clamp((nl+wr)/(1.+wr),0.,1.)*mix(vec3(1.03,.98,.96),vec3(1),clamp(nl,0.,1.));amb*=vec3(1.04,.985,.96);}else dif=uSunC*s*max(nl*.92+.08,0.);
 vec3 c=al*(dif+amb);vec3 f0=vec3(sk?.028:.04);vec3 er=envR(reflect(-V,N),vW,ro,vB);c+=(er*envB(f0,ro,nv)*ao+uSunC*s*spec(f0,ro,N,V)*max(nl,0.))*(vSl.x>13.5?.45:sk?1.:.75);if(!sk)c+=al*(uSky*vB.x+uLampC*vB.y)*pow(1.-nv,3.)*.22*ao;
#endif
 c=mix(c,vFl.rgb,vFl.a*.6);c=fog(c,V,d);o=outc(c,a);}`;
const CHD=`
#if HAIR
in vec2 vUv;uniform sampler2D uHair;
#endif
void main(){}`;
const DVS=`layout(location=0)in vec3 aP;uniform mat4 uVP;
#if INST
layout(std140)uniform Benda{vec4 uOb[1020];};uniform int uBase;
#define BACA int bi=(uBase+gl_InstanceID)*5;mat4 uM=transpose(mat4(uOb[bi],uOb[bi+1],uOb[bi+2],vec4(0,0,0,1)));
#else
uniform mat4 uM;
#endif
void main(){
#if INST
 BACA
#endif
 gl_Position=uVP*(uM*vec4(aP,1.));}`;
const DFS=`void main(){}`;
// bayangan kontak di bawah kaki
const BVS=`layout(location=0)in vec4 iP;uniform mat4 uVP;out vec3 v;void main(){vec2 c=vec2(float(gl_VertexID&1),float(gl_VertexID>>1))*2.-1.;v=vec3(c,abs(iP.w));gl_Position=uVP*vec4(iP.x+c.x*.42,iP.y+.012,iP.z+c.y*.42,1.);}`;
const BFS=`in vec3 v;out vec4 o;void main(){float r=length(v.xy);o=vec4(0,0,0,smoothstep(1.,.05,r)*v.z);}`;
// ---------- langit ----------
const SKV=`out vec2 v;void main(){v=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);gl_Position=vec4(v,.99999,1.);}`;
const SKF=`in vec2 v;out vec4 o;uniform mat4 uInv;uniform vec3 uSun,uTop,uHor,uSunC,uFogS;uniform vec4 uT;uniform float uExp;uniform sampler2D uNoise;
float ns(vec2 p){return texture(uNoise,p).r;}float cl(vec2 p){return ns(p*.21+uT.x*.0004)*.68+texture(uNoise,p*.83-uT.x*.0007).g*.24+texture(uNoise,p*2.3).g*.1;}
float h1(float n){return fract(sin(n)*43758.5);}
void main(){vec4 q=uInv*vec4(v,1.,1.);vec3 d=normalize(q.xyz/q.w);float y=max(d.y,0.);float sd=max(dot(d,uSun),0.);vec3 c=mix(uHor,uTop,1.-exp(-y*3.1));c=mix(c,uHor*1.06+uFogS*.35,exp(-y*9.)*.5);{float s2=sd*sd,s4=s2*s2,s8=s4*s4,s32=s8*s8;s32*=s32;c+=uFogS*(s4*sd*.45*(1.-y)+s32*s8*.35);}
 if(uSun.y>-.05&&sd>.96)c+=uSunC*(smoothstep(.99935,.9997,sd)*14.+pow(sd,420.)*.8);float n=uT.z;
 if(n>.05&&d.y>0.){vec2 g=floor(d.xz/(d.y+.3)*90.);vec2 fq=fract(d.xz/(d.y+.3)*90.)-.5;float r=h1(dot(g,vec2(12.98,78.2)));fq+=vec2(h1(r*91.)-.5,h1(r*37.)-.5)*.6;c+=vec3(.9,.95,1.)*step(.985,r)*n*(.6+.4*sin(uT.x*2.+r*400.))*smoothstep(.16,.02,length(fq))*(.25+1.2*h1(r*311.));vec3 md=normalize(vec3(-.5,.62,-.35));float m=dot(d,md);vec2 mu=(d-md*m).xy*28.;c+=vec3(1.,.97,.88)*smoothstep(.9991,.99925,m)*n*(1.1+.5*(ns(mu*.1)-.5));c+=vec3(.3,.35,.5)*pow(max(m,0.),70.)*n*.25;}
 if(d.y>.012){vec2 p=d.xz/(d.y+.1)*.55;float a=cl(p);float k=smoothstep(.47-uT.w,.70-uT.w,a);if(k>0.){float b=cl(p+uSun.xz*.10);float lt=clamp(.62+(a-b)*4.2,0.,1.25);vec3 ck=mix(uTop*.42+uHor*.42,uSunC*.30+uHor*.62,mix(lt,.35+.6*a+(a-b)*2.2,clamp(uT.w*2.,0.,1.)))*(1.-.22*k)+uFogS*pow(sd,8.)*.9*(1.-k*.6);c=mix(c,ck,k*.92*smoothstep(.012,.16,d.y));}}
 // siluet kota dan bukit: tingginya tidak pernah lewat dari 0,062, jadi langit di atasnya tidak perlu menghitungnya
 if(d.y<.065){float az=atan(d.x,-d.z);float hz=texture(uNoise,vec2(az*.9,.31)).g*.02+texture(uNoise,vec2(az*3.1,.7)).g*.008;
 float far=.012+hz;far=max(far,.046*pow(max(0.,1.-abs(az-2.6)*1.3),1.1)-.01+hz*.9);far=max(far,.034*pow(max(0.,1.-abs(az-1.9)*1.5),1.)-.008+hz*.8);
 float rg=texture(uNoise,vec2(az*5.,d.y*9.)).g;vec3 m1=mix(uHor,uTop*.5+vec3(.02,.05,.06)*uSunC.g,.42+.16*rg);c=mix(c,mix(m1,uHor,exp(-max(d.y,0.)*26.)*.6),smoothstep(0.,.002,far-d.y)*.55);
 float nr=.012+texture(uNoise,vec2(az*2.2,.11)).g*.03+texture(uNoise,vec2(az*11.,.5)).g*.009;c=mix(c,mix(uHor*.80,uTop*.4,.25),smoothstep(0.,.002,nr*.8-d.y)*.6);}
#if ENC
 o=vec4(sqrt(clamp(c*.25,0.,1.)),1.);
#elif HDR
 o=vec4(min(c*uExp,vec3(60.)),1.);
#else
 c*=uExp;o=vec4(sqrt(c/(1.+c)),1.);
#endif
}`;
// ---------- hujan: garis air di sekitar kamera + percikan di permukaan teratas. Peta tinggi atap mencegah hujan masuk ruangan ----------
const RNH=`uniform mat4 uVP;uniform vec3 uEye;uniform vec4 uR,uAt;uniform sampler2D uAtap;out vec2 v;out float a;
float h(float n){return fract(sin(mod(n,911.)*12.9898)*43758.5453);}float atp(vec2 p){return texture(uAtap,(p-uAt.xy)*uAt.zw).r*16.;}
uniform vec4 uKa,uKb;float dlm(vec3 p){vec2 d=p.xz-uKa.xy;return uKb.w>.5&&abs(d.x*uKa.z+d.y*uKa.w)<uKb.x&&abs(d.x*uKa.w-d.y*uKa.z)<uKb.y&&p.y<uKb.z?0.:1.;}
`;
const RVS=RNH+`void main(){float id=float(gl_InstanceID);vec2 c=vec2(float(gl_VertexID&1)-.5,float(gl_VertexID>>1));vec3 b=vec3(17.,10.,17.),r=vec3(h(id+.1),h(id*1.37+3.1),h(id*1.91+7.7));float sp=9.+4.*h(id*.73+.4);vec3 vl=vec3(uR.z,-sp,uR.w),o=uEye-b*.5+vec3(0.,1.2,0.),p=o+mod(r*b+vl*uR.x-o,b);
 vec3 dr=normalize(vl),to=p-uEye;float ds=length(to);vec3 sd=normalize(cross(dr,to)+vec3(1e-4));a=dlm(p)*step(atp(p.xz),p.y-.1)*smoothstep(.5,1.6,ds)*smoothstep(8.6,5.,ds);v=vec2(c.x*2.,c.y);p+=sd*c.x*(.0065+.0011*ds)-dr*c.y*(.30+.30*h(id*2.3));gl_Position=a<.01?vec4(2.,2.,2.,1.):uVP*vec4(p,1.);}`;
const PVS=RNH+`void main(){float id=float(gl_InstanceID);vec2 c=vec2(float(gl_VertexID&1)-.5,float(gl_VertexID>>1));float t=uR.x*3.4+h(id*.77+.3)*7.,k=mod(floor(t),397.),f=fract(t);vec2 q=uEye.xz+(vec2(h(id+k*1.31),h(id*1.7+k*2.17))-.5)*vec2(19.);q=floor(q*50.)/50.;float y=atp(q);vec3 p=vec3(q.x,y+.004,q.y),to=p-uEye;float ds=length(to);vec3 sd=normalize(vec3(to.z,0.,-to.x)+vec3(1e-4));float z=mix(.025,.105,sqrt(f));p+=sd*c.x*z*1.7+vec3(0.,1.,0.)*c.y*z*(1.-.35*f);v=vec2(c.x*2.,c.y);a=(1.-f)*smoothstep(10.,5.,ds)*step(.4,ds)*dlm(p);if(abs(to.y)>7.)a=0.;gl_Position=a<.01?vec4(2.,2.,2.,1.):uVP*vec4(p,1.);}`;
const RFS=`in vec2 v;in float a;out vec4 o;uniform vec4 uC;void main(){
#if DEPTH
 float r=length(vec2(v.x,v.y*1.1));float k=smoothstep(.12,.0,abs(r-.82))*.8+smoothstep(.5,.0,abs(v.x))*smoothstep(1.,.1,v.y)*.35;k*=a*uC.a*1.7;
#else
 float k=(1.-abs(v.x))*smoothstep(0.,.25,v.y)*smoothstep(1.,.55,v.y)*a*uC.a;
#endif
 vec3 c=uC.rgb;
#if HDR
 o=vec4(c,k);
#else
 o=vec4(sqrt(c/(1.+c)),k);
#endif
}`;
// ---------- pascaproses ----------
const QV=`out vec2 v;void main(){v=vec2(gl_VertexID==1?2.:0.,gl_VertexID==2?2.:0.);gl_Position=vec4(v*2.-1.,0.,1.);}`;
const DEC=`
#if HDR
#define DE(c) (c)
#define EN(c) (c)
#else
vec3 DE(vec3 c){c=min(c*c,.995);return c/(1.-c);}vec3 EN(vec3 c){return sqrt(c/(1.+c));}
#endif
`;
const AOF=`in vec2 v;out vec4 o;uniform highp sampler2D uD;uniform vec4 uK;uniform sampler2D uNoise;uniform vec2 uPx;
float ld(vec2 u){float z=textureLod(uD,u,0.).r;return uK.x/(uK.y-z);}vec3 ps(vec2 u){float z=ld(u);return vec3((u*2.-1.)*uK.zw*z,z);}
void main(){vec3 p=ps(v);if(p.z>55.){o=vec4(1);return;}vec3 a=ps(v+vec2(uPx.x,0)),b=ps(v-vec2(uPx.x,0)),c=ps(v+vec2(0,uPx.y)),d=ps(v-vec2(0,uPx.y));vec3 dx=abs(a.z-p.z)<abs(b.z-p.z)?a-p:p-b,dy=abs(c.z-p.z)<abs(d.z-p.z)?c-p:p-d;vec3 n=normalize(cross(dy,dx));if(n.z>0.)n=-n;
 float R=.42,rs=R/(p.z*uK.z)*.5;rs=min(rs,.16);float r=texelFetch(uNoise,ivec2(gl_FragCoord.xy)&3,0).a*6.283,s=0.;const int NS=SMP;for(int i=0;i<NS;i++){float t=(float(i)+.5)/float(NS),an=r+float(i)*2.39996;vec2 e=vec2(cos(an),sin(an)*uK.z/uK.w)*rs*t;vec3 q=ps(v+e)-p;float l2=dot(q,q);s+=max(dot(q,n)-.012*p.z*.25-.008,0.)/(l2+.012)*smoothstep(R*R*1.8,0.,l2);}
 float ao=clamp(1.-s*.62/float(NS),0.,1.);o=vec4(mix(ao,1.,smoothstep(32.,55.,p.z)));}`;
const ABF=`in vec2 v;out vec4 o;uniform sampler2D uS;uniform highp sampler2D uD;uniform vec2 uPx;uniform vec4 uK;float ld(vec2 u){return uK.x/(uK.y-textureLod(uD,u,0.).r);}
void main(){float z=ld(v),s=0.,w=0.;for(int j=-1;j<3;j++)for(int i=-1;i<3;i++){vec2 u=v+(vec2(i,j)-.5)*uPx;float q=exp(-abs(ld(u)-z)*6./max(z*.3,1.));s+=texture(uS,u).r*q;w+=q;}o=vec4(s/max(w,.001));}`;
const BDF=DEC+`in vec2 v;out vec4 o;uniform sampler2D uS;uniform vec2 uPx;uniform float uTh;void main(){vec3 c=DE(texture(uS,v+uPx*vec2(-.5,-.5)).rgb)+DE(texture(uS,v+uPx*vec2(.5,-.5)).rgb)+DE(texture(uS,v+uPx*vec2(-.5,.5)).rgb)+DE(texture(uS,v+uPx*vec2(.5,.5)).rgb);c=min(c*.25,vec3(12.));if(uTh>0.){float l=max(c.r,max(c.g,c.b));c*=smoothstep(uTh,uTh*2.6,l);}o=vec4(EN(c),1.);}`;
const BUF=DEC+`in vec2 v;out vec4 o;uniform sampler2D uS;uniform vec2 uPx;void main(){vec3 c=DE(texture(uS,v).rgb)*4.;for(int i=0;i<4;i++){vec2 d=vec2(i<2?-1.:1.,(i&1)==0?-1.:1.);c+=DE(texture(uS,v+d*uPx).rgb)*2.;c+=DE(texture(uS,v+(i<2?vec2(d.y*1.6,0):vec2(0,d.y*1.6))*uPx).rgb);}o=vec4(EN(c/16.),1.);}`;
// kedalaman bidang untuk adegan: latar dan benda terlalu dekat menjadi lembut, wajah yang disorot tetap tajam
const COC=`uniform highp sampler2D uD;uniform vec4 uK,uF;float ld(vec2 u){return uK.x/(uK.y-textureLod(uD,u,0.).r);}float coc(float z){return clamp(max((z-uF.x)/max(z,.01)*uF.y-uF.w,(uF.x*.62-z)/uF.x*2.2),0.,1.);}
`;
const DFF=DEC+COC+`in vec2 v;out vec4 o;uniform sampler2D uS,uNoise;uniform vec2 uPx;void main(){float c0=coc(ld(v));vec3 c=DE(texture(uS,v).rgb);if(!(c.r+c.g+c.b<1e4))c=vec3(.2);float w=1.,r=texelFetch(uNoise,ivec2(gl_FragCoord.xy)&3,0).a*6.283;if(c0>.01)for(int i=0;i<SMP;i++){float t=sqrt((float(i)+.6)/float(SMP)),an=r+float(i)*2.39996;vec2 u=v+vec2(cos(an),sin(an))*uPx*t*c0*uF.z;float k=coc(ld(u));k=smoothstep(0.,.4,k)+.02;vec3 q=DE(texture(uS,u).rgb);if(q.r+q.g+q.b<1e4){c+=min(q,vec3(9.))*k;w+=k;}}o=vec4(EN(c/w),1.);}`;
const FIN=DEC+`
#if DOF
`+COC+`uniform sampler2D uDf;
#endif
in vec2 v;out vec4 o;uniform sampler2D uS,uAo,uBl,uNoise;uniform vec4 uG;uniform vec3 uTn;uniform vec2 uPx;
vec3 tm(vec3 x){x*=.92;vec3 a=x*(x*2.35+.055),b=x*(x*2.28+.72)+.155;return clamp(a/b,0.,1.);}
void main(){vec3 c=DE(texture(uS,v).rgb);
#if SHARP
 vec3 n=(DE(texture(uS,v+vec2(uPx.x,0)).rgb)+DE(texture(uS,v-vec2(uPx.x,0)).rgb)+DE(texture(uS,v+vec2(0,uPx.y)).rgb)+DE(texture(uS,v-vec2(0,uPx.y)).rgb))*.25;vec3 e=c-n;c=max(c+clamp(e*.38,-.12*(n+.05),.12*(n+.05)),0.);
#endif
#if DOF
 c=mix(c,DE(texture(uDf,v).rgb),smoothstep(.04,.34,coc(ld(v))));
#endif
#if AO
 float ao=texture(uAo,v).r;float lu=dot(c,vec3(.3,.59,.11));c*=mix(mix(vec3(1.),vec3(1.06,.99,.95),1.-ao)*ao,vec3(1),clamp(lu*.22,0.,.55));
#endif
#if BLOOM
 c+=DE(texture(uBl,v).rgb)*uG.y;
#endif
 c*=uTn;c=tm(c);c=pow(c,vec3(1./2.2));float l=dot(c,vec3(.3,.59,.11));
 // grading: bayangan sedikit dingin, sorot hangat, saturasi terkendali
 c=mix(vec3(l),c,uG.x);c+=mix(vec3(-.006,.0,.012),vec3(.010,.004,-.010),smoothstep(.12,.85,l))*uG.w;c=mix(c,c*c*(3.-2.*c),.30);vec2 q=v-.5;c*=1.-dot(q,q)*uG.z;c+=(texelFetch(uNoise,ivec2(gl_FragCoord.xy)&255,0).b-.5)/255.*1.5;o=vec4(c,1.);}`;
// Low: urutan yang sama dengan FIN, 16 bit. Kurva film dan pangkat 1/2,2 digabung jadi satu pecahan dari akar warna (galat paling besar 0,0022)
const FNR=`precision mediump float;in highp vec2 v;out vec4 o;uniform mediump sampler2D uS;uniform sampler2D uNoise;uniform vec4 uG;uniform vec3 uTn;
void main(){vec3 c=texture(uS,v).rgb;
#if !HDR
 c=min(c*c,.995);c/=1.-c;
#endif
 vec3 t=sqrt(max(c*uTn,0.));c=min(t*(.019763+t*(.033684+t*.996658))/(.017292+t*(.218088+t*(t-.032696))),1.);float l=dot(c,vec3(.3,.59,.11));
 c=mix(vec3(l),c,uG.x)+mix(vec3(-.006,.0,.012),vec3(.010,.004,-.010),smoothstep(.12,.85,l))*uG.w;c*=.7+c*(.9-.6*c);vec2 q=v-.5;c*=1.-dot(q,q)*uG.z;o=vec4(c+(texelFetch(uNoise,ivec2(gl_FragCoord.xy)&255,0).b-.5)*.00588,1.);}`;
// ---------- minimap: digambar langsung oleh GPU di kanvas game, tanpa kanvas 2D terpisah ----------
const PAV=`uniform vec4 uR;out vec2 v;void main(){vec2 c=vec2(float(gl_VertexID&1),float(gl_VertexID>>1))*2.-1.;v=c;gl_Position=vec4(uR.xy+c*uR.zw,0.,1.);}`;
// uK: pusat dunia, meter per jari-jari, cy; uW: cos, sin, lantai atas, piksel jari-jari
const PAF=`in vec2 v;out vec4 o;uniform sampler2D uPeta,uPeta2;uniform vec4 uK,uW,uDn,uL2;void main(){float r=length(v);float m=smoothstep(1.,1.-2.2/uW.w,r);if(m<=0.)discard;vec2 q=vec2(v.x,-v.y-uK.w)*uK.z;vec2 w=uK.xy+vec2(q.x*uW.x+q.y*uW.y,-q.x*uW.y+q.y*uW.x);vec2 t=(w-uDn.xy)*uDn.zw;vec3 c=vec3(.080,.112,.106);if(t.x>0.&&t.y>0.&&t.x<1.&&t.y<1.)c=texture(uPeta,t).rgb;if(uW.z>.5){vec2 t2=(w-uL2.xy)*uL2.zw;if(t2.x>0.&&t2.y>0.&&t2.x<1.&&t2.y<1.){vec4 e=texture(uPeta2,t2);c=mix(c,e.rgb,e.a);}}c*=1.-.34*smoothstep(.72,1.,r);o=vec4(c,m);}`;
const PBV=`layout(location=0)in vec4 iA;uniform vec4 uR,uK,uW;uniform float uTb;out vec2 v;out vec3 q;vec2 L(vec2 w){vec2 d=(w-uK.xy)/uK.z;return vec2(d.x*uW.x-d.y*uW.y,-(d.x*uW.y+d.y*uW.x)-uK.w);}
void main(){vec2 a=L(iA.xy),b=L(iA.zw),d=b-a;float l=max(length(d),1e-4);d/=l;vec2 n=vec2(-d.y,d.x),c=vec2(float(gl_VertexID&1),float(gl_VertexID>>1)*2.-1.);float h=uTb*1.2;vec2 p=mix(a-d*h,b+d*h,c.x)+n*c.y*h;v=p;q=vec3(dot(p-a,d),dot(p-a,n),l);gl_Position=vec4(uR.xy+p*uR.zw,0.,1.);}`;
const PBF=`in vec2 v;in vec3 q;out vec4 o;uniform vec4 uC,uW;uniform float uTb;void main(){if(dot(v,v)>.985)discard;float d=length(vec2(q.x-clamp(q.x,0.,q.z),q.y)),e=1.4/uW.w;float a=smoothstep(uTb+e,uTb-e,d),b=smoothstep(uTb*.60+e,uTb*.60-e,d);o=vec4(mix(vec3(.045,.075,.08),uC.rgb,b),a*mix(.62,1.,b));}`;
const PCV=`layout(location=0)in vec4 iA;layout(location=1)in vec4 iB;uniform vec4 uR;out vec2 v;flat out vec4 vB;void main(){vec2 c=vec2(float(gl_VertexID&1),float(gl_VertexID>>1))*2.-1.;float s=sin(iA.w),k=cos(iA.w);vec2 p=iA.xy+vec2(c.x*k+c.y*s,-c.x*s+c.y*k)*iA.z;float f=floor(iB.x+.5);v=(vec2(mod(f,8.),floor(f/8.))+vec2(c.x*.5+.5,.5-c.y*.5))/8.;vB=iB;gl_Position=vec4(uR.xy+p*uR.zw,0.,1.);}`;
const PCF=`in vec2 v;flat in vec4 vB;out vec4 o;uniform sampler2D uIk;void main(){vec4 t=texture(uIk,v);o=vec4(t.rgb*vB.yzw,t.a);if(o.a<.01)discard;}`;
// per lapisan: logam, kuat normal, kuat pantul, variasi makro
export const MAT=(()=>{const m=new Float32Array(128);for(let i=0;i<32;i++)m.set([0,.6,1,.07],i*4);const S=(i,...v)=>m.set(v,i*4);S(0,0,.18,1,.04);S(1,0,.7,1.05,.06);S(2,0,.20,.6,.06);S(3,0,.4,.9,.05);S(4,0,.9,.4,.22);S(5,0,.8,.7,.15);S(6,0,.9,.6,.13);S(7,0,1,.6,.18);S(8,0,.8,.6,.14);S(9,.75,.8,1,.08);S(10,0,.7,.5,.1);S(12,0,.8,.35,.2);S(13,0,.8,1.05,.04);S(14,0,.45,.7,.13);S(15,0,.4,.7,.05);S(16,0,.45,.45,.04);S(17,0,.35,1.05,.05);S(20,0,.9,1.4,.1);S(21,0,1,.4,.1);S(22,0,.6,1.05,.06);S(28,.85,.35,1,.04);S(29,0,.5,.7,.09);S(31,0,.3,1,.03);return m})();
const NO=112,NJ=40;const KS={},BIT={INST:1,ENC:2,ALPHA:4,DEPTH:8,FACE:16,HAIR:32,AO:64,BLOOM:128,SHARP:256,DOF:512,BASAH:1024};const NOL=[0,0,0];const PCM={CER:0,REFL:0,NM:0,PCF:0},PCMI={...PCM,INST:1};const ZS=new Float32Array(4),ZB=new Float32Array(16);const JAUH=new Float32Array([0,0,0,0,0,0,0,0,0,0,0,0,9,9,9,1]);
const dekat=(a,b)=>a.u-b.u;const RGN=[{},{INST:1},{BASAH:1},{BASAH:1,INST:1}];const gl2x=(gl,e)=>{gl.deleteTexture(e.t);gl.deleteFramebuffer(e.f)};
export class Gfx{
  constructor(cv,opt={}){this.cv=cv;const gl=this.gl=cv.getContext('webgl2',{antialias:false,alpha:false,depth:false,stencil:false,powerPreference:'high-performance',preserveDrawingBuffer:!!opt.keep});if(!gl)throw Error('WebGL2 tidak tersedia');this.aniso=gl.getExtension('EXT_texture_filter_anisotropic');this.hdr=gl.getExtension('EXT_color_buffer_float')?1:0;gl.getExtension('OES_texture_float_linear');this.maxS=gl.getParameter(gl.MAX_SAMPLES);
    this.empty=gl.createVertexArray();this.lamps=new Float32Array(64).fill(1);this.lamps[0]=0;this.I=M4.id();this.shK=this.shF='';this.stats={};this.exp=1;this.sh=[];this.pc={};this.tier='medium';this.Q={...TIER.medium};this.rt=null;this.dyn=1;this.kR=this.kJ=this.kU=this.kB=this.kA=1;this.kO=0;this.fr=0;this.look={sat:.97,bloom:.060,vig:.50,tone:1,tint:[1,1,1]};this.bb=gl.createBuffer();this.bv=gl.createVertexArray();gl.bindVertexArray(this.bv);gl.bindBuffer(gl.ARRAY_BUFFER,this.bb);gl.bufferData(gl.ARRAY_BUFFER,64*16,gl.DYNAMIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,4,gl.FLOAT,false,0,0);gl.vertexAttribDivisor(0,1);gl.bindVertexArray(null);this.ba=new Float32Array(64*4);this.md=gl.getExtension('WEBGL_multi_draw');this.kp=gl.getExtension('KHR_parallel_shader_compile');this.mc=new Int32Array(1024);this.mo=new Int32Array(1024);
    // satu buffer cincin (3 frame) untuk semua karakter dan benda bergerak: diunggah sekali per frame, lalu tiap gambar cukup menunjuk barisnya
    this.uF=new Float32Array(NO*512);this.oF=new Float32Array(4096*4);this.jF=new Float32Array(NJ*384);this.ub=[0,1,2].map(()=>[this.uF,this.oF,this.jF].map(a=>{const b=gl.createBuffer();gl.bindBuffer(gl.UNIFORM_BUFFER,b);gl.bufferData(gl.UNIFORM_BUFFER,a.byteLength,gl.DYNAMIC_DRAW);return b}));this.gm=new Map();this.rts=new Map();this.jb=[null,null];this.ui=0;this.pq=new Map()}
  // program dikompilasi sesuai kebutuhan kualitas, lalu disimpan
  P(name,v,f,D=KS){let b=0;for(const a in D)b+=a==='SMP'?D.SMP*4096:a==='PCF'||a==='NM'||a==='REFL'?2048:D[a]?BIT[a]:0;const m=this.pq.get(name)||(this.pq.set(name,new Map()),this.pq.get(name)),c=m.get(b);if(c)return c;const k=this.kunci(name,D),p=this.pc[k],r=p?p.p?p:this.selesai(k,p):this.selesai(k,this.pc[k]=this.mulai(name,v,f,D));m.set(b,r);return r}
  def(D){const Q=this.Q;return{NM:Q.nm,PCF:Q.pcf,REFL:Q.refl,HDR:this.hdr,ENC:0,ALPHA:0,DEPTH:0,FACE:0,HAIR:0,INST:0,BASAH:0,CER:1,...D}}
  kunci(name,D){const d=this.def(D);let k=name;for(const a in d)k+='|'+a+d[a];return k}
  mulai(name,v,f,D){const gl=this.gl,h=HEAD+Object.entries(this.def(D)).map(([a,b])=>`#define ${a} ${b}\n`).join(''),pr=gl.createProgram(),sh=[];for(const[t,s]of[[gl.VERTEX_SHADER,v],[gl.FRAGMENT_SHADER,f]]){const o=gl.createShader(t);gl.shaderSource(o,h+s);gl.compileShader(o);gl.attachShader(pr,o);sh.push(o)}gl.linkProgram(pr);return{t:pr,sh,name}}
  selesai(k,w){const gl=this.gl,pr=w.t;if(!gl.getProgramParameter(pr,gl.LINK_STATUS)){for(const o of w.sh)if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))throw Error(w.name+': '+gl.getShaderInfoLog(o));throw Error(w.name+' link: '+gl.getProgramInfoLog(pr))}for(const o of w.sh)gl.deleteShader(o);const u={};for(let i=0,n=gl.getProgramParameter(pr,gl.ACTIVE_UNIFORMS);i<n;i++){const a=gl.getActiveUniform(pr,i),l=gl.getUniformLocation(pr,a.name);if(l)u[a.name.replace('[0]','')]=l}gl.useProgram(pr);for(const[n,i]of[['uTex',0],['uAtlas',1],['uSkin',2],['uSh0',3],['uSh1',4],['uNm',5],['uLm',6],['uLeaf',7],['uHair',8],['uNoise',9],['uEnv',10],['uS',11],['uAo',12],['uBl',13],['uD',14],['uCloth',17],['uClothN',16],['uWn',20],['uAus',18],['uAtap',19],['uDf',15],['uPeta',21],['uPeta2',22],['uIk',23],['uCer',24]])if(u[n])gl.uniform1i(u[n],i);if(u.uMat)gl.uniform4fv(u.uMat,MAT);for(const[n,i]of[['Orang',0],['Benda',1],['Jari',2]]){const b=gl.getUniformBlockIndex(pr,n);if(b!==gl.INVALID_INDEX)gl.uniformBlockBinding(pr,b,i)}return this.pc[k]={p:pr,u}}
  // semua varian shader yang mungkin dipakai disiapkan di layar muat (dikompilasi paralel), supaya tidak ada jeda saat hujan, dialog, atau malam pertama kali muncul
  daftar(){const Q=this.Q,W=LIGHT+WFS,C=LIGHT+CFS,bl=+!!Q.bloom,ao=+!!Q.ssao,sp=+(Q.nm>0);return[['dunia',WVS,W],['dunia',WVS,W,{INST:1}],['alfa',WVS,W,{ALPHA:1}],['daun',IVS,LIGHT+IFS],['kar_body',CVS,C],['kar_head',CVS,C,{FACE:1}],['kar_hair',CVS,C,{HAIR:1}],['kard',CVS,CHD,{DEPTH:1}],['dalam',DVS,DFS,{DEPTH:1}],['dalam',DVS,DFS,{DEPTH:1,INST:1}],['langit',SKV,SKF],['tapak',BVS,BFS,{}],['hujan',RVS,RFS,{DEPTH:0}],['percik',PVS,RFS,{DEPTH:1}],['akhir',QV,FIN,{AO:ao,BLOOM:bl,SHARP:sp,DOF:0}],['akhir',QV,FIN,{AO:0,BLOOM:bl,SHARP:sp,DOF:0}],...(Q.leaf>.5?[['daunD',IVS,IDF,{DEPTH:1}]]:[]),...(Q.dof?[['dof',QV,DFF,{SMP:Q.dof}],['akhir',QV,FIN,{AO:ao,BLOOM:bl,SHARP:sp,DOF:1}],...(ao?[['akhir',QV,FIN,{AO:0,BLOOM:bl,SHARP:sp,DOF:1}]]:[])]:[]),...(bl?[['blurT',QV,BDF],['blurN',QV,BUF]]:[]),...(ao?[['ao',QV,AOF,{SMP:Q.ssao>1?12:7}],['aob',QV,ABF]]:[]),...(Q.refl?[['dunia',WVS,W,{ENC:1,REFL:0,NM:0,PCF:0}],['langit',SKV,SKF,{ENC:1}]]:[]),...(Q.nm?[]:[...RGN.map(D=>['ringan',WVR,WFR,D]),['akhirR',QV,FNR]]),['petaA',PAV,PAF],['petaB',PBV,PBF],['petaC',PCV,PCF],['dunia',WVS,W,PCM],['dunia',WVS,W,{...PCM,INST:1}]]}
  async hangat(){const gl=this.gl,L=this.daftar(),W=[];for(const[n,v,f,D={}]of L){const k=this.kunci(n,D);if(!this.pc[k]){this.pc[k]=this.mulai(n,v,f,D);W.push(k)}}for(const k of W){const w=this.pc[k];if(w.p)continue;if(this.kp)for(let i=0;i<400&&!gl.getProgramParameter(w.t,this.kp.COMPLETION_STATUS_KHR);i++)await new Promise(r=>setTimeout(r,12));if(!this.pc[k].p)try{this.selesai(k,w)}catch(e){/* program ringan yang ditolak mesin gambar HP tertentu tidak boleh menggagalkan game: pakai yang lama */if(!/^(ringan|akhirR)\|/.test(k))throw e;console.warn('Program ringan ditolak, memakai yang lama:',e.message);this.lama=1}}}
  bisaRingan(){if(this.lama||this.siapR)return!this.lama;try{for(const D of RGN)this.P('ringan',WVR,WFR,D);this.P('akhirR',QV,FNR);this.siapR=1}catch(e){console.warn('Program ringan ditolak, memakai yang lama:',e.message);this.lama=1}return!this.lama}
  // bangunan di Low: program ringan. Uniform warnanya sudah dikalikan pajanan, jadi shadernya tidak perlu mengalikan lagi
  ringan(inst,cam){const gl=this.gl,E=this.env,x=this.exp,w=E.wet||NOL,p=this.P('ringan',WVR,WFR,RGN[(w[0]>.01?2:0)+inst]),u=p.u,k=(n,a,m,b,j)=>gl.uniform3f(u[n],a[0]*m+(b?b[0]*j:0),a[1]*m+(b?b[1]*j:0),a[2]*m+(b?b[2]*j:0));gl.useProgram(p.p);gl.uniformMatrix4fv(u.uVP,false,cam.vp);gl.uniformMatrix4fv(u.uS0,false,this.S0);gl.uniformMatrix4fv(u.uS1,false,this.S1);gl.uniform3fv(u.uEye,cam.eye);gl.uniform3fv(u.uSun,E.sun);gl.uniform1f(u.uKb,E.fog*(cam.haze||1));gl.uniform1f(u.uEx,x);gl.uniform4fv(u.uLamps,this.lamps);gl.uniform4f(u.uT,this.time,E.wind,E.night,0);
    k('uCm',E.sunC,x);k('uCg',E.gnd,x);k('uCs',E.sky,x,E.gnd,-x);k('uCl',E.lamp,x);k('uCf',E.fogC,x);k('uCd',E.fogS,1.1*x,E.fogC,-.22*x);k('uE0',E.fogC,1.05*x);k('uE1',E.sky,1.25*x,E.fogC,-1.05*x);k('uE2',E.gnd,.8*x);gl.uniform3f(u.uKc,.007*x,.0075*x,.0095*x);
    if(u.uWet)gl.uniform4f(u.uWet,w[0],w[1],w[2],this.time%600);if(u.uCk){const c=this.cer;gl.uniform4f(u.uCk,1/this.W,1/this.H,c?1:0,0);if(c)gl.uniform4f(u.uCn,c.m[3],c.m[4],c.m[5],c.d)}return p}
  get pw(){return this.P('dunia',WVS,LIGHT+WFS)}get pwi(){return this.P('dunia',WVS,LIGHT+WFS,{INST:1})}get pa(){return this.P('alfa',WVS,LIGHT+WFS,{ALPHA:1})}get pi(){return this.P('daun',IVS,LIGHT+IFS)}
  setTier(t,extra={}){const o=this.Q;this.tier=t;this.Q={...TIER[t],...extra};if(!this.sh[0]||this.sh[0].z!==this.Q.sh||this.sh16!==!this.Q.pcf){this.sh16=!this.Q.pcf;this.setShadow(this.Q.sh)}if(this.Q.refl&&(!this.env3||this.env3.n!==this.Q.cube)){if(this.env3){gl2x(this.gl,this.env3)}this.mkEnv()}this.buangRT();this.pq.clear();this.siapR=0;this.shK=this.shF='';this.jb=[null,null];return o.tex!==this.Q.tex||o.nm!==this.Q.nm}
  setShadow(n){const gl=this.gl;const far=Math.min(2048,Math.round(n*1.34));for(const s of[...this.sh,...(this.sb||[])]){gl.deleteTexture(s.t);gl.deleteFramebuffer(s.f)}[this.sh,this.sb]=(L=>[L.slice(0,3),L.slice(3)])([n,n,far,n,far].map(z=>{const t=gl.createTexture();gl.activeTexture(gl.TEXTURE15);gl.bindTexture(gl.TEXTURE_2D,t);/* Low: 16 bit cukup (langkahnya 2,7 mm, batas aman bayangan 9 cm) dan menyalinnya tiap frame dua kali lebih ringan */gl.texStorage2D(gl.TEXTURE_2D,1,this.Q.pcf?gl.DEPTH_COMPONENT24:gl.DEPTH_COMPONENT16,z,z);for(const[a,b]of[[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_COMPARE_MODE,gl.COMPARE_REF_TO_TEXTURE],[gl.TEXTURE_COMPARE_FUNC,gl.LEQUAL],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,a,b);const f=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,f);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,t,0);gl.drawBuffers([gl.NONE]);gl.readBuffer(gl.NONE);return{t,f,z}}));gl.bindFramebuffer(gl.FRAMEBUFFER,null)}
  mkEnv(){const gl=this.gl,n=this.Q.cube||64,t=gl.createTexture();gl.activeTexture(gl.TEXTURE10);gl.bindTexture(gl.TEXTURE_CUBE_MAP,t);gl.texStorage2D(gl.TEXTURE_CUBE_MAP,Math.log2(n)+1,gl.RGBA8,n,n);gl.texParameteri(gl.TEXTURE_CUBE_MAP,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.texParameteri(gl.TEXTURE_CUBE_MAP,gl.TEXTURE_MAG_FILTER,gl.LINEAR);const f=gl.createFramebuffer(),d=gl.createRenderbuffer();gl.bindRenderbuffer(gl.RENDERBUFFER,d);gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT16,n,n);gl.bindFramebuffer(gl.FRAMEBUFFER,f);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,d);gl.bindFramebuffer(gl.FRAMEBUFFER,null);this.env3={t,f,n,face:0,all:1,p:[0,0,0]}}
  // target gambar: MSAA -> resolve -> pascaproses. Resolusi adaptif cukup mengganti ukuran di sini
  // satu anak tangga mutu dari laju.js (TANGGA): resolusi, ambang rincian, jarak, kepadatan daun, bayangan bergerak, rincian orang, bayangan sudut
  tangga(o){this.dyn=o.d;this.kR=o.r;this.kJ=o.j;this.kU=o.u;this.kB=o.b;this.kO=o.o;this.kA=o.a??1}
  buangSatu(R){const gl=this.gl;for(const k in R){const o=R[k];if(!o||k==='mem')continue;for(const x of[].concat(o)){if(x.t)gl.deleteTexture(x.t);if(x.f)gl.deleteFramebuffer(x.f);if(x.c)gl.deleteRenderbuffer(x.c);if(x.d)gl.deleteRenderbuffer(x.d);if(x.dt)gl.deleteTexture(x.dt)}}}
  buangRT(){for(const R of this.rts.values())this.buangSatu(R);this.rts.clear();this.rt=null;this.W=0}
  // tiap ukuran hanya dibuat sekali lalu disimpan: berpindah resolusi tidak lagi membuat ulang memori GPU
  targets(w,h){if(this.W===w&&this.H===h&&this.rt)return;const ky=w+'x'+h,ada=this.rts.get(ky);this.W=w;this.H=h;if(ada){this.rt=ada;this.rts.delete(ky);this.rts.set(ky,ada);return}if(this.rts.size>=(this.Q.msaa>1?3:8)){const[k0,R0]=this.rts.entries().next().value;this.buangSatu(R0);this.rts.delete(k0)}this.W=w;this.H=h;const gl=this.gl,Q=this.Q;
    const cf=this.hdr?gl.R11F_G11F_B10F:gl.RGBA8,tex=(W,H,f,lin=1)=>{const t=gl.createTexture();gl.activeTexture(gl.TEXTURE15);gl.bindTexture(gl.TEXTURE_2D,t);gl.texStorage2D(gl.TEXTURE_2D,1,f,W,H);const q=lin?gl.LINEAR:gl.NEAREST;gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,q);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,q);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);return t},fb=(W,H,f)=>{const t=tex(W,H,f),b=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,b);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,t,0);return{t,f:b,w:W,h:H}};
    const N={main:fb(w,h,cf)};const dt=N.main.dt=tex(w,h,gl.DEPTH_COMPONENT24,0);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,dt,0);const ms=Math.min(Q.msaa,this.maxS);this.ms=ms;if(ms>1){const f=gl.createFramebuffer(),c=gl.createRenderbuffer(),d=gl.createRenderbuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,f);gl.bindRenderbuffer(gl.RENDERBUFFER,c);gl.renderbufferStorageMultisample(gl.RENDERBUFFER,ms,cf,w,h);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.RENDERBUFFER,c);gl.bindRenderbuffer(gl.RENDERBUFFER,d);gl.renderbufferStorageMultisample(gl.RENDERBUFFER,ms,gl.DEPTH_COMPONENT24,w,h);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,d);N.ms={f,c,d}}
    if(Q.ssao){const a=w>>1,b=h>>1;N.ao=[fb(a,b,gl.R8),fb(a,b,gl.R8)]}if(Q.bloom){N.bl=[];let a=w>>2,b=h>>2;for(let i=0;i<3;i++){N.bl.push(fb(Math.max(4,a),Math.max(4,b),cf));a>>=1;b>>=1}}gl.bindFramebuffer(gl.FRAMEBUFFER,null);this.rt=N;this.rts.set(ky,N);this.mem=w*h*((ms>1?ms*8:0)+8)/1e6}
  fbo(W,H){const gl=this.gl,t=gl.createTexture();gl.activeTexture(gl.TEXTURE15);gl.bindTexture(gl.TEXTURE_2D,t);gl.texStorage2D(gl.TEXTURE_2D,1,this.hdr?gl.R11F_G11F_B10F:gl.RGBA8,W,H);for(const[a,b]of[[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,a,b);const f=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,f);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,t,0);return{t,f,w:W,h:H}}
  // peta tinggi permukaan teratas (atap/tanah), dipakai vertex shader hujan
  atap(d,w,h,x,z,sz){const gl=this.gl,t=gl.createTexture();gl.activeTexture(gl.TEXTURE19);gl.bindTexture(gl.TEXTURE_2D,t);gl.pixelStorei(gl.UNPACK_ALIGNMENT,1);gl.texStorage2D(gl.TEXTURE_2D,1,gl.R8,w,h);gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,w,h,gl.RED,gl.UNSIGNED_BYTE,d);for(const[a,b]of[[gl.TEXTURE_MIN_FILTER,gl.NEAREST],[gl.TEXTURE_MAG_FILTER,gl.NEAREST],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,a,b);this.atp=[x,z,1/(w*sz),1/(h*sz)]}
  hujan(cam,st){const w=this.env.wet;if(!w||w[1]<.02||!this.atp)return;const gl=this.gl,E=this.env,e=this.exp,a=this.env.angin||0,L=(E.sky[0]+E.sky[1]+E.sky[2])/3*.86+E.night*.10,c=[L*.96*e,L*1.0*e,L*1.05*e];gl.bindVertexArray(this.empty);gl.disable(gl.CULL_FACE);for(const[nm,vs,n,al,dp]of[['hujan',RVS,this.Q.rain*Math.min(1,.25+w[1])*(.4+.6*this.kU),.50,0],["percik",PVS,this.Q.rain*.19*w[1]*this.kU,.42,1]]){const p=this.P(nm,vs,RFS,{DEPTH:dp});gl.useProgram(p.p);gl.uniformMatrix4fv(p.u.uVP,false,cam.vp);gl.uniform3fv(p.u.uEye,cam.eye);gl.uniform4f(p.u.uR,this.time%600,w[1],a*1.5+.4,a*.7);gl.uniform4f(p.u.uAt,...this.atp);{const d=this.dlm;d?(gl.uniform4f(p.u.uKa,d.x,d.z,d.hx,d.hz),gl.uniform4f(p.u.uKb,d.L/2+.1,d.W/2+.1,d.H+.3,1)):gl.uniform4f(p.u.uKb,0,0,0,0)}gl.uniform4f(p.u.uC,...c,al*(.55+.45*w[1]));gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,Math.max(1,Math.round(n)));st.draw++}}
  vao(d,o={}){const gl=this.gl,v=gl.createVertexArray();gl.bindVertexArray(v);const b=(i,a,n,t,norm)=>{const f=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,f);gl.bufferData(gl.ARRAY_BUFFER,a,gl.STATIC_DRAW);gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,n,t,norm,0,0)};const N=d.n;b(0,d.pos.subarray(0,N*3),3,gl.FLOAT,false);b(1,d.nrm.subarray(0,N*4),4,gl.BYTE,true);b(2,d.col.subarray(0,N*4),4,gl.UNSIGNED_BYTE,true);b(3,d.uv.subarray(0,N*2),2,gl.SHORT,false);b(4,d.bake.subarray(0,N*4),4,gl.UNSIGNED_BYTE,true);if(d.lm)b(5,d.lm.subarray(0,N*2),2,gl.UNSIGNED_SHORT,true);if(d.mor)d.mor.forEach((m,i)=>b(6+i,m,4,gl.BYTE,true));const e=gl.createBuffer();gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,e);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,d.idx,gl.STATIC_DRAW);gl.bindVertexArray(null);return v}
  vaoS(d){const gl=this.gl,v=gl.createVertexArray();gl.bindVertexArray(v);const b=(i,a,n,t,q)=>{const f=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,f);gl.bufferData(gl.ARRAY_BUFFER,a,gl.STATIC_DRAW);gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,n,t,q,0,0)};b(0,d.pos,3,gl.FLOAT,false);b(2,d.col,4,gl.UNSIGNED_BYTE,true);b(4,d.bake,4,gl.UNSIGNED_BYTE,true);const e=gl.createBuffer();gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,e);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,d.idx,gl.STATIC_DRAW);gl.bindVertexArray(null);return{vao:v,n:d.idx.length}}
  world(m,ins,pvs){const gl=this.gl;this.pvs=pvs;let n=0;for(const c of m.chunks)c.i=n++;this.wv=this.vao(m);this.ch=m.chunks.filter(c=>c.cat!=='d');for(const c of this.ch)c.jj=Math.hypot(c.bb[3]-c.bb[0],c.bb[5]-c.bb[2])*.15;this.dm={};for(const c of m.chunks)if(c.cat==='d')this.dm[c.k]=c;
    const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,ins.buf,gl.STATIC_DRAW);this.ic=ins.chunks;for(const c of ins.chunks){c.i=n++;c.v=gl.createVertexArray();gl.bindVertexArray(c.v);const o=c.off*24;for(const[i,k,t,nr,q]of[[0,3,gl.FLOAT,false,0],[1,4,gl.BYTE,true,12],[2,4,gl.UNSIGNED_BYTE,true,16],[3,4,gl.UNSIGNED_BYTE,true,20]]){gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,k,t,nr,24,o+q);gl.vertexAttribDivisor(i,1)}}gl.bindVertexArray(null)}
  // ---------- isi toko yang dialirkan: satu VAO per toko, dibuat saat pemain mendekat dan dibuang saat menjauh ----------
  // Buffer dinaikkan ke GPU satu per frame (isiCicil) supaya kedatangan satu toko tidak menghentak.
  isiBaru(id,d){this.isi??=new Map();this.isiLepas(id);const bb=[1e9,1e9,1e9,-1e9,-1e9,-1e9];for(const c of d.chunks)for(let i=0;i<3;i++){bb[i]=Math.min(bb[i],c.bb[i]);bb[i+3]=Math.max(bb[i+3],c.bb[i+3])}const q={id,d,bb,mir:d.mir||[],B:[],v:this.gl.createVertexArray(),k:0,siap:0,px:this.ch.find(c=>c.k==='p:'+id)?.i??-1,op:d.chunks.filter(c=>c.cat!=='g'&&c.cat!=='a'),al:d.chunks.filter(c=>c.cat==='a'),kc:d.chunks.filter(c=>c.cat==='g')};this.isi.set(id,q);return q}
  isiCicil(){if(this.isi)for(const q of this.isi.values()){if(q.siap)continue;const gl=this.gl,d=q.d,L=[[0,d.pos,3,gl.FLOAT,false],[1,d.nrm,4,gl.BYTE,true],[2,d.col,4,gl.UNSIGNED_BYTE,true],[3,d.uv,2,gl.SHORT,false],[4,d.bake,4,gl.UNSIGNED_BYTE,true]],f=gl.createBuffer(),e=L[q.k];q.B.push(f);gl.bindVertexArray(q.v);if(e){gl.bindBuffer(gl.ARRAY_BUFFER,f);gl.bufferData(gl.ARRAY_BUFFER,e[1],gl.STATIC_DRAW);gl.enableVertexAttribArray(e[0]);gl.vertexAttribPointer(e[0],e[2],e[3],e[4],0,0)}else{gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,f);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,d.idx,gl.STATIC_DRAW);gl.vertexAttrib2f(5,1,1);q.siap=1;q.d=null}gl.bindVertexArray(null);q.k++;return true}return false}
  isiLepas(id){const q=this.isi?.get(id);if(!q)return;const gl=this.gl;for(const b of q.B)gl.deleteBuffer(b);gl.deleteVertexArray(q.v);this.isi.delete(id)}
  // toko yang isinya perlu digambar frame ini; barang kecil (f2) hanya dari dekat
  isiTampak(F,V,ex,ez,px=0){const R=[];if(this.isi)for(const q of this.isi.values()){if(!q.siap||V&&q.px>=0&&!V(q.px)||!Gfx.inF(F,q.bb))continue;const b=q.bb,d=Math.hypot(Math.max(b[0]-ex,0,ex-b[3]),Math.max(b[2]-ez,0,ez-b[5]));if(d>40)continue;q.gb=q.op.filter(c=>(c.cat!=='f2'||d<(this.Q.lod?7:11))&&Gfx.inF(F,c.bb));for(const c of q.gb)c.q=px?this.rinci(c,d,px):c.n;R.push(q)}return R}
  static frustum(m){const P=[];for(const[r,s]of[[0,1],[0,-1],[1,1],[1,-1],[2,1],[2,-1]]){const a=m[3]+s*m[r],b=m[7]+s*m[4+r],c=m[11]+s*m[8+r],d=m[15]+s*m[12+r],l=1/Math.hypot(a,b,c);P.push([a*l,b*l,c*l,d*l])}return P}
  static inF(P,b){for(const p of P)if(p[0]*(p[0]>0?b[3]:b[0])+p[1]*(p[1]>0?b[4]:b[1])+p[2]*(p[2]>0?b[5]:b[2])+p[3]<0)return false;return true}
  static ball(P,x,y,z,r){for(const p of P)if(p[0]*x+p[1]*y+p[2]*z+p[3]<-r)return false;return true}
  sunMat(c,r,n){const s=this.env.sun,up=Math.abs(s[1])>.98?[1,0,0]:[0,1,0];const V=M4.look([s[0],s[1],s[2]],[0,0,0],up);const p=M4.pt(V,...c),t=2*r/n;const x=Math.round(p[0]/t)*t,y=Math.round(p[1]/t)*t;const O=M4.ortho(r,-p[2]-90,-p[2]+90);O[12]=-x/r;O[13]=-y/r;return M4.mul(O,V)}
  // Daftar terlihat (lihat.data.js): dari tiap sel 4 m, potongan dunia dan sel mana saja yang mungkin tampak menurut dinding yang sebenarnya.
  // Empat sel terdekat digabung supaya yang ada di balik sudut tidak telat muncul; penggabungannya hanya dikerjakan saat kamera pindah sel. Hasil: k => potongan k mungkin tampak
  vis(x,y,z){const p=this.pvs;if(!p||y>6.9||y<0)return null;const u=(x-p.x)/4,v=(z-p.z)/4,i=Math.floor(u),j=Math.floor(v),l=y>3.2?1:0;if(i<0||j<0||i>=p.w||j>=p.h)return null;
    const i2=clamp(i+(u-i<.5?-1:1),0,p.w-1),j2=clamp(j+(v-j<.5?-1:1),0,p.h-1),ky=((l*p.h+j)*p.w+i)*4+(i2>i?1:0)+(j2>j?2:0);if(ky!==p.ky){p.ky=ky;const at=(a,b)=>(l*p.h+b)*p.w+a,O=[at(i,j),at(i2,j),at(i,j2),at(i2,j2)];for(const[d,b,g]of[[p.d,p.b,p.g??=new Uint8Array(p.b)],[p.s,p.cb,p.gs??=new Uint8Array(p.cb||0)]]){if(!d)continue;const[a,c,e,f]=O.map(o=>o*b);for(let k=0;k<b;k++)g[k]=d[a+k]|d[c+k]|d[e+k]|d[f+k]}}return this.vk??=k=>p.g[k>>3]>>(k&7)&1}
  // orang atau benda di (x, y, z) dengan jari-jari r: mungkinkah tampak dari sel kamera yang terakhir ditanyakan ke vis()?
  selTampak(x,y,z,r){const p=this.pvs,g=p.gs,a=Math.max(0,Math.floor((x-r-p.x)/4)),b=Math.min(p.w-1,Math.floor((x+r-p.x)/4)),c=Math.max(0,Math.floor((z-r-p.z)/4)),d=Math.min(p.h-1,Math.floor((z+r-p.z)/4));if(a>b||c>d||y>5.8||y<-.6)return true;for(let j=c;j<=d;j++)for(let i=a;i<=b;i++){const k=j*p.w+i;if(y<2.5&&g[k>>3]>>(k&7)&1)return true;if(y+1.9>2.9){const q=p.w*p.h+k;if(g[q>>3]>>(q&7)&1)return true}}return false}
  leaves(p,L,st,ex,ez,depth,ey=1.6){const gl=this.gl,Q=this.Q;if(p.u.uEv){const s=this.env.sun;depth?gl.uniform3f(p.u.uEv,s[0]*2e3,s[1]*2e3,s[2]*2e3):gl.uniform3f(p.u.uEv,ex,ey,ez)}for(const c of L){const b=c.bb,dx=Math.max(b[0]-ex,0,ex-b[3]),dz=Math.max(b[2]-ez,0,ez-b[5]),d=Math.hypot(dx,dz);let f,s=1;if(c.cls==='r'||c.cls==='q'){const G=(c.cls==='q'?Q.gd*2.2:Q.gd)*this.kJ;if(d>G)continue;f=Q.grass*this.kU;s=f<.5?1.25:1;gl.uniform4f(p.u.uL,s,G,ex,ez)}else{const k=c.cls==='h'?1.6:1;if(c.cls==='h'&&d>70)continue;f=(d*k<16?1:d*k<34?.62:d*k<70?.34:.17)*(depth?.6:1)*Q.leaf*this.kU;s=Math.min(2.1,Math.pow(1/Math.max(f,.05),.42));gl.uniform4f(p.u.uL,s,1e5,ex,ez)}const n=Math.max(1,Math.round(c.n*f));gl.bindVertexArray(c.v);gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,n);st.draw++;st.tri+=n*2;st.inst+=n}}
  // isi buffer frame ini: matriks tulang, warna, ekspresi, dan cahaya setiap karakter; posisi dan warna setiap benda bergerak
  siapkan(S,F,Fs,on,st){const gl=this.gl,Q=this.Q,cam=S.cam,[ex,ey,ez]=cam.eye,uf=this.uF,of=this.oF,fx=cam.focus[0],fz=cam.focus[2],sr=(Q.sr*.95)**2,z=S.zoom||1;let n=0,nj=0;const M=this.lm||(this.lm=[]),B=this.lb||(this.lb=[]);M.length=B.length=0;
    const Fm=this.cer?.F,tp=!S.bare&&this.vis(ex,ey,ez)&&this.pvs.s?(o,r)=>this.selTampak(o.x,o.y,o.z,r):null;for(const c of S.chars){c._f=Gfx.ball(F,c.x,c.y+.9,c.z,1.3)&&(!tp||tp(c,.7));c._v=!c.hide&&(c._f||!!Fm&&Gfx.ball(Fm,c.x,c.y+.9,c.z,1.3));const dx=c.x-fx,dz=c.z-fz,fd=dx*dx+dz*dz,b=on&&fd<sr&&Gfx.ball(Fs,c.x,c.y+.9,c.z,1.2)&&(!tp||c._f||tp(c,3));c._b=b;if(!c._v&&!b||n>=NO)continue;if(c._basi){c._basi=0;c.solve()}if(c._v){const d=Math.hypot(c.x-ex,c.z-ez)*z;c.lodI=S.bare?0:Math.min(3,(d<3.6?0:d<9?1:d<21?2:3)+(Q.lod&&d>2?1:0)+(this.kO&&d>5?1:0));c._d=d;M.push(c)}if(b){c._sl=S.bare||fd<49?2:3;B.push(c)}
      const o=n*512;c._r=n++;const Bn=c.bones;for(let i=0,p=o;i<512;i+=16,p+=12){uf[p]=Bn[i];uf[p+1]=Bn[i+4];uf[p+2]=Bn[i+8];uf[p+3]=Bn[i+12];uf[p+4]=Bn[i+1];uf[p+5]=Bn[i+5];uf[p+6]=Bn[i+9];uf[p+7]=Bn[i+13];uf[p+8]=Bn[i+2];uf[p+9]=Bn[i+6];uf[p+10]=Bn[i+10];uf[p+11]=Bn[i+14]}uf.set(c.pal,o+384);uf.set(c.bend||ZB,o+448);uf.set(c.sway||ZS,o+464);uf.set(c.morph,o+468);const l=S.probe(c);uf[o+472]=1;uf[o+473]=l[0];uf[o+474]=l[1];uf[o+475]=1;uf[o+476]=1;uf[o+477]=.95;uf[o+478]=.8;uf[o+479]=c.flash||0;uf[o+480]=c.duduk?1:0;uf[o+481]=c.tanpaKepala||0;
      // ruas jari hanya untuk yang dekat (LOD 0 dan 1); yang jauh memakai mesh tangan tanpa ruas
      c._j=-1;if(c._v&&c.lodI<2){if(nj<NJ){c._j=nj;c.jariKe(this.jF,nj++*384)}else c.lodI=2}}
    this.no=n;
    // benda bergerak dikelompokkan per bentuk lalu digambar sekali banyak (instancing)
    const G=this.gm;for(const g of G.values()){g.a.length=0;g.b.length=0}const D=Q.dist*this.kJ,sd=Q.sr*1.5;for(const d of S.dyn){if(d.hide)continue;const u=d.x-ex,w=d.z-ez,q=d.far||D;if(u*u+w*w>q*q)continue;let g=G.get(d.mesh);if(!g){const c=this.dm[d.mesh];if(!c)continue;G.set(d.mesh,g={c,a:[],b:[],o:0,q:0,kaca:!!d.kaca})}const r=d.r||1.6;if(on&&!d.noSh){const a=d.x-fx,b=d.z-fz,l=sd+r;if(a*a+b*b<l*l&&Gfx.ball(Fs,d.x,d.y+.8,d.z,r))g.b.push(d)}if(!d.luput&&(Gfx.ball(F,d.x,d.y+.8,d.z,d.r||1.8)&&(!tp||(d.r||1.8)>7||tp(d,d.r||1.8))||Fm&&Gfx.ball(Fm,d.x,d.y+.8,d.z,d.r||1.8)))g.a.push(d)}
    let k=0;const isi=L=>{if(!L.length)return 0;if(k%204+L.length>204&&k%204)k=Math.ceil(k/204)*204;const s=k;for(const d of L){if(k>=816)break;const o=Math.floor(k/204)*4096+k%204*20,m=d.m;of[o]=m[0];of[o+1]=m[4];of[o+2]=m[8];of[o+3]=m[12];of[o+4]=m[1];of[o+5]=m[5];of[o+6]=m[9];of[o+7]=m[13];of[o+8]=m[2];of[o+9]=m[6];of[o+10]=m[10];of[o+11]=m[14];const l=S.probe(d),t=d.tint;of[o+12]=1;of[o+13]=l[0];of[o+14]=l[1];of[o+15]=d.em??1;of[o+16]=t?t[0]*t[0]:1;of[o+17]=t?t[1]*t[1]:1;of[o+18]=t?t[2]*t[2]:1;of[o+19]=1;k++}return s};this.adaKaca=false;for(const g of G.values()){g.o=isi(g.a);g.q=isi(g.b);if(g.kaca&&g.a.length)this.adaKaca=true}
    this.ui=(this.ui+1)%3;const[a,b]=this.ub[this.ui];if(n){gl.bindBuffer(gl.UNIFORM_BUFFER,a);gl.bufferSubData(gl.UNIFORM_BUFFER,0,uf,0,n*512)}if(nj){gl.bindBuffer(gl.UNIFORM_BUFFER,this.ub[this.ui][2]);gl.bufferSubData(gl.UNIFORM_BUFFER,0,this.jF,0,nj*384)}if(k){gl.bindBuffer(gl.UNIFORM_BUFFER,b);gl.bufferSubData(gl.UNIFORM_BUFFER,0,of,0,Math.floor((k-1)/204)*4096+((k-1)%204+1)*20)}}
  baris(c){const gl=this.gl;gl.bindBufferRange(gl.UNIFORM_BUFFER,0,this.ub[this.ui][0],c._r*2048,2048)}
  barisJ(c){const gl=this.gl;gl.bindBufferRange(gl.UNIFORM_BUFFER,2,this.ub[this.ui][2],Math.max(0,c._j)*1536,1536)}
  benda(p,ky,off,st,kaca=false){const gl=this.gl,b=this.ub[this.ui][1];let pg=-1;for(const g of this.gm.values()){let n=g[ky].length,o=g[off];if(!n||g.kaca!==kaca)continue;while(n>0){const q=Math.floor(o/204),k=Math.min(n,204-o%204);if(q>3)break;if(q!==pg){pg=q;gl.bindBufferRange(gl.UNIFORM_BUFFER,1,b,q*16384,16384)}gl.uniform1i(p.u.uBase,o%204);gl.drawElementsInstanced(gl.TRIANGLES,g.c.n,gl.UNSIGNED_INT,g.c.off,k);st.draw++;st.tri+=g.c.n/3*k;n-=k;o+=k}}}
  // bayangan karakter: badan, kepala, dan rambut sudah digabung jadi satu mesh
  charShadow(st){const gl=this.gl,L=this.lb;if(!L.length)return;const p=this.P('kard',CVS,CHD,{DEPTH:1});gl.useProgram(p.p);gl.uniformMatrix4fv(p.u.uVP,false,this.S0);for(const c of L){const g=c.mesh.sh(c._sl);if(!g)continue;this.baris(c);gl.bindVertexArray(g.vao);gl.drawElements(gl.TRIANGLES,g.n,gl.UNSIGNED_SHORT,0);st.draw++;st.tri+=g.n/3}}
  charDraw(S,st,mir){const gl=this.gl,C=this.cer,L=!C?this.lm:mir?this.lm.filter(c=>(c.x-C.m[0])**2+(c.z-C.m[2])**2<120&&Gfx.ball(C.F,c.x,c.y+.9,c.z,1.3)):this.lm.filter(c=>c._f);/* selagi ada cermin: tiap sisi hanya menggambar orang yang memang tampak di sisinya */if(!L.length)return;L.sort((a,b)=>a._d-b._d);let t2=null,t8=null,t20=null;const tx=(u,t)=>{gl.activeTexture(gl.TEXTURE0+u);gl.bindTexture(gl.TEXTURE_2D,t)};
    for(const part of['body','head','hair']){const hr=part==='hair',fc=part==='head',p=this.P('kar_'+part,CVS,LIGHT+CFS,fc?{FACE:1}:hr?{HAIR:1}:{});this.uni(p,mir||S.cam);if(hr){gl.disable(gl.CULL_FACE);if(this.ms>1)gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE)}else gl.enable(gl.CULL_FACE);let uf=-1;
      for(const c of L){if(c.tanpaKepala&&part!=='body'&&!mir)continue;const g0=c.mesh.lod[c.lodI][part];if(!g0)continue;this.baris(c);if(part==='body')this.barisJ(c);for(const g of Array.isArray(g0)?g0:[g0]){if(fc){if(this.skin){const t=this.skin[g.face]||this.skin.find(Boolean);if(t!==t2)tx(2,t2=t)}if(p.u.uWn){const w=this.wn?.[g.fem?1:0];if(w&&w!==t20)tx(20,t20=w);const k=w?1:0;if(k!==uf)gl.uniform1f(p.u.uFace,uf=k)}}else if(hr&&this.rg){const k=g.tx??2;if(this.rg[k]!==t8)tx(8,t8=this.rg[k]);if(this.rn&&this.rn[k]!==t20)tx(20,t20=this.rn[k])}gl.bindVertexArray(g.vao);gl.drawElements(gl.TRIANGLES,g.n,gl.UNSIGNED_SHORT,0);st.draw++;st.tri+=g.n/3}}}
    gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE)}
  uni(p,cam,S={}){const gl=this.gl,u=p.u,E=this.env;gl.useProgram(p.p);gl.uniformMatrix4fv(u.uVP,false,cam.vp);if(u.uS0)gl.uniformMatrix4fv(u.uS0,false,this.S0);if(u.uS1)gl.uniformMatrix4fv(u.uS1,false,this.S1);gl.uniform3fv(u.uEye,cam.eye);gl.uniform3fv(u.uSun,E.sun);gl.uniform3fv(u.uSunC,E.sunC);gl.uniform3fv(u.uSky,E.sky);gl.uniform3fv(u.uGnd,E.gnd);gl.uniform3fv(u.uLampC,E.lamp);gl.uniform3fv(u.uFogC,E.fogC);gl.uniform3fv(u.uFogS,E.fogS);gl.uniform4f(u.uP,E.fog*(cam.haze||1),this.exp,1/this.sh[1].z,0);if(u.uLamps)gl.uniform4fv(u.uLamps,this.lamps);if(u.uCk){const c=this.cer;gl.uniform4f(u.uCk,1/this.W,1/this.H,c?1:0,0);if(c)gl.uniform4f(u.uCn,c.m[3],c.m[4],c.m[5],c.d)}if(u.uT)gl.uniform4f(u.uT,this.time,E.wind,E.night,0);if(u.uAlpha)gl.uniform1f(u.uAlpha,.10);if(u.uWet){const w=E.wet||NOL;gl.uniform4f(u.uWet,w[0],w[1],w[2],this.time%600)}const b=this.boxR;if(u.uBox0){gl.uniform4f(u.uBox0,b?b[0]:0,b?b[1]:0,b?b[2]:0,b?1:0);gl.uniform4f(u.uBox1,b?b[3]:0,b?b[4]:0,b?b[5]:0,0);gl.uniform3fv(u.uPrb,this.env3?.p||cam.eye)}}
  statics(S,cam,F,ex,ey,ez,D,st,lo,dari){const gl=this.gl,V=dari?this.vis(...dari):this.vis(ex,ey,ez),near=b=>Math.hypot(Math.max(b[0]-ex,0,ex-b[3]),Math.max(b[2]-ez,0,ez-b[5]));const lim={s:lo?55:260,g0:900,m:lo?0:Math.min(D*1.05,52),f:lo?9:D,f2:lo?9:ey>3?D:D*.5,n:200,a:lo?0:90,k:lo?0:1e4,h:lo||ey<4.2?0:1e4,p:lo?16:78};const px=lo?0:this.ambang(cam),L=[],A=[];/* digambar dari yang dekat: yang tertutup dinding tidak ikut diwarnai lalu ditimpa. Yang jaraknya mirip tetap berurutan di memori supaya bisa digambar sekaligus */for(const c of this.ch){const l=lim[c.cat];if(!l||c.cat==='p'&&!lo&&this.isi?.get(c.k.slice(2))?.siap||V&&c.cat!=='k'&&c.cat!=='h'&&!V(c.i))continue;const d=near(c.bb);if(d>=l||!Gfx.inF(F,c.bb))continue;c.q=px?this.rinci(c,d,px):c.n;c.u=Math.floor(Math.log2(1+d+c.jj)*2)*1e9+c.off;(c.cat==='a'?A:L).push(c)}if(!this.uji?.urut){L.sort(dekat);A.sort(dekat)}return[L,A,V]}
  // sudut pandang (radian) setebal ambang rincian; 0 = semua bagian digambar
  ambang(cam){const r=this.kR>1.4?Math.max(.35,this.Q.rn)*this.kR:this.Q.rn*this.kR;return r&&cam.p5?r*2/(cam.p5*this.cv.height*this.dyn):0}
  // banyaknya indeks yang perlu digambar dari jarak d: bagian yang tebalnya di layar di bawah ambang ada di belakang urutan
  rinci(c,d,px){const r=c.r;if(!r)return c.n;const t=px*d;let k=4;while(k&&TEBAL[k-1]<t)k--;return r[k]}
  render(S){const gl=this.gl,E=this.env=S.env,cam=S.cam,st=this.stats={draw:0,tri:0,inst:0,sh:0,ch:0},Q=this.Q;this.time=S.time;this.fr++;const ang=E.sunKey;this.boxR=S.box||null;
    // --- bayangan: peta statis disimpan dan diperbarui dengan dicicil beberapa frame di peta cadangan, lalu ditukar sekaligus ---
    const on=E.sunC[0]+E.sunC[1]>.02,pd=this.P('dalam',DVS,DFS,{DEPTH:1}),sh=this.sh,F=Gfx.frustum(cam.vp);let S0=this.S0,S1=this.S1;gl.enable(gl.DEPTH_TEST);gl.depthMask(true);gl.disable(gl.BLEND);gl.colorMask(false,false,false,false);
    if(S.bare){this.S0=this.sunMat([0,1,0],2.6,sh[1].z);this.S1=JAUH;gl.bindFramebuffer(gl.FRAMEBUFFER,sh[1].f);gl.clear(gl.DEPTH_BUFFER_BIT)}else this.bayang(S,on,ang,pd,st);
    this.cer=S.bare||!Q.cer?null:this.pilihCermin(S,cam,F);const Fs=Gfx.frustum(this.S0);this.siapkan(S,F,Fs,on&&!!this.kB||!!S.bare,st);
    const bg=this.kB||S.bare;if(on&&!bg)this.shOff=0;else if(on||S.bare){const z=sh[1].z;if(!S.bare){gl.bindFramebuffer(gl.READ_FRAMEBUFFER,sh[0].f);gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,sh[1].f);gl.invalidateFramebuffer(gl.DRAW_FRAMEBUFFER,[gl.DEPTH_ATTACHMENT]);gl.blitFramebuffer(0,0,z,z,0,0,z,z,gl.DEPTH_BUFFER_BIT,gl.NEAREST)}gl.bindFramebuffer(gl.FRAMEBUFFER,sh[1].f);gl.viewport(0,0,z,z);gl.disable(gl.CULL_FACE);const q=this.P('dalam',DVS,DFS,{DEPTH:1,INST:1});gl.useProgram(q.p);gl.uniformMatrix4fv(q.u.uVP,false,this.S0);gl.bindVertexArray(this.wv);this.benda(q,'b','q',st);this.charShadow(st);this.shOff=0}else if(!this.shOff){this.shOff=1;gl.bindFramebuffer(gl.FRAMEBUFFER,sh[1].f);gl.clear(gl.DEPTH_BUFFER_BIT)}
    gl.colorMask(true,true,true,true);gl.activeTexture(gl.TEXTURE3);gl.bindTexture(gl.TEXTURE_2D,sh[on&&!bg?0:1].t);gl.activeTexture(gl.TEXTURE4);gl.bindTexture(gl.TEXTURE_2D,sh[2].t);
    st.sh=st.tri;if(Q.refl&&!S.bare)this.probeCube(S,st);
    if(this.cer)this.pantul(S,cam,st);
    // --- layar utama ---
    const cw=this.cv.width,chh=this.cv.height,k=S.bare?1:this.dyn;this.targets(Math.max(16,Math.round(cw*k/2)*2),Math.max(16,Math.round(chh*k/2)*2));const R=this.rt,W=this.W,H=this.H;gl.bindFramebuffer(gl.FRAMEBUFFER,R.ms?R.ms.f:R.main.f);gl.viewport(0,0,W,H);const fc=S.bare||E.fogC;gl.clearColor(...(this.hdr?fc:fc.map(v=>Math.sqrt(v/(1+v)))),1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.enable(gl.CULL_FACE);gl.cullFace(gl.BACK);
    const[ex,ey,ez]=cam.eye,D=Q.dist*this.kJ;const p=this.pw,U=this.uji||KS,rg=!Q.nm&&!S.bare&&!U.cahaya&&this.bisaRingan(),duniaP=()=>{if(rg)return this.ringan(0,cam);this.uni(p,cam);gl.uniformMatrix4fv(p.u.uM,false,this.I);gl.uniform4f(p.u.uDyn,0,1,0,1);gl.uniform4f(p.u.uTint,1,1,1,1);return p},pd2=duniaP();gl.bindVertexArray(this.wv);let A=[],V=null,PK=[];if(!S.bare){let L;[L,A,V]=this.statics(S,cam,F,ex,ey,ez,D,st);PK=this.isiTampak(F,V,ex,ez,this.ambang(cam));const toko=()=>{if(PK.length&&!U.dunia){gl.vertexAttrib2f(5,1,1);for(const q of PK){gl.bindVertexArray(q.v);this.runs(q.gb,st)}gl.bindVertexArray(this.wv)}},di=PK.some(({bb:b})=>ex>b[0]&&ex<b[3]&&ez>b[2]&&ez<b[5]);/* kamera di dalam toko: isinya menutupi hampir semua layar, jadi digambar lebih dulu */if(di&&!U.urut)toko();if(U.polos)this.polos(L,cam,st,pd2);else if(!U.dunia)this.runs(L,st);if(!di||U.urut)toko()}
    if(!U.benda){const q=rg?this.ringan(1,cam):this.pwi;if(!rg)this.uni(q,cam);gl.disable(gl.CULL_FACE);gl.bindVertexArray(this.wv);this.benda(q,'a','o',st)}
    let nb=0;for(const c of this.lm)if(c._d<26&&nb<64&&!c.nob){const q=nb++*4;this.ba[q]=c.x;this.ba[q+1]=c.gy??c.y;this.ba[q+2]=c.z;this.ba[q+3]=c.seat?0:.42}
    {const t=st.tri;if(!U.orang)this.charDraw(S,st);st.ch=st.tri-t}
    if(!S.bare){const a2c=this.ms>1,AL=PK.filter(q=>q.al.length);if(A.length||AL.length){const q=this.pa;this.uni(q,cam);gl.uniformMatrix4fv(q.u.uM,false,this.I);gl.uniform4f(q.u.uDyn,0,1,0,1);gl.uniform4f(q.u.uTint,1,1,1,1);gl.disable(gl.CULL_FACE);if(a2c)gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE);gl.bindVertexArray(this.wv);this.runs(A,st);for(const q of AL){gl.bindVertexArray(q.v);this.runs(q.al,st)}}
      const lf=this.ic.filter(c=>(!V||V(c.i))&&Gfx.inF(F,c.bb));if(lf.length&&!U.daun){const q=this.pi;this.uni(q,cam);gl.disable(gl.CULL_FACE);if(a2c)gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE);this.leaves(q,lf,st,ex,ez,0,ey)}gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE);
      // langit
      gl.depthFunc(gl.LEQUAL);if(!U.langit)this.skyDraw(cam.inv,this.exp,0);gl.depthFunc(gl.LESS);
      gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);if(nb){const q=this.P('tapak',BVS,BFS,{});gl.useProgram(q.p);gl.uniformMatrix4fv(q.u.uVP,false,cam.vp);gl.bindVertexArray(this.bv);gl.bindBuffer(gl.ARRAY_BUFFER,this.bb);gl.bufferSubData(gl.ARRAY_BUFFER,0,this.ba);gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,nb)}
      gl.enable(gl.CULL_FACE);this.uni(p,cam);gl.uniformMatrix4fv(p.u.uM,false,this.I);gl.uniform4f(p.u.uDyn,0,1,0,1);gl.uniform4f(p.u.uTint,1,1,1,1);gl.bindVertexArray(this.wv);this.runs(this.ch.filter(c=>c.cat==='g'&&(!V||V(c.i))&&Gfx.inF(F,c.bb)),st);for(const q of PK)if(q.kc.length){gl.bindVertexArray(q.v);this.runs(q.kc,st)}if(this.adaKaca){const q=this.pwi;this.uni(q,cam);gl.bindVertexArray(this.wv);this.benda(q,'a','o',st,true)}this.hujan(cam,st);gl.depthMask(true);gl.disable(gl.BLEND)}
    this.post(S,cam,st);if(S.bare){this.S0=S0;this.S1=S1}}
  // D: {r:[x,y,w,h ruang klip], k:[x,z,meter,cy], c, s, up, px, tb, garis, gn, warna, ik, n}
  peta(D){const gl=this.gl,cw=this.cv.width,ch=this.cv.height;if(!this.ptx||!D)return;if(!this.pb){this.pb=[gl.createBuffer(),gl.createBuffer()];this.pv=[gl.createVertexArray(),gl.createVertexArray()];gl.bindVertexArray(this.pv[0]);gl.bindBuffer(gl.ARRAY_BUFFER,this.pb[0]);gl.bufferData(gl.ARRAY_BUFFER,4096,gl.DYNAMIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,4,gl.FLOAT,false,16,0);gl.vertexAttribDivisor(0,1);gl.bindVertexArray(this.pv[1]);gl.bindBuffer(gl.ARRAY_BUFFER,this.pb[1]);gl.bufferData(gl.ARRAY_BUFFER,160*32,gl.DYNAMIC_DRAW);for(const i of[0,1]){gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,4,gl.FLOAT,false,32,i*16);gl.vertexAttribDivisor(i,1)}gl.bindVertexArray(null)}
    gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,cw,ch);gl.disable(gl.DEPTH_TEST);gl.disable(gl.CULL_FACE);gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);const tx=(u,t)=>{gl.activeTexture(gl.TEXTURE0+u);gl.bindTexture(gl.TEXTURE_2D,t)};let p=this.P('petaA',PAV,PAF);const um=p=>{gl.useProgram(p.p);gl.uniform4fv(p.u.uR,D.r);if(p.u.uK)gl.uniform4fv(p.u.uK,D.k);if(p.u.uW)gl.uniform4f(p.u.uW,D.c,D.s,D.up,D.px)};um(p);gl.uniform4fv(p.u.uDn,D.dn);gl.uniform4fv(p.u.uL2,D.l2);tx(21,this.ptx[0]);tx(22,this.ptx[1]);gl.bindVertexArray(this.empty);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
    if(D.gn){p=this.P('petaB',PBV,PBF);um(p);gl.uniform1f(p.u.uTb,D.tb);gl.uniform4f(p.u.uC,...D.warna,1);gl.bindVertexArray(this.pv[0]);if(D.gv!==this.pgv){this.pgv=D.gv;gl.bindBuffer(gl.ARRAY_BUFFER,this.pb[0]);gl.bufferSubData(gl.ARRAY_BUFFER,0,D.garis,0,D.gn*4)}gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,D.gn)}
    if(D.n){p=this.P('petaC',PCV,PCF);um(p);tx(23,this.ptx[2]);gl.bindVertexArray(this.pv[1]);gl.bindBuffer(gl.ARRAY_BUFFER,this.pb[1]);gl.bufferSubData(gl.ARRAY_BUFFER,0,D.ik,0,D.n*8);gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,D.n)}
    gl.disable(gl.BLEND);gl.enable(gl.DEPTH_TEST);gl.bindVertexArray(null)}
  petaTex(L){const gl=this.gl;this.ptx=L.map((c,i)=>{const t=gl.createTexture();gl.activeTexture(gl.TEXTURE0+21+i);gl.bindTexture(gl.TEXTURE_2D,t);gl.pixelStorei(gl.UNPACK_ALIGNMENT,4);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);if(i===0)gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB8,gl.RGB,gl.UNSIGNED_BYTE,c);else gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,gl.RGBA,gl.UNSIGNED_BYTE,c);gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);return t})}
  // ---------- cermin ----------
  // Pantulan bidang: ruangan digambar sekali lagi dari kamera yang dicerminkan, setengah resolusi, tanpa daun dan tanpa pascaproses.
  // Hanya berjalan kalau ada cermin yang benar-benar terlihat di ruangan yang sama dengan kamera; cermin yang sederet di satu dinding berbagi satu pantulan.
  pilihCermin(S,cam,F){const b=S.box,e=cam.eye;if(!b)return null;let r=null,rs=.006;const uji=L=>{for(const m of L){const x=m[0]-e[0],y=m[1]-e[1],z=m[2]-e[2],d=Math.hypot(x,y,z),h=-(x*m[3]+y*m[4]+z*m[5]);if(h<.04||d>8||m[0]<b[0]-.4||m[0]>b[3]+.4||m[2]<b[2]-.4||m[2]>b[5]+.4||m[1]<b[1]-.5||m[1]>b[4]+.5||!Gfx.ball(F,m[0],m[1],m[2],Math.hypot(m[6],m[7])))continue;const s=m[6]*m[7]*h/(d*d*d);if(s>rs){rs=s;r=m}}};uji(this.mir||[]);if(this.isi)for(const q of this.isi.values())if(q.siap&&q.mir.length)uji(q.mir);if(!r)return null;
    // VP cermin = VP x pantulan. Baris kedalamannya diganti supaya bidang dekatnya persis di permukaan cermin: yang ada di balik dinding tidak ikut tergambar
    const n=[r[3],r[4],r[5]],d=n[0]*r[0]+n[1]*r[1]+n[2]*r[2],R=new Float32Array(16);for(let i=0;i<3;i++)for(let j=0;j<3;j++)R[j*4+i]=(i===j?1:0)-2*n[i]*n[j];for(let i=0;i<3;i++)R[12+i]=2*d*n[i];R[15]=1;
    const M=M4.mul(cam.vp,R),I=M4.inv(M),p=[n[0],n[1],n[2],-(d+.004)],c=[0,1,2,3].map(j=>p[0]*I[j*4]+p[1]*I[j*4+1]+p[2]*I[j*4+2]+p[3]*I[j*4+3]),k=2/(Math.abs(c[0])+Math.abs(c[1])+c[2]+c[3]);if(!(k>0)||!isFinite(k))return null;const vp=Float32Array.from(M);for(let j=0;j<4;j++)vp[j*4+2]=k*p[j]-M[j*4+3];const q=e[0]*n[0]+e[1]*n[1]+e[2]*n[2]-d;
    return{m:r,d,vp,F:Gfx.frustum(vp),R,cam:{vp,eye:[e[0]-2*q*n[0],e[1]-2*q*n[1],e[2]-2*q*n[2]],haze:cam.haze}}}
  pantul(S,cam,st){const gl=this.gl,Q=this.Q,C=this.cer,cw=this.cv.width*this.dyn,ch=this.cv.height*this.dyn,sk=this.cerS||Q.cer,w=Math.max(16,Math.round(cw*sk/2)*2),h=Math.max(16,Math.round(ch*sk/2)*2);/* cerS: adegan yang memang melihat cermin memakai resolusi penuh */let T=this.ct;
    if(!T||T.w<w||T.h<h||T.w>w*1.3){if(T){gl.deleteTexture(T.t);gl.deleteFramebuffer(T.f);gl.deleteRenderbuffer(T.d)}T=this.ct=this.fbo(w,h);T.d=gl.createRenderbuffer();gl.bindRenderbuffer(gl.RENDERBUFFER,T.d);gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT24,w,h);gl.bindFramebuffer(gl.FRAMEBUFFER,T.f);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,T.d)}
    const bx=this.boxR,E=this.env,[ex,ey,ez]=cam.eye;gl.bindFramebuffer(gl.FRAMEBUFFER,T.f);gl.viewport(0,0,T.w,T.h);const fc=E.fogC;gl.clearColor(...(this.hdr?fc:fc.map(v=>Math.sqrt(v/(1+v)))),1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.enable(gl.CULL_FACE);gl.cullFace(gl.BACK);gl.frontFace(gl.CW);
    const p=this.P('dunia',WVS,LIGHT+WFS,PCM);this.uni(p,C.cam);gl.uniformMatrix4fv(p.u.uM,false,this.I);gl.uniform4f(p.u.uDyn,0,1,0,1);gl.uniform4f(p.u.uTint,1,1,1,1);gl.bindVertexArray(this.wv);const[L,,V]=this.statics(S,C.cam,C.F,ex,ey,ez,Math.min(Q.dist,16),st,0,[C.m[0]+C.m[3]*.4,C.m[1],C.m[2]+C.m[5]*.4]);this.runs(L.filter(c=>c.cat!=='g'),st);const PK=this.isiTampak(C.F,V,ex,ez);if(PK.length){gl.vertexAttrib2f(5,1,1);for(const q of PK){gl.bindVertexArray(q.v);this.runs(q.gb,st)}}
    {const q=this.P('dunia',WVS,LIGHT+WFS,PCMI);this.uni(q,C.cam);gl.disable(gl.CULL_FACE);gl.bindVertexArray(this.wv);this.benda(q,'a','o',st)}this.charDraw(S,st,C.cam);gl.depthFunc(gl.LEQUAL);this.skyDraw(M4.mul(C.R,cam.inv),this.exp,0);gl.depthFunc(gl.LESS);gl.frontFace(gl.CCW);gl.activeTexture(gl.TEXTURE24);gl.bindTexture(gl.TEXTURE_2D,T.t);this.boxR=bx}
  // ---------- alat ukur (ukur.js) ----------
  // bangunan digambar satu warna tanpa cahaya: yang tersisa hanya ongkos titik dan segitiganya
  polos(L,cam,st,q){const gl=this.gl,p=this.P('polos',DVS,'out vec4 o;void main(){o=vec4(.4);}');gl.useProgram(p.p);gl.uniformMatrix4fv(p.u.uVP,false,cam.vp);gl.uniformMatrix4fv(p.u.uM,false,this.I);this.runs(L,st);gl.useProgram(q.p)}
  // salinan sementara dunia dengan titik yang tersebar seperti di versi 1.0.0 (rentang tiap potongan dicatat rapatkan() di c.a0 dan c.a1)
  sebar(){const gl=this.gl,v0=this.wv,A=[];gl.bindVertexArray(v0);const ib=gl.getParameter(gl.ELEMENT_ARRAY_BUFFER_BINDING),I=new Uint32Array(gl.getBufferParameter(gl.ELEMENT_ARRAY_BUFFER,gl.BUFFER_SIZE)/4);gl.getBufferSubData(gl.ELEMENT_ARRAY_BUFFER,0,I);for(let i=0;i<6;i++){const b=gl.getVertexAttrib(i,gl.VERTEX_ATTRIB_ARRAY_BUFFER_BINDING);gl.bindBuffer(gl.ARRAY_BUFFER,b);const d=new Uint32Array(gl.getBufferParameter(gl.ARRAY_BUFFER,gl.BUFFER_SIZE)/4);gl.getBufferSubData(gl.ARRAY_BUFFER,0,d);A.push(d)}gl.bindVertexArray(null);
    const N=A[1].length,K=new Float64Array(N);for(const c of[...this.ch,...Object.values(this.dm)]){const o=c.off/4;let lo=4e9,hi=0;for(let i=o;i<o+c.n;i++){const v=I[i];if(v<lo)lo=v;if(v>hi)hi=v}const u=hi-lo+1,a=c.a0,w=(c.a1-a)/u;for(let v=lo;v<=hi;v++)K[v]=Math.floor(a+(v-lo)*w)*2097152+v}K.sort();const P=new Uint32Array(N);for(let i=0;i<N;i++)P[K[i]%2097152]=i;for(let i=0;i<I.length;i++)I[i]=P[I[i]];
    const B=[],v=gl.createVertexArray();gl.bindVertexArray(v);A.forEach((d,i)=>{const n=i?1:3,q=new Uint32Array(d.length);for(let k=0;k<N;k++)for(let j=0;j<n;j++)q[P[k]*n+j]=d[k*n+j];const f=gl.createBuffer();B.push(f);gl.bindBuffer(gl.ARRAY_BUFFER,f);gl.bufferData(gl.ARRAY_BUFFER,q,gl.STATIC_DRAW);const[c,t,nm]=[[3,gl.FLOAT,false],[4,gl.BYTE,true],[4,gl.UNSIGNED_BYTE,true],[2,gl.SHORT,false],[4,gl.UNSIGNED_BYTE,true],[2,gl.UNSIGNED_SHORT,true]][i];gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,c,t,nm,0,0)});const e=gl.createBuffer();B.push(e);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,e);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,I,gl.STATIC_DRAW);gl.bindVertexArray(null);return{v,buang:()=>{gl.deleteVertexArray(v);for(const b of B)gl.deleteBuffer(b)}}}
  // jadwal pembaruan peta bayangan diam: dekat (17-20 m) dan jauh (80 m). Paling banyak ~36 ribu segitiga per frame, jadi berlari atau memutar kamera tidak memicu lonjakan
  bayang(S,on,ang,pd,st){const gl=this.gl,Q=this.Q,cam=S.cam,r0=Q.sr,fw=cam.fwd,l=Math.hypot(fw[0],fw[2])||1,cx=cam.focus[0]+fw[0]/l*r0*.36,cz=cam.focus[2]+fw[2]/l*r0*.36;const T=[[[Math.round(cx/4)*4,Math.round(cam.focus[1]/2)*2,Math.round(cz/4)*4],r0,0,{s:1,n:1,f:1,f2:1},1],[[Math.round(cam.focus[0]/14)*14,0,Math.round(cam.focus[2]/14)*14],80,2,{s:1,n:1},0]];let jatah=36e3;this.bk=0;
    for(let i=0;i<2;i++){const[c,r,k,cats,lf]=T[i],key=c+'|'+ang+(on?'':'x'),cur=i?this.shF:this.shK,oc=this.jc?.[i],jauh=!cur||S.cam.snap||oc&&Math.hypot(c[0]-oc[0],c[2]-oc[2])>(i?40:11);let J=this.jb[i];if(J&&jauh&&J.key!==key)J=this.jb[i]=null;
      if(!J&&key!==cur){const M=this.sunMat(c,r,this.sh[k].z),F=Gfx.frustum(M),R=[],tp=Q.rn?r*1.1/this.sh[k].z:0;if(on)for(const q of this.ch){if(!cats[q.cat]||!Gfx.inF(F,q.bb))continue;const n=tp?this.rinci(q,1,tp):q.n;if(!n)continue;const e=R[R.length-1];if(e&&e[0]+e[1]*4===q.off&&e[1]<6e4)e[1]+=n;else R.push([q.off,n])}J=this.jb[i]={key,c,M,R,i:0,lv:on&&lf&&Q.leaf>.5?this.ic.filter(q=>(q.cls==='t'||q.cls==='h')&&Gfx.inF(F,q.bb)):null,bersih:1}}
      if(!J||jatah<=0&&!jauh)continue;this.bk=1;const tg=this.sb[i];gl.bindFramebuffer(gl.FRAMEBUFFER,tg.f);gl.viewport(0,0,tg.z,tg.z);if(J.bersih){J.bersih=0;gl.clear(gl.DEPTH_BUFFER_BIT)}gl.disable(gl.CULL_FACE);let sel=J.i>=J.R.length;
      if(!sel){gl.useProgram(pd.p);gl.uniformMatrix4fv(pd.u.uVP,false,J.M);gl.uniformMatrix4fv(pd.u.uM,false,this.I);gl.bindVertexArray(this.wv);while(J.i<J.R.length&&(jauh||jatah>0)){const[o,n]=J.R[J.i++];gl.drawElements(gl.TRIANGLES,n,gl.UNSIGNED_INT,o);st.draw++;st.tri+=n/3;jatah-=n/3}sel=J.i>=J.R.length}
      if(sel&&J.lv&&(jauh||jatah>12e3)){const p=this.P('daunD',IVS,IDF,{DEPTH:1});gl.useProgram(p.p);gl.uniformMatrix4fv(p.u.uVP,false,J.M);gl.uniform4f(p.u.uT,0,0,0,0);if(J.lv.length)this.leaves(p,J.lv,st,cam.focus[0],cam.focus[2],1);J.lv=null}
      if(sel&&!J.lv){[this.sh[k],this.sb[i]]=[this.sb[i],this.sh[k]];(this.jc??=[])[i]=J.c;this.jb[i]=null;if(i){this.S1=J.M;this.shF=J.key}else{this.S0=J.M;this.shK=J.key}}}}
  skyDraw(inv,exp,enc){const gl=this.gl,E=this.env,k=this.P('langit',SKV,SKF,{ENC:enc});gl.useProgram(k.p);gl.uniformMatrix4fv(k.u.uInv,false,inv);gl.uniform3fv(k.u.uSun,E.sun);gl.uniform3fv(k.u.uTop,E.top);gl.uniform3fv(k.u.uHor,E.fogC);gl.uniform3fv(k.u.uSunC,E.disc);gl.uniform3fv(k.u.uFogS,E.fogS);gl.uniform4f(k.u.uT,this.time,0,E.night,E.cloud);if(k.u.uExp)gl.uniform1f(k.u.uExp,exp);gl.disable(gl.CULL_FACE);gl.bindVertexArray(this.empty);gl.drawArrays(gl.TRIANGLES,0,3)}
  // probe refleksi: satu sisi kubus tiap beberapa frame, semua sisi saat ganti ruangan. Di luar ruangan enam sisinya disebar ke belasan frame dan menghindari frame yang
  // juga memperbarui peta bayangan, supaya berlari tidak memberi GPU enam frame berat berturut-turut
  probeCube(S,st){const gl=this.gl,C=this.env3,b=this.boxR,c=S.cam;const want=b?[(b[0]+b[3])/2,b[1]+1.6,(b[2]+b[5])/2]:[Math.round(c.focus[0]/6)*6,Math.max(1.7,c.focus[1]+.6),Math.round(c.focus[2]/6)*6];const key=(b?b.join():want.join())+'|'+(this.env.sunKey>>2)+(S.boxLit||'');if(key!==C.key){C.key=key;C.all=6;C.p=want}if(C.all?C.first&&!b&&(this.fr%3||this.bk&&(C.tg=(C.tg|0)+1)<4):this.fr%40)return;C.tg=0;const n=C.all&&!C.first?6:1;C.first=1;const D=[[[1,0,0],[0,-1,0]],[[-1,0,0],[0,-1,0]],[[0,1,0],[0,0,1]],[[0,-1,0],[0,0,-1]],[[0,0,1],[0,-1,0]],[[0,0,-1],[0,-1,0]]];const p=this.P('dunia',WVS,LIGHT+WFS,{ENC:1,REFL:0,NM:0,PCF:0});gl.bindFramebuffer(gl.FRAMEBUFFER,C.f);gl.viewport(0,0,C.n,C.n);const pr=M4.persp(Math.PI/2,1,.1,200),e=C.p,s2={draw:0,tri:0};for(let i=0;i<n;i++){const f=C.face;C.face=(f+1)%6;if(C.all)C.all--;gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl['TEXTURE_CUBE_MAP_POSITIVE_X']+f,C.t,0);gl.clearColor(0,0,0,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);const V=M4.look(e,[e[0]+D[f][0][0],e[1]+D[f][0][1],e[2]+D[f][0][2]],D[f][1]),vp=M4.mul(pr,V),cam={vp,eye:e};const F=Gfx.frustum(vp);gl.disable(gl.CULL_FACE);this.uni(p,cam);gl.uniformMatrix4fv(p.u.uM,false,this.I);gl.uniform4f(p.u.uDyn,0,1,0,1);gl.uniform4f(p.u.uTint,1,1,1,1);gl.bindVertexArray(this.wv);this.runs(this.statics(S,cam,F,...e,0,s2,1)[0],s2);gl.depthFunc(gl.LEQUAL);const iv=M4.inv(vp);this.skyDraw(iv,1,1);gl.depthFunc(gl.LESS)}gl.activeTexture(gl.TEXTURE10);gl.bindTexture(gl.TEXTURE_CUBE_MAP,C.t);if(!C.all||!C.mip){C.mip=1;gl.generateMipmap(gl.TEXTURE_CUBE_MAP)}}
  post(S,cam,st){const gl=this.gl,R=this.rt,W=this.W,H=this.H,Q=this.Q,ao=!S.bare&&this.kA?R.ao:null;gl.disable(gl.DEPTH_TEST);gl.disable(gl.CULL_FACE);gl.depthMask(true);if(R.ms){gl.bindFramebuffer(gl.READ_FRAMEBUFFER,R.ms.f);gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,R.main.f);gl.blitFramebuffer(0,0,W,H,0,0,W,H,gl.COLOR_BUFFER_BIT|(ao||S.dof?gl.DEPTH_BUFFER_BIT:0),gl.NEAREST);gl.invalidateFramebuffer(gl.READ_FRAMEBUFFER,[gl.COLOR_ATTACHMENT0,gl.DEPTH_ATTACHMENT])}else if(!ao&&!S.dof)gl.invalidateFramebuffer(gl.FRAMEBUFFER,[gl.DEPTH_ATTACHMENT]);gl.bindVertexArray(this.empty);const tx=(u,t)=>{gl.activeTexture(gl.TEXTURE0+u);gl.bindTexture(gl.TEXTURE_2D,t)};const go=(p,t)=>{gl.bindFramebuffer(gl.FRAMEBUFFER,t?t.f:null);gl.viewport(0,0,t?t.w:this.cv.width,t?t.h:this.cv.height);gl.drawArrays(gl.TRIANGLES,0,3)};
    if(ao){const n=cam.near||.09,f=cam.far||900,K=[n*f/(f-n),f/(f-n),1/cam.p0,1/cam.p5];tx(14,R.main.dt);let p=this.P('ao',QV,AOF,{SMP:Q.ssao>1?12:7});gl.useProgram(p.p);gl.uniform4f(p.u.uK,...K);gl.uniform2f(p.u.uPx,1/ao[0].w,1/ao[0].h);go(p,ao[0]);p=this.P('aob',QV,ABF);gl.useProgram(p.p);tx(11,ao[0].t);gl.uniform4f(p.u.uK,...K);gl.uniform2f(p.u.uPx,1/ao[0].w,1/ao[0].h);go(p,ao[1])}
    if(R.bl){const p=this.P('blurT',QV,BDF);gl.useProgram(p.p);let src=R.main,w=W,h=H;R.bl.forEach((b,i)=>{tx(11,src.t);gl.uniform2f(p.u.uPx,i?1/w:2/w,i?1/h:2/h);gl.uniform1f(p.u.uTh,i?0:1.15);go(p,b);src=b;w=b.w;h=b.h});const q=this.P('blurN',QV,BUF);gl.useProgram(q.p);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);for(let i=R.bl.length-1;i>0;i--){tx(11,R.bl[i].t);gl.uniform2f(q.u.uPx,1/R.bl[i].w,1/R.bl[i].h);go(q,R.bl[i-1])}gl.disable(gl.BLEND)}
    const df=S.dof&&Q.dof?S.dof:null,KK=df&&(()=>{const n=cam.near||.09,f=cam.far||900;return[n*f/(f-n),f/(f-n),1/cam.p0,1/cam.p5]})();if(df){if(!R.df)R.df=this.fbo(W>>1,H>>1);const p=this.P('dof',QV,DFF,{SMP:Q.dof});gl.useProgram(p.p);tx(14,R.main.dt);tx(11,R.main.t);gl.uniform4f(p.u.uK,...KK);gl.uniform4f(p.u.uF,df.f,df.k??1.05,H*.030*(df.r??1),df.m??.10);gl.uniform2f(p.u.uPx,1/W,1/H);go(p,R.df)}
    const L=this.look,p=Q.nm||R.bl||ao||df||this.uji?.akhir||!this.bisaRingan()?this.P('akhir',QV,FIN,{AO:+!!ao,BLOOM:+!!R.bl,SHARP:+(Q.nm>0),DOF:+!!df}):this.P('akhirR',QV,FNR);gl.useProgram(p.p);if(df){tx(14,R.main.dt);tx(15,R.df.t);gl.uniform4f(p.u.uK,...KK);gl.uniform4f(p.u.uF,df.f,df.k??1.05,0,df.m??.10)}tx(11,R.main.t);if(ao)tx(12,ao[1].t);if(R.bl)tx(13,R.bl[0].t);gl.uniform4f(p.u.uG,L.sat,L.bloom,S.bare?0:L.vig,L.tone);gl.uniform3fv(p.u.uTn,S.bare?[1,1,1]:L.tint);if(p.u.uPx)gl.uniform2f(p.u.uPx,1/W,1/H);go(p,null);gl.enable(gl.DEPTH_TEST);tx(11,null);tx(14,null)}
  runs(L,st){const gl=this.gl,C=this.mc,O=this.mo;let k=0,o=-1,n=0;const buang=()=>{if(!k)return;if(this.md&&k>1){this.md.multiDrawElementsWEBGL(gl.TRIANGLES,C,0,gl.UNSIGNED_INT,O,0,k);st.draw++}else for(let i=0;i<k;i++){gl.drawElements(gl.TRIANGLES,C[i],gl.UNSIGNED_INT,O[i]);st.draw++}k=0};for(const c of L){const m=c.q??c.n;if(!m)continue;if(c.off===o+n*4)n+=m;else{if(n){C[k]=n;O[k++]=o;st.tri+=n/3;if(k>1000)buang()}o=c.off;n=m}}if(n){C[k]=n;O[k++]=o;st.tri+=n/3}buang()}
}
// ---------- waktu -> matahari, langit, kabut, grading ----------
const KEY=[[0,[.006,.011,.022],[.017,.024,.040],[0,0,0],[.045,.055,.105],1,[.93,.97,1.07]],[4.7,[.010,.018,.040],[.045,.046,.068],[0,0,0],[.055,.065,.12],1,[.93,.97,1.07]],[5.5,[.09,.15,.34],[.60,.35,.25],[.62,.27,.10],[.27,.26,.34],.6,[1.02,.97,1.02]],[6.3,[.15,.30,.60],[.84,.64,.46],[1.75,1.08,.56],[.5,.53,.62],.05,[1.05,.99,.93]],[8,[.12,.33,.74],[.62,.76,.88],[2.35,1.95,1.42],[.64,.75,.93],0,[1.02,1,.97]],[12,[.10,.31,.76],[.60,.76,.92],[2.6,2.36,1.98],[.70,.82,1.02],0,[1,1,1]],[15.5,[.11,.32,.72],[.65,.74,.83],[2.45,2.04,1.48],[.66,.73,.87],0,[1.03,1,.95]],[17.2,[.16,.25,.53],[.95,.60,.36],[2.1,1.03,.40],[.53,.47,.51],.08,[1.08,.98,.88]],[18,[.11,.12,.30],[.78,.32,.20],[.58,.18,.06],[.27,.22,.31],.6,[1.04,.95,1.0]],[18.8,[.013,.021,.046],[.066,.055,.082],[0,0,0],[.06,.07,.135],1,[.9,.96,1.12]],[24,[.006,.011,.022],[.017,.024,.040],[0,0,0],[.045,.055,.105],1,[.93,.97,1.07]]];
const _ab=(v,g,k)=>v.map((x,i)=>lerp(x,g[i],k));
export function skyAt(min,o={}){const h=min/60;let i=0;while(KEY[i+1][0]<h)i++;const a=KEY[i],b=KEY[i+1],t=clamp((h-a[0])/(b[0]-a[0])),mx=(u,v)=>u.map((x,k)=>lerp(x,v[k],t));const an=(h-5.7)/(18.1-5.7)*Math.PI,el=Math.sin(an)*1.12;let s=[Math.cos(an)*.95,Math.max(el,.06),-.42-.12*Math.sin(an)];const l=1/Math.hypot(...s);s=s.map(k=>k*l);const top=mx(a[1],b[1]),hor=mx(a[2],b[2]),sun=mx(a[3],b[3]),sky=mx(a[4],b[4]),n=lerp(a[5],b[5],t),tint=mx(a[6],b[6]);const g=[sky[0]*.40+sun[0]*.085,sky[1]*.39+sun[1]*.08,sky[2]*.33+sun[2]*.06];
  // mendung: matahari tertutup, warna langit menjadi abu, kabut menebal
  const c=o.awan||0,h2=o.hujan||0,q=smooth3(clamp((c-.25)/.75)),lum=(sky[0]+sky[1]+sky[2])/3,ab=[lum*1.00,lum*1.03,lum*1.06],T=_ab(top,ab.map(v=>v*(.62-.20*h2)),q*.92),H=_ab(hor,ab.map(v=>v*(.92-.20*h2)),q*.92),Sn=sun.map(v=>v*(1-.965*q)),Sk=_ab(sky,ab.map(v=>v*(1.16-.20*h2)),q*.85),Gn=_ab(g,ab.map(v=>v*.42),q*.8),fl=o.kilat||0;
  return{sun:s,sunC:Sn,disc:Sn.map(v=>v*(1-q)),top:T.map(v=>v+fl*.5),fogC:H.map((v,k)=>(v*.84+T[k]*.10)+fl*.35),fogS:[Sn[0]*.26,Sn[1]*.20,Sn[2]*.12],sky:[Sk[0]*.94+fl*1.5,Sk[1]*.89+fl*1.6,Sk[2]*.80+fl*1.9],gnd:Gn.map(v=>v+fl*.3),lamp:[2.25,2.0,1.62],night:n,fog:.0040+.0032*q*c+.0062*h2,wind:.8+(o.angin||0),cloud:o.cloud??(.02+c*.50),gelap:q,sunKey:Math.round(min/3),tint:_ab(tint,[.985,1.0,1.02],q*.7),wet:[o.basah||0,h2,o.genang||0],angin:o.angin||0}}
const smooth3=x=>x*x*(3-2*x);
