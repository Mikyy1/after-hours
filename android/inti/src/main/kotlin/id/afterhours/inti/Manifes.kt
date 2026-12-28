package id.afterhours.inti

import com.google.gson.JsonArray
import com.google.gson.JsonObject
import com.google.gson.JsonParser
import com.google.gson.JsonPrimitive
import java.net.URI
import java.net.URL
import java.util.Base64

/** Memeriksa tanda tangan Ed25519. Di Android memakai Tink, di komputer memakai JDK. */
fun interface PemeriksaTandaTangan {
    fun sah(kunciPublik: ByteArray, isi: ByteArray, tandaTangan: ByteArray): Boolean
}

/**
 * Alamat yang boleh dihubungi aplikasi.
 * @param manifes tempat mencari latest.json, dicoba berurutan
 * @param awalanPaket paket game hanya boleh diunduh dari alamat yang diawali salah satu ini
 * @param hostAlihan host yang boleh menjadi tujuan pengalihan; awalan titik berarti semua subdomain
 */
class AturanAlamat(
    val manifes: List<String>,
    private val awalanPaket: List<String>,
    private val hostAlihan: List<String>,
    private val bolehHttp: Boolean = false,
) {
    fun paketSah(url: String): Boolean = try {
        awalanPaket.any { url.startsWith(it) } && !URI(url).rawPath.contains("..") && alihanSah(URL(url))
    } catch (_: Exception) {
        false
    }

    fun alihanSah(url: URL): Boolean {
        val protokol = url.protocol.lowercase()
        if (protokol != "https" && !(bolehHttp && protokol == "http")) return false
        val host = url.host.lowercase()
        return hostAlihan.any { if (it.startsWith(".")) host.endsWith(it) else host == it }
    }
}

/** Isi latest.json yang tanda tangannya sudah terbukti sah. */
class Manifes(
    val versi: Versi,
    val nativeMin: Int,
    val tag: String,
    val paketUrl: String,
    val paketUkuran: Long,
    val paketSha256: String,
    val daftarUrl: String,
    val daftarUkuran: Long,
    val daftarSha256: String,
    val wajib: Boolean,
    val catatan: List<String>,
    val terbit: String,
    val halaman: String,
) {
    /** Teks JSON yang ditandatangani. Urutan kolom tetap supaya mudah dibaca. */
    fun keJson(): String = JsonObject().apply {
        addProperty("game_id", ID_GAME)
        addProperty("game_name", "AFTER HOURS")
        addProperty("latest_version", versi.toString())
        addProperty("minimum_native_version", nativeMin)
        addProperty("release_tag", tag)
        addProperty("published_at", terbit)
        addProperty("download_url", paketUrl)
        addProperty("package_size", paketUkuran)
        addProperty("sha256", paketSha256)
        addProperty("files_url", daftarUrl)
        addProperty("files_size", daftarUkuran)
        addProperty("files_sha256", daftarSha256)
        addProperty("mandatory", wajib)
        addProperty("page_url", halaman)
        add("release_notes", JsonArray().also { a -> catatan.forEach { a.add(JsonPrimitive(it)) } })
    }.toString()

    companion object {
        const val ID_GAME = "after-hours"
        const val FORMAT = 1
        const val UKURAN_MAKS = 256 * 1024
        private const val PAKET_MAKS = 400L * 1024 * 1024
        private const val DAFTAR_MAKS = 4L * 1024 * 1024
        private val SHA = Regex("[0-9a-f]{64}")
        private val TAG = Regex("v[0-9.]{5,14}")

        /**
         * Baca amplop latest.json. Tanda tangan diperiksa dulu atas teks aslinya, baru isinya dipercaya.
         * Bentuk amplop: { format, key_id, algorithm, signature, manifest: "<teks JSON>" }
         */
        fun buka(amplop: ByteArray, kunci: Map<String, ByteArray>, ttd: PemeriksaTandaTangan, aturan: AturanAlamat): Manifes {
            if (amplop.size > UKURAN_MAKS) throw Galat(Sebab.MANIFES, "manifes terlalu besar")
            val a = try {
                JsonParser.parseString(String(amplop, Charsets.UTF_8)).asJsonObject
            } catch (e: Exception) {
                throw Galat(Sebab.MANIFES, "manifes bukan JSON yang benar", e)
            }
            val isi: String
            val tanda: ByteArray
            val kunciPublik: ByteArray
            try {
                if (a["format"].asInt != FORMAT) throw Galat(Sebab.MANIFES, "format manifes ${a["format"]} tidak dikenal")
                if (a["algorithm"].asString != "Ed25519") throw Galat(Sebab.TANDA_TANGAN, "algoritma tanda tangan tidak dikenal")
                isi = a["manifest"].asString
                tanda = Base64.getDecoder().decode(a["signature"].asString)
                kunciPublik = kunci[a["key_id"].asString] ?: throw Galat(Sebab.TANDA_TANGAN, "kunci ${a["key_id"]} tidak dikenal")
            } catch (e: Galat) {
                throw e
            } catch (e: Exception) {
                throw Galat(Sebab.MANIFES, "manifes tidak lengkap", e)
            }
            val sah = try {
                ttd.sah(kunciPublik, isi.toByteArray(Charsets.UTF_8), tanda)
            } catch (_: Exception) {
                false
            }
            if (!sah) throw Galat(Sebab.TANDA_TANGAN, "tanda tangan manifes tidak sah")
            return isi(isi, aturan)
        }

        /** Baca dan periksa isi manifes yang sudah dipercaya. */
        fun isi(teks: String, aturan: AturanAlamat?): Manifes {
            try {
                val o = JsonParser.parseString(teks).asJsonObject
                fun t(k: String) = o[k]?.takeUnless { it.isJsonNull }?.asString ?: throw Galat(Sebab.MANIFES, "manifes tanpa $k")
                if (t("game_id") != ID_GAME) throw Galat(Sebab.MANIFES, "manifes untuk game lain")
                val m = Manifes(
                    versi = Versi.baca(t("latest_version")) ?: throw Galat(Sebab.MANIFES, "nomor versi salah"),
                    nativeMin = o["minimum_native_version"].asInt,
                    tag = t("release_tag"),
                    paketUrl = t("download_url"),
                    paketUkuran = o["package_size"].asLong,
                    paketSha256 = t("sha256").lowercase(),
                    daftarUrl = t("files_url"),
                    daftarUkuran = o["files_size"].asLong,
                    daftarSha256 = t("files_sha256").lowercase(),
                    wajib = o["mandatory"]?.asBoolean ?: false,
                    catatan = o["release_notes"]?.asJsonArray?.map { it.asString.take(300) }?.take(20) ?: emptyList(),
                    terbit = o["published_at"]?.asString ?: "",
                    halaman = o["page_url"]?.asString ?: "",
                )
                if (!SHA.matches(m.paketSha256) || !SHA.matches(m.daftarSha256)) throw Galat(Sebab.MANIFES, "sidik jari salah bentuk")
                if (!TAG.matches(m.tag)) throw Galat(Sebab.MANIFES, "tag rilis salah bentuk")
                if (m.paketUkuran !in 1..PAKET_MAKS || m.daftarUkuran !in 1..DAFTAR_MAKS) throw Galat(Sebab.MANIFES, "ukuran paket tidak wajar")
                if (aturan != null && !(aturan.paketSah(m.paketUrl) && aturan.paketSah(m.daftarUrl))) {
                    throw Galat(Sebab.MANIFES, "alamat paket di luar tempat yang dipercaya")
                }
                return m
            } catch (e: Galat) {
                throw e
            } catch (e: Exception) {
                throw Galat(Sebab.MANIFES, "isi manifes rusak", e)
            }
        }

        /** Bungkus teks manifes dan tanda tangannya menjadi latest.json. */
        fun amplop(isi: String, idKunci: String, tandaTangan: ByteArray): String = JsonObject().apply {
            addProperty("format", FORMAT)
            addProperty("key_id", idKunci)
            addProperty("algorithm", "Ed25519")
            addProperty("signature", Base64.getEncoder().encodeToString(tandaTangan))
            addProperty("manifest", isi)
        }.toString()
    }
}
