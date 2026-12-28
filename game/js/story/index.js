// Daftar episode yang bisa dimainkan, urut. Update berikutnya: import ep2 dari './ep2.js' lalu tambahkan ke EPISODES dan isi judulnya di DAFTAR.
import ep1 from './ep1.js';
export {SIDE,CHAT} from './side.js';
export const EPISODES=[ep1];
// Isi layar pilih episode. judul:null berarti judul resmi belum ditetapkan; layar menampilkan catatan redaksi, bukan judul karangan.
export const DAFTAR=[
  {judul:ep1.n,ringkas:'Uang study tour XI-B hilang bersama amplopnya, dan orang terakhir di depan Ruang BK itu kamu. Seminggu kemudian kamu kembali ke sekolah.',gambar:'ep1',durasi:'Sekitar 1 jam'},
  {judul:null,gambar:'ep2'},
  {judul:null,gambar:'ep3'}];
const dua=n=>String(n).padStart(2,'0');
export const nomor=i=>'Episode '+dua(i+1);
// keadaan satu episode menurut simpanan Story Mode: kunci | belum | baru | jalan | selesai
export function keadaan(i,S){const E=EPISODES[i],buka=i===0||!!S&&(S.ep>=i||S.eps?.[i-1]?.tamat),n=E?E.beats.length:0;
  if(!E)return{k:buka?'belum':'kunci',p:0,n};if(S&&(S.ep>i||S.eps?.[i]?.tamat))return{k:'selesai',p:1,b:n,n,dtk:S.eps?.[i]?.dtk||0};if(!buka)return{k:'kunci',p:0,n};
  if(S&&S.ep===i&&(S.beat>0||S.day>0||S.min!==330))return{k:'jalan',b:S.beat,p:S.beat/n,n,dtk:S.eps?.[i]?.dtk||0};return{k:'baru',p:0,b:0,n}}
