# Audit dan perbaikan Story Mode

Versi yang diaudit: **1.0.5** (commit `1deb673`), 29 Desember 2026. Nomor baris di bagian B memakai versi itu.
Hasil perbaikannya ada di bagian C sampai F.

Empat jenis bukti dipisahkan di seluruh laporan ini:

| Kode | Artinya |
|---|---|
| **Kode** | Dibaca dari kode saja |
| **Otomatis** | Dijalankan skrip uji tanpa pemain, hasilnya dibandingkan mesin |
| **Browser** | Dimainkan di Chromium tanpa layar oleh pemain otomatis: stik, tombol, dialog, pilihan, dan minigame yang sama dengan pemain |
| **Android** | Dicoba di HP sungguhan. **Belum ada** satu pun temuan di sini yang diuji di HP kecuali yang disebut khusus |

## A. Peta sistem

### Berkas

| Berkas | Isi |
|---|---|
| `js/story/index.js` | Daftar episode dan keadaan tiap episode di layar pilih |
| `js/story/ep1.js` | Episode 1, 32 misi berurutan, dan misi membuntuti (`tail`) |
| `js/story/side.js` | 9 quest sampingan dan obrolan harian |
| `js/quests.js` | Mesin cerita: syarat misi, pemicu, adegan, penyelesaian, tujuan di layar, kerja sambilan |
| `js/game.js` | Jam dan hari, pelajaran bolos, tidur, pingsan, tertangkap guru, simpan dan muat, dialog |
| `js/interact.js` | Tombol aksi, gerbang, pelajaran, kuis, basket, hormat bendera, uang kembalian |
| `js/npc.js` | Jadwal, kedatangan, dan jalan semua orang |
| `js/fight.js` | Duel |
| `js/main.js` | Muat permainan, simpan saat aplikasi disembunyikan |
| `js/simpan.js`, `js/intro.js`, `js/menu.js`, `js/ui.js` | Pindah simpanan, layar episode, menu Misi, dialog dan pilihan |

### Cara satu misi berjalan

1. `Quests.beat` = misi ke-`S.beat` pada episode `S.ep`.
2. `why(b)` menentukan boleh jalan atau tidak: hari baru (`newday`), hari sekolah (`school`), jam mulai (`from`), fase hari (`ph`).
3. `update()` memanggil `start` sekali, menjalankan `tick`, dan memicu misi otomatis (`now`, `reach`, `check`). Misi lain dipicu tombol: `npc:` lewat `talk()`, `act:` lewat `useAct()`, `seat` lewat `seat()`.
4. `run()` mengunci permainan, memainkan adegan lewat `cut()`, lalu `done()` menaikkan `S.beat` dan menyimpan.
5. `hold` menghentikan jam selama misi menunggu pemain, supaya batas waktu cerita tidak terlewat.

### Isi Story Mode

- Episode yang punya cerita: **1** (Episode 1, "Amplop Cokelat"). Episode 2 dan 3 hanya penanda, judulnya belum ditetapkan.
- Misi utama: **32**. Quest sampingan: **9**. Kerja sambilan: **3** (kantin, jaga warung, jual gorengan).
- Minigame di jalur cerita: hormat bendera, kuis, duel, antar pesanan kantin, basket, uang kembalian, membuntuti.

| No | Misi (id) | Tujuan di layar | Pemicu | Boleh sejak | Jam berhenti di |
|---|---|---|---|---|---|
| 0 | bangun | (adegan pembuka) | otomatis | | |
| 1 | mandi | Mandi di kamar mandi | sudah mandi hari itu | | 06.35 |
| 2 | seragam | Ganti seragam di lemari baju | lemari baju | | 06.38 |
| 3 | sarapan | Sarapan di meja makan | meja makan | | 06.42 |
| 4 | gerbang | Berangkat ke sekolah | sampai di gerbang | | 06.52 |
| 5 | upacara | Ikut upacara di lapangan | sampai di barisan | | 07.00 |
| 6 | kelas | Masuk kelas XI-B dan duduk di bangkumu | duduk, jam pelajaran | | 08.40 |
| 7 | bk | Temui Bu Ratna di Ruang BK | Bu Ratna | | 10.18 |
| 8 | lemaribk | Periksa lemari kasus di Ruang BK | lemari BK | | 10.20 |
| 9 | kantin | Beli makan atau minum, lalu temui Bimo | Bimo | | 10.27 |
| 10 | siang | Ikuti pelajaran sampai pulang | duduk, jam pelajaran | 10.30 | 11.40 |
| 11 | karto | Tanya Pak Karto di kebun sekolah | Pak Karto | | 16.52 |
| 12 | papan | Periksa papan kunci di Tata Usaha | papan kunci | | 16.56 |
| 13 | pulang1 | Pulang ke rumah | Ibu | | 21.30 |
| 14 | bimo2 | Temui Bimo di sekolah sebelum bel | Bimo, pagi atau istirahat | hari berikutnya, 06.18 | 06.56 |
| 15 | reno | Hadapi Reno di belakang sekolah | Reno, istirahat | | akhir istirahat |
| 16 | log | Cek buku tamu di Ruang Prakarya | buku tamu | | 16.50 |
| 17 | karto2 | Minta kunci gudang ke Pak Karto | Pak Karto | | 16.45 |
| 18 | karto3 | Sapu daun di lapangan | quest daun selesai | | 16.50 |
| 19 | gudang | Periksa lemari tua di gudang | lemari gudang | | 16.58 |
| 20 | foto | Tanya Bang Rahman di Fotokopi Barokah | Bang Rahman | hari berikutnya, 07.00 | 19.40 |
| 21 | kinan2 | Bicarakan temuanmu dengan Kinan di perpustakaan | Kinan | 09.45 | 16.40 |
| 22 | ikuti | Ikuti Laras tanpa ketahuan | membuntuti sampai akhir | 15.00 | 19.10 |
| 23 | laras | (adegan) | otomatis | | |
| 24 | pulang3 | Pulang dan istirahat | kasur | 15.00 | 22.55 |
| 25 | patungan0 | Ajak Bimo menyusun rencana | Bimo, pagi atau istirahat | 06.18 | 06.56 |
| 26 | patungan | Kumpulkan bantuan (0 dari 3) | tiga bantuan terkumpul | | 20.26 |
| 27 | laras2 | Antar uangnya ke Laras | Laras | 15.30 | 21.30 |
| 28 | pulang4 | Pulang dan tidur | kasur | 15.00 | 22.55 |
| 29 | sidang | Hadiri sidang di Ruang Kepala Sekolah | sampai di ruangan | 06.18 | 07.05 |
| 30 | bimo5 | Ceritakan semuanya ke Bimo | Bimo, istirahat atau pulang | | akhir istirahat |
| 31 | akhir | Pulang dan rebahan | kasur | 15.00 | 22.55 |

Quest sampingan: catatan (Sasa), paket (Bu Dewi), jajan (Bimo), piket (Laras), uks (Suster Rina), poster (Kinan), lab (Pak Anton), daun (bagian cerita), hukuman (kalau tertangkap bolos).

### Yang ditulis cerita ke simpanan

`ep`, `beat`, `bid` (id misi), `bd` dan `bm` (hari dan jam misi terakhir selesai), `flags`, `clue`, `rep`, `poin`, `rel`, `uang`, `inv`, `side`, `track`, `kelas`, `hadir`, `alpa`, `telat`, `nilai`, `kerja`, `kerjaW`, `day`, `min`, `pos`, `eps`.

## B. Temuan

### Yang dijalankan sebelum ada kode yang diubah

| Uji | Jenis | Hasil |
|---|---|---|
| Episode 1 dari bangun sampai tamat, sekali penuh dan sekali dalam tiga bagian, termasuk duel, membuntuti, kerja kantin, dan jaga warung sungguhan | Browser | Tamat, tetapi hanya karena pemain otomatis sengaja melepas bola basket lebih awal dari tanda di layar (STORY-002) |
| Episode 1 dengan pilihan dialog terakhir, semua kuis salah, uang kembalian salah, dan duel kalah | Browser | Semua misi lanjut kecuali patungan, karena jaga warung selalu gagal (STORY-008) |
| Pemain acak: menu, lewati waktu, tidur siang, tidur lebih awal, keluyuran, memanjat tembok, jajan, mengobrol, tombol kembali Android di tengah adegan | Browser | Dua kali dari Rabu sampai tamat, sekali di antaranya cerita bergeser sampai Senin. Sekali dari Senin sampai Kamis |
| Aplikasi ditutup atau dimatikan mendadak 60 kali dalam dua permainan, termasuk di tengah dialog dan duel | Browser | Satu permainan tamat. Satu lagi berhenti di 20.26 hari Kamis (STORY-008) karena kerja kantinnya hangus (STORY-009) |
| Isi simpanan di 408 langkah adegan dibandingkan dengan keadaan awal misi | Otomatis | 13 misi menyimpan hadiah atau hari baru sebelum misinya tercatat selesai |
| 24 keadaan khusus (duduk sebelum bel, datang malam, hari Minggu, pingsan, surat izin, simpanan format lama, main ulang, dan lainnya) | Browser | Lihat temuan |
| 9 quest sampingan dari diminta sampai selesai, lalu diminta lagi | Browser | Semua selesai, tidak ada hadiah yang bisa diulang di hari yang sama |
| Delapan misi dikerjakan tepat sebelum jam terakhirnya | Browser | Semua bisa diselesaikan |

### Ringkasan

| ID | Misi | Masalah | Tingkat |
|---|---|---|---|
| STORY-001 | reno | Tombol pukul, tendang, dan hindar tidak bekerja | High |
| STORY-002 | patungan | Lempar basket lawan Reno hampir mustahil dimenangkan | **Critical** |
| STORY-003 | 13 misi | Hadiah terhitung dua kali dan satu hari hilang kalau aplikasi ditutup di tengah adegan | High |
| STORY-004 | siang, kelas | Misi tidak jalan kalau sudah duduk sebelum bel | High |
| STORY-005 | siang, bimo2, patungan0 | "Lewati waktu" memundurkan jam | High |
| STORY-006 | semua hari sekolah | 12 murid tertahan di gerbang dari jam 7 sampai siang dan menutup tombol gerbang | High |
| STORY-007 | kinan2, misi sekolah lain | Jam berhenti saat gerbang sekolah sudah terkunci, tanpa petunjuk | High |
| STORY-008 | patungan | Jam berhenti di 20.26 dengan tujuan yang hari itu mustahil dikerjakan | High |
| STORY-009 | patungan | Kerja kantin hangus kalau aplikasi ditutup di tengahnya | High |
| STORY-010 | patungan | Basket Reno bisa berjalan dua kali bersamaan | High |
| STORY-011 | patungan | Satpam atau pingsan bisa memotong basket Reno | Medium |
| STORY-012 | semua hari sekolah | Tombol gerbang hanya muncul di tengah gerbang | Medium |
| STORY-013 | reno, bimo5, jam pelajaran | Tulisan menyuruh memakai tombol yang tidak ada | Medium |
| STORY-014 | pulang1 | Langsung tidur membuat cerita mundur satu hari | Medium |
| STORY-015 | bk sampai gudang | Hari Minggu: jam berhenti padahal sekolah tutup | Medium |
| STORY-016 | foto, kinan2 | Kembali dengan surat izin tetap dihukum, bisa berkali-kali | Medium |
| STORY-017 | semua | Quest hukuman menutupi tujuan cerita berhari-hari | Medium |
| STORY-018 | patungan0 sampai sidang | Nama hari di dialog salah kalau cerita bergeser | Low |
| STORY-019 | pulang1 | Ibu muncul di gerbang sekolah pada malam hari | Low |
| STORY-020 | patungan | Bantuan ketiga langsung terpenuhi oleh jualan hari sebelumnya | Low |
| STORY-021 | semua | Pelajaran yang baru selesai tidak langsung tersimpan | Low |
| STORY-022 | sesudah tamat ulang | Permainan tidak lagi disimpan, tanpa pemberitahuan jelas | Low |
| STORY-023 | gerbang | Dugaan: adegan gerbang bisa mulai saat pemain di dalam angkot | Low |
| STORY-024 | ikuti | Dugaan: Laras bisa berhenti di luar titiknya dan tidak lanjut | Low |

### Rincian

Semua di Episode 1.

**STORY-001 · reno · High**
- Lokasi: belakang sekolah. Tahap: duel lawan Dito dan Togar.
- `js/fight.js`, `Fight.update()`.
- Cara mengulang (1.0.0 sampai 1.0.3): mulai duel, tekan Pukul berkali-kali.
- Seharusnya pukulan keluar; nyatanya lawan tidak pernah kehilangan darah.
- Penyebab: status bebas bergerak dihitung sebelum tombol diproses, jadi pukulan yang baru mulai diganti kuda-kuda di langkah yang sama.
- Ditemukan pemilik game di HP-nya. Dibetulkan di 1.0.4.

**STORY-002 · patungan · Critical**
- Lokasi: lapangan sekolah. Tahap: "Tantang Reno", masukkan 3 dari 5.
- `js/interact.js` baris 92-100, `basket()`.
- Cara mengulang: terima tantangan Reno, lepas tombol tepat di zona yang menyala.
- Seharusnya bola masuk; nyatanya memantul di ring. Browser: tiga ronde lepasan di zona menyala, 0 dari 15 bola masuk. Hitungan 6.000 lemparan per titik: peluang memasukkan 3 dari 5 hanya 0,07% pada 60 FPS.
- Penyebab: lintasan terlalu datar (waktu terbang tetap 0,95 detik untuk jarak 5 sampai 7,5 m, sudut masuk 26 derajat dari titik jauh), dan tabrakan ring diperiksa memakai kotak setinggi 24 cm yang juga kena bola yang lolos bersih. Lemparan sempurna pasti memantul.
- Akibat: cerita berhenti di hari Kamis.

**STORY-003 · 13 misi · High**
- Tahap: di tengah adegan mana pun.
- `js/game.js` baris 147 `save()`, `js/main.js` baris 60 `latar()`, `js/quests.js` baris 16-18 `cut()`, `run()`, `done()`, `js/game.js` baris 57 `sleepNight()`.
- Cara mengulang: di sidang, sesudah tulisan "Namamu bersih!", tekan tombol Home, tutup aplikasi, buka lagi.
- Seharusnya kembali ke sebelum adegan atau sesudahnya; nyatanya hadiah sudah tersimpan tetapi misinya diulang dari awal. Bisa diulang terus.
- Yang terhitung dua kali: upacara rep +4, kelas hadir +1 dan nilai, bk rel Laras +2, siang hadir +2, papan petunjuk, reno rep +3 dan rel +15, karto3 kunci gudang, kinan2 rel +14, laras, sidang poin -45, rep +20, hadir +3, bimo5 rep +3 dan es teh. Pada pulang3, pulang4, dan akhir: hari sudah maju satu, jadi misi tidur harus diulang dan satu hari hilang.
- Penyebab: simpanan ditulis dari keadaan berjalan, sedangkan nomor misi baru naik sesudah seluruh adegan selesai.

**STORY-004 · siang (juga kelas) · High**
- Lokasi: bangku di XI-B. Tahap: duduk menunggu bel 10.30.
- `js/interact.js` baris 84-85, `onMySeat()` dan `lesson()`.
- Cara mengulang: Senin 10.20 duduk di bangkumu, tunggu bel, tekan "Ikuti pelajaran B. Indonesia".
- Seharusnya misi siang jalan; nyatanya pelajaran biasa yang jalan dan misi tetap menunggu.
- Penyebab: misi `seat` hanya dipicu saat menekan "Duduk di bangkumu", bukan saat sudah duduk.

**STORY-005 · siang, bimo2, patungan0 · High**
- `js/quests.js` baris 56 `tick()`, baris 64 `waitUntil()`.
- Cara mengulang: lanjutkan STORY-004 sampai 15.00, buka menu Misi, tekan "Lewati waktu ke 10.30".
- Seharusnya jam maju; nyatanya mundur dari 15.00 ke 10.30. Pada bimo2 dan patungan0 sesudah 15.00 tombolnya menawarkan 06.18.
- Penyebab: tujuan lewati waktu selalu diisi jam mulai misi walau sudah lewat.

**STORY-006 · semua hari sekolah · High**
- Lokasi: depan gerbang.
- `js/npc.js` baris 34 `pra()`, baris 48 `plan()`, baris 58 `think()`, baris 65 `datang()`; `js/interact.js` baris 55 `findAct()`.
- Cara mengulang: pagi hari berada di sekitar sekolah atau rumah, lihat gerbang sesudah 07.00.
- Seharusnya semua murid sudah di kelas; nyatanya 12 dari 22 murid berdiri berjajar di luar gerbang sampai siang. Tombol "Minta dibukakan gerbang" kalah oleh dua tombol "Ngobrol dengan".
- Penyebab: sejak 1.0.1 murid datang sendiri berjalan dari trotoar, tetapi berangkat sampai 06.55 padahal perjalanannya 11 sampai 21 menit. **Ini akibat sampingan perbaikan saya di 1.0.1.**

**STORY-007 · kinan2 dan misi sekolah lain · High**
- Tahap: Rabu, temui Bang Rahman sesudah 17.30.
- `js/quests.js` baris 8-9 `why()` dan `hold`.
- Cara mengulang: selesaikan misi foto di atas jam 17.30.
- Seharusnya disuruh pulang dan lanjut besok; nyatanya jam berhenti di 17.42, gerbang terkunci, dan tulisannya "Bicarakan temuanmu dengan Kinan di perpustakaan".
- Penyebab: syarat misi tidak mengenal sekolah yang sudah tutup, jadi jam tetap ditahan.

**STORY-008 · patungan · High**
- `js/story/ep1.js` baris 51, `js/quests.js` baris 9 dan 56.
- Cara mengulang: Kamis lewat jam 13.00 dengan bantuan kantin atau Reno belum didapat, atau jaga warung gagal.
- Seharusnya disuruh lanjut besok; nyatanya tujuan tetap "Bantu kantin saat istirahat" dan jam berhenti di 20.26. "Tantang Reno" juga tidak menyebut bahwa hanya bisa saat istirahat.
- Penyebab: misi tidak tahu mana yang masih mungkin dikerjakan hari itu.

**STORY-009 · patungan · High**
- `js/quests.js` baris 45 `job('kantin')`.
- Cara mengulang: mulai antar pesanan, tutup aplikasi, buka lagi.
- Seharusnya bisa diulang; nyatanya Bu Yuli tidak menawarkan lagi sampai besok, lalu terjadi STORY-008.
- Penyebab: hari kerja dicatat di awal, bukan saat selesai.

**STORY-010 · patungan · High**
- `js/story/ep1.js` baris 51, `npcs.reno`.
- Cara mengulang: pilih "Gas", lalu ketuk "Bicara dengan Reno" selagi layar memudar.
- Seharusnya satu permainan; nyatanya dua jalan bersamaan, yang pertama tidak pernah selesai dan pendengar tombolnya tertinggal.
- Penyebab: kunci adegan dilepas sebelum layar selesai memudar.

**STORY-011 · patungan · Medium**
- `js/game.js` baris 41 `minute()`, baris 64 `watch()`.
- Cara mengulang: mulai basket Reno 10.28, tunggu bel, ada satpam di dekat lapangan.
- Seharusnya permainan selesai dulu; nyatanya +15 poin, digiring ke Ruang BK, lalu terseret balik ke lapangan. Pingsan juga bisa terjadi di tengahnya.
- Penyebab: pemeriksaan bolos dan pingsan tidak mengenal minigame.

**STORY-012 · Medium**
- `js/world.js` baris 170, `js/interact.js` baris 61-63.
- Gerbang selebar 8 m (x 44-52), tombolnya hanya muncul di x 46-50. Di sampingnya yang muncul "Stop angkot".
- Penyebab: jangkauan dihitung dari satu titik di tengah.

**STORY-013 · reno, bimo5, dan jam pelajaran · Medium**
- `js/quests.js` baris 56 dan 58.
- Cara mengulang: Selasa 06.40, atau Jumat 18.06 tanpa menemui Bimo, atau sesudah tertangkap bolos di jam pelajaran.
- Tulisan "Buka menu Misi untuk melewati waktu", tetapi tombolnya tidak ada. Pada bimo5 malam hari yang benar adalah tidur.
- Penyebab: waktu tunggu hanya dihitung dari `from`, bukan dari fase hari; tombolnya disembunyikan di semua jam pelajaran.

**STORY-014 · pulang1 · Medium**
- `js/quests.js` baris 18 `done()`.
- Cara mengulang: Senin sore langsung tidur tanpa bicara dengan Ibu, bicara Selasa pagi.
- Seharusnya hari Selasa lanjut; nyatanya misi Selasa baru terbuka hari Rabu.
- Penyebab: misi yang selesai subuh dihitung sebagai hari itu, padahal lanjutan kemarin.

**STORY-015 · bk, lemaribk, kantin, karto, papan, gudang · Medium**
- `js/story/ep1.js` baris 22-30 dan 41.
- Kalau jatuh di hari Minggu, jam berhenti dan gerbang terkunci.
- Penyebab: penanda hari sekolah tidak dipasang di enam misi ini.

**STORY-016 · foto dan kinan2 · Medium**
- `js/interact.js` baris 77 `askGate()`.
- Cara mengulang: keluar dengan surat izin Pak Hendra (cara yang disarankan misinya sendiri), lalu kembali.
- Seharusnya boleh masuk; nyatanya "Terlambat +5 poin", dan dicatat lagi kalau tidak masuk dalam 6 detik.

**STORY-017 · Medium**
- `js/quests.js` baris 36 dan 55.
- Sesudah tertangkap bolos, yang tampil hanya "Hukuman: Sikat lantai WC Putra", juga di rumah dan di akhir pekan, sampai dikerjakan.
- Penyebab: lacakan quest sampingan tidak pernah kembali ke cerita.

**STORY-018 · Low**
- `js/story/ep1.js` baris 46, 50, 52, 53, 55. "sebelum Jumat", "Besok sidang", dan "Seragam Pramuka, hari Jumat" tetap muncul walau sidangnya jatuh di hari Senin.

**STORY-019 · Low**
- `js/story/ep1.js` baris 31, `js/quests.js` baris 21 `hadirkan()`. Senin 21.46 Ibu berdiri di gerbang sekolah karena misi pulang1 tidak punya tempat cadangan.

**STORY-020 · Low**
- `js/story/ep1.js` baris 51. Tanda gorengan habis dari hari Senin sampai Rabu langsung memenuhi bantuan ketiga di hari Kamis.

**STORY-021 · Low**
- `js/interact.js` baris 85-86. Sesudah pelajaran selesai tidak ada penyimpanan. Aplikasi yang mati mendadak di 09.50 kembali ke 07.15.

**STORY-022 · Low**
- `js/quests.js` baris 18. Sesudah ulangan episode tamat, permainan boleh diteruskan tetapi tidak disimpan. Simpanan utama aman.

**STORY-023 · Low · dugaan**
- `js/quests.js` baris 61. Angkot yang lewat di z 75,2 berjarak 4,2 m dari titik pemicu 4,5 m. Dicoba sekali di jalur 75,7 dan tidak terpicu.

**STORY-024 · Low · dugaan**
- `js/story/ep1.js` baris 69-72 `tail()`. Kalau jalan Laras berakhir lebih dari 1,2 m dari titiknya, tahap berikutnya tidak pernah mulai. Belum bisa diulang. Pemain masih bisa keluar dari keadaan ini dengan menjauh sampai gagal lalu mencoba lagi.

## C. Perbaikan

Versi perbaikan: **1.0.6**. Tidak ada satu pun yang sudah dicoba di HP sungguhan, jadi status tertinggi di sini adalah *FIXED, NOT DEVICE-VERIFIED*.

| ID | Perbaikan | Berkas | Bukti sesudah | Status |
|---|---|---|---|---|
| STORY-001 | Status bebas bergerak dihitung lagi sesudah tombol diproses (rilis 1.0.4) | `fight.js` | Browser: menang dan kalah lewat sentuhan, lanjut ke misi berikutnya | FIXED, NOT DEVICE-VERIFIED |
| STORY-002 | Lengkung lemparan mengikuti jarak (sudut masuk 45 derajat), ring diperiksa sebagai lingkaran sungguhan, zona menyala dan hitungannya memakai angka yang sama | `interact.js` | Browser, lepas di zona menyala: 1 dari 60 bola menjadi 60 dari 60. Lepas di luar zona sebagian besar meleset | FIXED, NOT DEVICE-VERIFIED |
| STORY-003 | Satu adegan = satu paket: sampai selesai, yang ditulis ke simpanan adalah keadaan tepat sebelum adegan dimulai. Berlaku juga untuk percakapan, quest sampingan, pelajaran, PR, gerbang, digiring ke BK, dan tidur malam | `game.js`, `quests.js`, `interact.js` | Otomatis: 408 langkah adegan, simpanannya tidak pernah berubah di tengah. Browser: sidang dan pulang3 ditutup di tengah lalu dilanjutkan, hasil akhirnya sama persis dengan yang tidak ditutup | FIXED, NOT DEVICE-VERIFIED |
| STORY-004 | "Ikuti pelajaran" memeriksa dulu misi yang menunggu di bangku | `interact.js` | Browser: duduk 10.20, bel 10.30, misi siang selesai | FIXED, NOT DEVICE-VERIFIED |
| STORY-005 | Tujuan lewati waktu dihitung dari jam berikutnya misi itu bisa jalan hari ini, selalu di depan | `quests.js` | Otomatis: 17.920 gabungan misi, jam, hari, dan tempat, tidak ada yang mundur | FIXED, NOT DEVICE-VERIFIED |
| STORY-006 | Murid berangkat 05.44 sampai 06.32, separuhnya sudah menunggu bel di kelas, yang tetap tertahan ikut masuk saat tidak dilihat, dan tombol gerbang selalu menang dari tombol mengobrol | `npc.js`, `interact.js`, `world.js` | Browser, 5 pagi: 12-13 murid di luar menjadi 0, kelas terisi penuh | FIXED, NOT DEVICE-VERIFIED |
| STORY-007 | Misi di dalam sekolah tahu gerbang sudah dikunci: disuruh pulang dan tidur, jam tetap jalan | `quests.js`, `ep1.js` | Browser: Rabu 17.42, disuruh tidur, Kamis lanjut | FIXED, NOT DEVICE-VERIFIED |
| STORY-008 | Misi patungan tahu mana yang masih mungkin hari itu, sisanya ditulis "Besok: ..." | `ep1.js`, `quests.js` | Browser: 20.26 jam tidak berhenti, besoknya bantuan terkumpul | FIXED, NOT DEVICE-VERIFIED |
| STORY-009 | Hari kerja dicatat saat pesanan selesai diantar | `quests.js` | Browser: terpotong, dibuka lagi, ditawarkan lagi, bantuan terhitung | FIXED, NOT DEVICE-VERIFIED |
| STORY-010 | Kunci adegan dilepas tepat saat basket mulai, dan basket kedua ditolak | `ep1.js`, `interact.js` | Browser: diketuk terus selama layar memudar, basket mulai satu kali | FIXED, NOT DEVICE-VERIFIED |
| STORY-011 | Bolos, pingsan, dan ketiduran menunggu sampai minigame selesai | `game.js` | Browser: bel berbunyi di tengah basket dengan satpam di dekatnya, poin tetap, tetap di lapangan | FIXED, NOT DEVICE-VERIFIED |
| STORY-012 | Jangkauan tombol mengikuti lebar gerbang | `interact.js`, `world.js` | Browser: muncul di semua titik x 44,4 sampai 51,6 | FIXED, NOT DEVICE-VERIFIED |
| STORY-013 | Tulisan dan tombol lewati waktu selalu sepasang. Kalau hari itu tidak ada lagi kesempatan, disuruh tidur | `quests.js` | Otomatis: 17.920 keadaan | FIXED, NOT DEVICE-VERIFIED |
| STORY-014 | Misi yang selesai sebelum 06.18 dihitung sebagai hari kemarin | `quests.js`, `ep1.js` | Browser: bicara Ibu Selasa 05.31, misi Selasa terbuka hari itu juga | FIXED, NOT DEVICE-VERIFIED |
| STORY-015 | Enam misi itu ditandai berada di dalam sekolah | `ep1.js` | Browser: hari Minggu jam tetap jalan, "Cerita lanjut hari Senin" | FIXED, NOT DEVICE-VERIFIED |
| STORY-016 | Surat izin berlaku untuk kembali; keterlambatan dicatat sekali per kedatangan | `interact.js` | Browser: dengan surat poin tetap; tanpa surat +5 sekali walau minta dua kali | FIXED, NOT DEVICE-VERIFIED |
| STORY-017 | Setiap pagi yang dilacak kembali cerita utama. Quest hukuman tetap ada di menu Misi | `quests.js` | Browser | FIXED, NOT DEVICE-VERIFIED |
| STORY-018 | Nama hari mengikuti hari sidangnya | `ep1.js` | Browser: cerita digeser sampai Senin, tertulis "Senin sidang", tetap tamat | FIXED, NOT DEVICE-VERIFIED |
| STORY-019 | Tempat cadangan Ibu di dapur | `ep1.js` | Browser: 21.46 Ibu di rumah | FIXED, NOT DEVICE-VERIFIED |
| STORY-020 | Tanda bantuan dikosongkan saat rencananya dibuat | `ep1.js` | Kode, dan dilalui di uji episode penuh | FIXED, NOT DEVICE-VERIFIED |
| STORY-021 | Disimpan tepat sesudah pelajaran selesai | `interact.js` | Browser | FIXED, NOT DEVICE-VERIFIED |
| STORY-022 | Pemberitahuan bahwa permainan sesudah ulangan tidak disimpan | `quests.js` | Browser: simpanan utama tidak berubah | FIXED, NOT DEVICE-VERIFIED |
| STORY-023 | Pengaman: misi sampai-tujuan menunggu pemain turun dari kendaraan umum | `quests.js` | Otomatis, dengan keadaan dipaksa | UNABLE TO REPRODUCE |
| STORY-024 | Pengaman: Laras melanjutkan jalan sendiri kalau terhenti | `ep1.js` | Otomatis, dengan keadaan dipaksa: jalan lagi dalam 7 detik | UNABLE TO REPRODUCE |

Yang tidak diubah: urutan misi, isi dialog, tokoh, hadiah, dan batas waktu semua misi. Dialog yang berubah hanya nama hari (STORY-018), satu kalimat Ibu kalau baru diajak bicara subuh (STORY-014), dan dua kalimat Pak Darto di gerbang (STORY-016). Simpanan lama tetap terbaca, tidak ada yang direset.

### Uji otomatis baru

`uji/uji-cerita.mjs` dan `uji/pemain.js`. Dijalankan sebelum setiap rilis dibuat. Isinya: seluruh Episode 1 dimainkan dari pemain baru sampai tamat, simpanan diperiksa di setiap langkah adegan, ditutup di tengah sidang dan di tengah tidur, duduk sebelum bel, kerja kantin terpotong, sekolah tutup, bantuan gagal, cerita bergeser ke Senin, gerbang pagi hari, basket, dan petunjuk semua misi di setiap jam.

Uji yang sama dijalankan pada 1.0.5: gagal di hari Rabu, karena sepulang dari fotokopi pemain tidak bisa masuk sekolah lagi (STORY-006).

## D. Yang belum selesai

- **Belum ada pengujian di HP.** Semua hasil di atas berasal dari browser tanpa layar di komputer.
- Kalau aplikasi ditutup di tengah adegan, adegannya diulang dari awal. Ini disengaja: melanjutkan dari kalimat terakhir berisiko menggandakan hadiah.
- Adegan upacara, pelajaran Senin pagi, dan sidang punya jamnya sendiri (07.04, 07.50, 08.00). Pemain yang datang lebih siang dari itu, misalnya sesudah pingsan, akan melihat jam mundur ke awal adegan. Tidak merusak cerita, dan tidak diubah karena bagian dari alurnya.
- "Lewati waktu" di pagi hari bisa melompati pelajaran tanpa dicatat bolos. Ini perilaku lama dan tidak diubah.
- Episode 2 dan 3 belum punya cerita, jadi tidak ada yang bisa diuji.

## E. Uji regresi

Dijalankan pada kode 1.0.6. Sesudahnya masih ada perubahan kecil (satu kalimat Ibu, penanda misi disembunyikan selama basket, hitungan waktu tunggu yang lebih ringan, dan jam datang murid yang lebih tersebar). Uji cerita penuh, gerbang pagi hari, dan kehadiran NPC diulang sesudah itu, dan GitHub menjalankan lagi uji paket serta uji cerita sebelum draf rilis dibuat.

| Bagian | Yang dijalankan | Jenis | Hasil |
|---|---|---|---|
| Story Mode | Episode 1 dari pemain baru sampai tamat, 5 kali; 31 misi masing-masing dimulai dari simpanannya sendiri; pemain acak | Browser | Tamat, tidak ada yang tersendat |
| Quest sampingan | 9 quest dari diminta sampai selesai, lalu diminta lagi | Browser | Semua selesai, hadiahnya sekali |
| Story Mode, aplikasi ditutup | 37 kali ditutup atau dimatikan mendadak dalam satu permainan | Browser | Tamat, tidak ada yang tersendat |
| Free Mode | Pemain acak 4 menit: toko, menu, angkutan, percakapan | Browser | Tidak ada galat, posisi dan uang wajar |
| Simpan dan muat | Simpanan format lama, main ulang, tujuh keadaan dari dokumen audit | Browser | Terbaca dan lanjut, simpanan utama tidak tersentuh oleh ulangan |
| NPC | Kehadiran semua orang sepanjang hari di kedua mode | Otomatis | Semua hadir menurut jadwalnya dan pulang pada waktunya |
| Beban pagi hari | Waktu hitung per langkah di depan gerbang jam 06.36, versi lama dan baru, di komputer | Otomatis | Rata-rata 1,64 menjadi 1,71 ms, p95 2,10 menjadi 2,00 ms. Praktis sama walau murid yang masuk bertambah 12. Angka di HP belum diukur |
| Tas dan makanan | Pesan, makan setengah, bungkus, tinggalkan, ambil lagi, muat ulang | Otomatis | Tidak ada yang hilang atau berlipat |
| Uang dan kerja | Belanja dapur berulang, batal pesanan, ketukan ganda, antar paket kurir terputus | Otomatis | Buku kas cocok, upah dibayar sekali |
| Kendaraan | Menghentikan dan naik angkot, lewat di depan gerbang saat misi gerbang aktif | Browser | Tidak memicu adegan |
| Bangunan | Jam buka 47 toko di setiap jam (374 pemeriksaan), tombol kasir dari depan dan samping, masuk ke semua toko | Otomatis | Semua buka sesuai jadwal dan tombol utamanya benar |
| Waktu | Tidur, tidur siang, lewati waktu, akhir pekan, 17.920 keadaan misi | Otomatis dan browser | Jam tidak pernah mundur di luar adegan |
| Dialog | 408 langkah adegan, tombol kembali Android ditekan acak di tengah dialog | Browser | Tidak ada dialog yang terputus |

Tujuh keadaan simpan dan muat dari dokumen audit:

| Keadaan | Diuji dengan |
|---|---|
| Sebelum misi dimulai | 31 misi dimuat satu per satu dari simpanan di awalnya, dibuat dengan versi 1.0.5 |
| Selama misi berjalan | Aplikasi ditutup di sembarang saat, 37 kali |
| Sesudah satu tujuan selesai | Patungan dimuat sesudah satu dan dua bantuan terkumpul, lalu diselesaikan |
| Saat dialog aktif | Simpanan diperiksa di 408 langkah; sidang ditutup di langkah ke-45 |
| Saat di dalam bangunan | Ditutup di kelas, Ruang BK, ruang Kepala Sekolah, dan rumah |
| Sesudah misi selesai | Simpanan sesudah tiap misi dimuat dan dilanjutkan |
| Saat episode berikutnya terbuka | Dimuat sesudah tamat: main bebas, layar episode menampilkan Episode 1 selesai |

## F. Status akhir

22 temuan: **FIXED, NOT DEVICE-VERIFIED**. 2 temuan (STORY-023 dan STORY-024): **UNABLE TO REPRODUCE**, pengamannya sudah dipasang.

Laporan ini tidak menyatakan Story Mode bebas bug. Yang bisa dinyatakan: Episode 1 bisa diselesaikan dari awal sampai tamat di browser, dan semua keadaan rusak yang ditemukan di atas sudah diulang pada versi baru tanpa muncul lagi. Kepastian di HP menunggu dimainkan di GT 20 Pro dan HOT 60i.
