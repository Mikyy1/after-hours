// toko.data.js — daftar usaha yang bisa dimasuki: nama, templat ruangan, jam buka, menu, dan pegawainya. Tambah toko cukup di sini dan di deretan ruko.
// jasa = layanan di kasir selain barang (daftarnya di hp.js). konter = tidak punya ruang dalam, dilayani dari depan
// kelas = kelompok jam buka (lampunya menyala bersama). jam dalam menit sejak tengah malam.
export const KELAS={pagi:[330,1260],siang:[480,1260],malam:[960,1430],h24:[0,1440]};
const t=(tpl,nama,sign,kelas,o={})=>({tpl,nama,sign,kelas,...o});
export const TOKO={
  // Jalan Raya, seberang dan samping sekolah
  jaya:t('bengkel','Bengkel Motor Jaya','p_bengkel','siang',{pegawai:[['Bang Ucup','m1','kerja'],['Koh Hendi','m4','kasir']]}),
  sehat:t('apotek','Apotek Sehat Bersama','p_apotek','siang',{pegawai:[['Mbak Fitri','f2','kasir'],['Mas Reza','m3','layani']]}),
  tuti:t('warteg','Warteg Bu Tuti','p_warteg','pagi',{pegawai:[['Bu Tuti','f1','kasir'],['Mas Sarno','m2','masak']]}),
  barokah:t('kelontong','Toko Sembako Barokah','p_sembako','pagi',{pegawai:[['Pak Haji Mansur','m5','kasir']]}),
  priacukur:t('cukur','Pangkas Rambut Pria','p_cukur','siang',{pegawai:[['Mang Oding','m2','potong0'],['Kang Dadang','m1','potong1']]}),
  wangi:t('laundry','Laundry Kiloan Wangi','p_laundry','siang',{pegawai:[['Mbak Yuni','f3','kasir'],['Teh Euis','f1','setrika']]}),
  hpservis:t('elek','Servis HP & Aksesoris','p_hp','siang',{jasa:['lcd','baterai','casing','cas'],pegawai:[['Ko Steven','m3','kasir']]}),
  soleh:t('kelontong','Warung 24 Jam Cak Soleh','p_madura','h24',{gaya:'madura',jasa:['pulsa5','pulsa10','bensin'],pegawai:[['Cak Soleh','m2','kasir']]}),
  minang:t('resto','Rumah Makan Padang','p_padang','siang',{gaya:'padang',pegawai:[['Uda Rizal','m4','kasir'],['Uda Ujang','m2','masak']]}),
  tambal:t('bengkel','Tambal Ban Pinggir Jalan','p_ban','siang',{pegawai:[['Bang Togi','m1','kerja']]}),
  ningsih:t('laundry','Laundry Bu Ningsih','r_laundry2','siang',{pegawai:[['Bu Ningsih','f1','kasir']]}),
  pulsa:t('elek','Pulsa & Token Listrik','p_pulsa','siang',{gaya:'pulsa',jasa:['pulsa5','pulsa10','pulsa25','token','cas'],pegawai:[['Mbak Wulan','f3','kasir']]}),
  ipul:t('cukur','Pangkas Rambut Bang Ipul','r_cukur2','siang',{pegawai:[['Bang Ipul','m1','potong0'],['Bang Jali','m2','potong1']]}),
  komariah:t('warteg','Warteg Ibu Komariah','r_warteg2','pagi',{pegawai:[['Bu Komariah','f1','kasir'],['Mbak Tarsih','f2','masak']]}),
  pakhaji:t('kelontong','Toko Kelontong Pak Haji','r_sembako2','pagi',{pegawai:[['Pak Haji Sanusi','m5','kasir']]}),
  eroh:t('warteg','Nasi Uduk Bu Eroh','r_uduk2','pagi',{v:1,pegawai:[['Bu Eroh','f1','kasir'],['Mpok Iyah','f2','masak']]}),
  // Jalan Panjang sisi barat, utara ke simpang
  dul:t('kelontong','Warung Madura Cak Dul','r_madura2','h24',{gaya:'madura',jasa:['pulsa5','pulsa10','bensin'],pegawai:[['Cak Dul','m1','kasir']]}),
  nur:t('warteg','Nasi Uduk Mpok Nur','q_uduk','pagi',{v:1,pegawai:[['Mpok Nur','f1','kasir'],['Bang Mamat','m2','masak']]}),
  sekawan:t('cukur','Barbershop Tiga Sekawan','r_cukur3','siang',{pegawai:[['Mas Aji','m3','potong0'],['Mas Dimas','m1','potong1'],['Mas Yoga','m3','potong2']]}),
  kilat:t('laundry','Laundry Bersih Kilat','r_laundry3','siang',{pegawai:[['Mbak Rini','f3','kasir'],['Bu Parti','f1','setrika']]}),
  sinar:t('apotek','Toko Obat Sinar Jaya','q_obat','siang',{gaya:'herbal',pegawai:[['Ko Afuk','m4','kasir']]}),
  aliong:t('resto','Bakmi Ayam Ko Aliong','q_bakmi','siang',{gaya:'bakmi',pegawai:[['Ko Aliong','m4','masak'],['Ci Mei','f2','kasir']]}),
  cendekia:t('atk','Toko Buku Cendekia','q_buku','siang',{pegawai:[['Bu Retno','f2','kasir']]}),
  rapi:t('busana','Tekstil & Penjahit Rapi','q_kain','siang',{pegawai:[['Bu Hesti','f1','kasir'],['Pak Jumadi','m5','jahit']]}),
  udin:t('resto','Soto Betawi Bang Udin','q_soto','siang',{gaya:'soto',pegawai:[['Bang Udin','m2','masak'],['Mpok Lela','f1','kasir']]}),
  rizki:t('kelontong','Grosir Sembako Rizki','r_sembako3','pagi',{pegawai:[['Mas Rizki','m3','kasir']]}),
  tepirel:t('kopi','Kedai Kopi Tepi Rel','q_kopi','siang',{pegawai:[['Mas Bram','m3','kasir'],['Mbak Tiara','f3','masak']]}),
  // Jalan Panjang sisi barat, selatan simpang
  kebonjeruk:t('apotek','Apotek Kebon Jeruk','r_apotek2','siang',{pegawai:[['Mbak Sinta','f3','kasir'],['Pak Danu','m5','layani']]}),
  rias:t('salon','Salon & Rias Pengantin','q_salon','siang',{pegawai:[['Mbak Vera','f3','potong0'],['Mbak Lilis','f2','potong1']]}),
  uda:t('resto','RM Padang Uda Rizal','r_padang2','siang',{gaya:'padang',pegawai:[['Uda Zul','m2','kasir'],['Uda Peri','m1','masak']]}),
  anugerah:t('bengkel','Bengkel & Tambal Ban Anugerah','r_ban2','siang',{pegawai:[['Bang Sitor','m1','kerja'],['Pak Gultom','m5','kasir']]}),
  maman:t('kelontong','Warung 24 Jam Cak Maman','r_madura3','h24',{gaya:'madura',jasa:['pulsa5','pulsa10','bensin'],pegawai:[['Cak Maman','m2','kasir']]}),
  bangka:t('martabak','Martabak Bangka Malam','q_martabak','malam',{konter:1,pegawai:[['Koh Acong','m4','masak']]}),
  melati:t('laundry','Cuci Kiloan Melati','r_laundry4','siang',{pegawai:[['Mbak Asih','f1','kasir']]}),
  seafood:t('resto','Seafood 99 Kebon Jeruk','q_seafood','malam',{gaya:'seafood',pegawai:[['Bang Edo','m1','masak'],['Mbak Novi','f3','kasir']]}),
  // Jalan Panjang sisi timur
  makmur:t('elek','Makmur Elektronik','q_elek','siang',{gaya:'rumah',pegawai:[['Ko Willy','m4','kasir']]}),
  tegal:t('warteg','Warteg Putra Tegal','r_warteg3','pagi',{pegawai:[['Mas Karso','m2','kasir'],['Bu Sutinah','f1','masak']]}),
  lilis:t('kelontong','Toko Bu Lilis','r_sembako4','pagi',{jasa:['pulsa5','pulsa10'],pegawai:[['Bu Lilis','f2','kasir']]}),
  pakde:t('laundry','Laundry Pak De','r_laundry5','siang',{pegawai:[['Pak De Kasno','m5','kasir']]}),
  mujarab:t('apotek','Toko Obat Mujarab','r_obat2','siang',{gaya:'herbal',pegawai:[['Bu Kartika','f1','kasir']]}),
  slamet:t('resto','Mi Ayam Wonogiri Pak Slamet','r_bakmi2','siang',{gaya:'bakmi',pegawai:[['Pak Slamet','m5','masak'],['Mbak Tutik','f2','kasir']]}),
  hadi:t('resto','Soto Lamongan Cak Hadi','r_soto2','siang',{gaya:'soto',pegawai:[['Cak Hadi','m1','masak'],['Ning Ayu','f3','kasir']]}),
  mitra:t('apotek','Apotek Mitra Warga','r_apotek3','siang',{pegawai:[['Mbak Dela','f3','kasir']]}),
  asgar:t('cukur','Pangkas Rambut Asgar','r_cukur4','siang',{pegawai:[['Kang Asep','m2','potong0'],['Kang Ujang','m1','potong1']]}),
  // bangunan sendiri
  fafa:t('mini','FAFAMART','mini','pagi',{jasa:['pulsa10','pulsa25','token'],pegawai:[['Mas Eko','eko','kasir'],['Mbak Lestari','f3','rakS']],gr:'Minimarket'}),
  sum:t('sum','Warung Mbok Sum','warung','pagi',{pegawai:[['Mbok Sum','sum','kasir']],gr:'Warung Mbok Sum'}),
  barokahfoto:t('foto','Fotokopi Barokah','foto','pagi',{pegawai:[['Bang Rahman','rahman','kasir']],gr:'Fotokopi Barokah'})
};
for(const k in TOKO)TOKO[k].id=k;
// tokoh bernama yang menjaga tokonya sendiri (Mas Eko, Mbok Sum, Bang Rahman): id tokoh -> toko. Jadwal hadirnya mengikuti jam buka tokonya
export const JAGA={};for(const k in TOKO)for(const p of TOKO[k].pegawai||[])if(!/^[mf]\d$/.test(p[1]))JAGA[p[1]]=TOKO[k];
