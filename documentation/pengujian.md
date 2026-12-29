# Pengujian

## Yang diuji otomatis

**Mesin pembaruan** (`android/alat/src/test`, 33 uji, tiap kali kode berubah). Memakai GitHub tiruan di komputer, lengkap dengan pengalihan dan gangguan: update 1.0.0 ke 1.0.1, tidak ada update, sambungan putus lalu dilanjutkan, ZIP rusak, checksum salah, tanda tangan palsu, manifes rusak atau hilang, GitHub mati, tanpa internet, penyimpanan kurang, dibatalkan pemain, aktivasi gagal, rollback, dan simpanan sebelum serta sesudah semuanya.

**Penyesuai kualitas** (`uji/uji-laju.mjs`, sebelum tiap rilis). Kualitas adaptif dijalankan pada belasan HP tiruan, termasuk yang meniru rekaman GT 20 Pro. Ini menjaga perilakunya tidak mundur, bukan bukti kelancaran di HP asli.

**Paket game** (`uji/uji-paket.mjs`, sebelum tiap rilis). Game dijalankan di Chrome dengan semua alamat internet diputus dan aturan keamanan yang sama seperti di aplikasi: semua berkas ada, tidak ada alamat luar, tembok dan cahaya benar-benar sampai ke mesin gambar, simpanan lama terbaca dengan nilai yang sama, Story Mode dan Free Mode bisa dimulai dan tersimpan, semua orang datang sesuai jadwal di pagi yang berjalan biasa, beban titik GPU wajar, delapan tingkat kualitas adaptif bisa digambar, dan alat ukur per bagian selesai.

**Story Mode** (`uji/uji-cerita.mjs`, sebelum tiap rilis). Pemain otomatis memainkan seluruh Episode 1 dari pemain baru sampai tamat memakai stik, tombol, dialog, dan minigame yang sama dengan pemain. Setelah itu keadaan yang dulu merusak cerita diulang: aplikasi ditutup di tengah adegan, duduk sebelum bel, kerja kantin terpotong, sekolah tutup, bantuan gagal, cerita bergeser ke Senin, gerbang pagi hari, basket, dan petunjuk semua misi di setiap jam. Temuan dan perbaikannya ada di [audit-cerita.md](audit-cerita.md). Ini uji di browser tanpa layar, bukan bukti di HP.

**Aplikasi Android** (`uji/uji-emulator.mjs`, tombol **Actions > APK > Run workflow**). APK dipasang di emulator Android 14, dibagi ke tiga mesin supaya selesai dalam sekitar dua puluh menit:

| Bagian | Yang diperiksa |
| --- | --- |
| A | Pemasangan pertama, intro, WebGL 2.0, layar mendatar, bahan dan cahaya, susunan folder. |
| B | Sentuhan sungguhan pada menu, tongkat gerak, dan kamera; papan ketik. |
| C | Simpanan kedua mode ditulis ke berkas aplikasi. |
| D | Pindah aplikasi, suara berhenti dan kembali tanpa dobel, tombol kembali. |
| E | WebGL kehilangan konteks. |
| F | Ditutup dan dibuka lagi tanpa internet, kedua mode dimainkan dari simpanan lama. |
| G | Update normal: tanda tangan palsu ditolak, hanya yang berubah diunduh, versi aktif tidak disentuh, simpanan sama. |
| H | Update yang modulnya salah tulis: dikembalikan otomatis. |
| I | Update yang sempat merusak simpanan: versi dan simpanan dikembalikan. |
| J | Aplikasi dimatikan di tengah unduhan, lalu dilanjutkan. |
| K | Mesin WebView berhenti mendadak. |
| L | Penyimpanan HP penuh. |
| M | APK rilis: terbuka, tidak bisa di-debug, dan datanya tidak bisa dibaca dari luar. |
| N | Ukur per bagian selesai tanpa merusak gambar, dan tombol Salin sampai ke papan klip HP. |

Foto layar dan ringkasan tiap bagian ada di halaman run itu, bagian **Artifacts**.

Hal yang perlu diketahui saat membaca hasilnya:

- Emulator menggambar dengan CPU, sekitar satu gambar per detik. Angka kecepatannya tidak mewakili HP mana pun, dan satu ketukan kadang perlu diulang.
- WebView di emulator versi 113, lebih tua daripada yang ada di HP sekarang. Jadi fitur yang dipakai game juga tersedia di WebView yang lebih baru.
- Layanan Google Play di emulator dimatikan selama uji. Pada menit pertama ia memulai ulang dirinya, dan Android ikut mematikan aplikasi yang sedang memakai salah satu layanannya.

Terakhir lulus semua: versi 1.0.2, 29 Desember 2026 (bagian A sampai N, uji mesin pembaruan, dan paket game di Chrome).

## Yang hanya bisa diuji di HP

HP target: Infinix GT 20 Pro. HP kedua: Infinix HOT 60i. Hasil rekaman performa keduanya ada di [performa.md](performa.md). Butir di bawah yang belum diberi keterangan berarti belum pernah dilaporkan.

1. APK terpasang dan intro logonya halus, dengan suara.
2. Layar penuh mendatar, tidak ada tombol yang tertutup lubang kamera (coba kedua arah).
3. Simpanan dari versi Claude masuk lewat **Pengaturan > Permainan > Pasang simpanan**.
4. Suara berhenti saat pindah aplikasi atau layar dikunci, dan kembali tanpa dobel.
5. Tombol atau gerakan kembali: menutup menu, dan dua kali di halaman depan untuk keluar.
6. Mode pesawat: Story Mode dan Free Mode bisa dimainkan.
7. Update dari satu versi ke versi berikutnya, simpanan tetap.
8. **Rekam performa** (Pengaturan > Grafis): naik motor di jalan besar, lalu di barbershop menghadap cermin. Hasilnya memuat FPS, jarak frame, tunda sentuh, suhu baterai, RAM, dan waktu muat.
9. Main 20 menit tanpa henti, lalu rekam sekali lagi untuk membandingkan suhu dan FPS.
