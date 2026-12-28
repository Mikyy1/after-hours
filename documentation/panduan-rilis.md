# Panduan rilis

## Pembaruan game, tanpa APK baru

Berlaku untuk semua yang ada di folder `game/`: JavaScript, episode, cerita, karakter, gambar, model, suara, dan tampilan.

1. **Ubah game.** Letakkan perubahan di `game/`. Nama berkas hanya boleh huruf, angka, `-`, `_`, dan titik di tengah.
2. **Isi `game/versi.json`.**

   ```json
   {
     "versi": "1.0.1",
     "native": 1,
     "wajib": false,
     "catatan": ["Episode 2 bisa dimainkan", "Perbaikan bug saat hujan"]
   }
   ```

   | Kolom | Arti |
   | --- | --- |
   | `versi` | Harus lebih tinggi dari yang terakhir terbit. |
   | `native` | Versi aplikasi paling rendah yang bisa menjalankan isi ini. Biarkan kalau tidak menyentuh folder `android/`. |
   | `wajib` | Tanda bahwa pembaruan ini penting. Pemain tetap tidak dipaksa berhenti bermain. |
   | `catatan` | Dibaca pemain di Pengaturan > Pembaruan. |

3. **Simpan ke `main`.** Workflow **Siapkan rilis** jalan sendiri begitu `versi.json` berubah. Isinya: uji mesin pembaruan, uji main di Chrome tanpa internet (termasuk simpanan lama), pengemasan, tanda tangan, APK baru untuk pemain baru, dan percobaan buka APK di emulator.
4. **Setujui.** Di **Releases** ada draf `v1.0.1`. Periksa, tekan **Edit**, lalu **Publish release**. Tanpa langkah ini tidak ada yang sampai ke pemain.
5. **Selesai.** Workflow **Terbitkan manifes** mengunduh rilisnya seperti pemain, mencocokkan tanda tangan dan sidik jarinya, menandainya sebagai rilis terbaru, dan menyimpan manifesnya. **Halaman dan manifes** lalu memasangnya ke GitHub Pages dan memeriksa hasilnya sekali lagi. Aplikasi pemain melihatnya saat dibuka berikutnya, paling lambat sekitar sepuluh menit karena GitHub Pages menyimpan salinan sementara.

Kalau salah satu langkah merah, tidak ada yang berubah di HP pemain. Buka langkah yang merah untuk membaca sebabnya, betulkan, lalu simpan lagi. Draf lama dengan nomor yang sama diganti.

## Menarik pembaruan yang ternyata bermasalah

Terbitkan nomor yang lebih tinggi dengan isi yang sudah dibetulkan (atau isi lama). Jangan menghapus rilis: manifes yang sudah beredar masih menunjuk ke sana.

HP yang gagal menjalankan versi baru mengembalikan dirinya sendiri ke versi sebelumnya dan tidak mencobanya lagi, tetapi tetap menerima nomor berikutnya.

## Kapan APK baru dibutuhkan

Hanya kalau folder `android/` berubah dan game membutuhkannya: izin Android baru, kode Kotlin, atau pustaka Android.

1. Naikkan `versiNative` di `android/app/build.gradle.kts`.
2. Di `game/versi.json`, isi `native` dengan angka yang sama kalau isi game memang butuh aplikasi baru itu. Kalau tidak butuh, biarkan supaya pemain dengan APK lama tetap kebagian pembaruan.
3. Rilis seperti biasa. APK barunya ikut di halaman rilis.

Pemain dengan APK lama melihat "Versi ini butuh aplikasi baru" dan tombol ke halaman unduhan. APK dipasang di atas yang lama, simpanan tetap ada. Jangan mencopot aplikasi lama dulu, karena itu menghapus simpanan.

## Mengubah bentuk simpanan

Simpanan lama harus selalu terbaca oleh versi baru.

- Sebelum versi baru dijalankan pertama kali, aplikasi menyalin `saves/` ke `saves/backup/<versi lama>_ke_<versi baru>/`.
- Perubahan bentuk dilakukan di `Game.load` (`game/js/game.js`): baca bentuk lama, isi yang kurang dengan nilai awal, jangan membuang kolom yang tidak dikenal.
- Kalau versi baru tidak pernah sampai siap dimainkan, salinan itu dikembalikan otomatis bersama versi lamanya.
- Tambahkan contoh simpanan bentuk lama ke `uji/simpanan-lama.json` berikut nilai yang harus tetap sama. Rilis ditolak kalau ada yang berubah.
