// anim.js — pose karakter. Tiap pose menulis 15 tulang x euler + akar; gerak jalan & lari memakai kurva sendi manusia
import {PI,TAU,clamp,lerp,smooth} from './core.js';import {B} from './rig.js';import {sikap,kaki} from './gerak.js';import {pegang} from './tangan.js';
// ---------- ANIMASI ---------- pose: 15 tulang x 3 euler + akar(x,y,z,rx,ry,rz) + puntiran lengan atas (51 kiri, 52 kanan)
export const NP=53;const s_=Math.sin,c_=Math.cos,R_=45;
const set=(p,b,x=0,y=0,z=0)=>{p[b*3]=x;p[b*3+1]=y;p[b*3+2]=z};

// ---------- langkah: kurva sudut pinggul, lutut, pergelangan, jari kaki per 10% siklus (derajat) ----------
const J={wh:[26,22,13,4,-5,-11,-7,9,22,27],wk:[4,15,13,7,5,12,37,60,42,13],wa:[1,-6,3,7,10,5,-15,-7,1,2],wt:[0,0,0,0,6,26,14,0,0,0],
  rh:[38,30,14,-4,-19,-17,0,24,44,46],rk:[22,42,38,24,22,44,84,106,86,42],ra:[4,12,20,14,-8,-22,-12,-4,2,4],rt:[0,0,0,8,26,16,0,0,0,0]};
const cyc=(T,x)=>{x=((x%1)+1)%1*10;const i=Math.floor(x),t=x-i,a=T[(i+9)%10],b=T[i%10],c=T[(i+1)%10],d=T[(i+2)%10];return(b+.5*t*(c-a+t*(2*a-5*b+4*c-d+t*(3*(b-c)+d-a))))*PI/180};
export const cadence=v=>v<2.3?1.28+.44*v:2.05+.19*v; // langkah per detik
const LT=.42,LS=.415;
export function gait(p,t,h,k,v){const f=h/TAU,r=smooth(clamp((v-1.9)/1.5)),amp=lerp(clamp(.35+v*.45,.3,1.18),clamp(.45+v*.115,.6,1.08),r)*lerp(k,1,r*.3),sk=k<.9;let low=0;const mx=(a,b)=>lerp(a,b,r);
  for(const[o,th,sh,ft,ar,fo,tk,s]of LEG){const x=f+o,hp=mx(cyc(J.wh,x),cyc(J.rh,x))*amp*(sk?mx(1,.72):1)+.03*r,kn=mx(cyc(J.wk,x),cyc(J.rk,x))*lerp(1,amp,.55)*(sk?mx(.88,.46):1),an=mx(cyc(J.wa,x),cyc(J.ra,x));set(p,th,-hp,s*.02,s*mx(.018,.0));set(p,sh,kn);set(p,ft,-an+.02);p.toe[tk]=-mx(cyc(J.wt,x),cyc(J.rt,x));
    // tinggi pinggul dihitung dari kaki yang menapak supaya telapak tidak mengambang
    const y=LT*Math.cos(hp)+LS*Math.cos(hp-kn)+.085*Math.max(0,Math.sin(Math.max(0,p.toe[tk]*-1)))*.9;low=Math.max(low,y);
    const q=cyc(J.wh,x+.5),aw=mx(q*.95-.10,cyc(J.rh,x+.52)*1.15-.18)*lerp(amp,1,r*.5);const lg=mx(cyc(J.wh,x+.44)*.95-.10,cyc(J.rh,x+.47)*1.15-.18),e2=s>0?39:42;set(p,ar,-aw*(sk?.7:1)+mx(.03,0),0,s*mx(.028,.11));p[s>0?51:52]=-s*mx(.24+Math.max(0,aw)*.35,.42);set(p,fo,mx(-.26-Math.max(0,lg)*.62,-1.46-lg*.28));p[e2]=mx((lg-aw)*.7,.06);p[e2+1]=s*mx(.10,-.10);p[e2+2]=s*mx(-.06-(lg-aw)*.5,-.08)}
  p.jl=p.jr=v>2.3?'longgar':'lemas';const S=s_(h),C=c_(h);p[R_]=-S*mx(.013,.006);p[R_+1]=low-(LT+LS)-mx(.004,.012)+r*.035*Math.abs(c_(h-.6));p[R_+3]=mx(.012,.075)*amp;p[R_+5]=S*mx(.012,.01);
  set(p,0,mx(.015,.05),-C*mx(.075,.13)*amp,S*mx(.030,.035));set(p,1,mx(.035,.10),C*mx(.15,.30)*amp,-S*mx(.028,.03));set(p,2,mx(-.035,-.13)+.012*c_(h*2),-C*mx(.075,.17)*amp,-S*.012)}
const LEG=[[0,7,8,11,3,4,0,1],[.5,9,10,12,5,6,1,-1]];
const base=(p,t,k=1)=>{const b=s_(t*1.7)*.02*k;set(p,1,.02+b);set(p,2,-.02-b*.5,s_(t*.43)*.12*k,0);set(p,3,.04,0,.09+b);set(p,5,.04,0,-.09-b);set(p,4,-.18);set(p,6,-.18);set(p,7,-.02,0,.03);set(p,9,.03,0,-.03);set(p,8,.05);set(p,10,.04);set(p,11,-.02);set(p,12,-.05)};
const sitB=(p,t)=>{set(p,0,-.04);set(p,1,.06+s_(t*1.5)*.012);set(p,2,-.02,s_(t*.4)*.15);set(p,7,-1.5,0,.1);set(p,9,-1.5,0,-.1);set(p,8,1.45);set(p,10,1.45);set(p,11,.05);set(p,12,.05);set(p,3,-.46,0,.03);set(p,5,-.46,0,-.03);set(p,4,-.62,0,-.22);set(p,6,-.62,0,.22);p[R_+1]=-.86};
export const ANIM={
  idle(p,t){base(p,t);const w=s_(t*.33)*.6+s_(t*.19+1)*.4;p[R_]=w*.018;p[R_+5]=0;set(p,0,0,w*.05,w*.030);set(p,1,.02+s_(t*1.7)*.012,-w*.04,-w*.038);set(p,7,-.03,0,.035-w*.045);set(p,9,.02,0,-.035-w*.045);set(p,8,.06+Math.max(0,-w)*.10);set(p,10,.05+Math.max(0,w)*.10);p[R_+1]=-.003},
  ngobrol(p,t){ANIM.idle(p,t);const g=clamp(s_(t*.9)*2+.6),q=clamp(s_(t*.7+2)*2-.2);set(p,5,-.12-.32*g+s_(t*2.3)*.07*g,0,-.12-.05*g);set(p,6,-.25-.95*g+s_(t*3.1)*.22*g,s_(t*2)*.2*g,.22*g);set(p,3,-.05-.25*q,0,.12);set(p,4,-.25-.8*q+s_(t*2.7)*.18*q,0,-.2*q);set(p,2,s_(t*1.9)*.05,s_(t*.6)*.10,s_(t*1.1)*.04);set(p,14,s_(t*2.6)*.2*g,0,0)},
  dengar(p,t){ANIM.idle(p,t);set(p,2,.03+Math.max(0,s_(t*2.2))*.09*clamp(s_(t*.5)*3),s_(t*.4)*.06,.05);set(p,3,-.05,0,.10);set(p,5,-.05,0,-.10)},
  lambai(p,t){ANIM.idle(p,t);const k=smooth(clamp(t*3))*smooth(clamp((2.0-t)*3));set(p,5,-2.35*k,0,-.12-.45*k);set(p,6,-.45*k-.15,0,(.35+s_(t*9)*.38)*k);set(p,2,-.05,0,-.05*k)},
  tunjuk(p,t){ANIM.idle(p,t);set(p,5,-1.42,0,-.05);set(p,6,-.12);set(p,2,0,-.1)},
  baca(p,t){ANIM.idle(p,t);set(p,2,-.06+s_(t*.35)*.10,s_(t*.5)*.22);set(p,3,.28,0,.10);set(p,5,.28,0,-.10);set(p,4,-.62,0,-.85);set(p,6,-.62,0,.85)},
  siram(p,t){ANIM.idle(p,t);set(p,1,.16);set(p,2,.28,s_(t*.8)*.12);set(p,5,-.85+s_(t*1.1)*.05,s_(t*.8)*.18,-.05);set(p,6,-.45);set(p,14,.35)},
  kaget(p,t){base(p,t);const k=smooth(clamp(t*7))*smooth(clamp((1.1-t)*2.5));set(p,1,-.14*k);set(p,3,-.5*k,0,.1+.28*k);set(p,5,-.5*k,0,-.1-.28*k);set(p,4,-.2-1.2*k);set(p,6,-.2-1.2*k);set(p,2,-.12*k)},
  sandar(p,t){ANIM.lean(p,t)},
  // gerak kecil saat menunggu: garuk kepala, meregang, lihat jam tangan, menoleh jauh, geser tumpuan
  garuk(p,t){ANIM.idle(p,t);const k=smooth(clamp(t*3))*smooth(clamp((2.3-t)*3));set(p,5,-1.55*k,0,-.12-.75*k);set(p,6,-.2-2.05*k+s_(t*15)*.07*k,0,.55*k);set(p,2,.10*k,-.08*k,-.10*k)},
  regang(p,t){ANIM.idle(p,t);const k=smooth(clamp(t*1.8))*smooth(clamp((2.8-t)*2));set(p,3,.10-2.75*k,0,.10+.35*k);set(p,5,.10-2.75*k,0,-.10-.35*k);set(p,4,-.2-.35*k);set(p,6,-.2-.35*k);set(p,1,-.16*k);set(p,2,-.18*k)},
  lihatjam(p,t){ANIM.idle(p,t);const k=smooth(clamp(t*3))*smooth(clamp((2.2-t)*3));set(p,3,-.78*k,0,.10-.12*k);set(p,4,-.2-1.05*k,0,-1.15*k);set(p,2,.30*k,.22*k,0)},
  toleh(p,t){ANIM.idle(p,t);const k=s_(clamp(t/2.6)*TAU);set(p,2,-.03,k*.75,0);set(p,1,.02,k*.18,0)},
  // orang bekerja: montir jongkok, mengaduk kuah, melayani di gerobak, menggosok
  montir(p,t){ANIM.jongkok(p,t);const a=s_(t*5.2),b=s_(t*2.1);set(p,1,.48);set(p,2,.18,b*.15);set(p,3,-1.25+a*.10,0,.02);set(p,5,-1.32-a*.12,0,-.02);set(p,4,-.72+a*.14,0,-.18);set(p,6,-.66-a*.16,0,.22)},
  aduk(p,t){base(p,t);const w=t*3.1;set(p,1,.20);set(p,2,.26,s_(t*.5)*.10);set(p,5,-.78+s_(w)*.10,0,-.10+c_(w)*.10);set(p,6,-.92+c_(w)*.10,0,.12);set(p,3,-.42,0,.10);set(p,4,-.85,0,-.30)},
  layani(p,t){base(p,t);const q=(t*.32)%1,k=smooth(clamp(s_(q*TAU)*1.6+.3)),l=smooth(clamp(-s_(q*TAU)*1.6+.3));set(p,1,.14,(k-l)*.22);set(p,2,.20,(k-l)*.18);set(p,5,-.50-.42*k,0,-.08);set(p,6,-.88+.30*k,0,.20*l);set(p,3,-.50-.42*l,0,.08);set(p,4,-.88+.30*l,0,-.20*k)},
  cuci(p,t){base(p,t);const s=s_(t*9)*.10;set(p,1,.30);set(p,2,.30);set(p,3,-.62+s,0,-.05);set(p,5,-.62-s,0,.05);set(p,4,-.85,0,-.42);set(p,6,-.85,0,.42)},
  dribel(p,t){base(p,t);const k=.5+.5*c_(t*10.5);set(p,0,.10);set(p,1,.16);set(p,2,-.10);set(p,5,-.42-.10*k,0,-.10);set(p,6,-1.05+.42*k,0,.05);set(p,14,.35*(1-k));set(p,3,-.25,0,.35);set(p,4,-.7);set(p,7,-.36,0,.07);set(p,9,-.20,0,-.07);set(p,8,.55);set(p,10,.45);p[R_+1]=-.065},
  keren(p,t){base(p,t);set(p,3,.12,0,.2);set(p,4,-.5,0,-.35);set(p,5,.12,0,-.2);set(p,6,-.5,0,.35);set(p,0,0,.12,0);set(p,2,-.06,s_(t*.5)*.25-.1,.05);set(p,9,.05,0,-.16);set(p,7,-.05,0,.08)},
  silang(p,t){base(p,t);set(p,3,-.52,0,.16);set(p,4,-.42,0,-1.5);set(p,5,-.62,0,-.16);set(p,6,-.6,0,1.5);set(p,2,.02,s_(t*.4)*.2)},
  walk(p,t,h,k=1,v=1.5){gait(p,t,h,k,v)},
  run(p,t,h,k=1,v=4.6){gait(p,t,h,k,Math.max(v,3.4))},
  carry(p,t,h,k=1,v=0){ANIM[v>.1?'walk':'idle'](p,t,h,k,v);set(p,3,-.75,0,.05);set(p,5,-.75,0,-.05);set(p,4,-.85,0,-.2);set(p,6,-.85,0,.2)},
  sit(p,t){sitB(p,t)},
  sitTalk(p,t){sitB(p,t);set(p,5,-.65+s_(t*2.4)*.15,0,-.2);set(p,6,-1.2+s_(t*3.1)*.25,0,.2);set(p,2,-.02+s_(t*2)*.05,s_(t*.7)*.3)},
  write(p,t){sitB(p,t);set(p,1,.3);set(p,2,.35,s_(t*.6)*.08);set(p,5,-.72+s_(t*5)*.03,0,-.05);set(p,6,-.85,.2,.35+s_(t*7)*.06);set(p,3,-.75,0,.1);set(p,4,-.9,0,-.5)},
  sitEat(p,t){sitB(p,t);const k=smooth(clamp(s_(t*2.1)*.8+.5));set(p,1,.18);set(p,5,lerp(-.55,-.8,k),0,-.15);set(p,6,lerp(-.7,-2.0,k),0,.35);set(p,2,.12+.05*s_(t*9)*(1-k))},
  sitHp(p,t){sitB(p,t);set(p,1,.14);set(p,2,.36,-.05+s_(t*.3)*.08);set(p,5,-.62,0,.02);set(p,6,-1.30,0,.30);set(p,3,-.50,0,.0);set(p,4,-.72,0,-.35)},
  tidurmeja(p,t){sitB(p,t);set(p,1,.75);set(p,2,.35,.6);set(p,3,-1.1,0,.15);set(p,5,-1.1,0,-.15);set(p,4,-1.3,0,-1);set(p,6,-1.3,0,1)},
  sleep(p,t){set(p,2,-.1,.25);set(p,3,0,0,.25);set(p,5,-.2,0,-.2);set(p,4,-.3);set(p,6,-1.3,0,.5);set(p,1,s_(t*1.2)*.02);p[R_+3]=-PI/2;p[R_+1]=.13;p[R_+2]=.86},
  eat(p,t){base(p,t);const k=smooth(clamp(s_(t*2.4)*.9+.45));set(p,5,lerp(-.35,-.95,k),0,-.12);set(p,6,lerp(-1.1,-2.15,k),0,.3);set(p,2,.08+.05*s_(t*10)*(1-k))},
  buang(p,t){base(p,t);const k=smooth(clamp(t*4)),l=smooth(clamp((t-.36)*7)),m=smooth(clamp((.95-t)*4));set(p,5,(.35*k-1.35*l)*m,0,-.10);set(p,6,(-1.35*k+.95*l)*m-.15,0,.12);set(p,1,.02+.10*l*m);set(p,2,.16*k*m)},
  drink(p,t){base(p,t);const k=smooth(clamp(t*2.5))*smooth(clamp((2.2-t)*3));set(p,5,-.3-.9*k,0,-.1);set(p,6,-.6-1.45*k,0,.28*k);set(p,2,-.32*k)},
  talk(p,t){ANIM.ngobrol(p,t)},
  marah(p,t){base(p,t);set(p,1,.12);set(p,5,-1.25+s_(t*8)*.09,0,-.05);set(p,6,-.35,0,0);set(p,3,.1,0,.35);set(p,4,-1.3,0,-1);set(p,2,.05+s_(t*7)*.04)},
  hormat(p,t){base(p,t,.3);set(p,5,-1.15,0,-1.15);set(p,6,-2.05,.2,.75);set(p,3,0,0,.03);set(p,4,-.03);set(p,2,-.1)},
  sikap(p,t){base(p,t,.35);set(p,3,.02,0,.04);set(p,5,.02,0,-.04);set(p,4,-.05);set(p,6,-.05)},
  istirahat(p,t){base(p,t,.5);set(p,3,.45,0,.12);set(p,5,.45,0,-.12);set(p,4,-.75,0,-1);set(p,6,-.75,0,1);set(p,7,0,0,.1);set(p,9,0,0,-.1)},
  phone(p,t){base(p,t);set(p,5,-.55,0,-.02);set(p,6,-1.55,0,.35);set(p,2,.38,-.12);set(p,3,.1,0,.12)},
  sweep(p,t){const S=s_(t*4);base(p,t);set(p,1,.32,S*.25);set(p,2,.2);set(p,3,-.75,0,-.1);set(p,4,-.7+S*.2);set(p,5,-.55+S*.25,0,.1);set(p,6,-.9)},
  cheer(p,t){const S=Math.abs(s_(t*6));base(p,t);set(p,3,-2.7+S*.2,0,.25);set(p,5,-2.7+S*.2,0,-.25);set(p,4,-.4);set(p,6,-.4);p[R_+1]=S*.1},
  tawa(p,t){base(p,t);set(p,1,.15+s_(t*13)*.05);set(p,2,-.2+s_(t*13)*.06);set(p,3,-.4,0,.05);set(p,4,-1.5,0,-.7);set(p,5,-.4,0,-.05);set(p,6,-1.5,0,.7)},
  murung(p,t){base(p,t,.6);set(p,1,.16);set(p,2,.42,s_(t*.3)*.08);set(p,3,-.02,0,.04);set(p,5,-.02,0,-.04)},
  jongkok(p,t){set(p,0,.1);set(p,1,.25);set(p,2,-.05,s_(t*.6)*.2);set(p,7,-2.1,0,.25);set(p,9,-2.1,0,-.25);set(p,8,2.35);set(p,10,2.35);set(p,11,-.2);set(p,12,-.2);set(p,3,-.9,0,.1);set(p,5,-.9,0,-.1);set(p,4,-.8);set(p,6,-.8);p[R_+1]=-.6},
  lean(p,t){base(p,t);set(p,0,-.12);set(p,1,-.02);set(p,7,-.28);set(p,9,.12);set(p,8,.5);set(p,3,-.52,0,.16);set(p,4,-.42,0,-1.5);set(p,5,-.62,0,-.16);set(p,6,-.6,0,1.5)},
  jump(p,t){base(p,t);set(p,7,-.7);set(p,8,1.1);set(p,9,-.2);set(p,10,.7);set(p,3,-.5,0,.6);set(p,5,-.5,0,-.6);set(p,1,.1)},
  climb(p,t){const S=s_(t*7);base(p,t);set(p,3,-2.6+S*.35,0,.1);set(p,5,-2.6-S*.35,0,-.1);set(p,4,-.5);set(p,6,-.5);set(p,7,-.9-S*.5);set(p,8,1.3);set(p,9,-.9+S*.5);set(p,10,1.3)},
  // --- duel ---
  guard(p,t){const b=s_(t*5)*.03;set(p,0,.02,-.45);set(p,1,.14+b,-.1);set(p,2,-.08,.5);set(p,3,-.85,0,.15);set(p,4,-1.75,0,-.35);set(p,5,-.6,0,-.2);set(p,6,-1.95,0,.45);set(p,7,-.38,0,.12);set(p,8,.45);set(p,9,.22,0,-.14);set(p,10,.42);set(p,11,-.05);set(p,12,-.3);p[R_+1]=-.045+b*.4},
  jab(p,t){ANIM.guard(p,0);const k=t<.1?smooth(t/.1):Math.max(0,1-(t-.1)/.16);set(p,0,.05,-.45+k*.25);set(p,1,.16,-.35*k);set(p,3,-.85-.75*k,0,.15-.1*k);set(p,4,-1.75+1.65*k,0,-.35+.35*k);p[R_+2]=k*.12},
  cross(p,t){ANIM.guard(p,0);const k=t<.13?smooth(t/.13):Math.max(0,1-(t-.13)/.2);set(p,0,.08,-.45+k*.85);set(p,1,.2*k+.1,.55*k);set(p,2,-.08,.5-.95*k);set(p,5,-.6-1*k,0,-.2+.1*k);set(p,6,-1.95+1.85*k,0,.45-.45*k);set(p,10,.42+.4*k);p[R_+2]=k*.2},
  hook(p,t){ANIM.guard(p,0);const k=t<.16?smooth(t/.16):Math.max(0,1-(t-.16)/.24);set(p,0,.08,-.45-k*.55+k*1.1);set(p,1,.1,-.7*k+.4*k*k);set(p,3,-1.45*k-.4,0,.15+.75*k);set(p,4,-1.75+.4*k,0,-.35-.6*k);p[R_+2]=k*.22},
  kick(p,t){ANIM.guard(p,0);const k=t<.2?smooth(t/.2):Math.max(0,1-(t-.2)/.28);set(p,0,-.25*k,-.45+k*1.1);set(p,1,-.18*k);set(p,9,.22-1.9*k,0,-.14-.2*k);set(p,10,.42+.8*k*(1-k)*4*.5);set(p,12,-.3+.6*k);set(p,3,-.85+.5*k,0,.15+.5*k);set(p,5,-.6+.8*k,0,-.2-.5*k);p[R_+2]=k*.18},
  block(p,t){ANIM.guard(p,t);set(p,1,.28);set(p,2,.2,.4);set(p,3,-1.25,0,-.05);set(p,4,-2.05,0,-.35);set(p,5,-1.2,0,.05);set(p,6,-2.05,0,.35);p[R_+1]=-.1},
  dodge(p,t){ANIM.guard(p,0);const k=s_(clamp(t/.38)*PI);set(p,1,.55*k);set(p,2,-.35*k,.5);set(p,7,-1*k-.3);set(p,8,1.25*k+.4);set(p,9,-.5*k);set(p,10,1.2*k+.4);p[R_+1]=-.26*k;p[R_+5]=.18*k},
  hit(p,t){ANIM.guard(p,0);const k=Math.max(0,1-t/.4);set(p,1,-.42*k,.3*k);set(p,2,-.5*k,.6*k);set(p,3,-.4,0,.5*k+.1);set(p,5,-.3,0,-.5*k-.1);p[R_+2]=-.12*k},
  down(p,t){const k=smooth(clamp(t/.45));set(p,1,.1);set(p,2,.3*k,.3);set(p,3,.35*k,0,.9*k);set(p,5,.35*k,0,-.9*k);set(p,4,-.4);set(p,6,-.4);set(p,7,-1.35*k,0,.3);set(p,9,-1.15*k,0,-.3);set(p,8,1.0*k);set(p,10,.6*k);p[R_+1]=-.8*k;p[R_+3]=-.42*k;p[R_+2]=-.15*k},
  shoot(p,t,h,k=0){base(p,t);const c=k;set(p,1,.12+.12*c);set(p,3,-1.5-c*.3,0,-.12);set(p,5,-1.6-c*.3,0,.12);set(p,4,-1.2-.2*c,0,-.3);set(p,6,-1.3-.2*c,0,.3);set(p,7,-.5*c-.1);set(p,8,.9*c+.1);set(p,9,-.4*c-.1);set(p,10,.9*c+.1);p[R_+1]=-.13*c},
  motret(p,t){base(p,t);set(p,3,-1.2,0,-.15);set(p,4,-1.55,0,-.35);set(p,5,-1.2,0,.15);set(p,6,-1.55,0,.35);set(p,2,.06)},
  doa(p,t){base(p,t,.4);set(p,3,-.7,0,-.02);set(p,4,-1.35,.2,-.28);set(p,5,-.7,0,.02);set(p,6,-1.35,-.2,.28);set(p,2,.32)},
  nyetir(p,t){sitB(p,t);set(p,3,-1.05,0,.1);set(p,5,-1.05,0,-.1);set(p,4,-.35);set(p,6,-.35);set(p,1,.12)}
};

// ---------- sikap hidup: pose berdiri memakai Diri milik tiap orang (gerak.js). a = Actor; tanpa a dipakai versi diam sederhana ----------
const KL={x:.098,z:0,y:0,a:.16,t:0},KR={x:-.098,z:.01,y:0,a:-.18,t:0};
const D=(f,lama)=>(p,t,h,k,v,a)=>a?.diri?f(p,a.diri,a._dt||.016,t,a):lama(p,t,h,k,v);
const polos=(p,t)=>{const b=s_(t*1.7);kaki(p,0,-.004,.008,0,0,KL,KR);set(p,1,.02+b*.012);set(p,2,-.01,0,0);sikap(p,'gantung')};
Object.assign(ANIM,{
  idle:D((p,d,dt)=>d.diam(p,dt),polos),
  ngobrol:D((p,d,dt)=>d.bicara(p,dt),polos),talk:D((p,d,dt)=>d.bicara(p,dt),polos),dengar:D((p,d,dt)=>d.simak(p,dt),polos),
  lambai:D((p,d,dt)=>d.diam(p,dt,RL),polos),tunjuk:D((p,d,dt)=>d.diam(p,dt,RL),polos),
  baca:D((p,d,dt,t)=>{d.diam(p,dt,['belakang','pinggangR','silang','dagu','gantung']);p[6]=-.06+s_(t*.35)*.10;p[7]=s_(t*.5)*.22},polos),
  istirahat:D((p,d,dt)=>d.diam(p,dt,['belakang','depan','belakang','silang2']),polos),
  keren:D((p,d,dt,t)=>{d.diam(p,dt,['silang','saku2','silang2','pinggangR']);p[6]-=.05;p[8]+=.05},polos),
  silang:D((p,d,dt)=>d.diam(p,dt,['silang','silang2']),polos),
  sikap:D((p,d,dt,t)=>{kaki(p,s_(t*.31+d.r*9)*.006,0,.004,0,0,KT,KU);set(p,1,.01+s_(t*1.7)*.008);set(p,2,-.02,s_(t*.23+d.r*7)*.03);sikap(p,'gantung');p.jl=p.jr='rapat'},polos),
  hormat:(p,t)=>{kaki(p,0,0,.004,0,0,KT,KU);set(p,1,-.01);set(p,2,-.05);sikap(p,'gantung');p.jl='rapat';sikap(p,'hormatA',1,'R')},
  doa:D((p,d,dt,t)=>{d.tumpu(p,dt,1);set(p,1,.05);set(p,2,.28);sikap(p,'doaA')},(p,t)=>{polos(p,t);set(p,2,.28);sikap(p,'doaA')}),
  motret:D((p,d,dt)=>{d.tumpu(p,dt,1);set(p,2,.04);sikap(p,'potret')},(p,t)=>{polos(p,t);sikap(p,'potret')}),
  phone:D((p,d,dt,t,a)=>{d.tumpu(p,dt);const n=a.hpDua?'hpDua':'hpR';sikap(p,'gantung');sikap(p,n);p.jr=pegang(a.hpDua?'hpd':'hp').h;if(a.hpDua)p.jl=p.jr;p.tik=1;set(p,1,p[3]+.05,p[4],p[5]);set(p,2,.34+s_(t*.5)*.03,(a.hpDua?0:-.06)+s_(t*.23)*.04,d.W*.03)},(p,t)=>{polos(p,t);set(p,2,.34);sikap(p,'hpR')}),
  telepon:D((p,d,dt,t)=>{d.tumpu(p,dt);d.santai(p,dt,['gantung','gantung2','pinggangL','sakuL']);sikap(p,'telepon',1,'R');p.jr=pegang('telepon').h;set(p,2,.04+s_(t*.7)*.04,.10+s_(t*.31)*.12,.10)},polos),
  tawa:D((p,d,dt,t)=>{d.tumpu(p,dt);d.santai(p,dt,['peluk','pinggangL','gantung']);const s=s_(t*13);p[3]=.13+s*.035+s_(t*1.3)*.05;set(p,2,-.16+s*.05+s_(t*1.1)*.08,s_(t*.8)*.12,s_(t*.9)*.08);if(d.r>.5)sikap(p,'dada',1,'R')},polos),
  murung:D((p,d,dt,t)=>{d.tumpu(p,dt);d.santai(p,dt,['gantung','pegangsiku','depan','sakuR']);p[3]=.14;set(p,2,.40,s_(t*.3)*.08,.04)},polos),
  marah:D((p,d,dt,t)=>{d.tumpu(p,dt);sikap(p,'pinggangL');sikap(p,'tunjukDepan',1,'R');p[15]+=s_(t*8)*.08;p[18]+=s_(t*8+.5)*.10;p[3]=.10;set(p,2,.05+s_(t*7)*.04,0,0)},polos),
  lean:D((p,d,dt,t)=>{set(p,0,-.12);set(p,1,-.02+s_(t*1.7)*.012);set(p,2,-.02,s_(t*.43)*.14);set(p,7,-.28,0,.03);set(p,9,.12,0,-.03);set(p,8,.5);set(p,10,.04);set(p,11,-.02);set(p,12,-.05);sikap(p,'silang')},(p,t)=>{polos(p,t);sikap(p,'silang')}),
});

// ---------- duduk, makan, bekerja, membawa ----------
const G_=n=>pegang(n).h,DU=['paha','pangku','paha','silang','pahaL2'],DT=['paha','pahaL2','pangku'];
// pangkal duduk: paha rata, betis turun; satu kaki maju-mundur pelan, badan bernapas
const sitD=(p,t,d)=>{const r=d?.r??.5,a=s_(t*.11+r*20),m=smooth(clamp(a*2+.5)),l=.07+.07*r,b=s_(t*1.5);set(p,0,-.04);set(p,1,.07+b*.012,s_(t*.17+r*9)*.03,0);set(p,2,-.03-b*.005,0,0);set(p,7,-1.5,0,l);set(p,9,-1.5,0,-l);set(p,8,1.45-.22*m);set(p,10,1.30+.24*m);set(p,11,.05+.20*m);set(p,12,.22-.22*m);p[R_+1]=-.86;sikap(p,'pahaL');sikap(p,'pahaR')};
const S=f=>(p,t,h,k,v,a)=>{const d=a?.diri,dt=a?._dt||.016;sitD(p,t,d);f(p,t,d,dt,a)};
// siklus menyuap: mengambil, mengangkat, di mulut, turun sambil mengunyah
const suap=(t,T)=>{const u=(t/T)%1,k=u<.16?0:u<.36?smooth((u-.16)/.20):u<.48?1:u<.66?1-smooth((u-.48)/.18):0;return[k,u]};
Object.assign(ANIM,{
  sit:S((p,t,d,dt)=>{if(d){const q=p[3],w=p[4];d.santai(p,dt,DU);d.W=0;d.kepala(p,dt);p[3]=q;p[4]=w+p[7]*.12}}),
  sitTalk:S((p,t,d,dt)=>{if(d){d.santai(p,dt,DT);d.W=0;d.kepala(p,dt,.6);d.omong(p,dt)}}),
  sitDengar:S((p,t,d,dt)=>{if(d){d.santai(p,dt,DU);d.W=0;d.kepala(p,dt,.4);d.angguk(dt)}}),
  sitHp:S((p,t,d,dt,a)=>{set(p,1,.15+s_(t*1.5)*.01);set(p,2,.34+s_(t*.4)*.02,-.04+s_(t*.3)*.05);if(a?.hpDua)sikap(p,'hpDua');else sikap(p,'hpDudukR',1,'R');p.jr=G_(a?.hpDua?'hpd':'hp');if(a?.hpDua)p.jl=G_('hpd');p.tik=1}),
  write:S((p,t,d)=>{const r=(d?.r??.5)*9,m=clamp(s_(t*.33+r)*3+1.6);set(p,1,.25+s_(t*1.4)*.008);set(p,2,.36-.30*(1-m),(1-m)*s_(t*.5+r)*.35);sikap(p,'tulis');p.jr=G_('pena');p.tls=m;const x=s_(t*7)*m,y=s_(t*5.3+1)*m;p[42]+=x*.045;p[43]+=y*.05;p[44]+=s_(t*8.1)*.04*m;p[16]+=s_(t*.55+r)*.035*m;p[18]+=(1-m)*.10}),
  sitEat:S((p,t,d,dt,a)=>{const[k,u]=suap(t+(d?.r??0)*3,3.4);set(p,1,.18+.03*k);set(p,2,.24-.12*k,s_(t*.4)*.05*(1-k));sikap(p,'mangkukM',1,'L');p.jl=G_('mangkukS');sikap(p,'sendokPM',1,'R');sikap(p,'sendokMM',k,'R');p.jr=G_('sendok');if(u<.16)p[43]+=s_(u*40)*.12;if(a){if(u>.30&&u<.46)a.mlt=.45;else if(a.mlt!=null&&!a.diri?.is){a.mlt=null;a.kunyah=1.3}}}),
  tidurmeja:S((p,t)=>{set(p,1,.75+s_(t*1.1)*.012);set(p,2,.35,.6);set(p,3,-1.1,0,.15);set(p,5,-1.1,0,-.15);set(p,4,-1.3,0,-1);set(p,6,-1.3,0,1);set(p,13);set(p,14);p[51]=p[52]=0;p.jl=p.jr='lemas'}),
  // berdiri memegang minuman; sesekali menyedot
  minum:D((p,d,dt,t,a)=>{const n=a.minum||'plastik',[k]=suap(t+d.r*9,9.5);d.tumpu(p,dt);d.santai(p,dt,ML);d.kepala(p,dt,.8);sikap(p,'pinggir_'+n,1,'R');sikap(p,'sedot_'+n,k,'R');p.jr=G_(n);p[6]=lerp(p[6],.08,k);p[7]*=1-k;if(k>.98)a.mlt=.05;else if(a.mlt===.05)a.mlt=null},polos),
  // menunggu sambil makan roti atau gorengan
  ngemil:D((p,d,dt,t,a)=>{const[k,u]=suap(t+d.r*9,5.2);d.tumpu(p,dt);d.santai(p,dt,ML);d.kepala(p,dt,.8);sikap(p,'kunyah',1,'R');sikap(p,'gigit0',k,'R');p.jr=G_('roti');p[6]=lerp(p[6],.08,k);p[7]*=1-k;if(u>.30&&u<.42)a.mlt=.62;else if(a.mlt!=null&&!d.is){a.mlt=null;a.kunyah=1.8}},polos),
  drink(p,t){polos(p,t);const k=smooth(clamp(t*2.5))*smooth(clamp((2.2-t)*3));sikap(p,'dada_gelas',1,'R');sikap(p,'sedot_gelas',k,'R');p.jr=G_('cup');set(p,2,.08*k)},
  eat(p,t){polos(p,t);const[k]=suap(t,2.4);sikap(p,'kunyah',1,'R');sikap(p,'gigit0',k,'R');p.jr=G_('roti');set(p,2,.08*k)},
  carry(p,t,h,k=1,v=0){if(v>.1)gait(p,t,h,k,v);else polos(p,t);p[3]=-.04;sikap(p,'bawa')},
  siram:D((p,d,dt,t)=>{d.tumpu(p,dt);d.santai(p,dt,['gantung','pinggangL']);p[3]=.14;set(p,2,.26,s_(t*.8)*.12);sikap(p,'siramA',1,'R');p[15]+=s_(t*1.1)*.05;p[16]+=s_(t*.8)*.14;p[42]+=s_(t*1.3)*.06;p.jr=G_('can')},polos),
  aduk:D((p,d,dt,t)=>{d.tumpu(p,dt,1);const w=t*2.7;p[3]=.16;p[4]=s_(w)*.03;set(p,2,.24,s_(t*.5)*.10);sikap(p,'topang');sikap(p,'adukA',1,'R');sikap(p,'adukB',.5+.5*s_(w),'R');p[15]+=c_(w)*.07;p[18]-=c_(w)*.08;p.jr=G_('aduk')},polos),
  layani:D((p,d,dt,t)=>{d.tumpu(p,dt,1);const q=(t*.24+d.r)%1,k=smooth(clamp((q-.45)/.12))*smooth(clamp((.92-q)/.10)),x=s_(t*2.4)*(1-k);p[3]=.13-.04*k;p[4]=(.5-k)*.10;set(p,2,.22-.17*k,(k-.5)*.10+s_(t*.7)*.06);sikap(p,'layaniA');sikap(p,'layaniB',k);p[15]+=x*.07;p[18]-=x*.09;p[16]+=s_(t*1.1)*.06*(1-k)},polos),
  cuci:D((p,d,dt,t)=>{d.tumpu(p,dt,1);const s=s_(t*8.5);p[3]=.28;set(p,2,.28);sikap(p,'cuciA');p[15]+=s*.07;p[18]-=s*.10;p[9]-=s*.05;p[12]+=s*.07},(p,t)=>{polos(p,t);const s=s_(t*8.5);set(p,1,.28);set(p,2,.28);sikap(p,'cuciA');p[15]+=s*.07;p[18]-=s*.10}),
  dribel(p,t){const k=.5+.5*c_(t*10.5);set(p,0,.10);set(p,1,.16);set(p,2,-.10,s_(t*.8)*.2);sikap(p,'gantung');set(p,3,-.25,0,.35);set(p,4,-.7);sikap(p,'dribelB',1,'R');sikap(p,'dribelA',k,'R');p[44]+=(1-k)*.25;p.jl='buka';p.jr=k>.5?'cawan':'buka';set(p,7,-.36,0,.07);set(p,9,-.20,0,-.07);set(p,8,.55);set(p,10,.45);p[R_+1]=-.065},
});
const ML=['gantung','sakuL','gantung2','pinggangL'];
// jari untuk pose lama yang lengannya tidak berubah
const jr=(n,l,r=l)=>{const f=ANIM[n];ANIM[n]=(p,t,h,k,v,a)=>{f(p,t,h,k,v,a);p.jl=l;p.jr=r}};
for(const n of['guard','jab','cross','hook','block','dodge','hit','kick'])jr(n,'kepal');jr('kaget','buka');jr('cheer','kepal');jr('shoot','buka');jr('jump','buka');jr('climb','kait');jr('jongkok','cawan');jr('montir','longgar','kepal');jr('down','lemas');jr('sleep','lemas');jr('buang','lemas','buka');
ANIM.sandar=ANIM.lean;
const RL=['gantung','gantung2'],KT={x:.052,z:0,y:0,a:.22,t:0},KU={x:-.052,z:0,y:0,a:-.22,t:0};
// lengan kanan memegang payung di depan bahu; ditumpangkan di atas pose apa pun
// ---------- pekerja toko ----------
const SANT=['gantung','pinggangL','gantung2'];
Object.assign(ANIM,{
  // memotong rambut: dua tangan setinggi kepala orang yang duduk, gunting mengatup cepat, posisi tangan pelan berkeliling
  potong:D((p,d,dt,t)=>{d.tumpu(p,dt,1);const g=.5+.5*s_(t*.42+d.r*6),c=Math.max(0,s_(t*7.5))*clamp(s_(t*1.1)*3+1.4);p[3]=.12;p[4]=s_(t*.42)*.10;set(p,2,.30,s_(t*.5)*.10,s_(t*.37)*.06);sikap(p,'gantung');set(p,5,-1.02-.16*g,0,.06);set(p,6,-.86+.18*g-c*.05,0,.34+.10*s_(t*.9));set(p,3,-.98-.14*(1-g),0,-.04);set(p,4,-.98+.10*g,0,-.46);set(p,13,.1);set(p,14,.05+c*.10);p[51]=p[52]=0;p.jl=G_('sendok');p.jr=G_('pena')},polos),
  // mengelap meja: badan condong, telapak kanan memutar pelan
  lap:D((p,d,dt,t)=>{d.tumpu(p,dt,1);const w=t*4.2;p[3]=.40;p[4]=s_(w*.5)*.06;set(p,2,.20,s_(t*.6)*.08);sikap(p,'topang');sikap(p,'adukA',1,'R');p[15]+=.10+c_(w)*.10;p[16]+=s_(w)*.10;p[18]-=.06+c_(w)*.14;p[42]+=.25;p.jr='rapat'},polos),
  // mengambil atau menata barang di rak
  raih:D((p,d,dt,t)=>{d.tumpu(p,dt,1);d.santai(p,dt,SANT);const u=(t%2.6)/2.6,k=smooth(clamp(u*4.5))*smooth(clamp((.62-u)*5));p[3]=.04+.05*k;set(p,2,-.05*k+.10*(1-k),s_(t*.6)*.12);sikap(p,'layaniA',1-k*.8,'R');set(p,5,lerp(p[15],-1.42,k),lerp(p[16],0,k),lerp(p[17],-.02,k));set(p,6,lerp(p[18],-.22,k),0,lerp(p[20],.05,k));p.jr=k>.5?'cawan':'buka'},polos),
  setrika:D((p,d,dt,t)=>{d.tumpu(p,dt,1);const w=t*2.1,s=s_(w);p[3]=.20;p[4]=s*.05;set(p,2,.28,s*.08);sikap(p,'topang');sikap(p,'adukA',1,'R');p[15]+=s*.20;p[18]-=s*.26;p[16]+=c_(w*.5)*.08;p.jr=G_('gagang')},polos),
  // menaikkan pintu gulung: dari pegangan bawah sampai lengan lurus ke atas
  tarik(p,t){polos(p,t);const q=smooth(clamp(t/2.1));p[3]=.62*(1-q);set(p,2,-.10+.1*(1-q));for(const[a,f,s]of[[3,4,1],[5,6,-1]]){set(p,a,lerp(-1.05,-2.80,q),0,s*.10);set(p,f,lerp(-.10,-.22,q),0,0)}p[51]=p[52]=0;p.jl=p.jr=G_('gagang')},
  turunkan(p,t){ANIM.tarik(p,2.1-Math.min(2.1,t))},
  // menyerahkan uang atau barang di meja kasir
  bayar:D((p,d,dt,t)=>{d.tumpu(p,dt,1);d.santai(p,dt,SANT);const k=smooth(clamp((t%3.4-.2)*2.6))*smooth(clamp((1.7-t%3.4)*3));set(p,2,.14*k,s_(t*.6)*.06);sikap(p,'layaniB',k,'R');p.jr=k>.3?'cubit':'lemas'},polos),
  // pelayan mencatat pesanan: nota di tangan kiri, pena di tangan kanan, sesekali melihat ke tamu
  catat:D((p,d,dt,t)=>{d.tumpu(p,dt,1);const u=t%4.2,k=smooth(clamp((u-2.7)*4))*smooth(clamp((4.1-u)*5));sikap(p,'hpDua');p[6]=.34*(1-k)+.02*k;p[7]=.10*k;p[15]+=.05+s_(t*9)*.012*(1-k);p[17]+=s_(t*13)*.014*(1-k);p[42]+=s_(t*11)*.05*(1-k);p.jl='cawan';p.jr=G_('pena')},polos),
  // kasir memindai barang: tangan kanan menyapu di atas meja, tangan kiri menahan
  pindai:D((p,d,dt,t)=>{d.tumpu(p,dt,1);const w=t*2.6,s=s_(w);p[3]=.16;p[4]=-s*.07;set(p,2,.30,-s*.14);sikap(p,'layaniA');p[16]+=s*.30;p[15]-=Math.max(0,c_(w))*.12;p[10]+=s*.10;p.jr='cawan'},polos)
});
// membawa baki sambil berjalan: lengan menopang, kaki tetap melangkah
export const bawaBaki=p=>{p[3]=-.03;sikap(p,'bawa')};
export const tangkai=(p,t)=>{sikap(p,'payung',1,'R');p[15]+=s_(t*1.3)*.02;p.jr=pegang('gagang').h};
