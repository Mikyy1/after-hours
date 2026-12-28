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

Kesimpulan ini berasal dari hitungan dan dokumentasi Arm. Bukti akhirnya adalah rekaman ulang di HOT 60i.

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
