// suasana.js — suara lingkungan menurut tempat, jam, dan cuaca: lalu lintas, mesin kendaraan terdekat, gumam murid/warga, burung, ayam, jangkrik, kodok, pedagang, hujan di atap, angin
import {clamp} from './core.js';import {Au} from './audio.js';
const GEROBAK=[['jual_cilok','tok'],['jual_esd','ting'],['jual_bakso','mangkuk']];
export class Suasana{
  constructor(G){this.G=G;this.n={};this.t=0}
  // peluang per detik -> cocok untuk panggilan tiap dt
  kira(k,dt,rate){this.n[k]=(this.n[k]??Math.random()/rate)-dt;if(this.n[k]<0){this.n[k]=(.45+Math.random()*1.2)/rate;return true}return false}
  tick(dt){const G=this.G,P=G.P,S=G.S,m=S.min,w=G.cuaca?.w||{hujan:0,awan:0,angin:0},e=G.cam.eye,r=G.room,luar=!r||r.out,kor=!!r?.cor,dal=!luar&&!kor,k=G.pk,malam=m<320||m>1090,sekolah=G.nearSchool(55)&&P.z<70;
    // jumlah orang di sekitar menentukan keramaian
    let or=0,ob=0;for(const n of G.npcs){if(n.hide||n.ghost)continue;const d=Math.hypot(n.a.x-e[0],n.a.z-e[2]);if(d<22&&Math.abs(n.a.y-P.y)<2.6)or+=1/(1+d*.22)}const bebas=['ist','pra','pulang'].includes(k);
    const ramai=clamp(or*.020*(sekolah?(bebas?1:.22):.65),0,.16),dj=Math.abs(e[2]-77.5),jl=clamp(1-dj/46)**1.6*(malam?.45:1);
    const atap=dal||kor||G.teduh?1:0;Au.bed({ramai:0,gumam:ramai,angin:(luar?.012+w.angin*.022:.003)+(w.hujan>.5?.01:0),jangkrik:malam&&w.hujan<.05?(luar?.012:.004):0,jalan:.012+jl*.042*(dal?.45:1),hujan:w.hujan*(atap?(dal?.035:.085):.13),seng:w.hujan*(atap?(dal?.06:.09):.012),kipas:dal&&(G.lv[r.g]||0)>.2?.006:0,...this.toko(dt)});
    if(w.hujan<.05){if(!malam&&this.kira('burung',dt,luar?.55:.14))Au.p('burung',luar?1:.35);if(m>290&&m<430&&this.kira('ayam',dt,P.z>84||P.z<3?.09:.03))Au.p('ayam',P.z>84?1:.4)}
    if(w.basah>.35&&malam&&w.hujan<.4&&this.kira('kodok',dt,.8))Au.p('kodok',luar?1:.3);
    if(!malam||m<1290)for(const[id,s]of GEROBAK){const q=G.K.spots[id];if(!q)continue;const d=Math.hypot(q.x-e[0],q.z-e[2]);if(d<24&&this.kira(id,dt,.16))Au.p(s,clamp(1-d/24)*(dal?.4:1))}
    if(!sekolah&&P.z>84&&m>960&&m<1300&&this.kira('anjing',dt,.03))Au.p('gonggong',.5);
    // tetes air dari talang setelah hujan
    if(w.hujan<.1&&w.basah>.5&&this.kira('tetes',dt,1.4))Au.p('tetes',atap?1:.5);
    this.mesin(dt,dal)}
  // suara khas di dalam toko: dengung kulkas, wajan dapur, mesin cuci. Di luar toko semuanya nol
  toko(dt){const U=this.G.usaha,t=U?.dalam,o={kulkas:0,wajan:0,cuci:0};if(!t||!t.buka)return o;const k=t.tpl;if(k==='mini'||k==='apotek'||k==='kelontong')o.kulkas=k==='mini'?.030:.016;if(k==='warteg'||k==='resto'||k==='sum'||k==='martabak')o.wajan=t.staf.some(n=>n.a.anim==='aduk')?.010:.003;if(k==='laundry')o.cuci=.11;if(k==='bengkel')o.cuci=.035;if(k==='kopi'&&this.kira('espreso',dt,.09))Au.p('uap',.8);if(k==='laundry'&&this.kira('uap',dt,.12))Au.p('uap',.5);return o}
  // tiga kendaraan terdekat punya suara mesin sendiri; nada mengikuti laju, letak kiri-kanan mengikuti arah kamera
  mesin(dt,dal){const G=this.G,e=G.cam.eye,f=G.cam.fwd,L=[];if(G.traffic)for(const d of G.traffic.v){if(d.hide)continue;const x=d.x-e[0],z=d.z-e[2],q=Math.hypot(x,z);if(q<34)L.push([q,d,x,z])}L.sort((a,b)=>a[0]-b[0]);for(let i=0;i<3;i++){const h=L[i];if(!h){Au.mesin(i,null);continue}const[q,d,x,z]=h,mo=d.kind==='motor',s=d.v/(d.sp||7);Au.mesin(i,{f:(mo?64:d.kind==='bajaj'?48:36)*(1+s*(mo?1.25:.8)),v:(mo?.040:.034)*Math.pow(clamp(1-q/34),1.7)*(.45+.55*s)*(dal?.4:1),pan:clamp((x*-f[2]+z*f[0])/Math.max(3,q),-1,1)*.8,m:mo?1:0})}}
}
