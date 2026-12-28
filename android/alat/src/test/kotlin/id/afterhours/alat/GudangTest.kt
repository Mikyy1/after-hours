package id.afterhours.alat

import id.afterhours.inti.AturanAlamat
import id.afterhours.inti.DaftarBerkas
import id.afterhours.inti.Galat
import id.afterhours.inti.Gudang
import id.afterhours.inti.Pemasang
import id.afterhours.inti.Simpanan
import id.afterhours.inti.Versi
import java.io.ByteArrayInputStream
import java.io.ByteArrayOutputStream
import java.io.File
import java.net.URL
import java.util.zip.ZipEntry
import java.util.zip.ZipFile
import java.util.zip.ZipOutputStream
import org.junit.Assert.assertArrayEquals
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Assert.fail
import org.junit.Test

class GudangTest {
    private val v100 = Versi(1, 0, 0)
    private val v101 = Versi(1, 0, 1)

    private fun Meja.pasang(g: Gudang, versi: String): Versi {
        val h = Kemas.kemas(game(versi))
        val f = g.folderStaging(h.daftar.versi).apply { deleteRecursively(); mkdirs() }
        Pemasang.bongkar(h.zip.inputStream(), h.daftar, h.daftar.keJson().toByteArray(), f)
        g.terima(h.daftar.versi)
        return h.daftar.versi
    }

    @Test fun `pertama kali dibuka memasang paket bawaan`() = Meja().use { m ->
        val g = m.gudang()
        assertEquals(v100, g.mulai()); assertTrue(g.utuh(v100, true)); assertNull(g.baca().coba)
        assertEquals(v100, m.gudang().mulai())
    }

    @Test fun `versi baru yang tidak pernah lapor siap dikembalikan`() = Meja().use { m ->
        val g = m.gudang(); g.mulai(); g.lulus(v100); m.pasang(g, "1.0.1")
        assertEquals(v101, m.gudang().mulai())          // percobaan pertama, aplikasi ditutup paksa
        assertEquals(v101, m.gudang().mulai())          // percobaan kedua
        val g4 = m.gudang()
        assertEquals(v100, g4.mulai())                  // menyerah
        assertEquals("dikembalikan", g4.baca().kabar?.jenis); assertTrue(v101 in g4.baca().gagal)
        assertFalse(g4.folder(v101).exists())
        assertEquals(v100, m.gudang().mulai())
    }

    @Test fun `berkas status rusak atau hilang`() = Meja().use { m ->
        val g = m.gudang(); g.mulai(); g.lulus(v100); m.pasang(g, "1.0.1"); m.gudang().mulai(); m.gudang().lulus(v101)
        val f = File(g.akar, "active_version.json")
        for (isi in listOf("", "{", "\u0000\u0000\u0000", "{\"active\":\"../../x\"}")) {
            f.writeText(isi)
            val s = m.gudang().mulai()
            assertTrue("$isi -> $s", s == v101 || s == v100)
        }
        f.delete(); assertEquals(v101, m.gudang().mulai())
    }

    @Test fun `isi versi aktif rusak di penyimpanan`() = Meja().use { m ->
        val g = m.gudang(); g.mulai(); g.lulus(v100); m.pasang(g, "1.0.1"); m.gudang().mulai(); m.gudang().lulus(v101)
        File(g.folder(v101), "js/main.js").writeText("x")
        val a = m.gudang(); assertEquals(v100, a.mulai()); assertFalse(v101 in a.baca().gagal)
        // bawaan pun rusak: dipasang ulang dari APK
        File(g.folder(v100), "index.html").delete()
        val b = m.gudang(); assertEquals(v100, b.mulai()); assertTrue(b.utuh(v100, true))
    }

    @Test fun `APK baru membawa game lebih baru, atau lebih lama`() = Meja().use { m ->
        val g = m.gudang(); g.mulai(); g.lulus(v100); m.pasang(g, "1.0.1"); m.gudang().mulai(); m.gudang().lulus(v101)
        val baru = Kemas.kemas(m.game("1.2.0"))
        val a = m.gudang(baru); assertEquals(Versi(1, 2, 0), a.mulai()); a.lulus(Versi(1, 2, 0)); assertEquals(v101, a.baca().sebelum)
        assertEquals("bawaan lama tidak menurunkan versi", Versi(1, 2, 0), m.gudang().mulai())
    }

    @Test fun `APK dengan nomor game sama tapi isi berbeda memakai isi dari APK`() = Meja().use { m ->
        m.gudang().let { it.mulai(); it.lulus(v100) }
        val lain = Kemas.kemas(m.game("1.0.0") { it["js/cerita.js"] = "export const E='isi baru';".toByteArray() })
        val g = m.gudang(lain); assertEquals(v100, g.mulai()); assertTrue(m.samaPersis(v100, g, lain))
        assertEquals(v100, m.gudang(lain).mulai())
    }

    @Test fun `unduhan yang kalah baru dari bawaan APK dilewati`() = Meja().use { m ->
        val g = m.gudang(); g.mulai(); g.lulus(v100); m.pasang(g, "1.0.1")
        assertEquals(Versi(1, 2, 0), m.gudang(Kemas.kemas(m.game("1.2.0"))).mulai())
    }

    @Test fun `versi aktif tidak bisa ditimpa`() = Meja().use { m ->
        val g = m.gudang(); g.mulai()
        try { m.pasang(g, "1.0.0"); fail() } catch (e: Galat) { assertTrue(e.message!!.contains("sedang dipakai")) }
        assertTrue(g.utuh(v100, true))
    }

    @Test fun `aplikasi mati di titik mana pun tetap punya versi yang jalan`() = Meja().use { m ->
        // status menunjuk versi menunggu yang foldernya baru setengah ada
        val g = m.gudang(); g.mulai(); g.lulus(v100); m.pasang(g, "1.0.1")
        File(g.folder(v101), "tex/f3.webp").delete()
        val a = m.gudang(); assertEquals(v100, a.mulai()); assertNull(a.baca().tunggu)
        // folder versi tanpa daftar berkas
        File(g.folder(Versi(1, 0, 5)), "js").mkdirs(); a.lulus(v100); assertFalse(g.folder(Versi(1, 0, 5)).exists())
    }

    // ---------- paket ----------

    @Test fun `kemasan selalu sama dan terbaca pembaca ZIP biasa`() = Meja().use { m ->
        val a = Kemas.kemas(m.folderBawaan); val b = Kemas.kemas(m.folderBawaan)
        assertArrayEquals(a.zip, b.zip)
        val f = File(m.dasar, "x.zip").apply { writeBytes(a.zip) }
        ZipFile(f).use { z ->
            for (x in a.daftar.berkas) {
                assertArrayEquals(File(m.folderBawaan, x.jalur).readBytes(), z.getInputStream(z.getEntry(x.jalur)).readBytes())
                val awal = a.zip.copyOfRange(x.letak.toInt(), (x.letak + x.padat).toInt())
                if (x.cara == 0) assertArrayEquals(File(m.folderBawaan, x.jalur).readBytes(), awal)
            }
        }
    }

    private fun zip(vararg isi: Pair<String, ByteArray>) = ByteArrayOutputStream().also { k ->
        ZipOutputStream(k).use { z -> isi.forEach { (n, b) -> z.putNextEntry(ZipEntry(n)); z.write(b); z.closeEntry() } }
    }.toByteArray()

    @Test fun `isi ZIP yang aneh ditolak`() = Meja().use { m ->
        val h = m.paketBawaan
        fun coba(z: ByteArray, harap: String) {
            val f = File(m.dasar, "bongkar").apply { deleteRecursively(); mkdirs() }
            try { Pemasang.bongkar(ByteArrayInputStream(z), h.daftar, ByteArray(0), f); fail("harus ditolak: $harap") } catch (e: Galat) { assertTrue(e.message, e.message!!.contains(harap)) }
            assertFalse(File(m.dasar, "jahat.txt").exists())
        }
        coba(zip("../jahat.txt" to ByteArray(3)), "tak dikenal")
        coba(zip("js/tambahan.js" to ByteArray(3)), "tak dikenal")
        coba(zip("index.html" to "x".toByteArray()), "tidak cocok")
        coba(ByteArray(0), "kurang")
        coba(h.zip.copyOf(h.zip.size / 2), "")
        for (j in listOf("../a", "/a", "a/../b", "a//b", "a\\b", "", "berkas.json", "a/.", ".x")) assertFalse(j, DaftarBerkas.jalurSah(j))
        for (j in listOf("index.html", "js/bake.data.js", "tex/ep/ep1.webp", "font/Sora_500-700.woff2")) assertTrue(j, DaftarBerkas.jalurSah(j))
    }

    @Test fun `alamat yang dipercaya`() {
        val a = AturanAlamat(emptyList(), listOf("https://github.com/Mikyy1/after-hours/releases/download/"), listOf("github.com", ".githubusercontent.com"))
        assertTrue(a.paketSah("https://github.com/Mikyy1/after-hours/releases/download/v1.0.1/a.zip"))
        for (u in listOf(
            "http://github.com/Mikyy1/after-hours/releases/download/v1/a.zip", "https://github.com/orang/lain/releases/download/v1/a.zip",
            "https://github.com/Mikyy1/after-hours/releases/download/../../../x/a.zip", "https://github.com.jahat.id/Mikyy1/after-hours/releases/download/a", "file:///etc/passwd",
        )) assertFalse(u, a.paketSah(u))
        assertTrue(a.alihanSah(URL("https://release-assets.githubusercontent.com/x")))
        assertFalse(a.alihanSah(URL("https://xgithubusercontent.com/x"))); assertFalse(a.alihanSah(URL("http://github.com/x")))
    }

    // ---------- simpanan ----------

    @Test fun `simpanan ditolak kalau rusak dan dipulihkan dari salinan`() = Meja().use { m ->
        val s = m.simpanan
        val isi = """{"v":8,"nama":"Arga","uang":12345,"tas":{"roti":2}}"""
        assertTrue(s.tulis("jamkosong.save", isi, 1)); assertTrue(s.tulis("jamkosong.mode", "cerita", 2)); assertTrue(s.tulis("jamkosong.baru-nanti", "apa saja", 3))
        assertFalse(s.tulis("jamkosong.save", isi.dropLast(5), 4)); assertFalse(s.tulis("jamkosong.save", "", 4)); assertFalse(s.tulis("lain", "x", 4)); assertFalse(s.tulis("jamkosong.../x", "x", 4))
        assertEquals(mapOf("jamkosong.save" to isi, "jamkosong.mode" to "cerita", "jamkosong.baru-nanti" to "apa saja"), s.semua().kunci); assertEquals(3L, s.semua().urut)
        assertTrue(File(s.akar, "story/save.json").readText() == isi)
        s.awalSesi()
        File(s.akar, "story/save.json").writeText("{\"v\":8,\"na")
        assertEquals(isi, Simpanan(s.akar).semua().kunci["jamkosong.save"])
        File(s.akar, "story/save.json").delete()
        assertEquals(isi, Simpanan(s.akar).semua().kunci["jamkosong.save"])
        s.hapus("jamkosong.save", 9); assertNull(Simpanan(s.akar).semua().kunci["jamkosong.save"]); assertEquals(9L, s.semua().urut)
    }

    @Test fun `ganti versi berkali-kali tidak menyentuh simpanan`() = Meja().use { m ->
        val cerita = """{"v":8,"mode":"cerita","nama":"Maya","ep":0,"beat":7,"uang":88000,"tas":{"teh":1}}"""
        val bebas = """{"v":8,"mode":"bebas","nama":"Arga","uang":123456,"bb":{"tempat":{"FAFAMART":1}}}"""
        m.simpanan.tulis("jamkosong.save", cerita, 1); m.simpanan.tulis("jamkosong.bebas", bebas, 2); m.simpanan.tulis("jamkosong.set", """{"sens":1}""", 3)
        val g = m.gudang(); g.mulai(); g.lulus(v100)
        for (i in 1..5) {
            val v = m.pasang(m.gudang(), "1.0.$i"); val x = m.gudang(); assertEquals(v, x.mulai()); x.lulus(v)
            val k = Simpanan(m.simpanan.akar).semua().kunci
            assertEquals(cerita, k["jamkosong.save"]); assertEquals(bebas, k["jamkosong.bebas"]); assertEquals("""{"sens":1}""", k["jamkosong.set"])
        }
        assertEquals("cadangan dibatasi", 3, File(m.simpanan.akar, "backup").list()!!.size)
        assertEquals("hanya versi aktif dan sebelumnya", 2, m.gudang().terpasang().size)
    }
}
