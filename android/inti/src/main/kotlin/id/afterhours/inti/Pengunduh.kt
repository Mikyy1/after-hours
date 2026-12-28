package id.afterhours.inti

import java.io.File
import java.io.FileOutputStream
import java.io.IOException
import java.io.InputStream
import java.net.HttpURLConnection
import java.net.URL
import java.util.concurrent.atomic.AtomicBoolean

/** Tanda batal yang juga memutus sambungan yang sedang menunggu. */
class Batal {
    private val tanda = AtomicBoolean(false)

    @Volatile
    private var sambungan: HttpURLConnection? = null

    val aktif: Boolean get() = tanda.get()

    fun batalkan() {
        tanda.set(true)
        try {
            sambungan?.disconnect()
        } catch (_: Exception) {
        }
    }

    internal fun pasang(c: HttpURLConnection) {
        sambungan = c
        periksa()
    }

    fun periksa() {
        if (aktif) throw Galat(Sebab.BATAL, "unduhan dibatalkan")
    }
}

/** Server tidak mau memberi potongan berkas; pemanggil harus mengunduh paket utuh. */
class TanpaRentang : IOException("server tidak mendukung potongan berkas")

/**
 * Pengunduh lewat HTTP biasa: melanjutkan unduhan yang terputus, mengulang dengan jeda, dan hanya mengikuti alamat yang dipercaya.
 */
class Pengunduh(
    private val aturan: AturanAlamat,
    private val pengenal: String,
    private val jeda: LongArray = longArrayOf(1000, 2500, 6000, 12000),
    private val tidur: (Long) -> Unit = { Thread.sleep(it) },
    private val sambung: (URL) -> HttpURLConnection = { it.openConnection() as HttpURLConnection },
) {
    class Balasan(val kode: Int, val isi: ByteArray, val etag: String?)

    private var alamatAkhir: Triple<String, URL, Long>? = null

    private fun buka(url: String, batal: Batal, kepala: Map<String, String>): HttpURLConnection {
        // Alamat hasil pengalihan GitHub berlaku beberapa menit; dipakai ulang supaya potongan kecil tidak bolak-balik.
        val ingat = alamatAkhir?.takeIf { it.first == url && System.nanoTime() - it.third < 120_000_000_000L }
        var u = ingat?.second ?: URL(url)
        var langkah = 0
        while (true) {
            batal.periksa()
            if (!aturan.alihanSah(u)) throw Galat(Sebab.LAYANAN, "dialihkan ke alamat yang tidak dipercaya: ${u.host}")
            val c = sambung(u)
            c.instanceFollowRedirects = false
            c.connectTimeout = 15_000
            c.readTimeout = 20_000
            c.useCaches = false
            c.setRequestProperty("Accept-Encoding", "identity")
            c.setRequestProperty("User-Agent", pengenal)
            kepala.forEach { (a, b) -> c.setRequestProperty(a, b) }
            batal.pasang(c)
            val kode = c.responseCode
            if (kode in intArrayOf(301, 302, 303, 307, 308)) {
                val l = c.getHeaderField("Location")
                c.disconnect()
                if (l == null || ++langkah > 6) throw Galat(Sebab.LAYANAN, "pengalihan server tidak selesai")
                u = URL(u, l)
                continue
            }
            if (ingat != null && kode >= 400) {
                c.disconnect()
                alamatAkhir = null
                return buka(url, batal, kepala)
            }
            if (langkah > 0 && kode < 300) alamatAkhir = Triple(url, u, System.nanoTime())
            return c
        }
    }

    private fun <T> ulangi(batal: Batal, maju: () -> Long, kerja: () -> T): T {
        var gagal = 0
        var titik = maju()
        while (true) {
            batal.periksa()
            try {
                return kerja()
            } catch (e: Galat) {
                // Server sedang bermasalah boleh dicoba lagi; sebab lain tidak akan membaik dengan mengulang.
                if (e.sebab != Sebab.LAYANAN || !e.message.orEmpty().startsWith(SEMENTARA)) throw e
                if (gagal >= jeda.size) throw e
            } catch (e: TanpaRentang) {
                throw e
            } catch (e: IOException) {
                batal.periksa()
                if (maju() > titik) gagal = 0
                titik = maju()
                if (gagal >= jeda.size) throw Galat(Sebab.JARINGAN, "koneksi terputus: ${e.message ?: e.javaClass.simpleName}", e)
            }
            tidur(jeda[gagal++])
        }
    }

    private fun salahKode(kode: Int): Galat = when (kode) {
        in 500..599, 408, 429 -> Galat(Sebab.LAYANAN, "$SEMENTARA (kode $kode)")
        404 -> Galat(Sebab.LAYANAN, "berkas tidak ditemukan di server (kode 404)")
        else -> Galat(Sebab.LAYANAN, "server menolak (kode $kode)")
    }

    /** Ambil berkas kecil ke memori. Balasan 304 berarti isinya belum berubah sejak [etag]. */
    fun ambil(url: String, maks: Int, batal: Batal = Batal(), etag: String? = null, sekali: Boolean = false): Balasan {
        val kerja = {
            val c = buka(url, batal, if (etag != null) mapOf("If-None-Match" to etag) else emptyMap())
            try {
                when (val kode = c.responseCode) {
                    304 -> Balasan(304, ByteArray(0), etag)
                    200 -> Balasan(200, c.inputStream.use { bacaMaks(it, maks) }, c.getHeaderField("ETag"))
                    else -> throw salahKode(kode)
                }
            } finally {
                c.disconnect()
            }
        }
        if (!sekali) return ulangi(batal, { 0 }, kerja)
        return try {
            kerja()
        } catch (e: IOException) {
            batal.periksa()
            throw Galat(Sebab.JARINGAN, "tidak bisa terhubung: ${e.message ?: e.javaClass.simpleName}", e)
        }
    }

    private fun bacaMaks(m: InputStream, maks: Int): ByteArray {
        val k = java.io.ByteArrayOutputStream()
        m.salurkan(k) { _, _ -> if (k.size() > maks) throw Galat(Sebab.LAYANAN, "balasan server terlalu besar") }
        return k.toByteArray()
    }

    /**
     * Unduh satu berkas besar ke [bagian]. Kalau [bagian] sudah berisi sebagian, unduhan dilanjutkan dari situ.
     * @param lapor dipanggil dengan jumlah byte yang sudah ada
     */
    fun unduh(url: String, bagian: File, ukuran: Long, batal: Batal, lapor: (Long) -> Unit) {
        bagian.parentFile?.mkdirs()
        if (bagian.length() > ukuran) bagian.delete()
        lapor(bagian.length())
        ulangi(batal, { bagian.length() }) {
            val ada = bagian.length()
            if (ada == ukuran) return@ulangi
            val c = buka(url, batal, if (ada > 0) mapOf("Range" to "bytes=$ada-") else emptyMap())
            try {
                val kode = c.responseCode
                val lanjut = kode == 206 && mulaiRentang(c) == ada
                if (kode == 416) {
                    bagian.delete()
                    throw IOException("potongan lama tidak cocok, mulai dari awal")
                }
                if (kode != 200 && !lanjut) {
                    if (kode == 206) {
                        bagian.delete()
                        throw IOException("server memberi potongan yang salah")
                    }
                    throw salahKode(kode)
                }
                var total = if (lanjut) ada else 0L
                FileOutputStream(bagian, lanjut).use { k ->
                    c.inputStream.use { m ->
                        m.salurkan(k) { _, n ->
                            batal.periksa()
                            total += n
                            if (total > ukuran) throw Galat(Sebab.PAKET, "paket lebih besar dari yang dijanjikan")
                            lapor(total)
                        }
                    }
                    k.fd.sync()
                }
                if (total < ukuran) throw IOException("terputus di $total dari $ukuran byte")
            } finally {
                c.disconnect()
            }
        }
    }

    private fun mulaiRentang(c: HttpURLConnection): Long? =
        c.getHeaderField("Content-Range")?.let { Regex("""bytes (\d+)-""").find(it) }?.groupValues?.get(1)?.toLongOrNull()

    /**
     * Ambil satu potongan berkas lalu serahkan alirannya ke [baca].
     * @param rentang dihitung ulang tiap percobaan: awal dan akhir (tidak termasuk) yang masih kurang, atau null kalau sudah lengkap
     */
    fun potongan(url: String, batal: Batal, maju: () -> Long, rentang: () -> Pair<Long, Long>?, baca: (InputStream) -> Unit) {
        ulangi(batal, maju) {
            val (dari, sampai) = rentang() ?: return@ulangi
            val c = buka(url, batal, mapOf("Range" to "bytes=$dari-${sampai - 1}"))
            try {
                val kode = c.responseCode
                if (kode == 200) throw TanpaRentang()
                if (kode != 206) throw salahKode(kode)
                if (mulaiRentang(c) != dari) throw TanpaRentang()
                c.inputStream.use(baca)
            } finally {
                c.disconnect()
            }
        }
    }

    private companion object {
        const val SEMENTARA = "server sedang bermasalah"
    }
}
