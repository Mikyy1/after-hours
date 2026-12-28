package id.afterhours.inti

import com.google.gson.JsonObject
import com.google.gson.JsonParser
import java.io.File

/**
 * Simpanan pemain, terpisah dari folder versi game:
 *
 * saves/story/     Story Mode dan ulangan episode
 * saves/free/      Free Mode
 * saves/settings/  pengaturan
 * saves/backup/    salinan sebelum tiap pergantian versi
 *
 * Game tetap menulis ke localStorage seperti di browser; tiap tulisan disalin ke sini saat itu juga.
 * Nomor urut dipakai untuk tahu mana yang lebih baru kalau keduanya berbeda.
 */
class Simpanan(
    val akar: File,
    private val catat: (String) -> Unit = {},
) : PelindungSimpanan {
    private val indeks = File(akar, "index.json")
    private val cadangan = File(akar, "backup")

    class Isi(val urut: Long, val kunci: Map<String, String>) {
        fun keJson(): String = JsonObject().apply {
            addProperty("n", urut)
            add("kunci", JsonObject().also { o -> kunci.forEach { (a, b) -> o.addProperty(a, b) } })
        }.toString()
    }

    private fun berkas(kunci: String): File? = when {
        kunci in TETAP -> File(akar, TETAP.getValue(kunci))
        KUNCI.matches(kunci) -> File(akar, "settings/lain/$kunci.txt")
        else -> null
    }

    private fun sah(kunci: String, isi: String?): Boolean {
        if (isi == null || isi.isEmpty()) return false
        if (TETAP[kunci]?.endsWith(".json") != true) return true
        return try {
            JsonParser.parseString(isi).isJsonObject
        } catch (_: Exception) {
            false
        }
    }

    private fun urutan(): Long = try {
        JsonParser.parseString(indeks.teksAtauNull() ?: "{}").asJsonObject["n"]?.asLong ?: 0
    } catch (_: Exception) {
        0
    }

    private fun aturUrutan(n: Long) = indeks.tulisAtomik(JsonObject().apply { addProperty("n", n) }.toString())

    @Synchronized
    fun tulis(kunci: String, isi: String, n: Long): Boolean {
        val f = berkas(kunci)
        if (f == null || isi.length > UKURAN_MAKS || !sah(kunci, isi)) {
            catat("simpanan $kunci ditolak (${isi.length} huruf), yang lama dipertahankan")
            return false
        }
        f.tulisAtomik(isi)
        if (n > urutan()) aturUrutan(n)
        return true
    }

    @Synchronized
    fun hapus(kunci: String, n: Long) {
        val f = berkas(kunci) ?: return
        f.delete()
        File(f.path + BAK).delete()
        if (n > urutan()) aturUrutan(n)
    }

    /** Semua simpanan yang sah. Berkas yang rusak diganti salinan dari awal sesi sebelumnya. */
    @Synchronized
    fun semua(): Isi {
        val h = LinkedHashMap<String, String>()
        for (k in daftarKunci()) {
            val f = berkas(k) ?: continue
            var isi = f.teksAtauNull()
            if (!sah(k, isi)) {
                val b = File(f.path + BAK).teksAtauNull()
                if (!sah(k, b)) continue
                catat("simpanan $k rusak, dipulihkan dari salinan awal sesi")
                f.tulisAtomik(b!!)
                isi = b
            }
            h[k] = isi!!
        }
        return Isi(urutan(), h)
    }

    private fun daftarKunci(): List<String> =
        TETAP.keys.toList() + (File(akar, "settings/lain").list()?.filter { it.endsWith(".txt") }?.map { it.removeSuffix(".txt") } ?: emptyList())

    /** Dipanggil saat aplikasi dibuka: simpan salinan keadaan sekarang, untuk berjaga kalau berkas utamanya rusak. */
    @Synchronized
    fun awalSesi() {
        for ((k, v) in semua().kunci) {
            val b = File(berkas(k)!!.path + BAK)
            if (b.teksAtauNull() != v) b.tulisAtomik(v)
        }
    }

    // ---------- pergantian versi ----------

    private fun folderCadangan(dari: Versi, ke: Versi) = File(cadangan, "${dari}_ke_$ke")

    @Synchronized
    override fun cadangkan(dari: Versi, ke: Versi) {
        val f = folderCadangan(dari, ke)
        f.deleteRecursively()
        f.mkdirs()
        for (n in BAGIAN) File(akar, n).takeIf { it.isDirectory }?.copyRecursively(File(f, n), overwrite = true)
        File(f, "info.json").tulisAtomik(JsonObject().apply {
            addProperty("from", dari.toString())
            addProperty("to", ke.toString())
            addProperty("n", urutan())
        }.toString())
        cadangan.listFiles()?.filter { it != f }?.sortedByDescending { it.lastModified() }?.drop(SIMPAN_CADANGAN - 1)?.forEach { it.deleteRecursively() }
        catat("simpanan dicadangkan sebelum $dari ke $ke")
    }

    /**
     * Versi [ke] batal dipakai: kembalikan simpanan seperti sebelum versi itu dicoba.
     * Versi itu belum pernah lulus, jadi tidak ada permainan yang hilang.
     */
    @Synchronized
    override fun pulihkan(dari: Versi, ke: Versi) {
        val f = folderCadangan(dari, ke)
        if (!File(f, "info.json").isFile) return
        for (n in BAGIAN) {
            val asal = File(f, n)
            val tujuan = File(akar, n)
            val lama = File(akar, "$n.lama")
            lama.deleteRecursively()
            val baru = File(akar, "$n.baru")
            baru.deleteRecursively()
            if (asal.isDirectory) asal.copyRecursively(baru, overwrite = true) else baru.mkdirs()
            tujuan.renameTo(lama)
            if (!baru.renameTo(tujuan)) {
                lama.renameTo(tujuan)
                catat("simpanan $n tidak bisa dipulihkan, isinya dibiarkan")
                continue
            }
            lama.deleteRecursively()
        }
        // Lompat jauh supaya salinan di localStorage yang sempat disentuh versi gagal dianggap lebih lama.
        aturUrutan(urutan() + LOMPAT)
        catat("simpanan dipulihkan dari cadangan $dari")
    }

    companion object {
        val TETAP = linkedMapOf(
            "jamkosong.save" to "story/save.json",
            "jamkosong.ulang" to "story/replay.json",
            "jamkosong.bebas" to "free/save.json",
            "jamkosong.set" to "settings/settings.json",
            "jamkosong.mode" to "settings/mode.txt",
            "jamkosong.intro" to "settings/intro.txt",
        )
        private val KUNCI = Regex("jamkosong\\.[a-z0-9_-]{1,60}")
        private val BAGIAN = listOf("story", "free", "settings")
        private const val BAK = ".bak"
        private const val UKURAN_MAKS = 8 * 1024 * 1024
        private const val SIMPAN_CADANGAN = 3
        private const val LOMPAT = 1_000_000L
    }
}
