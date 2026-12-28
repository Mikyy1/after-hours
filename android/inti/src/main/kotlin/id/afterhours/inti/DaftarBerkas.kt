package id.afterhours.inti

import com.google.gson.JsonArray
import com.google.gson.JsonObject
import com.google.gson.JsonParser

/**
 * Satu berkas di dalam paket game.
 * @param letak posisi data berkas di dalam ZIP, supaya bisa diambil sendiri tanpa mengunduh seluruh paket
 * @param padat panjang datanya di dalam ZIP
 * @param cara 0 = disimpan apa adanya, 8 = deflate
 */
class Berkas(val jalur: String, val ukuran: Long, val sha256: String, val letak: Long, val padat: Long, val cara: Int)

/** Daftar seluruh berkas satu versi game beserta sidik jarinya (berkas.json). */
class DaftarBerkas(val versi: Versi, val nativeMin: Int, val berkas: List<Berkas>) {
    val peta: Map<String, Berkas> by lazy { berkas.associateBy { it.jalur } }
    val total: Long get() = berkas.sumOf { it.ukuran }

    fun keJson(): String = JsonObject().apply {
        addProperty("game_id", Manifes.ID_GAME)
        addProperty("version", versi.toString())
        addProperty("minimum_native_version", nativeMin)
        add("files", JsonArray().also { a ->
            for (b in berkas) a.add(JsonObject().apply {
                addProperty("path", b.jalur)
                addProperty("size", b.ukuran)
                addProperty("sha256", b.sha256)
                addProperty("offset", b.letak)
                addProperty("packed", b.padat)
                addProperty("method", b.cara)
            })
        })
    }.toString()

    companion object {
        const val NAMA = "berkas.json"

        /** Tanpa berkas ini game pasti tidak jalan. */
        val WAJIB = listOf("index.html", "versi.json", "css/game.css", "js/main.js", "js/app.js")
        private val JALUR = Regex("[A-Za-z0-9_-]+([./][A-Za-z0-9_-]+)*")
        private val SHA = Regex("[0-9a-f]{64}")

        fun jalurSah(j: String) = j.length <= 160 && JALUR.matches(j) && j != NAMA

        fun baca(teks: String): DaftarBerkas {
            try {
                val o = JsonParser.parseString(teks).asJsonObject
                if (o["game_id"].asString != Manifes.ID_GAME) throw Galat(Sebab.PAKET, "daftar berkas untuk game lain")
                val l = o["files"].asJsonArray.map {
                    val f = it.asJsonObject
                    Berkas(
                        f["path"].asString, f["size"].asLong, f["sha256"].asString.lowercase(),
                        f["offset"].asLong, f["packed"].asLong, f["method"].asInt,
                    )
                }
                if (l.isEmpty() || l.size > 5000) throw Galat(Sebab.PAKET, "jumlah berkas tidak wajar")
                for (b in l) {
                    if (!jalurSah(b.jalur) || !SHA.matches(b.sha256) || b.ukuran < 0 || b.padat < 0 || b.letak < 0 || (b.cara != 0 && b.cara != 8)) {
                        throw Galat(Sebab.PAKET, "catatan berkas salah: ${b.jalur}")
                    }
                }
                val d = DaftarBerkas(
                    Versi.baca(o["version"].asString) ?: throw Galat(Sebab.PAKET, "nomor versi paket salah"),
                    o["minimum_native_version"].asInt, l,
                )
                if (d.peta.size != l.size) throw Galat(Sebab.PAKET, "ada berkas ganda di daftar")
                WAJIB.firstOrNull { it !in d.peta }?.let { throw Galat(Sebab.PAKET, "paket tanpa $it") }
                return d
            } catch (e: Galat) {
                throw e
            } catch (e: Exception) {
                throw Galat(Sebab.PAKET, "daftar berkas rusak", e)
            }
        }
    }
}
