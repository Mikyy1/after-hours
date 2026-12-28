// tokoh.js — pilihan karakter pemain. Wajah tiap karakter tetap (nomor wajah di faces.js) dan pilihan ikut tersimpan
import {meshOf,PALETTE} from './chars.js';import {skinOf} from './faces.js';
export const CHARS=[
 {id:'arga',n:'Arga',sex:'m',f:16,hair:'jabrik',H:0x17120f,skin:0xC08E68,bag:0x7c2a26,rumah:0x3F6A93,d:'Anak pindahan yang gampang penasaran. Rambutnya nggak pernah mau diatur.'},
 {id:'reza',n:'Reza',sex:'m',f:40,hair:'cepak',H:0x15100e,skin:0xA9713F,bag:0x23262d,rumah:0x7d3b34,sc:1.03,slim:1.04,d:'Kapten futsal komplek. Tenang di lapangan, gugup kalau disuruh presentasi.'},
 {id:'bintang',n:'Bintang',sex:'m',f:41,hair:'belah',H:0x2b1d14,skin:0xD8AC82,bag:0x2B3A67,rumah:0x4c6b5a,sc:.98,slim:.9,glasses:1,d:'Hafal semua rute angkot dan harga gorengan. Kacamatanya warisan kakak.'},
 {id:'kirana',n:'Kirana',sex:'f',f:42,hair:'panjang',H:0x1a1210,skin:0xCE9868,bag:0x2a6f6b,rumah:0xB5566B,sc:.965,d:'Ketua kelas waktu SMP. Suka nyatat hal kecil yang orang lain lewatkan.'},
 {id:'aisyah',n:'Aisyah',sex:'f',f:43,hijab:1,H:0x1a1210,skin:0xD0A078,bag:0x5b3a6b,rumah:0x6a7fa8,sc:.955,d:'Pelan kalau bicara, cepat kalau berhitung. Bekalnya selalu cukup buat berdua.'},
 {id:'maya',n:'Maya',sex:'f',f:44,hair:'kuncir',H:0x241812,skin:0xB67E55,bag:0xB5651D,rumah:0x3e7a5a,sc:.975,hem:.42,d:'Pelari estafet yang nggak suka kalah, termasuk rebutan bakwan terakhir.'}];
export const charOf=id=>CHARS.find(c=>c.id===id)||CHARS[0];
export function outfits(g,c){const fem=c.sex==='f',hj=c.hijab,U=fem?(hj?{sex:'f',top:'long',bottom:'skirt',hijab:1}:{sex:'f',top:'short',bottom:'skirt',tie:1,tuck:1,hem:c.hem||.17}):{sex:'m',top:'short',bottom:'pants',tie:1,tuck:1};const b={f:c.f,hair:c.hair,seed:3,slim:c.slim,glasses:c.glasses},pal={skin:c.skin??skinOf(c.f),hair:c.H,bag:c.bag,belt:0x1E232B};
  const oS={...U,...b,bag:1},oR={...U,...b,badge:0,tie:0,tuck:0,bottom:hj?'skirt':'pants',...(c.topi?{hat:'topi'}:{})},ms=meshOf(g,oS),hm=meshOf(g,oR);
  return{src:{rumah:oR,seragam:oS},palO:pal,rumah:[hm,PALETTE({...pal,shirt:c.rumah,pants:hj?0x33363d:0x33363d,shoe:0x3a3f47,...(hj?{scarf:0xD9C9B8}:{})})],seragam:[ms,PALETTE(pal)],pramuka:[ms,PALETTE({...pal,shirt:0xA5865F,pants:0x5b3d2b,tie:0xB8322B,...(hj?{scarf:0x5b3d2b}:{})})]}}
