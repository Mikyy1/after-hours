# AFTER HOURS

Game simulasi kehidupan Indonesia. Repo ini berisi gamenya, aplikasi Android-nya, dan sistem yang mengirim pembaruan ke HP pemain.

Pemain memasang APK satu kali. Setelah itu isi game (cerita, episode, gambar, tampilan, perbaikan bug) diperbarui dari dalam game, dan simpanan mereka tidak berubah.

## Menerbitkan pembaruan game

Tidak perlu membuat APK baru.

1. Ubah isi folder `game/`.
2. Di `game/versi.json`, naikkan `versi` (misalnya `1.0.0` jadi `1.0.1`) dan tulis `catatan` yang akan dibaca pemain. Simpan ke cabang `main`.
3. GitHub menguji, mengemas, dan menandatangani sendiri. Tunggu sampai workflow **Siapkan rilis** hijau di tab Actions.
4. Buka **Releases**, periksa drafnya, tekan **Edit**, lalu **Publish release**. Mulai saat itu pemain menerima pembaruannya.

Penjelasan lebih lengkap, termasuk kapan APK baru memang dibutuhkan: [documentation/panduan-rilis.md](documentation/panduan-rilis.md).

## Isi repo

| Folder | Isi |
| --- | --- |
| `game/` | Game lengkap (HTML, CSS, JavaScript, gambar, huruf). Folder inilah yang dikemas dan dikirim ke pemain. |
| `android/` | Proyek Android Studio. `app` aplikasinya, `inti` mesin pembaruan dan simpanan, `alat` pengemas dan penanda tangan. |
| `manifest/` | `latest.json`, petunjuk versi terbaru yang dibaca aplikasi. Diisi otomatis. |
| `public/` | Halaman unduhan untuk pemain baru. |
| `uji/` | Uji otomatis di Chrome dan emulator Android. |
| `documentation/` | Dokumentasi. |

## Dokumentasi

- [Pengaturan awal](documentation/pengaturan-awal.md): kunci, repo publik, dan GitHub Pages. Cukup sekali.
- [Panduan rilis](documentation/panduan-rilis.md)
- [Cara kerja pembaruan](documentation/update-system.md)
- [Pesan antara game dan aplikasi](documentation/jembatan.md)
- [Pengujian](documentation/pengujian.md): apa yang sudah diuji otomatis dan apa yang harus dicoba di HP.
- [Audit Story Mode](documentation/audit-cerita.md): peta sistem cerita, 24 temuan, perbaikannya, dan apa yang belum diuji.
- [Performa](documentation/performa.md): penyebab FPS rendah di HOT 60i, apa yang diubah, dan cara mengukur di HP.

## Menjalankan di komputer

- Game saja: `npx serve game`, lalu buka di Chrome.
- Aplikasi: buka folder `android/` di Android Studio, pilih modul `app`, lalu Run. Varian `release` butuh kunci; varian `uji` tidak.

Huruf Sora dan Plus Jakarta Sans berlisensi SIL Open Font License 1.1 (`game/font/LISENSI.txt`).
