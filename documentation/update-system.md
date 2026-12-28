# Cara kerja pembaruan

```mermaid
flowchart LR
  G[game/] -->|Siapkan rilis| D[Draf rilis]
  D -->|Publish release| R[GitHub Releases<br>ZIP + daftar berkas]
  R -->|Terbitkan manifes, lalu Halaman dan manifes| P[GitHub Pages<br>latest.json]
  P -->|1. tanya| A[Aplikasi]
  R -->|2. unduh yang berubah| A
  A -->|3. periksa, susun terpisah| V[versi baru menunggu]
  V -->|4. game dibuka lagi| M[versi baru jalan]
  M -.->|gagal siap| L[kembali ke versi lama]
```

Tidak ada server sendiri, basis data, atau layanan lain. Game selalu dimuat dari penyimpanan HP; internet hanya dipakai untuk memeriksa dan mengunduh.

## Penyimpanan di HP

```
files/
├── game/
│   ├── versions/1.0.0/ 1.0.1/     isi game, tidak pernah diubah setelah terpasang
│   ├── staging/                   unduhan dan bongkaran yang belum selesai
│   └── active_version.json        versi aktif, sebelumnya, yang menunggu, dan yang pernah gagal
├── saves/
│   ├── story/  free/  settings/   simpanan pemain
│   ├── backup/                    salinan sebelum tiap pergantian versi (tiga terakhir)
│   └── index.json                 nomor urut tulisan terakhir
└── cache/                         manifes terakhir dan catatan kejadian
```

Versi pertama berasal dari dalam APK, jadi game langsung bisa dimainkan tanpa internet.

## Manifes

`latest.json` diambil dari GitHub Pages. Kalau tidak bisa, dari `releases/latest/download/latest.json`.

```json
{
  "format": 1,
  "key_id": "ah1",
  "algorithm": "Ed25519",
  "signature": "…",
  "manifest": "{\"game_id\":\"after-hours\",\"latest_version\":\"1.0.1\", …}"
}
```

`manifest` sengaja berupa teks, karena tanda tangannya dihitung atas teks itu huruf demi huruf. Isinya:

| Kolom | Isi |
| --- | --- |
| `game_id`, `game_name` | Penanda game. |
| `latest_version`, `release_tag`, `published_at` | Versi terbaru. |
| `minimum_native_version` | Versi aplikasi paling rendah. |
| `download_url`, `package_size`, `sha256` | Paket ZIP lengkap. |
| `files_url`, `files_size`, `files_sha256` | Daftar berkas: jalur, ukuran, SHA-256, dan letaknya di dalam ZIP. |
| `mandatory`, `release_notes`, `page_url` | Untuk ditampilkan ke pemain. |

Tanda tangan diperiksa sebelum satu kolom pun dipercaya, memakai kunci publik yang tertanam di APK (`android/kunci-publik.txt`). Sidik jari ZIP dan daftar berkas ada di dalam teks yang ditandatangani, dan sidik jari tiap berkas ada di dalam daftar. Jadi satu huruf yang berubah di mana pun akan ketahuan.

## Mengunduh

- **Yang berubah saja.** Aplikasi membandingkan daftar baru dengan berkas di HP. Yang sama disalin (sambil dicocokkan sidik jarinya), yang berbeda diambil langsung dari potongan ZIP di GitHub Releases lewat HTTP Range.
- **Paket utuh** dipakai kalau server tidak memberi potongan, atau kalau yang berubah lebih dari 70 persen.
- Unduhan yang terputus dilanjutkan, termasuk setelah aplikasi ditutup. Sambungan yang gagal diulang dengan jeda makin panjang.
- Secara bawaan otomatis di Wi-Fi. Di data seluler pemain ditanya dulu. Bisa diubah di Pengaturan > Pembaruan.
- Dibuka-tutup dalam sepuluh menit tidak bertanya ke server lagi, dan pertanyaan berikutnya memakai ETag.

## Memasang dan mengaktifkan

1. Isi versi baru disusun di `staging/`.
2. Semua berkas dicocokkan sekali lagi. Isi yang kurang, lebih, atau berbeda ditolak.
3. Foldernya dipindah ke `versions/` dengan satu kali ganti nama, lalu dicatat sebagai menunggu. Versi yang sedang dimainkan tidak disentuh.
4. Saat game dibuka lagi (atau pemain menekan **Pasang sekarang** di halaman depan): simpanan dicadangkan, `active_version.json` diganti secara atomik, lalu game dimuat.
5. Versi baru berstatus percobaan sampai game melapor siap. Setelah itu versi yang lebih lama dari versi sebelumnya dihapus.

## Kembali ke versi lama

Terjadi otomatis kalau versi percobaan:

- melapor gagal mulai, atau modulnya salah tulis,
- membuat mesin WebView berhenti saat memuat,
- tidak siap dalam 150 detik selama aplikasi tampil, atau
- dua kali dibuka tanpa pernah siap.

Versi lama diaktifkan lagi, simpanan dikembalikan dari cadangan, dan sebabnya dicatat. Versi yang gagal tidak diunduh lagi diam-diam; pemain bisa mencobanya lagi dari Pengaturan > Pembaruan.

## Keadaan di layar

| Kode | Judul di layar |
| --- | --- |
| `memeriksa` | Memeriksa pembaruan |
| `terbaru` | Sudah versi terbaru |
| `tersedia` | Versi … tersedia |
| `mengunduh` | Mengunduh versi … |
| `memverifikasi` | Memeriksa file |
| `memasang` | Memasang versi … |
| `siap` | Versi … siap |
| `berhasil` | Berhasil diperbarui |
| `gagal` | Versi … belum terpasang (dengan sebabnya) |
| `dikembalikan` | Versi … dibatalkan |
| `luring` | Sedang offline |
| `perlu-apk` | Versi … butuh aplikasi baru |

Kodenya ada di `android/inti` (mesin) dan `game/js/pembaruan.js` (tampilan).

## Mencari sebab masalah

Aplikasi mencatat pergantian versi, pembaruan yang gagal, dan kesalahan WebView di `files/cache/catatan.txt`. Pemain bisa menyalinnya dari Pengaturan > Pembaruan. Catatan ini tidak pernah dikirim sendiri.
