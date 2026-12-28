// data.js — isi permainan: barang, toko, jadwal, soal, isi lemari. Ubah/tambah di sini tanpa menyentuh mesin.
// kategori menentukan ikon di tas dan rak, plus fungsinya: yang punya m disantap, yang punya pakai dipakai langsung dari tas
import {BARANG} from './barang.js';
export const KATEGORI={makanan:['Makanan','mangkuk'],camilan:['Camilan','food'],minuman:['Minuman','minum'],dapur:['Bahan dapur','keranjang'],harian:['Kebutuhan harian','soap'],sehat:['Kesehatan','heart'],tulis:['Alat tulis','pena'],alat:['Elektronik','alat'],busana:['Pakaian','kaos'],kunci:['Kunci','key'],penting:['Barang penting','book'],lain:['Lainnya','paket']};
export const ITEMS={
  nasbung:{n:'Nasi bungkus rames',p:14000,lapar:52,haus:-6,m:'nasbung',c:'#b98a55',d:'Nasi, balado, sayur. Bungkusnya kertas cokelat, karetnya selalu dua.'},
  uduk:{n:'Nasi uduk semur',p:12000,lapar:44,haus:-4,m:'nasbung',c:'#e9dcc0',d:'Gurih santan, bihun, dan semur jengkol buat yang berani.'},
  soto:{n:'Soto Betawi',p:25000,lapar:54,haus:10,m:'bowl',c:'#e2b765',d:'Kuah susu, daging empuk, emping di pinggir.'},
  bakmi:{n:'Bakmi ayam spesial',p:20000,lapar:48,haus:2,m:'bowl',c:'#ecc66a',d:'Resep sejak 1987. Pangsitnya beneran nggak kurang.'},
  keraktelor:{n:'Kerak telor',p:20000,lapar:30,haus:-8,m:'nasbung',c:'#a8652f',d:'Beras ketan, telur bebek, serundeng. Dimasak terbalik di atas arang.'},
  tehkotak:{n:'Teh melati kotak',p:5000,haus:32,energi:4,m:'kotak',c:'#9c2b22',d:'Dingin dari kulkas minimarket. Sedotannya suka hilang.'},
  soda:{n:'Soda jeruk kaleng',p:8000,haus:28,energi:7,m:'kaleng',c:'#e58a1f',d:'Bunyi bukanya setengah dari nikmatnya.'},
  wafer:{n:'Kue sus cokelat',p:4000,lapar:14,energi:3,m:'snack',c:'#a9713f',d:'Kecil, tapi isinya nggak pelit.'},
  sampah:{n:'Bungkus kosong',c:'#8a8f8c',d:'Cari tempat sampah terdekat. Jangan dibuang sembarangan.'},
  segelas:{n:'Air putih',haus:44,m:'cup',c:'#a2d2ff',d:'Segelas air.'},
  masakan:{n:'Masakan Ibu',lapar:58,m:'bowl',c:'#e09f3e',d:'Nasi hangat dan sayur asem.'},
  nasgor:{n:'Nasi goreng Bu Yuli',p:12000,lapar:48,haus:-6,m:'bowl',c:'#e09f3e',d:'Porsi kuli. Telurnya dua kalau Bu Yuli lagi seneng.'},
  ayam:{n:'Nasi ayam geprek',p:15000,lapar:55,haus:-14,m:'bowl',c:'#c1440e',d:'Level pedasnya disebut "ujian nasional".'},
  bakso:{n:'Bakso urat',p:12000,lapar:42,haus:6,m:'bowl',c:'#8d6e63',d:'Kuahnya bisa nyembuhin patah hati ringan.'},
  mieayam:{n:'Mi ayam',p:11000,lapar:44,haus:2,m:'bowl',c:'#e9c46a',d:'Pangsitnya selalu kurang satu.'},
  esteh:{n:'Es teh manis',p:3000,haus:38,energi:3,m:'cup',bawa:'plastik',c:'#b5651d',d:'Penyelamat jam olahraga.'},
  esjeruk:{n:'Es jeruk',p:4000,haus:40,energi:4,m:'cup',bawa:'plastik',c:'#f77f00',d:'Asemnya bikin melek.'},
  tehanget:{n:'Teh hangat',p:2500,haus:26,energi:6,m:'cup',bawa:'plastik',c:'#a47148',d:'Obat segala penyakit versi ibu-ibu.'},
  air:{n:'Air mineral',p:3500,haus:45,m:'bottle',c:'#a2d2ff',d:'Bening, kayak niat awal semester.'},
  kopi:{n:'Kopi susu botol',p:7000,haus:18,energi:24,m:'bottle',c:'#6f4e37',d:'Buat yang begadang ngerjain PR (atau nggak).'},
  gorengan:{n:'Gorengan',p:2000,lapar:12,haus:-4,m:'snack',c:'#d4a373',d:'Bakwan, tempe, tahu isi. Plus cabe rawit.'},
  cilok:{n:'Cilok bumbu kacang',p:5000,lapar:18,haus:-3,m:'snack',c:'#d9ae94',d:'Kenyal seperti alasan Bimo telat.'},
  dawet:{n:'Es dawet',p:6000,haus:34,lapar:8,m:'cup',bawa:'plastik',c:'#a7c957',d:'Manis, dingin, lembut.'},
  roti:{n:'Roti cokelat',p:6000,lapar:20,m:'snack',c:'#9c6644',d:'Sarapan darurat anak telat.'},
  keripik:{n:'Keripik singkong',p:5000,lapar:10,haus:-8,m:'snack',c:'#f4a261',d:'Setengah isinya angin.'},
  mi:{n:'Mi instan cup',p:7000,lapar:34,haus:-8,m:'bowl',c:'#ffb703',d:'Tiga menit menuju bahagia.'},
  permen:{n:'Permen asem',p:1000,energi:3,m:'snack',c:'#90be6d',d:'Biar nggak ngantuk pas pelajaran.'},
  pulpen:{n:'Pulpen',p:3000,c:'#1d3557',key:1,d:'Pasti hilang dalam dua hari.'},
  buku:{n:'Buku tulis',p:5000,c:'#d62839',key:1,d:'58 lembar, dipakai 9.'},
  obat:{n:'Minyak kayu putih',p:8000,energi:15,c:'#2a9d8f',m:'bottle',d:'Aroma UKS dalam kemasan.'},
  surat_izin:{n:'Surat izin keluar',c:'#f1faee',key:1,d:'Ditandatangani Pak Hendra. Berlaku hari ini saja.'},
  kunci_gudang:{n:'Kunci gudang',c:'#e9c46a',key:1,d:'Karatan, digantungi gantungan ayam.'},
  kunci_bk:{n:'Kunci lemari BK',c:'#e9c46a',key:1,d:'Pinjaman Bu Ratna.'},
  kunci_lab:{n:'Kunci lemari kimia',c:'#e9c46a',key:1,d:'Label: JANGAN HILANG LAGI.'},
  buku_paket:{n:'Tumpukan buku paket',c:'#457b9d',key:1,d:'Berat ilmunya kerasa di punggung.'},
  catatan:{n:'Buku catatan Sasa',c:'#f4acb7',key:1,d:'Penuh stiker. Halaman belakang jangan dibaca.'},
  poster:{n:'Gulungan poster OSIS',c:'#ffd166',key:1,d:'Harus ditempel di empat titik.'},
  nampan:{n:'Nampan pesanan',c:'#b08968',key:1,d:'Jangan tumpah.'},
  dagangan:{n:'Gorengan dagangan',c:'#d4a373',key:1,d:'Titipan Ibu buat dijual.'}
};
// barang toko dan masakan warung: lihat barang.js
Object.assign(ITEMS,BARANG);
// kategori barang lama ditebak dari sifatnya; barang baru menulis k sendiri
for(const[i,t]of Object.entries(ITEMS))t.k??=i==='sampah'?'lain':i.startsWith('kunci')?'kunci':['pulpen','buku'].includes(i)?'tulis':i==='obat'?'sehat':t.key?'penting':['cup','bottle','kotak','kaleng'].includes(t.m)?'minuman':t.m==='snack'?'camilan':'makanan';
export const ikonB=i=>KATEGORI[ITEMS[i]?.k||'lain'][1],katB=i=>KATEGORI[ITEMS[i]?.k||'lain'][0];
// khasiat barang dalam kata-kata
export const khasiat=t=>[t.lapar>0?`kenyang +${t.lapar}`:'',t.haus>0?`segar +${t.haus}`:'',(t.energi||t.pakai?.energi)>0?`energi +${t.energi||t.pakai.energi}`:'',t.pakai?.bersih>0?`bersih +${t.pakai.bersih}`:'',t.haus<-7?'bikin haus':''].filter(Boolean).join(', ');
export const SHOPS={
  bakso:{n:'Bakso & mi ayam Pak Min',by:'min',it:['bakso','mieayam']},nasgor:{n:'Warung nasi Bu Yuli',by:'yuli',it:['nasgor','ayam','nasbung']},esteh:{n:'Es teh Mbak Tini',by:'tini',it:['esteh','esjeruk','tehanget','air']},gorengan:{n:'Gorengan Mbok Nah',by:'nah',it:['gorengan','keripik','roti','permen']},
  koperasi:{n:'Koperasi siswa',by:'indri',it:['pulpen','buku','roti','air','permen']},mini:{n:'FAFAMART',by:'eko',it:['air','tehkotak','soda','kopi','keripik','roti','wafer','mi','obat']},foto:{n:'Fotokopi Barokah',by:'rahman',it:['pulpen','buku']},baksoy:{n:'Bakso Mas Yanto',by:'yanto',it:['bakso','mieayam','esteh','air']},cilok:{n:'Cilok Mang Ujang',by:'ujang',it:['cilok']},esd:{n:'Es Dawet Ayu',by:'ayu',it:['dawet']},warung:{n:'Warung Mbok Sum',by:'sum',it:['nasbung','air','tehkotak','kopi','keripik','permen','gorengan','mi']},
  soto:{n:'Soto Betawi Bang Udin',j:[540,1290],it:['soto','esteh','esjeruk','air']},bakmi:{n:'Bakmi Ayam Ko Aliong',j:[420,1260],it:['bakmi','esteh','tehanget','air']},uduk:{n:'Nasi Uduk Mpok Nur',j:[300,1200],it:['uduk','nasbung','gorengan','tehanget','air']},keraktelor:{n:'Kerak Telor Babe Rojali',j:[600,1300],it:['keraktelor','air','tehkotak']}
};
export const HARI=['Senin','Selasa','Rabu','Kamis','Jumat','Sabtu','Minggu'];
export const PEL=[['Matematika','B. Indonesia','Sejarah'],['Fisika','Informatika','B. Inggris'],['Biologi','Matematika','PKn'],['B. Indonesia','Fisika','Informatika'],['B. Inggris','Biologi','Sejarah']];
export const GURU={'Matematika':'hendra','B. Indonesia':'dewi','Sejarah':'yusuf','Fisika':'anton','Informatika':'anton','B. Inggris':'dewi','Biologi':'dewi','PKn':'hendra'};
// fase hari sekolah [mulai, nama, jam ke]
export function phaseAt(min,wd){if(wd>4)return{k:'libur',n:'Hari libur',end:1440};const T=[[0,'malam','Malam'],[300,'pra','Sebelum masuk'],[420,wd===0?'upacara':'pel',wd===0?'Upacara':'Pelajaran 1',0],[wd===0?465:420,'pel','Pelajaran 1',0],[585,'ist','Istirahat 1'],[630,'pel','Pelajaran 2',1],[720,'ist','Istirahat 2'],[780,'pel','Pelajaran 3',2],[900,'pulang','Jam pulang'],[1080,'malam','Malam']];let i=0;while(i<T.length-1&&min>=T[i+1][0])i++;return{k:T[i][1],n:T[i][2],jam:T[i][3],start:T[i][0],end:T[i+1]?T[i+1][0]:1440}}
export const QUIZ={
  'Matematika':[['Harga bakso Rp12.000 naik 25%. Jadi berapa?',['Rp15.000','Rp14.500','Rp16.000'],0],['Akar dari 144 adalah…',['12','14','11'],0],['Kalau 3x + 6 = 21, nilai x adalah…',['5','7','9'],0],['Luas lapangan 28 m x 15 m adalah…',['420 m²','430 m²','86 m²'],0],['2 pangkat 6 sama dengan…',['64','32','12'],0],['Rata-rata nilai 70, 80, dan 90 adalah…',['80','82','75'],0]],
  'B. Indonesia':[['Lawan kata "boros" adalah…',['Hemat','Pelit','Murah'],0],['Penulisan yang baku adalah…',['Apotek','Apotik','Apotheek'],0],['Cerita dengan tokoh hewan disebut…',['Fabel','Legenda','Mite'],0],['Kalimat yang berisi ajakan disebut kalimat…',['Persuasif','Deskriptif','Naratif'],0],['"Hatinya sekeras batu" memakai majas…',['Simile','Personifikasi','Hiperbola'],0],['Ide pokok di awal paragraf disebut…',['Deduktif','Induktif','Campuran'],0]],
  'Sejarah':[['Sumpah Pemuda diikrarkan pada…',['28 Oktober 1928','20 Mei 1908','17 Agustus 1945'],0],['Candi Borobudur dibangun oleh wangsa…',['Syailendra','Sanjaya','Rajasa'],0],['Hari Kebangkitan Nasional diperingati tiap…',['20 Mei','2 Mei','1 Juni'],0],['Ibu kota Majapahit berada di…',['Trowulan','Demak','Singosari'],0],['Proklamasi dibacakan pada tahun…',['1945','1950','1942'],0]],
  'Fisika':[['Satuan gaya adalah…',['Newton','Joule','Watt'],0],['Alat ukur suhu adalah…',['Termometer','Barometer','Ammeter'],0],['Cahaya merambat paling cepat di…',['Ruang hampa','Air','Kaca'],0],['Benda jatuh ke bawah karena gaya…',['Gravitasi','Gesek','Pegas'],0],['Jarak 100 m ditempuh 20 detik. Kecepatannya…',['5 m/s','20 m/s','2 m/s'],0]],
  'Informatika':[['1 byte sama dengan…',['8 bit','10 bit','16 bit'],0],['Perulangan dalam program disebut…',['Loop','Array','String'],0],['HTML dipakai untuk membuat…',['Struktur halaman web','Mesin motor','Basis data'],0],['Kata sandi yang paling aman…',['Panjang dan acak','Tanggal lahir','Nama gebetan'],0],['Biner dari angka 5 adalah…',['101','110','011'],0]],
  'B. Inggris':[['Bentuk lampau dari "go" adalah…',['went','goed','gone'],0],['"She ___ to school every day."',['goes','go','going'],0],['Arti "borrow" adalah…',['Meminjam','Meminjamkan','Mencuri'],0],['Lawan kata "early" adalah…',['late','fast','long'],0],['"I have lived here ___ 2020."',['since','for','at'],0]],
  'Biologi':[['Organ yang memompa darah adalah…',['Jantung','Paru-paru','Ginjal'],0],['Fotosintesis menghasilkan…',['Oksigen','Nitrogen','Helium'],0],['Pusat pengendali sel adalah…',['Inti sel','Ribosom','Vakuola'],0],['Hewan pemakan daging disebut…',['Karnivora','Herbivora','Omnivora'],0],['Penyerapan sari makanan terjadi di…',['Usus halus','Lambung','Mulut'],0]],
  'PKn':[['Dasar negara Indonesia adalah…',['Pancasila','UUD 1945','GBHN'],0],['Sila ketiga Pancasila berbunyi…',['Persatuan Indonesia','Ketuhanan Yang Maha Esa','Keadilan sosial'],0],['Semboyan Bhinneka Tunggal Ika artinya…',['Berbeda-beda tetapi tetap satu','Bersatu kita teguh','Satu untuk semua'],0],['Musyawarah bertujuan mencapai…',['Mufakat','Kemenangan','Suara terbanyak'],0]]
};
// isi lemari/objek yang bisa diperiksa: [judul, [baris...], hadiah?]
export const LOOK={
  kelas:['Lemari kelas',['Spidol kering 14 biji. Nggak ada yang mau buang.','Taplak meja guru, terakhir dicuci kelas sepuluh.','Buku absen cadangan. Nama Bimo diganti "Presiden Kantin".']],
  seni:['Lemari alat musik',['Rebana, senar gitar bekas, dan satu suling yang bunyinya fals.','Kostum tari: masih ada payetnya, dan satu laba-laba.']],
  server:['Rak server',['Lampunya kedip-kedip. Kata Pak Anton: "Kalau mati, jangan disentuh. Kalau nyala, apalagi."']],
  labkom:['Lemari lab komputer',['Tang crimping, kabel LAN kusut, dan 3 mouse tanpa bola.','Catatan: "Yang nyopot tombol W, tolong balikin."']],
  arsip:['Lemari arsip perpustakaan',['Buku tahunan dari 1998 sampai sekarang.','Di edisi lama ada foto Pak Darto. Ternyata dulu dia ketua OSIS.','Kliping koran: "Study tour SMA Cakrawala Nusa sukses, dana dikelola komite."']],
  kimia:['Lemari bahan kimia',['Botol berlabel rapi. Satu botol labelnya cuma "???".','Buku catatan pemakaian. Terakhir diisi dua minggu lalu.']],
  alatipa:['Lemari alat praktikum',['Gelas ukur, pipet, dan kaki tiga.','Satu mikroskop ditempeli stiker "punya Reno, jangan dipake".']],
  kerangka:['Kerangka peraga',['Namanya Mas Boni. Udah jadi warga lab sejak 2004.','Ada yang masangin dasi abu-abu di lehernya.']],
  osis:['Lemari OSIS',['Proposal pensi setebal kamus. Halaman anggaran dicoret tiga kali.','Map "Study Tour": rincian bus, penginapan, konsumsi. Totalnya Rp3.250.000 untuk uang muka.']],
  osis2:['Lemari perlengkapan',['Spanduk, kostum maskot, toa rusak.']],
  piala:['Lemari piala',['Juara 2 Lomba Gerak Jalan 2009. Juara 2 juga tahun 2010. Dan 2011.','Piala basket paling gede: tahun Reno kelas sepuluh.']],
  kepsek:['Lemari penghargaan',['"Sekolah Terjujur Tingkat Kabupaten". Bingkainya baru dibersihkan.']],
  arsipkepsek:['Arsip Kepala Sekolah',['Terkunci rapat. Ada yang nggak mau ini dibaca.']],
  arsiptu:['Lemari arsip TU',['Rapor lama, surat masuk, surat keluar.','Map "Komite" kosong. Cuma ada bekas penjepit kertas.']],
  kunci:['Papan kunci TU',['12 gantungan kunci, semua berlabel.']],
  guru:['Lemari ruang guru',['Tumpukan ulangan yang belum dikoreksi. Punya kelas sebelah aman.','Toples kopi bertuliskan "MILIK PAK ANTON".']],
  bk:['Lemari kasus BK',['Rak atas: map kasus per tahun. Yang paling tebal: 2009, tahun Pak Darto masih murid.','Rak tengah: map namamu. Tujuh surat pernyataan, satu gambar ayam.','Rak bawah: kosong, cuma ada bekas amplop di debu.']],
  bk2:['Lemari absensi BK',['Rekap keterlambatan. Bimo unggul jauh.']],
  uks:['Lemari obat UKS',['Perban, plester, minyak kayu putih, obat merah.','Stok minyak kayu putih menipis tiap hari Senin.']],
  uks2:['Lemari selimut',['Selimut bersih, wangi kapur barus.']],
  timbang:['Timbangan UKS',['Tinggi 171 cm. Badan: cukup buat dorong motor mogok.']],
  musala:['Lemari mukena & sarung',['Terlipat rapi. Ada catatan: "Habis pakai, lipat lagi ya."']],
  gudang:['Lemari tua di gudang',['Debu setebal kamus. Properti drama tahun lalu.']],
  gudang2:['Lemari alat kebun',['Gunting rumput, selang, dan topi caping Pak Karto.']],
  bengkel:['Lemari alat prakarya',['Gunting, cutter, lem tembak, dan gergaji triplek. Penggaris besi hilang satu, seperti biasa.']],
  logbengkel:['Buku tamu Ruang Prakarya',['Daftar siapa saja yang pinjam alat minggu lalu.']],
  satpam:['Lemari satpam',['Jas hujan, senter, dan termos. Di pintunya ada foto cucu Pak Darto.']],
  bufet:['Bufet ruang tamu',['Piring yang cuma keluar pas Lebaran.','Piala lomba makan kerupuk kelas 3 SD. Ibu masih bangga.']],
  baju:['Lemari baju',['Seragam putih abu-abu, batik, Pramuka. Semua disetrika Ibu.']],
  ibu:['Lemari Ibu',['Wangi melati. Ada album foto dan amplop bertuliskan "Tabungan kuliah anak bujang".']],
  daganganibu:['Gerobak gorengan Ibu',['Bakwan, tempe, tahu isi, pisang goreng. Bangunnya jam tiga pagi demi ini.']]
};
export const CELOTEH={
  siswa:['PR Matematika nomor 4 lu dapet berapa?','Kantin yuk, keburu rame.','Katanya study tour beneran batal?','Ngantuk banget, semalem nonton bola.','Eh, itu {nama}. Yang… itu.','Wi-Fi sekolah ganti sandi lagi!','Gue belum ngerjain apa-apa, tolong.','Besok ulangan kan? Eh, HARI INI?!'],
  warga:['Rajin sekolahnya, Nak.','Ibumu gorengannya enak lho.','Pelan-pelan jalannya, banyak motor.','Panas ya hari ini.'],
  akhir:['Lu keren, {nama}. Serius.','Eh, maaf ya kemarin gue ikut-ikutan nuduh.','Study tour jadi nggak ya?']
};

// ---------- kehidupan NPC ----------
export const SAPA=['Oy, {nama}!','Woi, {nama}! Sini!','Hai!','{nama}! Ntar ke kantin nggak?','Eh, {nama}. Udah ngerjain PR?','Halo, {nama}!'];
export const TABRAK=['Aduh! Pelan-pelan dong.','Eh, lihat jalan!','Waduh, kaget gue!','Santai, nggak ada yang ngejar.','Untung nggak lagi bawa kuah.'];
// obrolan dua orang: A, B, A, B…
export const OBROL=[
 ['PR Matematika nomor lima dapet berapa?','Dapet pusing.','Sama. Kompak kita.'],['Tadi pagi angkotnya ngetem dua puluh menit.','Berarti kamu tidurnya kurang malam.','Kebalik, woi.'],['Bakso Pak Min naik seribu.','Uratnya nambah nggak?','Nggak. Harapannya doang.'],['Besok ulangan Fisika, ya?','Minggu depan.','Alhamdulillah. Kirain.'],['Kamu lihat pulpenku?','Yang mana?','Yang kamu pegang.'],['Wi-Fi perpus kenceng banget.','Kamu ke perpus buat baca?','Baca status orang.'],['Ekskul apa tahun ini?','Pramuka. Dapet makan.','Alasan yang jujur.'],['Kucing kantin beranak lagi.','Berapa?','Lima. Semuanya oren.'],['Pak Hendra tadi senyum, lho.','Bohong.','Sumpah. Dua detik.'],['Seragammu kok licin banget?','Ibu lagi semangat nyetrika.','Titip punyaku besok.'],['Hujan nggak ya nanti?','Kata Bimo hujan.','Berarti panas.'],['Study tour jadi nggak, sih?','Tunggu pengumuman.','Itu jawaban dari bulan lalu.'],['Lab komputer kursinya udah baru.','Komputernya?','Masih mikir dulu.'],['Aku mau mulai diet.','Sejak kapan?','Setelah gorengan ini.'],['Jurusan apa nanti kuliah?','Yang nggak ada Matematikanya.','Kabarin kalau ketemu.'],['Lampu buatan kelompok gue udah nyala.','Yang merah?','Yang biru. Yang merah malah korslet.']];
export const OLAHRAGA=['Oper, oper!','Dikit lagi masuk!','Nah, gitu dong!','Ring-nya geser kali.','Giliranku!'];
