package id.afterhours.inti

import java.io.ByteArrayInputStream
import java.io.EOFException
import java.io.File
import java.io.FileOutputStream
import java.io.FilterInputStream
import java.io.IOException
import java.io.InputStream
import java.security.MessageDigest
import java.util.zip.Inflater
import java.util.zip.InflaterInputStream
import java.util.zip.ZipException
import java.util.zip.ZipInputStream

/** Berkas mana yang harus diunduh dan mana yang cukup disalin dari versi yang sedang terpasang. */
class Rencana(val salin: List<Pair<Berkas, Berkas>>, val unduh: List<List<Berkas>>) {
    val byteUnduh: Long get() = unduh.sumOf { it.last().letak + it.last().padat - it.first().letak }
    val byteSalin: Long get() = salin.sumOf { it.first.ukuran }

    companion object {
        /** Celah antarpotongan yang lebih kecil dari ini ikut diunduh, lebih murah daripada membuka permintaan baru. */
        private const val CELAH = 24 * 1024L

        fun susun(lama: DaftarBerkas?, baru: DaftarBerkas, sudah: (Berkas) -> Boolean = { false }): Rencana {
            val punya = HashMap<String, Berkas>()
            lama?.berkas?.forEach { punya["${it.sha256}/${it.ukuran}"] = it }
            val salin = ArrayList<Pair<Berkas, Berkas>>()
            val perlu = ArrayList<Berkas>()
            for (b in baru.berkas) {
                if (sudah(b)) continue
                val a = lama?.peta?.get(b.jalur)?.takeIf { it.sha256 == b.sha256 && it.ukuran == b.ukuran } ?: punya["${b.sha256}/${b.ukuran}"]
                if (a != null) salin.add(b to a) else perlu.add(b)
            }
            perlu.sortBy { it.letak }
            val kelompok = ArrayList<MutableList<Berkas>>()
            for (b in perlu) {
                val k = kelompok.lastOrNull()
                val akhir = k?.last()?.let { it.letak + it.padat }
                if (k != null && akhir != null && b.letak >= akhir && b.letak - akhir <= CELAH) k.add(b) else kelompok.add(mutableListOf(b))
            }
            return Rencana(salin, kelompok)
        }
    }
}

/** Menyusun isi satu versi game di folder staging. Tiap berkas dicocokkan sidik jarinya saat ditulis. */
object Pemasang {
    private fun tujuan(folder: File, jalur: String): File {
        val f = File(folder, jalur)
        // Jalur sudah disaring di DaftarBerkas; ini pagar kedua supaya isi paket tidak bisa keluar dari foldernya.
        if (!f.canonicalPath.startsWith(folder.canonicalPath + File.separator)) throw Galat(Sebab.PAKET, "jalur berkas keluar folder: $jalur")
        f.parentFile?.mkdirs()
        return f
    }

    private fun tulisBerkas(m: InputStream, b: Berkas, folder: File, batal: Batal?, lapor: (Long) -> Unit) {
        val f = tujuan(folder, b.jalur)
        val d = MessageDigest.getInstance("SHA-256")
        var n = 0L
        FileOutputStream(f).use { k ->
            m.salurkan(k) { x, l ->
                batal?.periksa()
                d.update(x, 0, l)
                n += l
                if (n > b.ukuran) throw Galat(Sebab.PAKET, "${b.jalur} lebih besar dari daftar")
                lapor(l.toLong())
            }
        }
        if (n != b.ukuran || d.digest().keHex() != b.sha256) {
            f.delete()
            throw Galat(Sebab.PAKET, "${b.jalur} tidak cocok dengan sidik jarinya")
        }
    }

    /** Bongkar ZIP utuh. Isinya harus persis sama dengan [daftar]: tidak kurang, tidak lebih, tidak berubah. */
    fun bongkar(zip: InputStream, daftar: DaftarBerkas, teksDaftar: ByteArray, folder: File, batal: Batal? = null, lapor: (Long) -> Unit = {}) {
        val sudah = HashSet<String>()
        try {
            ZipInputStream(zip.buffered(1 shl 16)).use { z ->
                while (true) {
                    val e = z.nextEntry ?: break
                    batal?.periksa()
                    if (e.isDirectory || e.name == DaftarBerkas.NAMA) continue
                    val b = daftar.peta[e.name] ?: throw Galat(Sebab.PAKET, "berkas tak dikenal di paket: ${e.name.take(80)}")
                    if (!sudah.add(e.name)) throw Galat(Sebab.PAKET, "berkas ganda di paket: ${e.name}")
                    tulisBerkas(object : FilterInputStream(z) {
                        override fun close() = Unit
                    }, b, folder, batal, lapor)
                }
            }
        } catch (e: ZipException) {
            throw Galat(Sebab.PAKET, "ZIP rusak: ${e.message}", e)
        } catch (e: EOFException) {
            throw Galat(Sebab.PAKET, "ZIP terpotong", e)
        } catch (e: IllegalArgumentException) {
            throw Galat(Sebab.PAKET, "ZIP rusak: ${e.message}", e)
        }
        if (sudah.size != daftar.berkas.size) {
            throw Galat(Sebab.PAKET, "paket kurang ${daftar.berkas.size - sudah.size} berkas, misalnya ${daftar.berkas.first { it.jalur !in sudah }.jalur}")
        }
        File(folder, DaftarBerkas.NAMA).tulisAtomik(teksDaftar)
    }

    /** Salin berkas yang tidak berubah dari versi terpasang. Hasil false berarti berkas lamanya ternyata rusak dan harus diunduh. */
    fun salin(dari: File, b: Berkas, folder: File, batal: Batal, lapor: (Long) -> Unit): Boolean = try {
        dari.inputStream().use { tulisBerkas(it, b, folder, batal, lapor) }
        true
    } catch (e: Galat) {
        if (e.sebab == Sebab.BATAL) throw e
        false
    } catch (_: java.io.FileNotFoundException) {
        false
    }

    /**
     * Baca sekelompok berkas yang berurutan di dalam ZIP langsung dari satu potongan unduhan.
     * @param jadi dipanggil tiap satu berkas selesai dan terbukti cocok
     */
    fun dariPotongan(m: InputStream, kelompok: List<Berkas>, folder: File, batal: Batal, lapor: (Long) -> Unit, jadi: (Berkas) -> Unit) {
        var posisi = kelompok.first().letak
        for (b in kelompok) {
            lewati(m, b.letak - posisi)
            if (b.padat > PADAT_MAKS) throw Galat(Sebab.PAKET, "${b.jalur} terlalu besar")
            // Satu byte nol di belakang diminta pustaka zlib untuk data deflate tanpa kepala.
            val isi = ByteArray(b.padat.toInt() + 1)
            var n = 0
            while (n < b.padat) {
                batal.periksa()
                val l = m.read(isi, n, minOf(1 shl 16, b.padat.toInt() - n))
                if (l < 0) throw IOException("sambungan putus di tengah ${b.jalur}")
                n += l
                lapor(l.toLong())
            }
            if (b.cara == 0) {
                tulisBerkas(ByteArrayInputStream(isi, 0, n), b, folder, batal) {}
            } else {
                val inf = Inflater(true)
                try {
                    tulisBerkas(InflaterInputStream(ByteArrayInputStream(isi), inf, 1 shl 15), b, folder, batal) {}
                } catch (e: IOException) {
                    if (e is ZipException || e is EOFException) throw Galat(Sebab.PAKET, "${b.jalur} rusak: ${e.message}", e)
                    throw e
                } finally {
                    inf.end()
                }
            }
            jadi(b)
            posisi = b.letak + b.padat
        }
    }

    private fun lewati(m: InputStream, n: Long) {
        var sisa = n
        while (sisa > 0) {
            val l = m.skip(sisa)
            if (l > 0) sisa -= l else if (m.read() < 0) throw IOException("sambungan putus") else sisa--
        }
    }

    private const val PADAT_MAKS = 64L * 1024 * 1024
}
