// obrolan.js — percakapan bebas Free Mode. t: baris pembuka (awalan '-' = pemain), a: [jawaban, tanggapan, perubahan keakraban]
export const SAPAAN={
  murid:[['Eh, halo.','Kamu anak XI-B, kan?','Oh, hai.'],['Oy, {nama}!','Eh, ketemu lagi.','Lagi ngapain, {nama}?'],['Nah, ini dia orangnya!','{nama}! Pas banget, gue lagi gabut.','Woi, kangen gue ya?']],
  geng:[['Apa lihat-lihat?','Ada perlu?','Hm.'],['Oh, elu.','Ngapain ke sini?'],['Yo, {nama}.','Santai, duduk aja.']],
  dewasa:[['Iya, Nak?','Ada yang bisa dibantu?','Siang, Nak.'],['Eh, {nama}. Dari mana?','Wah, {nama} lagi.','Sehat, Nak?'],['Nah, {nama} datang juga.','{nama}! Sini, sini.','Tadi baru diomongin, eh muncul.']]};
export const NOLAK=['Hmm, kita kan belum terlalu kenal.','Lain kali aja ya, masih canggung gue.','Nggak dulu deh. Ngobrol-ngobrol aja dulu.'];
export const SOPAN=['Permisi.','Mari.'];
export const NONGKRONG={teman:['Enak ya, sore-sore begini nggak mikirin apa-apa.','Menurut lu, ayam geprek level lima itu makanan atau hukuman?','Gue suka tempat ini. Berisik, tapi berisiknya enak.','Kalau hujan, kita neduh di warung aja.','Lu denger nggak? Itu motor tukang sayur, bunyinya hafal gue.','Kapan-kapan bawa gitar, yuk.'],teks:['Waktu lewat sambil ngobrol ngalor-ngidul…','Es teh tinggal es batunya…','Angin sore, suara motor, dan obrolan nggak penting…','Satu gorengan lagi, katanya. Terus satu lagi…']};
export const TOPIK={
 murid:[
  {t:['Semalem gue nonton bola sampai jam dua. Sekarang mata gue dua watt.'],a:[['Siapa yang menang?','Nah itu, gue ketiduran pas babak kedua.',4],['Makanya tidur, bro.','Iya, iya. Lu mirip nyokap gue.',2],['Bola lagi, bola lagi.','Ya udah kalau nggak suka.',-2]]},
  {t:['Lu tim bubur diaduk atau nggak diaduk?'],a:[['Diaduk, dong','Akhirnya, manusia beradab.',4],['Nggak diaduk','Oke. Kita masih bisa temenan. Mungkin.',3],['Gue nggak suka bubur','Hidup lu kosong, ya.',1]]},
  {t:['Gue kepikiran ikut lomba band antarsekolah. Tapi drummernya belum ada.'],a:[['Gue bantu cariin','Serius? Lu emang bisa diandelin.',5],['Pakai drum elektronik aja','Ide bagus juga. Murah lagi.',4],['Emang lu bisa main?','Tuh kan, langsung dijatuhin.',-2]]},
  {t:['Menurut lu, abis lulus enaknya kuliah atau kerja dulu?'],a:[['Kuliah kalau ada rezeki','Iya sih. Nyokap juga bilang gitu.',4],['Kerja dulu, nabung','Realistis. Gue suka cara mikir lu.',4],['Belum mikir ke situ','Sama. Pusing duluan.',3]]},
  {t:['Kucing kantin beranak lagi. Empat ekor, oren semua.'],a:[['Kita kasih nama, yuk','Yang paling galak namanya Bu Ratna.',5],['Siapa yang mau pelihara?','Gue mau, tapi bokap alergi.',3],['Yang penting jangan masuk kelas','Tega amat.',0]]},
  {t:['Tadi gue lewat jalan raya, motor ngebut banget. Untung sempat minggir.'],a:[['Lu nggak apa-apa?','Aman. Makasih udah nanya.',5],['Makanya nyebrang di zebra','Iya, kapok gue.',3],['Mana motornya, kejar!','Udah ilang, lagian mau ngapain juga.',2]]},
  {t:['HP gue tinggal sepuluh persen. Charger ketinggalan.'],a:[['Numpang ngecas di warnet','Oh iya, Bang Jo baik.',4],['Matiin dulu aja','Terus gue ngeliat apa? Pohon?',2],['Ya tinggal ngobrol','Bener juga. Kita ngobrol aja.',5]]},
  {t:['Gue lagi belajar gambar. Jangan diketawain, ya.'],a:[['Lihat, dong','Nih. Ini harusnya kuda.',5],['Rajin latihan, pasti jadi','Makasih. Jarang ada yang bilang gitu.',5],['Itu kentang?','Itu muka lu.',1]]},
  {t:['Kalau punya uang sejuta sekarang, lu beli apa?'],a:[['Traktir satu kelas bakso','Gila, langsung jadi legenda.',5],['Ditabung','Bijak. Membosankan, tapi bijak.',3],['Servis motor','Oh iya, motor lu bunyinya kayak panci.',3]]},
  {t:['Rumah gue kemarin mati lampu. Akhirnya sekeluarga main ular tangga.'],a:[['Seru juga, ya','Iya! Gue menang tiga kali.',5],['Siapa yang curang?','Bokap. Selalu bokap.',4],['Untung rumah gue nyala','Ya nggak usah pamer.',-1]]},
  {t:['Lu pernah nggak, pura-pura nelepon biar nggak diajak ngobrol?'],a:[['Pernah, sering malah','Hahaha. Untung sekarang nggak.',4],['Jangan-jangan ke gue juga?','Nggak lah. Elu mah beda.',5],['Nggak sopan itu','Iya deh, Pak Ustaz.',0]]},
  {t:['Besok ada pasar malam di lapangan kampung, katanya.'],a:[['Bareng, yuk','Boleh! Gue mau naik bianglala.',5],['Paling cuma odong-odong','Odong-odong juga hiburan.',2],['Dari dulu katanya terus','Iya sih, tahun lalu juga begitu.',2]]}],
 geng:[
  {t:['Lu jago duel juga, kata orang.'],a:[['Nggak, cuma nggak suka diinjak','Hm. Gue hormat yang begitu.',4],['Mau coba?','Santai. Bukan di sini.',1],['Kata siapa?','Kata semua orang.',2]]},
  {t:['Sini lapak gue. Tapi kalau cuma duduk, silakan.'],a:[['Makasih, Bang','Jangan panggil Bang. Kita seumuran.',4],['Ini jalan umum','Berani juga lu.',1],['Numpang neduh sebentar','Duduk. Nggak usah tegang.',4]]},
  {t:['Motor lu suaranya kasar. Busi-nya cek.'],a:[['Lu ngerti motor?','Bokap gue montir. Dulu.',5],['Oke, nanti gue cek','Bagus.',3],['Biarin, khas','Terserah.',0]]}],
 dewasa:[
  {t:['Dulu di sini sawah semua, Nak. Sekarang tinggal cerita.'],a:[['Sejak kapan berubah?','Sejak jalan raya dilebarin. Cepat sekali.',4],['Kangen, ya, Pak, Bu?','Kadang. Kangen bunyi kodoknya.',5],['Sekarang lebih ramai','Ramai iya. Lengang juga perlu.',2]]},
  {t:['Harga cabe naik lagi. Pusing yang jualan.'],a:[['Yang sabar, ya','Namanya juga usaha. Makasih, Nak.',4],['Tanam sendiri aja','Sudah. Dimakan ayam tetangga.',4],['Nggak usah pakai cabe','Mana ada yang beli, Nak!',1]]},
  {t:['Sekolahnya bagaimana? Betah?'],a:[['Betah. Temannya seru','Syukurlah. Itu yang nanti dikenang.',5],['Lumayan, PR-nya banyak','Dikerjakan pelan-pelan saja.',3],['Biasa aja','Nanti juga kangen.',2]]},
  {t:['Kalau naik motor, helmnya dipakai. Jangan ngebut di gang.'],a:[['Siap, selalu dipakai','Nah, begitu.',5],['Pelan kok','Bagus. Banyak anak kecil soalnya.',4],['Cuma dekat','Justru yang dekat itu yang bikin lengah.',1]]},
  {t:['Langit begini biasanya bentar lagi hujan.'],a:[['Jemuran sudah diangkat?','Aduh, iya! Untung diingatkan.',5],['Saya bawa payung','Pintar.',3],['Prakiraannya cerah','Langit nggak baca prakiraan, Nak.',3]]},
  {t:['Kemarin ronda sampai jam tiga. Yang datang cuma kucing.'],a:[['Yang penting aman','Betul. Kopinya juga habis.',4],['Kapan-kapan saya ikut','Boleh. Bawa gorengan.',5],['Kucingnya nggak ditangkap?','Dia lebih rajin ronda dari Pak RW.',4]]}]};
