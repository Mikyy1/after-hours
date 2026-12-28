// faces.js — identitas wajah. Tiap karakter punya satu nomor wajah tetap; parameternya ditulis tangan (tokoh) atau diturunkan dari benih nomornya (figuran).
// Dipakai oleh head.js untuk memahat mesh dan oleh tools/makeface.py untuk melukis tekstur, jadi bentuk dan tekstur selalu cocok.
import {rng,lerp} from './core.js';
// fw lebar wajah, tw pelipis, kw tulang pipi, jw rahang, cw dagu, cl panjang bawah wajah, ml tengah wajah, fh dahi, br tonjolan alis, cb tulang pipi maju, cf pipi berisi, hol cekungan pipi, ja sudut rahang, cp dagu maju
// ew lebar mata, eo bukaan, et miring, ed jarak, lid lipatan kelopak (0 rata/monolid..1), nb batang hidung, nt ujung, nw cuping, nl panjang hidung, lu bibir atas, ll bibir bawah, lw lebar mulut, es telinga, ea telinga caplang, fat lemak dagu, nk tebal leher
const L0={fw:1,tw:1,kw:1,jw:1,cw:1,cl:.87,ml:1,fh:1,br:1,cb:1,cf:.5,hol:.5,ja:1,cp:1,ew:1,eo:.94,et:.0012,ed:0,lid:.6,nb:1,nt:1,nw:1.06,nl:0,lu:1,ll:1,lw:1,es:1,ea:1,fat:0,nk:1,age:0,hb:0,nr:0,dp:0,ct:0,pl:0,tp:0,as:[0,0,0,0]};
const P0={fw:.965,tw:.985,kw:1.0,jw:.915,cw:.84,cl:.80,ml:.97,fh:.985,br:.12,cb:.95,cf:1.05,hol:.15,ja:.25,cp:.72,ew:1.05,eo:1.10,et:.0017,ed:0,lid:.75,nb:.78,nt:.86,nw:.92,nl:.0006,lu:1.18,ll:1.16,lw:.93,es:.90,ea:.75,fat:0,nk:.86,age:0,hb:0,nr:0,dp:0,ct:0,pl:0,tp:0,as:[0,0,0,0]};
// hb punggung hidung menonjol/cekung, nr ujung hidung naik/turun, dp kedalaman rongga mata, ct belahan dagu, pl jarak hidung-bibir, tp pelipis/dahi atas, as asimetri kecil [rahang, hidung, mulut, alis]
// lukisan: bt tebal alis, bd kepadatan alis, ba lengkung alis, bs sudut alis, bl panjang alis; must kumis, stub janggut tipis, beard; mole, scar, freck; ch rona pipi; lip warna; lash bulu mata; tone rona kulit
const T0={bt:.0070,bd:1,ba:1,bs:0,bl:1,must:0,stub:0,goat:0,grey:0,ch:.4,lip:[.84,.60,.57],lash:.55,liner:0,freck:0,warm:0},TP={bt:.0044,bd:.82,ba:1.15,bs:.0004,bl:1,must:0,stub:0,goat:0,grey:0,ch:.7,lip:[1.02,.60,.58],lash:1,liner:.4,freck:0,warm:.1};
export const NETRAL={m:{sex:'m',...L0,...T0},f:{sex:'f',...P0,...TP}};
const m=(o,t)=>({sex:'m',...L0,...T0,...o,...t}),w=(o,t)=>({sex:'f',...P0,...TP,...o,...t});
export const NAMED={
 0:m({fw:1.05,jw:1.07,cw:1.10,cl:.84,cf:1.7,hol:0,ja:.6,cb:.7,nt:.98,nw:1.18,nb:.8,lu:1.15,ll:1.2,eo:1.02,ea:1.3,fat:.55,nk:1.08},{bt:.0076,ch:.75}),            // Bimo: bulat, ramah
 1:w({fw:.95,jw:.86,cw:.78,cl:.80,cf:.85,cb:1.1,eo:1.16,ew:1.06,et:.0020,nb:.86,nw:.84,lu:1.05,ll:1.18},{bt:.0046,ba:1.25,lip:[1.03,.62,.60],ch:.8}),            // Laras: hati, lembut
 2:w({fw:.975,jw:.93,cw:.80,cl:.78,cf:1.15,cb:1.25,ja:.5,eo:1.0,ew:1.10,et:.0028,nb:.92,nw:.90,lu:.98,ll:1.02,lw:.98,cp:.9},{bt:.0056,ba:.85,bs:-.0008,bd:1,mole:[.026,1.553],ch:.5}), // Kinan: tegas
 3:w({fw:1.0,jw:.92,cw:.86,cl:.77,cf:1.55,cb:.8,eo:1.22,ew:1.02,et:.0010,nb:.68,nw:1.0,nt:.92,lu:1.30,ll:1.32,lw:.95},{bt:.0040,ba:1.35,lip:[1.08,.52,.54],ch:.95,liner:.8}), // Sasa
 4:m({fw:.965,jw:.99,cw:.92,cl:.90,cf:0,hol:1.2,ja:1.3,cb:1.35,br:1.35,eo:.78,ew:1.04,et:.0030,nb:1.22,nw:.94,nt:1.06,lu:.82,ll:.92,cp:1.3},{bt:.0068,bs:-.0040,bd:1.15,scar:1,ch:.15}), // Reno: tajam
 5:m({fw:1.07,jw:1.15,cw:1.18,cl:.90,cf:1.0,hol:0,ja:1.7,br:1.6,eo:.76,ew:.94,nb:.82,nw:1.34,nt:1.10,lu:1.25,ll:1.3,lw:1.10,cp:1.2,es:1.08,fat:.5,nk:1.20},{bt:.0088,bd:1.2,bs:-.0024,stub:.55}), // Togar
 6:m({fw:.935,jw:.92,cw:.86,cl:.93,ml:1.03,cf:0,hol:1.0,cb:.8,ja:.6,eo:.92,ew:.96,nb:1.05,nw:.98,nl:-.0010,lu:.9,ea:1.7,nk:.90},{bt:.0056,bd:.85,mole:[-.030,1.571]}),        // Dito: lonjong
 7:m({fw:1.03,jw:1.07,cw:1.06,cl:.88,cf:1.2,hol:.2,br:1.2,eo:.80,nb:1.0,nw:1.14,nt:1.1,lu:.8,ll:.9,fat:.8,nk:1.12,age:.55},{bt:.0070,bd:.95,must:1,stub:.2}),             // Pak Hendra
 8:m({fw:.99,jw:.98,cw:.96,cl:.90,cf:.3,hol:1.1,cb:1.25,br:1.15,eo:.74,nb:1.12,nw:1.10,nt:1.12,lu:.72,ll:.80,es:1.14,age:1},{bt:.0068,bd:.75,grey:1,must:.75}),              // Pak Surya
 9:w({fw:.985,jw:.96,cw:.88,cl:.82,cf:1.0,cb:1.05,ja:.5,eo:1.0,nb:.92,nw:.96,lu:.95,ll:1.0,age:.38},{bt:.0044,ba:1.2,lip:[1.02,.44,.46],liner:.6}),                          // Bu Ratna
 10:m({fw:1.02,jw:.90,cw:.86,cl:.74,ml:.93,cf:1.7,hol:0,ja:0,br:.1,eo:1.22,ew:1.06,nb:.55,nt:.80,nw:.92,lu:1.1,ll:1.15,lw:.92,ea:1.3,nk:.80},{bt:.0054,bd:.8,ch:.9}),        // Naufal (adik)
 11:m({fw:.98,jw:.95,cw:.95,cl:.92,cf:0,hol:1.7,cb:1.5,br:1.3,eo:.72,nb:.92,nw:1.28,nt:1.12,lu:.9,es:1.2,age:1},{bt:.0062,bd:.8,grey:1,stub:.5}),                              // Pak Karto
 12:w({fw:.96,jw:.92,cw:.80,cl:.84,ml:1.0,cf:.8,cb:1.2,eo:1.04,et:.0024,nb:.96,nw:.86,lu:.95,ll:1.05,age:.12},{bt:.0042,ba:1.0,lip:[1.03,.55,.54]}),                       // Bu Indah
 13:w({fw:.98,jw:.98,cw:.90,cl:.84,cf:.7,cb:1.2,ja:.7,eo:.98,et:.0022,nb:1.0,nw:.94,lu:1.05,ll:1.12,lw:1.02,age:.25},{bt:.0048,ba:1.1,lip:[1.04,.46,.48],liner:.7,mole:[-.022,1.545]}), // Bu Dewi
 14:m({fw:1.05,jw:1.12,cw:1.12,cl:.88,cf:.9,ja:1.5,br:1.5,eo:.78,nb:.95,nw:1.22,nt:1.12,lu:.95,ll:1,fat:.7,nk:1.2,age:.6},{bt:.0082,bd:1.1,must:.9,stub:.35}),               // Pak Darto
 15:w({fw:1.05,jw:1.02,cw:1.0,cl:.81,cf:1.7,cb:.7,eo:.98,nb:.68,nw:1.14,nt:1.0,lu:1.1,ll:1.15,fat:.7,nk:.98,age:.5},{bt:.0040,ba:1.3,ch:.9}),                                // Bu Yuli
 16:m({fw:.985,jw:1.0,cw:.95,cl:.87,cf:.45,hol:.45,cb:1.1,ja:.95,br:.95,eo:.98,ew:1.03,et:.0018,nb:1.05,nw:1.0,nt:1.0,lu:.98,ll:1.05},{bt:.0070,bd:1.05,bs:-.0006}),            // pemain: Arga
 17:m({fw:1.08,jw:1.12,cw:1.15,cl:.85,cf:1.8,hol:0,ja:.7,eo:.84,nb:.75,nw:1.28,nt:1.12,lu:1.1,ll:1.2,fat:1,nk:1.18,age:.45},{bt:.0066,must:.55,stub:.4}),                       // Pak Min
 18:m({fw:1.0,jw:1.02,cw:1.0,cl:.89,cf:.3,hol:.7,ja:1.2,br:1.2,eo:.90,nb:1.15,nw:1.02,nt:1.06,lu:.9,age:.2},{bt:.0076,bd:1.15,goat:.9,stub:.5}),                              // Pak Anton
 19:m({fw:.97,jw:.96,cw:.94,cl:.92,ml:1.03,cf:.2,hol:1.0,cb:.9,eo:.80,nb:1.20,nt:1.12,nw:1.0,lu:.78,es:1.1,age:.8},{bt:.0060,bd:.8,grey:.8,must:.6}),                          // Pak Yusuf
 20:w({fw:.955,jw:.90,cw:.83,cl:.80,cf:1.0,eo:1.12,ew:1.08,et:.0014,nb:.84,nw:.88,lu:1.12,ll:1.2,age:.1},{bt:.0046,ba:1.05,ch:.8}),                                          // Suster Rina
 21:w({fw:1.01,jw:.97,cw:.88,cl:.79,cf:1.4,cb:1.1,eo:.92,ew:1.08,et:.0030,lid:.15,nb:.70,nw:1.02,lu:1.2,ll:1.2},{bt:.0040,ba:.9,ch:.8}),                                      // Mbak Tini
 22:w({fw:1.0,jw:.98,cw:.94,cl:.85,cf:.5,hol:.9,cb:1.4,eo:.84,nb:.80,nw:1.12,nt:1.06,lu:.8,ll:.9,es:1.05,age:.95},{bt:.0036,bd:.6,ch:.4}),                                     // Mbok Nah
 23:w({fw:.94,jw:.90,cw:.82,cl:.84,cf:.6,cb:1.3,ja:.4,eo:1.06,ew:1.08,et:.0026,nb:1.02,nw:.84,lu:1.25,ll:1.2,lw:1.0},{bt:.0050,ba:1.3,lip:[1.08,.44,.47],liner:1}),           // Mbak Indri
 24:w({fw:.99,jw:.95,cw:.90,cl:.82,cf:1.2,cb:.9,eo:1.0,et:.0008,nb:.82,nw:1.0,lu:1.0,ll:1.1,age:.5,fat:.25},{bt:.0042,ba:1.15,ch:.6}),                                        // Ibu
 25:w({fw:1.04,jw:1.04,cw:1.0,cl:.83,cf:1.3,hol:.2,cb:1.0,eo:.86,nb:.70,nw:1.20,nt:1.1,lu:.9,ll:1.0,fat:.9,nk:.98,age:.85},{bt:.0036,bd:.65}),                                 // Mbok Sum
 26:m({fw:.96,jw:.97,cw:.93,cl:.85,cf:.6,hol:.3,eo:.90,lid:.1,et:.0026,nb:.90,nw:1.04,lu:1.05,ll:1.1},{bt:.0060,bd:.9}),                                                   // Mas Eko
 27:m({fw:1.04,jw:1.08,cw:1.06,cl:.88,cf:1.1,ja:1.2,br:1.3,eo:.86,nb:1.1,nw:1.16,nt:1.12,lu:1.1,ll:1.2,fat:.6,nk:1.12,age:.3},{bt:.0082,bd:1.2,must:.7,stub:.6,goat:.6}),     // Bang Rahman
 28:m({fw:.95,jw:.93,cw:.90,cl:.90,cf:.1,hol:1.1,ja:.7,eo:.88,ew:.96,nb:.98,nw:.98,nl:-.0006,lu:.95,ea:1.4},{bt:.0058,goat:.6,stub:.25}),                                      // Bang Jo
 29:m({fw:1.0,jw:1.0,cw:1.0,cl:.90,cf:.3,hol:1.2,cb:1.4,br:1.2,eo:.76,nb:.85,nw:1.24,nt:1.08,lu:1.0,es:1.1,age:.65},{bt:.0070,must:.8,stub:.4}),                               // Mang Ujang
 30:w({fw:.97,jw:.90,cw:.80,cl:.78,cf:1.3,cb:1.0,eo:1.18,ew:1.04,nb:.74,nw:.94,lu:1.2,ll:1.25,lw:.9},{bt:.0044,ba:1.3,ch:.95}),                                              // Mbak Ayu
 31:w({fw:1.03,jw:1.0,cw:.95,cl:.82,cf:1.5,eo:.94,nb:.76,nw:1.08,lu:1.0,ll:1.1,fat:.6,nk:.96,age:.55},{bt:.0038,ba:1.35,lip:[1.06,.42,.45],liner:.7}),                         // Bu RT
 32:m({fw:1.05,jw:1.08,cw:1.08,cl:.88,cf:1.3,hol:.1,br:1.1,eo:.78,nb:.95,nw:1.22,nt:1.15,lu:.8,fat:1,nk:1.18,age:.8},{bt:.0072,grey:.6,must:1}),                                // Pak RW
 45:m({fw:1.02,jw:1.03,cw:1.02,cl:.87,cf:1.0,hol:.3,cb:1.1,eo:.88,nb:.80,nw:1.20,nt:1.06,lu:1.1,ll:1.2,age:.35},{bt:.0070,must:.5,stub:.35}), // Mas Yanto
 // pilihan karakter pemain
 40:m({fw:1.01,jw:1.05,cw:1.02,cl:.88,cf:.2,hol:.8,ja:1.45,br:1.3,cb:1.2,eo:.86,ew:1.02,et:.0022,nb:1.15,nw:1.08,nt:1.05,lu:1.05,ll:1.1,cp:1.2},{bt:.0080,bd:1.15,bs:-.0016,stub:.15}),   // Raka
 41:m({fw:.96,jw:.94,cw:.88,cl:.84,cf:.9,hol:.1,ja:.4,br:.5,eo:1.04,ew:1.05,lid:.2,et:.0022,nb:.88,nw:.94,nt:.92,lu:1.0,ll:1.12},{bt:.0058,bd:.9,ch:.6}),                        // Dimas
 42:w({fw:.96,jw:.89,cw:.80,cl:.79,cf:.95,cb:1.15,eo:1.12,ew:1.08,et:.0024,nb:.90,nw:.86,lu:1.10,ll:1.18},{bt:.0050,ba:1.1,ch:.7}),                                         // Nadia
 43:w({fw:.985,jw:.92,cw:.83,cl:.80,cf:1.25,cb:.95,eo:1.14,ew:1.03,et:.0014,nb:.80,nw:.93,lu:1.15,ll:1.22},{bt:.0046,ba:1.2,ch:.85}),                                        // Salsa (berjilbab)
 44:w({fw:.95,jw:.95,cw:.86,cl:.82,cf:.6,cb:1.35,ja:.6,eo:1.0,ew:1.10,et:.0030,nb:.98,nw:.92,lu:1.2,ll:1.15,lw:.98,cp:.9},{bt:.0056,ba:.95,bs:-.0006,mole:[.031,1.541]})      // Citra
};
export const FIG0=48; // nomor wajah figuran dimulai di sini
const mix=(r,a,b)=>a+(b-a)*r(),tri=(r,a,b)=>a+(b-a)*(r()+r())/2;
// enam bentuk dasar supaya tetangga nomor tidak mirip: oval, bulat, kotak, hati, lonjong, berlian
const ARK=[{},{fw:.05,jw:.05,cw:.08,cl:-.035,cf:.7,hol:-.4,ja:-.4},{jw:.09,cw:.11,ja:.7,cl:.01,cf:-.1},{jw:-.045,cw:-.07,tw:.02,cb:.25,cl:-.02},{fw:-.035,cl:.05,ml:.03,cf:-.35,hol:.4},{kw:.03,jw:-.02,cw:-.05,tw:-.02,cb:.5,hol:.3}];
// pergeseran ke ciri wajah Nusantara di atas model dasar: batang hidung lebih rendah, cuping lebih lebar, bibir lebih penuh, rahang remaja lebih ramping
const NUSA={m:{nb:-.20,nw:.09,lu:.20,ll:.16,jw:-.060,cw:-.055,fw:-.012,br:-.45,cb:.10,cf:.15,eo:.06,ew:.02,nk:-.05},f:{nb:-.10,nw:.05,lu:.02,ll:.02,jw:-.01,cf:.10,eo:-.02,ew:.02,nk:-.02}};
const nus=f=>{const N=NUSA[f.sex],o={...f};for(const k in N)o[k]=(o[k]??1)+N[k]*(k==='jw'||k==='cw'?1-.45*(f.age||0):1);o.br=Math.max(0,o.br);return o};
// asimetri kecil dan detail yang tidak ditulis tangan diturunkan dari nomor wajah, jadi selalu sama
const rinci=(f,id)=>{const r=rng(id*4637+91);for(let i=0;i<4;i++)r();const t=d=>(r()+r()-1)*d,k=f.sex==='f'?.7:1;return{...f,hb:f.hb||t(1.1),nr:f.nr||t(1),dp:f.dp||t(1),ct:f.ct||(r()<.18?r()*k:0),pl:f.pl||t(1),tp:f.tp||t(1),as:[t(1),t(1),t(1),t(1)]}};
const cache=new Map(),jadi=new Map();
export function faceOf(id){let f=jadi.get(id);if(!f)jadi.set(id,f=nus(muda(tajam(rinci(NAMED[id]||acak(id),id)),id)));return f}
// pertegas perbedaan antarwajah: selisih tiap ciri terhadap wajah rata-rata diperbesar, lalu dibatasi supaya anatominya tetap wajar
const BTS={fw:[.90,1.09],jw:[.80,1.16],cw:[.66,1.22],cl:[.70,.97],ml:[.93,1.07],cf:[0,2.1],cb:[.4,1.9],hol:[0,1.8],ja:[0,1.9],eo:[.70,1.32],ew:[.90,1.17],et:[-.0012,.0042],ed:[-.0016,.0018],nb:[.38,1.40],nt:[.72,1.2],nw:[.74,1.42],nl:[-.0020,.0020],lu:[.58,1.62],ll:[.62,1.62],lw:[.82,1.16],cp:[.4,1.5]};
const tajam=f=>{const b=f.sex==='f'?P0:L0,g=f.sex==='f'?1.55:1.28,o={...f};for(const k in BTS)o[k]=clampF(b[k]+((f[k]??b[k])-b[k])*g,...BTS[k]);return o};
// murid SMA: mata sedikit lebih besar, tulang alis dan rahang lebih halus daripada orang dewasa
const REMAJA=id=>id<7||id===10||id===16||id>=40&&id<45||id>=FIG0&&id<FIG0+30;
const muda=(f,id)=>{if(!REMAJA(id))return f;const c=f.sex==='f';return{...f,eo:f.eo+(c?.05:.09),ew:f.ew+(c?.035:.035),br:f.br*(c?.5:.55),hol:f.hol*.6,cl:f.cl-(c?.006:.022),ja:f.ja*.75,cf:f.cf+(c?.10:.22),cw:f.cw-(c?.01:.04),nb:f.nb-(c?.02:.06)}};
// Procedural Face Variation: nomor wajah -> kombinasi rahang, dagu, pipi, mata, hidung, bibir, alis, telinga, kulit. Dua arketipe dicampur lalu tiap ciri digeser sendiri-sendiri
function acak(id){let f=cache.get(id);if(f)return f;const n=id-FIG0,fem=n%2===1,r=rng(id*7919+13);for(let i=0;i<5;i++)r();const b=fem?{...P0,...TP}:{...L0,...T0},i1=(n>>1)%6,A=ARK[i1],A2=ARK[(i1+1+Math.floor(r()*5))%6],w1=.75+r()*.6,w2=r()*.55,o={sex:fem?'f':'m',...b};
  const j=(k,d)=>{const x=r()+r()-1;o[k]=b[k]+(A[k]||0)*w1+(A2[k]||0)*w2+x*d*1.30};j('fw',.040);j('tw',.020);j('kw',.020);j('jw',.054);j('cw',.090);j('cl',.042);j('ml',.026);j('br',.50);j('cb',.45);j('cf',.50);j('hol',.40);j('ja',.50);j('cp',.36);j('ew',.062);j('eo',.150);j('et',.0014);j('ed',.0011);j('nb',.26);j('nt',.12);j('nw',.15);j('nl',.0013);j('lu',.28);j('ll',.26);j('lw',.085);j('es',.10);j('ea',.50);j('nk',.06);
  o.fw=clampF(o.fw,.915,1.075);o.jw=clampF(o.jw,.83,1.12);o.cw=clampF(o.cw,.70,1.18);o.cl=clampF(o.cl,.72,.95);o.eo=clampF(o.eo,.72,1.26);o.ew=clampF(o.ew,.92,1.13);o.nw=clampF(o.nw,.80,1.36);o.nb=clampF(o.nb,.45,1.35);o.lw=clampF(o.lw,.86,1.12);o.lu=clampF(o.lu,.65,1.5);o.ll=clampF(o.ll,.7,1.5);
  o.lid=r();o.br=Math.max(0,o.br);o.hol=Math.max(0,o.hol);o.cf=Math.max(0,o.cf);o.ja=Math.max(0,o.ja);o.fat=Math.max(0,o.cf-1.1)*.6;
  o.bt=b.bt*mix(r,.72,1.34);o.bd=mix(r,.74,1.18);o.ba=mix(r,.55,1.5);o.bs=mix(r,-.0026,.0016);o.bl=mix(r,.90,1.07);o.ch=mix(r,.2,.95);o.warm=mix(r,-.5,.6);o.freck=r()<.16?r():0;if(r()<.42)o.mole=[mix(r,-.045,.045),mix(r,1.50,1.585)];if(!fem&&r()<.3)o.stub=mix(r,.1,.35);if(!fem&&r()<.12)o.must=.35;if(fem){o.liner=mix(r,.2,.7);o.lip=[mix(r,.98,1.06),mix(r,.50,.68),mix(r,.50,.64)]}else o.lip=[mix(r,.80,.92),mix(r,.54,.66),mix(r,.52,.62)];
  cache.set(id,o);return o}
const clampF=(x,a,b)=>x<a?a:x>b?b:x;
export const NFACE=114; // jumlah tekstur wajah
// warna kulit tetap per nomor wajah
const SK=[0xD8A67C,0xCE9868,0xC58E60,0xBB8253,0xAF774A,0xA26B40,0xD0A078,0xB67E55];
export const skinOf=id=>{const r=rng(id*31+7);r();return SK[Math.floor(r()*SK.length)]};
