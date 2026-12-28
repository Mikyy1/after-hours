// isiw.js — pekerja: membangun geometri dan cahaya isi satu toko di luar benang utama
import './barang.js';import {bangunIsi} from './isi.js';
let peta=null;
onmessage=e=>{const m=e.data;if(m.peta){peta=m.peta;return}try{const d=bangunIsi(m.t,peta);postMessage({id:m.id,d},[d.pos.buffer,d.nrm.buffer,d.col.buffer,d.uv.buffer,d.bake.buffer,d.idx.buffer])}catch(err){postMessage({id:m.id,err:String(err&&err.stack||err)})}};
