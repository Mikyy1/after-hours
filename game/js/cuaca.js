// cuaca.js — cuaca harian yang berubah menurut jam: cerah, berawan, gerimis, hujan, hujan deras. Mengatur awan, hujan, kebasahan jalan, genangan, angin, dan kilat.
// Polanya dihitung dari nomor hari, jadi simpanan yang dimuat ulang tetap mendapat cuaca yang sama. Free Mode bisa mengunci cuaca lewat menu.
import {rng,clamp,lerp,damp} from './core.js';import {Au} from './audio.js';
// [menit, awan, hujan]
const POLA={
  cerah:r=>[[0,.12,0],[360,.10+r()*.12,0],[720,.16+r()*.14,0],[1080,.12,0],[1440,.12,0]],
  berawan:r=>[[0,.25,0],[400,.45,0],[640+r()*120,.62+r()*.14,0],[960,.50,0],[1140,.35,0],[1440,.2,0]],
  sore:r=>{const a=800+r()*110,k=.55+r()*.45;return[[0,.12,0],[600,.22,0],[a-90,.62,0],[a,.92,.12],[a+25,1,k],[a+80,1,k*.8],[a+120,.82,.12],[a+150,.58,0],[a+260,.3,0],[1440,.15,0]]},
  pagi:()=>[[0,.6,0],[290,.86,.10],[350,.90,.30],[415,.82,.12],[450,.66,0],[600,.34,0],[1440,.15,0]],
  malam:r=>{const k=.6+r()*.4;return[[0,.15,0],[900,.35,0],[1090,.78,0],[1130,.96,.3],[1165,1,k],[1260,1,k*.6],[1330,.85,.1],[1380,.7,0],[1440,.55,0]]}};
const KUNCI={cerah:[.12,0],berawan:[.62,0],gerimis:[.86,.22],hujan:[.98,.62],deras:[1,1]};
export const CUACA=[['auto','Berubah sendiri'],['cerah','Cerah'],['berawan','Berawan'],['gerimis','Gerimis'],['hujan','Hujan'],['deras','Hujan deras']];
export class Cuaca{
  constructor(G){this.G=G;this.w={awan:.12,hujan:0,basah:0,genang:0,angin:0,kilat:0};this.k='';this.kt=12;this.fl=[]}
  jenis(day){const S=this.G.S;if(day===0&&S.mode!=='bebas')return'cerah';const q=rng(day*7919+(S.mode==='bebas'?53:17));q();const v=q();return v<.40?'cerah':v<.60?'berawan':v<.82?'sore':v<.90?'pagi':'malam'}
  garis(day){if(this.gd===day&&this.gm===this.G.S.mode)return this.gl;this.gd=day;this.gm=this.G.S.mode;const r=rng(day*131+7);r();return this.gl=POLA[this.jenis(day)](r)}
  at(day,m){const c=this.G.S.cuaca;if(c&&c!=='auto'&&KUNCI[c])return KUNCI[c];if(m<0){day--;m+=1440;if(day<0)return[.12,0]}const L=this.garis(day);let i=0;while(i<L.length-2&&L[i+1][0]<=m)i++;const a=L[i],b=L[i+1],t=clamp((m-a[0])/Math.max(1,b[0]-a[0]));return[lerp(a[1],b[1],t),lerp(a[2],b[2],t)]}
  // sasaran pada jam sekarang; kebasahan dihitung dari riwayat lima jam terakhir
  hitung(){const S=this.G.S,m=S.min,[aw,hj]=this.at(S.day,m);let b=0,g=0;for(let t=m-300;t<=m;t+=6){const[a,h]=this.at(S.day,t),day=t>400&&t<1020?1:.45;b=clamp(b+(h>.03?.16+h*.5:-.030*day*(1.25-a)));g=clamp(g+(h>.03?h*.085:-.0135*day*(1.3-a)))}
    if(S.cuaca&&S.cuaca!=='auto'){b=hj>.03?1:0;g=hj>.03?clamp(.45+hj*.55):0}this.t={awan:aw,hujan:hj,basah:b,genang:g,angin:.15+aw*.25+hj*1.3}}
  langsung(){this.hitung();Object.assign(this.w,this.t);this.k=''}
  update(dt){const S=this.G.S,k=S.day+':'+Math.floor(S.min/2)+(S.cuaca||'')+(S.mode||'');if(k!==this.k){this.k=k;this.hitung()}const w=this.w,t=this.t;for(const n in t)w[n]=damp(w[n],t[n],n==='hujan'?.7:.45,dt);if(w.hujan<.012&&t.hujan===0)w.hujan=0;
    // petir: dua kedipan, suara menyusul menurut jarak
    w.kilat=0;if(w.hujan>.55){this.kt-=dt;if(this.kt<0){this.kt=9+Math.random()*19;const d=.25+Math.random()*1.0,s=this.G.time;this.fl.push([s,d],[s+.13+Math.random()*.1,d*.7]);setTimeout(()=>Au.p('guntur',1.25-d*.0-Math.random()*.6),500+Math.random()*2300)}}for(const f of this.fl){const u=this.G.time-f[0];if(u>=0&&u<.16)w.kilat=Math.max(w.kilat,f[1]*(1-u/.16))}if(this.fl.length)this.fl=this.fl.filter(f=>this.G.time-f[0]<.3);return w}
  get nama(){const w=this.w;return w.hujan>.75?'Hujan deras':w.hujan>.32?'Hujan':w.hujan>.03?'Gerimis':w.awan>.7?'Mendung':w.awan>.36?'Berawan':'Cerah'}
  get ikon(){const w=this.w,m=this.G.S.min,n=m<345||m>1085;return w.hujan>.55?'badai':w.hujan>.03?'hujan':w.awan>.36?'awan':n?'bulan':w.awan>.16?'cerah':'matahari'}
}
