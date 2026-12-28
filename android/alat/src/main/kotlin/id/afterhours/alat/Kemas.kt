package id.afterhours.alat

import com.google.gson.JsonParser
import id.afterhours.inti.Berkas
import id.afterhours.inti.DaftarBerkas
import id.afterhours.inti.Versi
import id.afterhours.inti.sha256
import java.io.ByteArrayOutputStream
import java.io.File
import java.util.zip.CRC32
import java.util.zip.Deflater

/**
 * Mengemas folder game menjadi satu ZIP dan daftar berkasnya.
 *
 * Isinya selalu sama persis untuk folder yang sama (urutan dan tanggal dibuat tetap), dan letak tiap berkas di dalam ZIP dicatat,
 * supaya aplikasi bisa mengambil berkas yang berubah saja langsung dari ZIP yang sama.
 */
object Kemas {
    class Hasil(val zip: ByteArray, val daftar: DaftarBerkas)

    /** Berkas yang sering berubah dikumpulkan di depan supaya potongan unduhannya menyambung. */
    private fun giliran(j: String) = when {
        j == "index.html" || j == "versi.json" -> 0
        j.startsWith("css/") -> 1
        j.endsWith(".js") && !j.endsWith(".data.js") -> 2
        j.endsWith(".data.js") -> 3
        j.startsWith("font/") -> 4
        else -> 5
    }

    fun versiFolder(folder: File): Pair<Versi, Int> {
        val o = JsonParser.parseString(File(folder, "versi.json").readText()).asJsonObject
        return (Versi.baca(o["versi"].asString) ?: error("versi.json: nomor versi harus tiga angka, misalnya 1.0.1")) to o["native"].asInt
    }

    fun kemas(folder: File): Hasil {
        val (versi, native) = versiFolder(folder)
        val semua = folder.walkTopDown().filter { it.isFile && !it.name.startsWith(".") }
            .map { it.relativeTo(folder).invariantSeparatorsPath to it }
            .sortedWith(compareBy({ giliran(it.first) }, { it.first })).toList()
        semua.firstOrNull { !DaftarBerkas.jalurSah(it.first) }?.let { error("nama berkas tidak didukung: ${it.first}") }

        val zip = ByteArrayOutputStream()
        val pusat = ByteArrayOutputStream()
        val daftar = ArrayList<Berkas>()
        for ((jalur, f) in semua) {
            val isi = f.readBytes()
            val padat = deflate(isi)
            val cara = if (padat.size < isi.size * 0.97) 8 else 0
            val data = if (cara == 8) padat else isi
            val crc = CRC32().apply { update(isi) }.value
            val nama = jalur.toByteArray()
            val kepala = zip.size()
            zip.u32(0x04034b50); zip.umum(cara, crc, data.size, isi.size, nama.size); zip.write(nama)
            val letak = zip.size()
            zip.write(data)
            pusat.u32(0x02014b50); pusat.u16(20); pusat.umum(cara, crc, data.size, isi.size, nama.size)
            pusat.u16(0); pusat.u16(0); pusat.u16(0); pusat.u32(0); pusat.u32(kepala.toLong()); pusat.write(nama)
            daftar.add(Berkas(jalur, isi.size.toLong(), sha256(isi), letak.toLong(), data.size.toLong(), cara))
        }
        val awal = zip.size()
        zip.write(pusat.toByteArray())
        zip.u32(0x06054b50); zip.u16(0); zip.u16(0); zip.u16(semua.size); zip.u16(semua.size)
        zip.u32(pusat.size().toLong()); zip.u32(awal.toLong()); zip.u16(0)
        val d = DaftarBerkas(versi, native, daftar)
        DaftarBerkas.baca(d.keJson()) // menolak paket yang nanti akan ditolak aplikasi
        return Hasil(zip.toByteArray(), d)
    }

    private fun deflate(isi: ByteArray): ByteArray {
        val d = Deflater(9, true)
        d.setInput(isi)
        d.finish()
        val k = ByteArrayOutputStream(isi.size / 2 + 64)
        val b = ByteArray(1 shl 16)
        while (!d.finished()) k.write(b, 0, d.deflate(b))
        d.end()
        return k.toByteArray()
    }

    /** Bagian kepala yang sama di catatan lokal dan pusat: versi alat, tanda, cara, tanggal tetap 1 Januari 1980, CRC, dan ukuran. */
    private fun ByteArrayOutputStream.umum(cara: Int, crc: Long, padat: Int, isi: Int, nama: Int) {
        u16(20); u16(0); u16(cara); u16(0); u16(0x21); u32(crc); u32(padat.toLong()); u32(isi.toLong()); u16(nama); u16(0)
    }

    private fun ByteArrayOutputStream.u16(v: Int) {
        write(v); write(v shr 8)
    }

    private fun ByteArrayOutputStream.u32(v: Long) {
        for (i in 0..3) write((v shr (8 * i)).toInt())
    }
}
