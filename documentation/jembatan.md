# Pesan antara game dan aplikasi

Aplikasi menyuntikkan `window.AHApp` hanya untuk alamat `https://appassets.androidplatform.net` (WebMessageListener dari AndroidX WebKit). Di browser biasa objek itu tidak ada dan `game/js/app.js` tidak melakukan apa-apa.

Pesannya teks JSON. Pesan dengan `i` meminta balasan; balasannya memakai `t` dan `i` yang sama.

Isi game bisa diperbarui tanpa APK baru, jadi aturan ini harus dijaga: jangan mengubah arti pesan yang sudah ada. Pesan baru yang butuh kode Kotlin berarti `versiNative` naik.

## Dari game ke aplikasi

| `t` | Isi | Guna |
| --- | --- | --- |
| `simpan` | `k`, `v`, `n` | Salin satu kunci simpanan ke `files/saves`. `n` nomor urut yang selalu naik. |
| `hapus` | `k`, `n` | Hapus satu kunci simpanan. |
| `muat` | `x`, `y`, `w`, `h`, `W`, `H` | Kotak logo di layar muat, tempat logo intro mendarat. |
| `maju` | `p` | Kemajuan muat, 0 sampai 100. |
| `siap` | `ms` | Game sudah bisa dimainkan. Versi ini dianggap sehat. |
| `gagal` | `pesan`, `pasti` | Kesalahan sebelum siap. `pasti: 1` berarti game tidak akan pernah siap. |
| `perbarui` | `a`, `v` | `keadaan`, `periksa`, `unduh`, `batal`, `terapkan`, `otomatis` (`wifi`, `semua`, `manual`). |
| `keluar` | `tanya` | Tutup aplikasi. Dengan `tanya`, tekan kembali dua kali. |
| `salin` | `i`, `v` | Tulis ke papan klip. Balasan `ok`. |
| `tempel` | `i` | Baca papan klip. Balasan `v`. Hanya dipakai saat pemain menekan Tempel. |
| `bagikan` | `v` | Bagikan teks ke aplikasi lain. |
| `buka` | `url` | Buka halaman rilis game ini di browser. Alamat lain diabaikan. |
| `layar` | `nyala`, `hz` | Layar tetap menyala, dan laju penyegaran yang diinginkan. |
| `perangkat` | `i` | Model, chip, suhu baterai, status panas, RAM, Hz. Untuk Rekam performa. |
| `catat` | `v` | Tulis satu baris ke catatan aplikasi. |
| `catatan` | `i` | Isi catatan aplikasi. Balasan `v`. |

## Dari aplikasi ke game

| `t` | Isi | Guna |
| --- | --- | --- |
| `perbarui` | `k` | Keadaan pembaruan lengkap (`tahap`, `kini`, `baru`, `ukuran`, `terunduh`, `catatan`, `sebab`, …). |
| `kembali` | | Tombol kembali Android ditekan. |
| `tepi` | `kiri`, `kanan` | Lebar lubang kamera dalam piksel CSS. |
| `papan` | `tinggi` | Tinggi papan ketik dalam piksel CSS, 0 kalau tertutup. |

## Alamat khusus

- `/game/<versi>/…` isi versi yang sedang dijalankan. Versi lain tidak bisa dibuka.
- `/simpanan/semua.json` semua simpanan dari `files/saves`, dibaca `app.js` sebelum game dimulai.

Permintaan ke alamat lain ditolak aplikasi, dan jaringan WebView dimatikan.

## Simpanan

Game tetap menulis ke `localStorage` seperti di browser. `app.js` menyalin tiap tulisan berkunci `jamkosong.*` ke aplikasi saat itu juga. Saat dibuka, nomor urut keduanya dibandingkan dan yang lebih baru menang, jadi permainan tetap ada walau aplikasi dimatikan mendadak tepat setelah menyimpan.
