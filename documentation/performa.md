# Performa

## Kenapa versi 1.0.0 hanya 4,5 FPS di HOT 60i

Rekaman dari dua HP, 28 Desember 2026, keduanya sambil teleponan:

| | Infinix HOT 60i (Mali-G52 MC2) | Infinix GT 20 Pro (Mali-G610 MC6) |
| --- | --- | --- |
| Kualitas | Low, 1200x540 | High, 1808x800 |
| FPS rata-rata | 4,5 | 58,8 |
| Jarak frame tengah | 247,3 ms | 16,8 ms |
| CPU (JavaScript) per frame | 10,9 ms | 6,6 ms |

CPU hanya bekerja 11 dari 247 ms, jadi waktunya habis di luar kode game. Penyebab utama yang ditemukan: titik milik satu potongan dunia tersebar di seluruh memori. GPU Mali keluarga Bifrost, seperti G52, menyediakan memori untuk semua titik di antara indeks terkecil dan terbesar sebuah gambar, terpakai atau tidak. Akibatnya rata-rata 11,7 juta titik disiapkan per frame, padahal yang dipakai 0,38 juta. Keluarga Valhall, seperti G610, tidak begitu, dan itu cocok dengan selisih kedua HP.

Kesimpulan ini awalnya dari hitungan dan dokumentasi Arm. Pada 29 Desember 2026 terbukti di HP-nya, dengan versi 1.0.2 (Low):

| Infinix HOT 60i | 1.0.0 | 1.0.2 |
| --- | --- | --- |
| FPS rata-rata | 4,5 | 30,2 |
| 1% terendah | 2,9 | 30,2 |
| Jarak frame p99 | 346,3 ms | 33,1 ms |
| Sentuhan sampai gambar dikirim | 243 ms | 44,8 ms |
| Satu gambar, susunan titik lama / baru | 301,7 ms | 22,3 ms |

Baris terakhir diukur di tempat dan saat yang sama, dengan **Ukur per bagian**. Rekaman 1.0.2 diambil di sekolah, rekaman 1.0.0 di jalan, jadi dua baris FPS-nya bukan tempat yang persis sama.

## Kenapa GT 20 Pro patah-patah padahal rata-ratanya 57 FPS

Rekaman 1.0.2 di High, 29 Desember 2026, layar 60 Hz:

| | Hasil |
| --- | --- |
| FPS rata-rata | 57,5 |
| Frame telat (di atas 33 ms) | 111 dari 3.448 |
| Antrean GPU | rata-rata 40,9 ms, padahal jatah satu frame 16,7 ms |
| Ukur per bagian, semua bagian | 14,7 ms |
| Ketajaman separuh | 6,5 ms |
| Tanpa bangunan dan jalan | 10,5 ms |
| Jarak frame nyata, dengan HUD / tanpa HUD | 17,2 / 16,8 ms |

Artinya:

- Bebannya ada di kerja per piksel, terutama efek layar penuh, bukan di jumlah bangunan, orang, atau bayangan.
- Ditambah kerja browser menggabungkan HUD, satu frame butuh sekitar 17,4 ms. Lebihnya hanya 0,7 ms, tetapi menumpuk di antrean dan setiap sekitar 25 frame ada satu yang telat. Model HP di komputer dengan beban 17,4 ms menghasilkan angka yang sama: 57,5 FPS dan antrean 41 ms.
- Kualitas adaptif 1.0.2 baru turun kalau 16% frame telat, jadi keadaan ini dibiarkan.
- Satu beban lagi tidak terlihat di alat ukur: selama stik digeser, browser mengecat ulang sekitar 3 petak selebar layar per frame, karena seluruh HUD satu lapisan.

## Yang diubah

| Versi | Perubahan | Berkas | Dampak terukur |
| --- | --- | --- | --- |
| 1.0.1 | Titik tiap potongan disusun berdampingan | `core.js`, `main.js`, `isi.js` | 11,7 juta jadi 0,38 juta titik disediakan per frame, gambar identik |
| 1.0.1 | Salinan data pembangun dunia dilepas setelah dipakai | `main.js` | memori JS turun sekitar 60 MB |
| 1.0.2 | Yang tertutup tembok tidak digambar, dihitung dari bentuk dinding sebenarnya | `gfx.js`, `lihat.data.js` | perintah gambar -25%, orang yang digambar -39% |
| 1.0.2 | Rincian yang di layar lebih tipis dari ambang piksel dilewati | `core.js`, `gfx.js` | segitiga -20 sampai -25%, paling banyak 0,12% piksel berubah |
| 1.0.2 | Data per titik dipadatkan, kedalaman layar tidak ditulis ke memori kalau tidak dibaca | `gfx.js` | lalu lintas memori GPU berkurang, gambar sama |
| 1.0.2 | Kualitas adaptif 8 tingkat, tanpa butuh pengukur waktu GPU | `laju.js` | resolusi bisa turun sampai 40%, HUD tetap tajam |
| 1.0.2 | Mesh bayangan orang yang bentuknya sama dipakai bersama | `chars.js` | dulu tiap pengunjung toko membuat mesh baru yang tidak pernah dilepas (361 dalam 6 hari game), sekarang berhenti bertambah setelah semua bentuk pernah muncul |
| 1.0.3 | Kualitas adaptif mengawasi panjang antrean GPU, naik lagi lewat percobaan singkat | `laju.js` | di model GT 20 Pro: 57,5 jadi 59,9 FPS, frame telat 4,4% jadi 0,2%; di 160 HP tiruan acak: 0,98% jadi 0,43% |
| 1.0.3 | Layar 120 Hz bisa diminta: 120 FPS kalau HP sanggup, dan 40 FPS sebagai langkah di antara 60 dan 30 | `main.js`, `laju.js`, `menu.js` | di model HOT 60i: dari 30 jadi 40 FPS dengan resolusi penuh; belum diuji di HP |
| 1.0.3 | Di High, SSAO dibuang sebelum resolusi diturunkan | `laju.js`, `gfx.js` | peta kedalaman 4 sampel tidak lagi disalin; harga sebenarnya di HP menunggu Ukur per bagian yang baru |
| 1.0.3 | HUD dibagi jadi lapisan kecil, kenop stik lapisan sendiri | `game.css` | petak yang dicat ulang saat menarik stik: 2,9 jadi 0,08 per frame |
| 1.0.3 | Pembaruan pantulan disebar ke belasan frame | `gfx.js` | tidak ada lagi enam frame berat berturut-turut saat berlari |
| 1.0.4 | Potongan bangunan digambar dari yang dekat, isi toko lebih dulu kalau kamera di dalamnya | `gfx.js` (`statics`) | piksel bangunan diwarnai 1,63 kali jadi 1,26 kali (rata-rata 11 tempat); gambarnya sama, paling banyak 0,07% piksel beda di permukaan yang menempel |
| 1.0.5 | Low: program gambar bangunan yang ringan: 16 bit, varian basah terpisah, permukaan kasar tanpa hitungan pantulan, kabut dengan pecahan | `gfx.js` (`WVR`, `WFR`, `ringan`) | kira-kira 245 jadi 75 hitungan per piksel; beda gambar rata-rata 1,0 sampai 1,7 dari 255 di siang, senja, malam, dan hujan. Belum diukur di HP |
| 1.0.5 | Low: warna akhir dalam satu pecahan, 16 bit | `gfx.js` (`FNR`) | kira-kira 96 jadi 45 hitungan per piksel; beda paling besar 1 dari 255 |
| 1.0.5 | Siluet kota di langit hanya dihitung di dekat cakrawala | `gfx.js` (`SKF`) | hasilnya sama persis (beda relatif 4e-7) |
| 1.0.5 | Peta bayangan 16 bit di Low | `gfx.js` (`setShadow`) | setengah memori yang disalin tiap frame |
| 1.0.5 | Orang jauh: rangka digeser, bukan dihitung ulang; laju animasi menurut waktu, bukan menurut FPS | `chars.js` (`ikut`, `tiap`) | 4,45 jadi 0,1 sampai 0,5 mikrodetik per orang; beda paling besar 0,00008 m |
| 1.0.2 | Permainan dihitung terpisah dari jumlah gambar | `main.js`, `laju.js` | jalannya game tidak melambat sampai sekitar 5 FPS |

Sebelum dan sesudah, kondisi sama (Low, 1200x540, jam 15.31, 11 titik di lima tempat dari rekaman HOT 60i, mesin gambar perangkat lunak di komputer):

| | 1.0.0 | 1.0.2 |
| --- | --- | --- |
| Titik disediakan per frame | 11,69 juta | 0,22 juta |
| Segitiga | 331 ribu | 220 ribu |
| Perintah gambar | 187 | 141 |
| Orang yang digambar | 24 | 15 |
| Memori JS | 167 MB | 109 MB |
| Waktu gambar di komputer uji | 386 ms | 302 ms |

Angka waktu di baris terakhir berasal dari CPU komputer, bukan GPU HP. Dampak susunan titik tidak terlihat di sana karena mesin gambar perangkat lunak tidak punya sifat Bifrost.

Jalannya permainan pada FPS rendah, dengan masukan yang sama (jam 02.00, jalan kosong):

| | 60 FPS | 5 FPS di 1.0.0 | 5 FPS di 1.0.2 |
| --- | --- | --- | --- |
| Jalan kaki 4 detik | 14,3 m | 3,3 m | 13,9 m |
| Motor, gas penuh 4 detik | 21,9 m | 2,1 m | 21,8 m |
| Jam game selama 10 detik | 5,2 menit | 1,3 menit | 5,0 menit |
| Motor diarahkan ke tembok | berhenti di z 71,13 | belum sampai | berhenti di z 71,13 |

## Mengukur di HP

Keduanya ada di **Pengaturan > Grafis**, hasilnya bisa disalin.

- **Rekam performa**: main biasa 60 detik. FPS, jarak frame, tunda sentuh, tingkat adaptif yang terpakai, isi gambar, suhu, dan memori.
- **Ukur per bagian**: berdiri di tempat yang berat, sekitar 20 detik. Bagian dunia dimatikan satu per satu, jadi terlihat harga masing-masing di HP itu, termasuk pembanding susunan titik versi 1.0.0.

## Sudah diukur dan tidak diubah

Diukur di komputer uji, bukan di HP. Hasilnya terlalu kecil untuk jadi penyebab patah-patah, jadi kodenya dibiarkan.

- Shader yang disusun setelah layar muat hilang: 0.
- Tekstur wajah yang menyusul: habis dalam 15 detik.
- Mesh orang baru: 0,2 ms per kiriman.
- Memori JS: 159 KB per frame setelah panas, total tetap sekitar 20 MB selama 10 hari game.

## Aturan supaya tidak terulang

`uji/uji-paket.mjs` menggagalkan rilis kalau titik yang disediakan melebihi yang dipakai, atau kalau salah satu dari delapan tingkat kualitas tidak bisa digambar.

Kalau bentuk dunia berubah, `lihat.data.js` harus dihitung ulang (`tools/pvs.mjs`). Kalau jumlah potongannya tidak cocok, game mengabaikan berkas itu dan menggambar semuanya.
