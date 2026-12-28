package id.afterhours.inti

import com.google.gson.JsonArray
import com.google.gson.JsonObject
import com.google.gson.JsonParser
import com.google.gson.JsonPrimitive
import java.io.File
import java.io.IOException
import java.util.concurrent.Executors
import java.util.concurrent.TimeUnit

/** Keadaan jaringan menurut Android. HEMAT = data seluler atau hotspot yang berkuota. */
enum class Jaringan { PUTUS, HEMAT, BEBAS }

/** Kapan pembaruan boleh diunduh tanpa ditanya. */
enum class Otomatis(val kode: String) {
    WIFI("wifi"), SEMUA("semua"), MANUAL("manual");

    fun boleh(j: Jaringan) = j != Jaringan.PUTUS && (this == SEMUA || (this == WIFI && j == Jaringan.BEBAS))

    companion object {
        fun dari(k: String?) = entries.firstOrNull { it.kode == k } ?: WIFI
    }
}

enum class Tahap(val kode: String) {
    DIAM("diam"),
    MEMERIKSA("memeriksa"),
    TERBARU("terbaru"),
    TERSEDIA("tersedia"),
    MENGUNDUH("mengunduh"),
    MEMVERIFIKASI("memverifikasi"),
    MEMASANG("memasang"),
    SIAP("siap"),
    BERHASIL("berhasil"),
    GAGAL("gagal"),
    DIKEMBALIKAN("dikembalikan"),
    LURING("luring"),
    PERLU_APK("perlu-apk"),
}

/** Potret lengkap untuk layar pembaruan. */
data class Keadaan(
    val tahap: Tahap,
    val kini: Versi,
    val baru: Versi? = null,
    /** Yang benar-benar perlu diunduh, bukan ukuran seluruh paket. */
    val ukuran: Long = 0,
    val paket: Long = 0,
    val terunduh: Long = 0,
    val catatan: List<String> = emptyList(),
    val wajib: Boolean = false,
    val sebab: Sebab? = null,
    val pesan: String = "",
    val terakhir: Long = 0,
    val otomatis: Otomatis = Otomatis.WIFI,
    val halaman: String = "",
) {
    fun keJson(): JsonObject = JsonObject().apply {
        addProperty("tahap", tahap.kode)
        addProperty("kini", kini.toString())
        baru?.let { addProperty("baru", it.toString()) }
        addProperty("ukuran", ukuran)
        addProperty("paket", paket)
        addProperty("terunduh", terunduh)
        add("catatan", JsonArray().also { a -> catatan.forEach { a.add(JsonPrimitive(it)) } })
        addProperty("wajib", wajib)
        sebab?.let { addProperty("sebab", it.kode) }
        addProperty("pesan", pesan)
        addProperty("terakhir", terakhir)
        addProperty("otomatis", otomatis.kode)
        addProperty("halaman", halaman)
    }
}

/**
 * Mengurus pembaruan isi game dari awal sampai siap dipakai. Semua kerja berat berjalan di satu thread latar,
 * tidak pernah menyentuh versi yang sedang dimainkan, dan boleh dihentikan kapan saja.
 */
class Pembaruan(
    private val gudang: Gudang,
    private val unduhan: Pengunduh,
    private val aturan: AturanAlamat,
    private val kunci: Map<String, ByteArray>,
    private val ttd: PemeriksaTandaTangan,
    private val versiNative: Int,
    private val cache: File,
    private val jaringan: () -> Jaringan,
    private val ruang: () -> Long,
    private val lapor: (Keadaan) -> Unit,
    private val catat: (String) -> Unit = {},
    private val jam: () -> Long = System::currentTimeMillis,
) {
    private val pekerja = Executors.newSingleThreadExecutor { r ->
        Thread(r, "pembaruan").apply {
            isDaemon = true
            priority = Thread.MIN_PRIORITY
        }
    }
    private val berkasIngat = File(cache, "pembaruan.json")
    private val berkasManifes = File(cache, "latest.json")

    @Volatile
    private var batal = Batal()

    @Volatile
    private var manifes: Manifes? = null
    private var rencanaUkuran: Pair<Versi, Long>? = null

    @Volatile
    var keadaan = Keadaan(Tahap.DIAM, Versi(0, 0, 0))
        private set

    private fun ubah(k: Keadaan) {
        keadaan = k
        lapor(k)
    }

    private fun kerja(r: () -> Unit) {
        pekerja.execute {
            try {
                r()
            } catch (e: Throwable) {
                catat("kesalahan tak terduga: $e")
                ubah(keadaan.copy(tahap = Tahap.GAGAL, sebab = Sebab.AKTIVASI, pesan = "kesalahan tak terduga: ${e.message}"))
            }
        }
    }

    // ---------- ingatan antar sesi ----------

    private fun ingatan(): JsonObject = try {
        JsonParser.parseString(berkasIngat.teksAtauNull() ?: "{}").asJsonObject
    } catch (_: Exception) {
        JsonObject()
    }

    private fun ingat(ubah: JsonObject.() -> Unit) {
        val o = ingatan()
        o.ubah()
        berkasIngat.tulisAtomik(o.toString())
    }

    fun aturOtomatis(o: Otomatis) = kerja {
        ingat { addProperty("otomatis", o.kode) }
        ubah(keadaan.copy(otomatis = o))
        if (keadaan.tahap == Tahap.TERSEDIA && o.boleh(jaringan())) kerjaUnduh()
    }

    // ---------- perintah ----------

    /** Game sudah siap dimainkan: tampilkan kabar dari pergantian versi terakhir, lalu periksa pembaruan. */
    fun buka(versi: Versi) = kerja {
        val i = ingatan()
        val dasar = Keadaan(
            Tahap.DIAM, versi, terakhir = i["terakhir"]?.asLong ?: 0,
            otomatis = Otomatis.dari(i["otomatis"]?.asString),
        )
        val s = gudang.baca()
        val k = s.kabar
        when {
            k?.jenis == "berhasil" && k.ke == versi -> {
                val catatan = manifesTersimpan()?.takeIf { it.versi == versi }?.catatan ?: emptyList()
                ubah(dasar.copy(tahap = Tahap.BERHASIL, baru = versi, catatan = catatan, pesan = k.dari.toString()))
            }
            k?.jenis == "dikembalikan" -> ubah(dasar.copy(tahap = Tahap.DIKEMBALIKAN, baru = k.dari, sebab = Sebab.AKTIVASI, pesan = k.sebab))
            else -> ubah(dasar)
        }
        if (k != null) gudang.kabarDibaca()
        kerjaPeriksa(otomatis = true)
    }

    /** @param otomatis pemeriksaan yang tidak diminta pemain: tidak mengganggu dan tidak diulang terlalu sering */
    fun periksa(otomatis: Boolean) = kerja { kerjaPeriksa(otomatis) }

    fun unduh() = kerja { kerjaUnduh() }

    fun batalkan() = batal.batalkan()

    fun tutup() {
        batal.batalkan()
        pekerja.shutdown()
    }

    /** Untuk uji: tunggu sampai antrean kerja kosong. */
    fun tungguSelesai(detik: Long = 60): Boolean {
        val f = pekerja.submit {}
        return try {
            f.get(detik, TimeUnit.SECONDS)
            true
        } catch (_: Exception) {
            false
        }
    }

    // ---------- memeriksa ----------

    private fun manifesTersimpan(): Manifes? = berkasManifes.teksAtauNull()?.let {
        try {
            Manifes.buka(it.toByteArray(), kunci, ttd, aturan)
        } catch (_: Galat) {
            null
        }
    }

    private fun ambilManifes(): Manifes {
        var galat: Galat? = null
        val i = ingatan()
        for (url in aturan.manifes) {
            try {
                val lama = manifesTersimpan()
                val etag = i["etag"]?.asString?.takeIf { lama != null && i["asal"]?.asString == url }
                val b = unduhan.ambil(url, Manifes.UKURAN_MAKS, batal, etag, sekali = true)
                if (b.kode == 304 && lama != null) return lama
                val m = Manifes.buka(b.isi, kunci, ttd, aturan)
                berkasManifes.tulisAtomik(b.isi)
                ingat {
                    if (b.etag != null) addProperty("etag", b.etag) else remove("etag")
                    addProperty("asal", url)
                }
                return m
            } catch (e: Galat) {
                if (e.sebab == Sebab.BATAL) throw e
                catat("manifes dari $url: ${e.message}")
                // Manifes palsu lebih penting diketahui daripada server yang tidak menjawab.
                if (galat == null || galat.sebab != Sebab.TANDA_TANGAN) galat = e
            }
        }
        throw galat ?: Galat(Sebab.LAYANAN, "tidak ada alamat manifes")
    }

    private fun kerjaPeriksa(otomatis: Boolean) {
        val awal = keadaan
        if (awal.tahap == Tahap.SIAP) return
        val diam = awal.tahap == Tahap.BERHASIL || awal.tahap == Tahap.DIKEMBALIKAN
        if (jaringan() == Jaringan.PUTUS) {
            if (!(otomatis && diam)) ubah(awal.copy(tahap = Tahap.LURING, sebab = null, pesan = ""))
            return
        }
        if (otomatis && jam() - awal.terakhir in 0 until JEDA_OTOMATIS && manifes == null && manifesTersimpan()?.let { it.versi <= awal.kini } == true) {
            if (!diam) ubah(awal.copy(tahap = Tahap.TERBARU))
            return
        }
        if (batal.aktif) batal = Batal()
        if (!(otomatis && diam)) ubah(awal.copy(tahap = Tahap.MEMERIKSA, sebab = null, pesan = ""))
        try {
            val m = ambilManifes()
            manifes = m
            val kini = jam()
            ingat { addProperty("terakhir", kini) }
            nilai(m, awal.copy(terakhir = kini, sebab = null, pesan = ""), otomatis, diam)
        } catch (e: Galat) {
            catat("pemeriksaan gagal: ${e.message}")
            if (otomatis && diam) return
            val putus = e.sebab == Sebab.JARINGAN || e.sebab == Sebab.BATAL
            ubah(awal.copy(tahap = if (putus && otomatis) Tahap.LURING else Tahap.GAGAL, sebab = e.sebab, pesan = e.message ?: ""))
        }
    }

    private fun nilai(m: Manifes, dasar: Keadaan, otomatis: Boolean, diam: Boolean) {
        val s = gudang.baca()
        val k = dasar.copy(baru = m.versi, catatan = m.catatan, wajib = m.wajib, paket = m.paketUkuran, halaman = m.halaman, terunduh = 0)
        when {
            m.versi <= dasar.kini -> if (!diam) ubah(dasar.copy(tahap = Tahap.TERBARU, baru = null, catatan = emptyList()))
            s.tunggu == m.versi -> ubah(k.copy(tahap = Tahap.SIAP))
            m.nativeMin > versiNative -> ubah(k.copy(tahap = Tahap.PERLU_APK))
            // Pernah dicoba di HP ini dan gagal: jangan dipasang lagi diam-diam, tunggu pemain yang meminta.
            m.versi in s.gagal -> ubah(
                k.copy(
                    tahap = if (dasar.tahap == Tahap.DIKEMBALIKAN) Tahap.DIKEMBALIKAN else Tahap.GAGAL,
                    sebab = Sebab.AKTIVASI, pesan = s.gagal.getValue(m.versi), ukuran = m.paketUkuran,
                ),
            )
            else -> {
                val perlu = try {
                    rencana(m, ambilDaftar(m).first).byteUnduh
                } catch (e: Galat) {
                    if (e.sebab == Sebab.JARINGAN || e.sebab == Sebab.BATAL) m.paketUkuran else throw e
                }
                ubah(k.copy(tahap = Tahap.TERSEDIA, ukuran = perlu))
                if (otomatis && dasar.otomatis.boleh(jaringan())) kerjaUnduh()
            }
        }
    }

    // ---------- mengunduh dan memasang ----------

    /** Daftar berkas versi baru, dari staging kalau sudah pernah diunduh. Sidik jarinya dijamin manifes yang bertanda tangan. */
    private fun ambilDaftar(m: Manifes): Pair<DaftarBerkas, ByteArray> {
        val f = File(gudang.staging, "${m.versi}.berkas.json")
        val ada = f.teksAtauNull()?.toByteArray()
        val teks = if (ada != null && sha256(ada) == m.daftarSha256) ada else {
            val b = unduhan.ambil(m.daftarUrl, m.daftarUkuran.toInt() + 1, batal).isi
            if (sha256(b) != m.daftarSha256) throw Galat(Sebab.PAKET, "daftar berkas tidak cocok dengan manifes")
            f.tulisAtomik(b)
            b
        }
        val d = DaftarBerkas.baca(String(teks, Charsets.UTF_8))
        if (d.versi != m.versi) throw Galat(Sebab.PAKET, "daftar berkas untuk versi lain")
        return d to teks
    }

    private fun sudahDiStaging(m: Manifes, d: DaftarBerkas): Set<String> {
        val f = gudang.folderStaging(m.versi)
        if (!f.isDirectory) return emptySet()
        return d.berkas.filter { File(f, it.jalur).let { x -> x.isFile && x.length() == it.ukuran && sha256(x) == it.sha256 } }.map { it.jalur }.toSet()
    }

    private fun rencana(m: Manifes, d: DaftarBerkas, sudah: Set<String> = sudahDiStaging(m, d)): Rencana =
        Rencana.susun(gudang.daftar(keadaan.kini), d) { it.jalur in sudah }

    private fun kerjaUnduh() {
        val m = manifes ?: return kerjaPeriksa(otomatis = false)
        if (keadaan.tahap == Tahap.SIAP || m.versi <= keadaan.kini || m.nativeMin > versiNative) return
        if (jaringan() == Jaringan.PUTUS) return ubah(keadaan.copy(tahap = Tahap.GAGAL, sebab = Sebab.JARINGAN, pesan = "tidak ada koneksi internet"))
        batal = Batal()
        gudang.lupakanGagal(m.versi)
        val dasar = keadaan.copy(baru = m.versi, catatan = m.catatan, wajib = m.wajib, paket = m.paketUkuran, halaman = m.halaman, sebab = null, pesan = "")
        try {
            ubah(dasar.copy(tahap = Tahap.MENGUNDUH, terunduh = 0))
            val (d, teks) = ambilDaftar(m)
            val zip = File(gudang.staging, "${m.versi}.zip.bagian")
            val r = rencana(m, d)
            // Unduhan paket utuh yang sudah lebih dari separuh lebih murah dilanjutkan daripada diganti cara.
            val utuh = r.byteUnduh > m.paketUkuran * 7 / 10 || m.paketUkuran - zip.length() < r.byteUnduh
            if (utuh) paketUtuh(m, d, teks, zip, dasar) else try {
                hanyaYangBerubah(m, d, teks, r, dasar)
            } catch (_: TanpaRentang) {
                catat("server tidak memberi potongan, mengunduh paket utuh")
                paketUtuh(m, d, teks, zip, dasar)
            }
            ubah(keadaan.copy(tahap = Tahap.MEMASANG))
            gudang.terima(m.versi)
            zip.delete()
            File(gudang.staging, "${m.versi}.berkas.json").delete()
            ubah(keadaan.copy(tahap = Tahap.SIAP, terunduh = keadaan.ukuran))
        } catch (e: Exception) {
            val g = when {
                e is Galat -> e
                batal.aktif -> Galat(Sebab.BATAL, "unduhan dibatalkan", e)
                e is IOException && Regex("ENOSPC|No space left|EDQUOT").containsMatchIn(e.toString() + e.cause) -> Galat(Sebab.RUANG, "penyimpanan HP penuh", e)
                e is IOException -> Galat(Sebab.PAKET, "tidak bisa menulis berkas: ${e.message}", e)
                else -> throw e
            }
            catat("pembaruan ${m.versi} gagal: ${g.sebab.kode}, ${g.message}")
            ubah(
                if (g.sebab == Sebab.BATAL) keadaan.copy(tahap = Tahap.TERSEDIA, sebab = null, pesan = "")
                else keadaan.copy(tahap = Tahap.GAGAL, sebab = g.sebab, pesan = g.message ?: ""),
            )
        }
    }

    private fun periksaRuang(perlu: Long) {
        val ada = ruang()
        if (ada < perlu + CADANGAN_RUANG) throw Galat(Sebab.RUANG, "butuh ${(perlu + CADANGAN_RUANG) / 1_000_000 + 1} MB ruang kosong, tersisa ${ada / 1_000_000} MB")
    }

    /** Laporkan kemajuan paling sering lima kali sedetik. */
    private fun pelapor(dasar: Keadaan): (Long) -> Unit {
        var t = 0L
        return { n ->
            val s = System.nanoTime()
            if (s - t > 200_000_000L) {
                t = s
                ubah(dasar.copy(tahap = Tahap.MENGUNDUH, terunduh = n.coerceIn(0, dasar.ukuran)))
            }
        }
    }

    private fun paketUtuh(m: Manifes, d: DaftarBerkas, teks: ByteArray, zip: File, dasar0: Keadaan) {
        val dasar = dasar0.copy(ukuran = m.paketUkuran)
        periksaRuang(m.paketUkuran - zip.length() + d.total)
        val maju = pelapor(dasar)
        var ulang = false
        while (true) {
            unduhan.unduh(m.paketUrl, zip, m.paketUkuran, batal, maju)
            ubah(dasar.copy(tahap = Tahap.MEMVERIFIKASI, terunduh = m.paketUkuran))
            if (sha256(zip) == m.paketSha256) break
            zip.delete()
            // Sisa unduhan lama bisa saja tercampur; satu kali dari awal cukup untuk memastikan.
            if (ulang) throw Galat(Sebab.PAKET, "sidik jari paket tidak cocok")
            ulang = true
            catat("sidik jari paket tidak cocok, diunduh sekali lagi dari awal")
        }
        ubah(dasar.copy(tahap = Tahap.MEMASANG, terunduh = m.paketUkuran))
        val f = gudang.folderStaging(m.versi)
        f.deleteRecursively()
        f.mkdirs()
        zip.inputStream().use { Pemasang.bongkar(it, d, teks, f, batal) }
    }

    private fun hanyaYangBerubah(m: Manifes, d: DaftarBerkas, teks: ByteArray, r0: Rencana, dasar0: Keadaan) {
        periksaRuang(r0.byteUnduh + d.total)
        val f = gudang.folderStaging(m.versi)
        f.mkdirs()
        // Berkas yang sama disalin dulu; yang ternyata rusak di HP ikut masuk daftar unduhan.
        val jadi = HashSet(sudahDiStaging(m, d))
        val asal = gudang.folder(keadaan.kini)
        for ((b, a) in r0.salin) if (Pemasang.salin(File(asal, a.jalur), b, f, batal) {}) jadi.add(b.jalur)
        val r = Rencana.susun(null, d) { it.jalur in jadi }
        val dasar = dasar0.copy(ukuran = r.byteUnduh)
        val maju = pelapor(dasar)
        var masuk = 0L
        for (k in r.unduh) {
            fun sisa() = k.filter { it.jalur !in jadi }
            unduhan.potongan(m.paketUrl, batal, { masuk }, {
                sisa().takeIf { it.isNotEmpty() }?.let { it.first().letak to it.last().letak + it.last().padat }
            }) { aliran ->
                Pemasang.dariPotongan(aliran, sisa(), f, batal, {
                    masuk += it
                    maju(masuk)
                }) { jadi.add(it.jalur) }
            }
        }
        ubah(dasar.copy(tahap = Tahap.MEMVERIFIKASI, terunduh = dasar.ukuran))
        File(f, DaftarBerkas.NAMA).tulisAtomik(teks)
        catat("versi ${m.versi}: ${r.byteUnduh} byte diunduh, ${jadi.size - r.unduh.sumOf { it.size }} berkas dipakai ulang")
    }

    private companion object {
        /** Aplikasi yang dibuka-tutup cepat tidak perlu bertanya ke server tiap kali. */
        const val JEDA_OTOMATIS = 10 * 60_000L
        const val CADANGAN_RUANG = 24L * 1024 * 1024
    }
}
