package id.afterhours.alat

import id.afterhours.inti.Jaringan
import id.afterhours.inti.Otomatis
import id.afterhours.inti.Sebab
import id.afterhours.inti.Tahap
import id.afterhours.inti.Versi
import id.afterhours.inti.sha256
import java.io.File
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test

class PembaruanTest {
    private val v100 = Versi(1, 0, 0)
    private val v101 = Versi(1, 0, 1)
    private val v102 = Versi(1, 0, 2)

    private fun uji(m: Meja = Meja(), blok: Meja.() -> Unit) = m.use(blok)

    private fun ubahCerita(teks: String): (MutableMap<String, ByteArray>) -> Unit = { it["js/cerita.js"] = teks.repeat(2500).toByteArray() }

    @Test fun `update 1_0_0 ke 1_0_1 hanya mengunduh yang berubah`() = uji {
        val g = gudang()
        assertEquals(v100, g.mulai()); g.lulus(v100)
        val h = rilis(game("1.0.1", ubah = ubahCerita("dua")))
        val p = pembaruan(g)
        p.buka(v100); assertTrue(p.tungguSelesai())
        assertEquals(Tahap.SIAP, p.keadaan.tahap)
        assertEquals(listOf(Tahap.DIAM, Tahap.MEMERIKSA, Tahap.TERSEDIA, Tahap.MENGUNDUH, Tahap.MEMVERIFIKASI, Tahap.MEMASANG, Tahap.SIAP), tahap())
        assertTrue("diunduh ${github.terkirim.get()} dari ${h.zip.size}", github.terkirim.get() < h.zip.size / 10)
        assertEquals("versi aktif tidak boleh berganti selagi dimainkan", v100, g.baca().aktif)

        // game dibuka kembali
        val g2 = gudang()
        assertEquals(v101, g2.mulai())
        assertTrue(samaPersis(v101, g2, h))
        g2.lulus(v101)
        assertEquals(v100, g2.baca().sebelum)
        assertTrue("versi sebelumnya dipertahankan", g2.utuh(v100, true))
        riwayat.clear()
        val p2 = pembaruan(g2)
        jam += 3_600_000
        p2.buka(v101); assertTrue(p2.tungguSelesai())
        assertEquals(Tahap.BERHASIL, p2.keadaan.tahap)
        assertEquals(listOf("Isi versi 1.0.1"), p2.keadaan.catatan)
        assertNull("kabar hanya sekali", g2.baca().kabar)
    }

    @Test fun `paket utuh dipakai kalau server tidak memberi potongan`() = uji {
        val g = gudang(); g.mulai(); g.lulus(v100)
        val h = rilis(game("1.0.1", ubah = ubahCerita("dua")))
        github.tanpaRentang = true
        val p = pembaruan(g); p.buka(v100); assertTrue(p.tungguSelesai())
        assertEquals(Tahap.SIAP, p.keadaan.tahap)
        assertTrue(samaPersis(v101, gudang().also { it.mulai() }, h))
    }

    @Test fun `tidak ada pembaruan`() = uji {
        val g = gudang(); g.mulai()
        rilis(folderBawaan)
        val p = pembaruan(g); p.buka(v100); assertTrue(p.tungguSelesai())
        assertEquals(Tahap.TERBARU, p.keadaan.tahap)
        assertTrue(g.terpasang() == listOf(v100))
        // dibuka lagi tak lama kemudian: tidak bertanya ke server lagi
        val n = github.permintaan.size
        val p2 = pembaruan(gudang()); p2.buka(v100); assertTrue(p2.tungguSelesai())
        assertEquals(n, github.permintaan.size)
        assertEquals(Tahap.TERBARU, p2.keadaan.tahap)
        // setelah jedanya lewat: bertanya, tapi server cukup menjawab "belum berubah"
        jam += 11 * 60_000
        val p3 = pembaruan(gudang()); p3.buka(v100); assertTrue(p3.tungguSelesai())
        assertEquals(n + 1, github.permintaan.size)
        assertEquals(Tahap.TERBARU, p3.keadaan.tahap)
    }

    @Test fun `unduhan terputus dilanjutkan, bukan diulang`() = uji {
        val g = gudang(); g.mulai(); g.lulus(v100)
        val h = rilis(game("1.0.1") { m -> repeat(24) { m["tex/f$it.webp"] = kotlin.random.Random(it + 99).nextBytes(30_000) } })
        github.putusSetelah = 90_000; github.putusKali.set(3)
        val p = pembaruan(g); p.buka(v100); assertTrue(p.tungguSelesai())
        assertEquals(p.keadaan.pesan, Tahap.SIAP, p.keadaan.tahap)
        assertTrue(samaPersis(v101, gudang().also { it.mulai() }, h))
        val lanjut = github.permintaan.filter { it.contains(".zip bytes=") }
        assertTrue("harus melanjutkan dari tengah: $lanjut", lanjut.any { !it.contains("bytes=0-") })
        assertTrue("tidak mengulang dari nol: ${github.terkirim.get()}", github.terkirim.get() < h.zip.size * 1.2)
    }

    @Test fun `koneksi mati di tengah lalu dilanjutkan sesudah aplikasi dibuka lagi`() = uji {
        val g = gudang(); g.mulai(); g.lulus(v100)
        val h = rilis(game("1.0.1") { m -> repeat(24) { m["tex/f$it.webp"] = kotlin.random.Random(it + 99).nextBytes(30_000) } })
        github.putusSetelah = 0; github.putusKali.set(1000)
        val p = pembaruan(g); p.buka(v100); assertTrue(p.tungguSelesai())
        assertEquals(Tahap.GAGAL, p.keadaan.tahap); assertEquals(Sebab.JARINGAN, p.keadaan.sebab)
        github.putusSetelah = 200_000; github.putusKali.set(4)
        p.unduh(); assertTrue(p.tungguSelesai())
        github.putusSetelah = 0; github.putusKali.set(0)
        val g2 = gudang(); assertEquals(if (p.keadaan.tahap == Tahap.SIAP) v101 else v100, g2.mulai())
        val p2 = pembaruan(g2); jam += 3_600_000; p2.buka(g2.baca().aktif!!); assertTrue(p2.tungguSelesai())
        val g3 = gudang(); assertEquals(v101, g3.mulai()); assertTrue(samaPersis(v101, g3, h))
    }

    @Test fun `ZIP rusak ditolak dan versi aktif tidak tersentuh`() = uji {
        val g = gudang(); g.mulai(); g.lulus(v100)
        rilis(game("1.0.1", ubah = ubahCerita("dua")), rusak = { b -> b.copyOf().also { for (i in 0 until b.size step 97) it[i] = (it[i] + 1).toByte() } })
        val p = pembaruan(g); p.buka(v100); assertTrue(p.tungguSelesai())
        assertEquals(Tahap.GAGAL, p.keadaan.tahap); assertEquals(Sebab.PAKET, p.keadaan.sebab)
        assertEquals(v100, gudang().mulai()); assertTrue(g.utuh(v100, true)); assertFalse(g.folder(v101).exists())
        // jalur paket utuh juga
        github.tanpaRentang = true
        p.unduh(); assertTrue(p.tungguSelesai())
        assertEquals(Tahap.GAGAL, p.keadaan.tahap); assertEquals(Sebab.PAKET, p.keadaan.sebab)
        assertFalse(g.folder(v101).exists())
    }

    @Test fun `checksum di manifes salah`() = uji {
        val g = gudang(); g.mulai(); g.lulus(v100)
        github.tanpaRentang = true
        rilis(game("1.0.1", ubah = ubahCerita("dua")), ubahManifes = { it.replace(Regex("\"sha256\":\"[0-9a-f]{64}\""), "\"sha256\":\"${"0".repeat(64)}\"") })
        val p = pembaruan(g); p.buka(v100); assertTrue(p.tungguSelesai())
        assertEquals(Tahap.GAGAL, p.keadaan.tahap); assertEquals(Sebab.PAKET, p.keadaan.sebab)
        assertTrue(p.keadaan.pesan, p.keadaan.pesan.contains("sidik jari"))
        assertEquals(v100, gudang().mulai())
    }

    @Test fun `tanda tangan salah atau manifes diubah orang`() = uji {
        val g = gudang(); g.mulai(); g.lulus(v100)
        rilis(game("1.0.1", ubah = ubahCerita("dua")), rahasia = Ed25519.buat().rahasia)
        val p = pembaruan(g); p.buka(v100); assertTrue(p.tungguSelesai())
        assertEquals(Tahap.GAGAL, p.keadaan.tahap); assertEquals(Sebab.TANDA_TANGAN, p.keadaan.sebab)
        assertFalse("paketnya tidak boleh sampai diunduh", github.permintaan.any { it.contains("paket.zip") })
        // isi diubah satu angka, tanda tangan asli
        rilis(game("1.0.1", ubah = ubahCerita("dua")))
        for (k in listOf("/pages/latest.json", "/gudang/latest.json")) github.isi[k] = String(github.isi[k]!!).replace("1.0.1", "1.0.9").toByteArray()
        p.periksa(false); assertTrue(p.tungguSelesai())
        assertEquals(Sebab.TANDA_TANGAN, p.keadaan.sebab)
    }

    @Test fun `manifes rusak, kosong, atau hilang`() = uji {
        val g = gudang(); g.mulai()
        val p = pembaruan(g); p.buka(v100); assertTrue(p.tungguSelesai())
        assertEquals(Tahap.GAGAL, p.keadaan.tahap); assertEquals(Sebab.LAYANAN, p.keadaan.sebab) // 404
        for (isi in listOf("", "{", "[]", "{\"format\":1}", "<html>502</html>", "{\"format\":9,\"manifest\":\"{}\"}")) {
            github.isi["/pages/latest.json"] = isi.toByteArray(); github.isi["/gudang/latest.json"] = isi.toByteArray()
            p.periksa(false); assertTrue(p.tungguSelesai())
            assertEquals(isi, Tahap.GAGAL, p.keadaan.tahap); assertEquals(isi, Sebab.MANIFES, p.keadaan.sebab)
        }
        assertEquals(v100, gudang().mulai())
    }

    @Test fun `GitHub Pages mati, manifes diambil dari Releases`() = uji {
        val g = gudang(); g.mulai(); g.lulus(v100)
        rilis(game("1.0.1", ubah = ubahCerita("dua")), di = listOf("/gudang/latest.json"))
        val p = pembaruan(g); p.buka(v100); assertTrue(p.tungguSelesai())
        assertEquals(Tahap.SIAP, p.keadaan.tahap)
    }

    @Test fun `GitHub tidak tersedia`() = uji {
        val g = gudang(); g.mulai(); github.kode = 503
        val p = pembaruan(g); p.buka(v100); assertTrue(p.tungguSelesai())
        assertEquals(Tahap.GAGAL, p.keadaan.tahap); assertEquals(Sebab.LAYANAN, p.keadaan.sebab)
        github.close()
        p.periksa(false); assertTrue(p.tungguSelesai())
        assertEquals(Sebab.JARINGAN, p.keadaan.sebab)
        assertEquals(v100, gudang().mulai())
    }

    @Test fun `tanpa internet`() = uji {
        jaringan = Jaringan.PUTUS
        val g = gudang(); assertEquals(v100, g.mulai())
        val p = pembaruan(g); p.buka(v100); assertTrue(p.tungguSelesai())
        assertEquals(Tahap.LURING, p.keadaan.tahap); assertTrue(github.permintaan.isEmpty())
    }

    @Test fun `penyimpanan tidak cukup`() = uji {
        val g = gudang(); g.mulai(); g.lulus(v100)
        rilis(game("1.0.1", ubah = ubahCerita("dua"))); ruang = 3_000_000
        val p = pembaruan(g); p.buka(v100); assertTrue(p.tungguSelesai())
        assertEquals(Tahap.GAGAL, p.keadaan.tahap); assertEquals(Sebab.RUANG, p.keadaan.sebab)
        ruang = Long.MAX_VALUE / 4
        p.unduh(); assertTrue(p.tungguSelesai()); assertEquals(Tahap.SIAP, p.keadaan.tahap)
    }

    @Test fun `dibatalkan pemain lalu dilanjutkan`() = uji {
        val g = gudang(); g.mulai(); g.lulus(v100)
        rilis(game("1.0.1") { m -> repeat(24) { m["tex/f$it.webp"] = kotlin.random.Random(it + 99).nextBytes(30_000) } }); github.lambat = 12
        val p = pembaruan(g); p.buka(v100)
        while (p.keadaan.tahap != Tahap.MENGUNDUH || p.keadaan.terunduh < 100_000) Thread.sleep(5)
        p.batalkan(); assertTrue(p.tungguSelesai())
        assertEquals(Tahap.TERSEDIA, p.keadaan.tahap); assertNull(p.keadaan.sebab)
        github.lambat = 0
        val n = github.terkirim.get()
        p.unduh(); assertTrue(p.tungguSelesai()); assertEquals(Tahap.SIAP, p.keadaan.tahap)
        assertTrue("sisa saja yang diunduh", github.terkirim.get() - n < 24 * 30_000 - 60_000)
    }

    @Test fun `data seluler menunggu izin, kecuali diatur otomatis di semua jaringan`() = uji {
        jaringan = Jaringan.HEMAT
        val g = gudang(); g.mulai(); g.lulus(v100)
        rilis(game("1.0.1", ubah = ubahCerita("dua")))
        val p = pembaruan(g); p.buka(v100); assertTrue(p.tungguSelesai())
        assertEquals(Tahap.TERSEDIA, p.keadaan.tahap)
        assertTrue(p.keadaan.ukuran in 1..20_000)
        p.aturOtomatis(Otomatis.SEMUA); assertTrue(p.tungguSelesai())
        assertEquals(Tahap.SIAP, p.keadaan.tahap)
        val p2 = pembaruan(gudang()); p2.buka(v100); assertTrue(p2.tungguSelesai())
        assertEquals("pilihannya diingat", Otomatis.SEMUA, p2.keadaan.otomatis)
    }

    @Test fun `versi yang butuh APK baru tidak diunduh`() = uji {
        val g = gudang(); g.mulai()
        rilis(game("1.1.0", native = 2))
        val p = pembaruan(g); p.buka(v100); assertTrue(p.tungguSelesai())
        assertEquals(Tahap.PERLU_APK, p.keadaan.tahap)
        p.unduh(); assertTrue(p.tungguSelesai())
        assertFalse(github.permintaan.any { it.contains("paket.zip") })
    }

    @Test fun `dialihkan ke host asing ditolak`() = uji {
        val g = gudang(); g.mulai()
        rilis(game("1.0.1", ubah = ubahCerita("dua")))
        github.alihkanKe = "http://localhost:${github.alamat.substringAfterLast(':')}/gudang/"
        val p = pembaruan(g); p.buka(v100); assertTrue(p.tungguSelesai())
        assertEquals(Tahap.GAGAL, p.keadaan.tahap); assertEquals(Sebab.LAYANAN, p.keadaan.sebab)
    }

    @Test fun `aktivasi gagal dikembalikan dan tidak dicoba lagi diam-diam`() = uji {
        simpanan.tulis("jamkosong.save", """{"v":8,"nama":"Arga","uang":50000}""", 5)
        val g = gudang(); g.mulai(); g.lulus(v100)
        rilis(game("1.0.1", ubah = ubahCerita("rusak")))
        val p = pembaruan(g); p.buka(v100); assertTrue(p.tungguSelesai()); assertEquals(Tahap.SIAP, p.keadaan.tahap)
        val g2 = gudang(); assertEquals(v101, g2.mulai())
        // versi baru sempat menulis simpanan dengan bentuk lain sebelum rusak
        simpanan.tulis("jamkosong.save", """{"v":99,"nama":"Arga","dompet":{}}""", 6)
        assertEquals(v100, g2.gagal(v101, "halaman tidak jalan"))
        assertEquals("""{"v":8,"nama":"Arga","uang":50000}""", simpanan.semua().kunci["jamkosong.save"])
        assertTrue("simpanan pulihan harus dianggap paling baru", simpanan.semua().urut > 6)
        riwayat.clear(); jam += 3_600_000
        val p2 = pembaruan(g2); p2.buka(v100); assertTrue(p2.tungguSelesai())
        assertEquals(Tahap.DIKEMBALIKAN, p2.keadaan.tahap)
        assertEquals("halaman tidak jalan", p2.keadaan.pesan)
        assertNull(g2.baca().tunggu)
        // pemain minta coba lagi
        p2.unduh(); assertTrue(p2.tungguSelesai()); assertEquals(Tahap.SIAP, p2.keadaan.tahap)
        // versi perbaikan diterima seperti biasa
        rilis(game("1.0.2", ubah = ubahCerita("beres"))); jam += 3_600_000
        val g3 = gudang(); assertEquals(v101, g3.mulai()); g3.gagal(v101, "lagi")
        val p3 = pembaruan(g3); p3.buka(v100); assertTrue(p3.tungguSelesai())
        assertEquals(Tahap.SIAP, p3.keadaan.tahap); assertEquals(v102, p3.keadaan.baru)
    }

    @Test fun `server hanya kebagian permintaan seperlunya`() = uji {
        val g = gudang(); g.mulai(); g.lulus(v100)
        rilis(game("1.0.1", ubah = ubahCerita("dua")))
        val p = pembaruan(g); p.buka(v100); assertTrue(p.tungguSelesai())
        assertNotNull(p.keadaan.baru)
        assertEquals("versi yang sama tidak diunduh dua kali", 1, github.permintaan.count { it == "/gudang/v1.0.1/berkas.json" })
        p.periksa(false); p.unduh(); assertTrue(p.tungguSelesai())
        assertEquals(1, github.permintaan.count { it == "/gudang/v1.0.1/berkas.json" })
        assertTrue(File(g.staging, "1.0.1").exists().not())
        assertEquals(sha256("a".toByteArray()).length, 64)
    }
}
