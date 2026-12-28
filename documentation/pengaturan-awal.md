# Pengaturan awal

Dilakukan sekali saja. Semua bisa dari browser HP.

## 1. Pasang kunci rahasia

Kunci ini membuktikan bahwa APK dan pembaruan benar-benar dari pemilik game. Isinya satu baris teks panjang di file `AH_KUNCI.txt`.

1. Buka repo di GitHub, lalu **Settings > Secrets and variables > Actions**.
2. Tekan **New repository secret**.
3. Name: `AH_KUNCI`. Secret: tempel seluruh isi file kunci. Tekan **Add secret**.

Simpan juga file kuncinya di tempat aman (Google Drive pribadi atau pengelola kata sandi).

- Kalau hilang, APK berikutnya tidak bisa dipasang di atas yang lama dan pembaruan tidak bisa ditandatangani lagi. Semua pemain harus memasang ulang.
- Kalau bocor, orang lain bisa membuat pembaruan palsu. Jangan pernah menaruhnya di dalam repo, chat grup, atau game.

Isi secret adalah base64 dari JSON berikut:

| Nama | Isi |
| --- | --- |
| `ed25519` | Kunci rahasia Ed25519 (PKCS#8, base64) untuk manifes. Pasangannya ada di `android/kunci-publik.txt`. |
| `keystore` | Keystore PKCS#12 (base64) untuk menandatangani APK. |
| `sandi`, `alias` | Kata sandi dan nama kunci di dalam keystore. |

## 2. Jadikan repo publik

Aplikasi mengunduh pembaruan tanpa login, dan GitHub hanya mengizinkan itu dari repo publik.

**Settings > General**, turun ke **Danger Zone**, lalu **Change repository visibility > Make public**.

Yang menjadi terlihat orang: isi folder `game/`, kode aplikasi, dan riwayat perubahannya. Kunci rahasia di Secrets tetap tersembunyi. Isi game memang selalu bisa dibuka oleh siapa pun yang memegang APK-nya.

## 3. Nyalakan GitHub Pages

**Settings > Pages**, bagian **Source** pilih **GitHub Actions**.

Selama Pages belum menyala, aplikasi tetap bisa memperbarui diri lewat jalur cadangan (`latest.json` di rilis terbaru). Bedanya, halaman unduhan untuk pemain baru belum ada.

## 4. Terbitkan rilis pertama

1. Tab **Actions > Siapkan rilis > Run workflow** (kalau belum jalan sendiri).
2. Setelah hijau, buka **Releases**, periksa draf `v1.0.0`, tekan **Edit**, lalu **Publish release**.
3. Workflow **Terbitkan manifes** lalu **Halaman dan manifes** jalan sendiri. Setelah keduanya hijau, halaman unduhannya ada di `https://mikyy1.github.io/after-hours/`.

## Pindah repo

Alamat repo ditulis di satu tempat: `repoRilis` di `android/app/build.gradle.kts`. Mengubahnya berarti membuat APK baru, karena APK yang sudah terpasang tetap bertanya ke alamat lama. GitHub mengalihkan alamat rilis kalau repo hanya diganti nama, jadi APK lama masih menemukan pembaruan lewat jalur cadangan selama nama lamanya tidak dipakai repo lain.
