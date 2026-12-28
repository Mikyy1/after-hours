// uang.js — satu-satunya pintu keluar masuk uang pemain. Belanja, jasa, upah, ongkos, dan hadiah semuanya lewat transaksi(), lalu dicatat di buku kas (S.kas).
import {Game} from './game.js';import {HARI} from './data.js';import {rp,jam,esc} from './ui.js';import {Au} from './audio.js';
const BARIS=60;
Object.assign(Game.prototype,{
  // n > 0 masuk, n < 0 keluar. Uangnya kurang = tidak ada yang berubah, hasilnya false (paksa: ambil seadanya, dipakai cerita dan ongkos)
  transaksi(n,ket,o={}){const S=this.S;n=Math.round(n);if(!Number.isFinite(n))return false;if(n<0&&S.uang+n<0){if(!o.paksa)return false;n=-S.uang}if(!n)return true;S.uang+=n;if(o.jajan)S.stat.jajan-=n;const K=Array.isArray(S.kas)?S.kas:S.kas=[];K.push([S.day,Math.floor(S.min),n,ket||'Lain-lain',S.uang]);if(K.length>BARIS)K.splice(0,K.length-BARIS);return true},
  // upah, ongkos, dan hadiah: dengan suara dan pemberitahuan
  money(n,why){if(!n)return true;const r=this.transaksi(n,why,{paksa:1});Au.p('koin');this.ui.toast((n>0?'+':'-')+rp(Math.abs(n))+(why?', '+why:''),n>0?'good':'');return r},
  // bayar di kasir: ditolak dengan alasan kalau uangnya kurang
  beli(n,ket){if(!this.transaksi(-n,ket,{jajan:1})){Au.p('no');this.ui.toast('Uangmu kurang.','bad');return false}Au.p('kasir');return true},
  // jasa yang butuh waktu (potong rambut, servis motor, fotokopi) dibayar di depan. Uangnya tercatat sebagai titipan sampai jasanya selesai;
  // kalau game ditutup di tengah pengerjaan, uangnya kembali sekali saat simpanan dibuka lagi
  titip(k,n,ket){if(!this.beli(n,ket))return false;(this.S.titip??={})[k]=[n,ket];return true},
  lunas(k){const T=this.S.titip;if(!T)return;delete T[k];if(!Object.keys(T).length)delete this.S.titip},
  batalTitip(k){const q=this.S.titip?.[k];if(!q)return;this.lunas(k);this.kembalikan(q[0],q[1]+' batal')},
  kembalikan(n,why){if(!(n>0))return;this.S.stat.jajan-=n;this.money(n,why)},
  pulihTitip(){for(const k in{...this.S.titip})this.batalTitip(k)},
  // buku kas untuk halaman Karakter
  kasHtml(n=14){const K=(Array.isArray(this.S.kas)?this.S.kas:[]).slice(-n).reverse();return K.length?K.map(([d,m,j,k,s])=>`<div class="row kas"><div class="g"><b>${esc(k[0].toUpperCase()+k.slice(1))}</b><small>${HARI[d%7]} ${jam(m)}, sisa ${rp(s)}</small></div><span class="num ${j>0?'msk':''}">${j>0?'+':'-'}${rp(Math.abs(j))}</span></div>`).join(''):'<p>Belum ada uang keluar atau masuk.</p>'}
});
