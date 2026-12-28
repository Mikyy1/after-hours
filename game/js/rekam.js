// rekam.js — perekam performa. Pemain main seperti biasa selama satu menit, lalu angkanya bisa disalin: FPS, jarak antarframe, tunda sentuh, memori, dan keadaan perangkat.
// Semua diukur di perangkat pemain sendiri (laju.js memanggil frame() tiap gambar selesai); selagi menu terbuka rekaman berhenti sebentar.
import {Game} from './game.js';import {esc,ic} from './ui.js';import {Au} from './audio.js';import {diApp,tanya} from './app.js';
const di=(a,q)=>a.length?a[Math.min(a.length-1,Math.floor(a.length*q))]:0,ko=(v,n=1)=>v.toFixed(n).replace('.',','),urut=a=>a.slice().sort((x,y)=>x-y),rata=a=>a.length?a.reduce((x,y)=>x+y,0)/a.length:0;
// baris keterangan perangkat, dipakai rekaman 60 detik dan ukur per bagian (ukur.js)
const kepalaTeks=R=>{const G=R.G,gl=G.gfx.gl,L=G.laju,di1=gl.getExtension('WEBGL_debug_renderer_info'),kartu=String(gl.getParameter(di1?di1.UNMASKED_RENDERER_WEBGL:gl.RENDERER)||'').replace(/^ANGLE \((.*)\)$/,'$1').slice(0,70),U=navigator.userAgent,os=(U.match(/Android [\d.]+/)||U.match(/iPhone OS [\d_]+|Windows NT [\d.]+|Mac OS X [\d_]+|Linux/)||[''])[0],br=(U.match(/(?:Chrome|Version|Firefox)\/\d+/)||[''])[0].replace('/',' ');return[
      `Perangkat: ${[R.ua?.model,R.ua?.model&&R.ua.platformVersion?'Android '+R.ua.platformVersion.split('.')[0]:os,br,kartu].filter(Boolean).join(', ')}`,
      `CPU ${navigator.hardwareConcurrency||'?'} inti, RAM ${navigator.deviceMemory?navigator.deviceMemory+' GB atau lebih':'tidak terbaca'}, layar ${screen.width}x${screen.height} x${ko(devicePixelRatio||1,2)}, ${Math.round(1e3/L.vp)} Hz${R.bat?`, baterai ${Math.round(R.bat.level*100)}%${R.bat.charging?' sedang dicas':''}`:''}`,
      ...(R.hp1?[`Aplikasi: ${R.hp1.model}, ${R.hp1.chip}, Android ${R.hp1.android}, WebView ${R.hp1.webview}, game ${R.hp1.game}, layar diset ${ko(R.hp1.hz,0)} Hz`,`Suhu baterai: ${ko(R.hp0?.suhu??R.hp1.suhu)} °C di awal, ${ko(R.hp1.suhu)} °C di akhir, status panas ${R.hp1.panas}`,`RAM HP yang tersisa: ${R.hp0?.sisa??R.hp1.sisa} MB di awal, ${R.hp1.sisa} MB di akhir, dari ${R.hp1.ram} MB`]:[]),
    ]};
export async function kepala(G){const R={G};try{R.ua=await navigator.userAgentData?.getHighEntropyValues?.(['model','platformVersion'])}catch{}try{R.bat=await navigator.getBattery?.()}catch{}if(diApp)R.hp1=await tanya('perangkat');return kepalaTeks(R)}
class Rekam{
  constructor(G,dtk){Object.assign(this,{G,maks:dtk*1e3,t:0,ms:[],cpu:[],gpu:[],tk:[],isi:[0,0,0,0],tunda:[],tempat:new Map(),masuk:0,naik:0,mem:performance.memory?.usedJSHeapSize||0});
    this.sentuh=e=>{if(!this.masuk)this.masuk=e.timeStamp>0?e.timeStamp:performance.now()};for(const n of['pointerdown','pointermove'])addEventListener(n,this.sentuh,{capture:true,passive:true});
    const el=this.el=document.createElement('div');el.className='rkm';document.querySelector('#stage').append(el);navigator.getBattery?.().then(b=>this.bat=b,()=>{});navigator.userAgentData?.getHighEntropyValues?.(['model','platformVersion']).then(v=>this.ua=v,()=>{});/* aplikasi Android tahu suhu, memori, dan model HP yang tidak terbaca dari halaman web */if(diApp)tanya('perangkat').then(v=>this.hp0=v);this.tulis()}
  tulis(){const s=Math.max(0,Math.ceil((this.maks-this.t)/1e3));if(s!==this.s)this.el.textContent=`Merekam, ${this.s=s} detik lagi`}
  frame(ms,cpu,gpu,lv,T=16.7){const G=this.G;if(!(ms>0)||ms>1500)return;this.t+=ms;this.ms.push(ms);this.cpu.push(cpu);if(gpu)this.gpu.push(gpu);{const q=this.tk[lv]??={ms:0,n:0,telat:0,g:0,gn:0};q.ms+=ms;q.n++;if(ms>T+G.laju.vp*.6)q.telat++;if(gpu){q.g+=gpu;q.gn++}this.jatah=T}{const s=G.gfx.stats,q=this.isi;q[0]++;q[1]+=s.tri;q[2]+=s.draw;q[3]+=G.gfx.lm?.length||0}if(this.masuk){const d=performance.now()-this.masuk;if(d>=0&&d<1500)this.tunda.push(d);this.masuk=0}if(G.ride||G.angkut?.di)this.naik+=ms;const r=G.usaha?.dalam?.nama||G.room?.name||'Luar ruangan';this.tempat.set(r,(this.tempat.get(r)||0)+ms);this.tulis();if(this.t>=this.maks)this.usai()}
  lepas(){for(const n of['pointerdown','pointermove'])removeEventListener(n,this.sentuh,{capture:true});this.el.remove();if(this.G.laju.rk===this)this.G.laju.rk=null}
  async usai(){this.lepas();if(diApp)this.hp1=await tanya('perangkat');this.G.hasilRekam=this.teks();this.G.tunjukRekam()}
  teks(){const G=this.G,x=G.gfx,gl=x.gl,L=G.laju,m=urut(this.ms),c=urut(this.cpu),g=urut(this.gpu),t=urut(this.tunda),S=G.S.set,mb=v=>Math.round(v/1048576),lebih=v=>this.ms.filter(q=>q>v).length,mem=performance.memory?.usedJSHeapSize||0,
      nq=Math.max(1,this.isi[0]),T=[...this.tempat].sort((a,b)=>b[1]-a[1]).slice(0,5).map(([n,v])=>`${n} ${Math.round(v/1e3)} dtk`).join(', ');
    const lv=this.tk.map((q,l)=>({l,...q})).filter(q=>q.n).sort((a,b)=>b.ms-a.ms);
    return[`AFTER HOURS, rekaman performa ${Math.round(this.t/1e3)} detik`,
      ...kepalaTeks(this),
      `Waktu muat ${ko((G.bootMs||0)/1e3)} dtk`,
      `Grafis: ${S.mutu}, gambar ${x.W}x${x.H}, skala ${ko(x.dyn,2)}, batas ${S.cap||'auto'}, ${S.adap===0?'kualitas adaptif mati':`tingkat adaptif ${L.lv} dari 7`}, laju tiap ${L.n} penyegaran`,
      ...(S.adap===0?[]:[`Per tingkat: ${lv.slice(0,5).map(q=>`${q.l} selama ${ko(q.ms/1e3,0)} dtk (${ko(q.n*1e3/q.ms)} FPS, ${q.telat} telat${q.gn?`, antrean ${ko(q.g/q.gn)} ms`:''})`).join('; ')}`]),
      `Isi gambar rata-rata: ${Math.round(this.isi[1]/nq/1e3)} ribu segitiga, ${Math.round(this.isi[2]/nq)} perintah gambar, ${Math.round(this.isi[3]/nq)} orang`,
      `FPS: rata-rata ${ko(1e3/rata(m))}, 1% terendah ${ko(1e3/di(m,.99))}, 0,1% terendah ${ko(1e3/di(m,.999))}`,
      `Jarak frame: tengah ${ko(di(m,.5))} ms, p95 ${ko(di(m,.95))}, p99 ${ko(di(m,.99))}, terlama ${ko(di(m,1))}`,
      `Tersendat: ${lebih(33.4)} frame di atas 33 ms, ${lebih(50)} di atas 50 ms, ${lebih(100)} di atas 100 ms, dari ${m.length} frame`,
      `CPU per frame: rata-rata ${ko(rata(c))} ms, p95 ${ko(di(c,.95))}${g.length?`. ${L.gpu?'GPU':'Antrean GPU'}: rata-rata ${ko(rata(g))} ms, p95 ${ko(di(g,.95))}, jatah ${ko(this.jatah||0)}`:'. GPU: tidak terbaca'}`,
      `Sentuhan sampai gambar dikirim: ${t.length?`rata-rata ${ko(rata(t))} ms, p95 ${ko(di(t,.95))}, dari ${t.length} sentuhan`:'tidak ada sentuhan selama merekam'}`,
      `Memori JS: ${mem?`${mb(this.mem)} MB di awal, ${mb(mem)} MB di akhir`:'browser tidak memberi angkanya'}`,
      `Tempat: ${T||'-'}${this.naik>1e3?`. Naik kendaraan ${Math.round(this.naik/1e3)} dtk`:''}. Cuaca ${G.cuaca?.w.hujan>.2?'hujan':'kering'}, jam ${String(Math.floor(G.S.min/60)).padStart(2,'0')}.${String(Math.floor(G.S.min%60)).padStart(2,'0')}`].join('\n')}
}
export const salin=async t=>{if(diApp&&(await tanya('salin',{v:t}))?.ok)return true;try{await navigator.clipboard.writeText(t);return true}catch{}try{const a=document.createElement('textarea');a.value=t;a.style.cssText='position:fixed;opacity:0';document.body.append(a);a.select();const k=document.execCommand('copy');a.remove();return k}catch{return false}};
Object.assign(Game.prototype,{
  rekam(dtk=60){if(this.laju.rk)this.laju.rk.lepas();this.laju.rk=new Rekam(this,dtk);this.ui.toast('Perekaman mulai. Main seperti biasa, nanti hasilnya muncul sendiri.')},
  // kalau sedang ada dialog atau lembar lain, hasilnya menunggu giliran
  async tunjukRekam(judul='Hasil rekaman'){const t=this.hasilRekam;if(!t)return;while(this.busy||this.fight||this.mini)await this.wait(.5);const c=this.ui.modal(judul,`<pre class="hrk">${esc(t)}</pre><div class="btns"><button class="btn y" data-salin>${ic('list')}Salin hasil</button><button class="btn" data-lagi>${judul==='Hasil rekaman'?'Rekam':'Ukur'} lagi</button></div>`,{kelas:'lebar hasil'});Au.p('ok');c.querySelector('[data-lagi]').onclick=()=>{this.ui.close();judul==='Hasil rekaman'?this.rekam():setTimeout(()=>this.ukurBagian(),400)};c.querySelector('[data-salin]').onclick=async e=>{const b=e.currentTarget,ok=await salin(t);this.ui.toast(ok?'Tersalin. Tinggal ditempel di chat.':'Tidak bisa menyalin otomatis. Tekan lama tulisannya, lalu salin.',ok?'good':'bad');if(ok)b.classList.add('on')}}
});
