package id.afterhours.inti

import java.io.File
import java.io.FileOutputStream
import java.io.IOException
import java.io.InputStream
import java.io.OutputStream
import java.security.MessageDigest

private val HEX = "0123456789abcdef".toCharArray()

fun ByteArray.keHex(): String {
    val s = CharArray(size * 2)
    for (i in indices) {
        val b = this[i].toInt() and 255
        s[i * 2] = HEX[b shr 4]
        s[i * 2 + 1] = HEX[b and 15]
    }
    return String(s)
}

fun sha256(isi: ByteArray): String = MessageDigest.getInstance("SHA-256").digest(isi).keHex()

fun sha256(berkas: File): String {
    val d = MessageDigest.getInstance("SHA-256")
    berkas.inputStream().use { m -> m.salurkan(null) { b, n -> d.update(b, 0, n) } }
    return d.digest().keHex()
}

/** Alirkan isi ke [ke] (boleh kosong) sambil melaporkan tiap potongan. */
internal inline fun InputStream.salurkan(ke: OutputStream?, tiap: (ByteArray, Int) -> Unit): Long {
    val b = ByteArray(1 shl 16)
    var total = 0L
    while (true) {
        val n = read(b)
        if (n < 0) return total
        ke?.write(b, 0, n)
        tiap(b, n)
        total += n
    }
}

/**
 * Tulis berkas secara atomik: isi baru ditulis ke berkas sementara, dipaksa turun ke penyimpanan, lalu menggantikan yang lama.
 * Kalau HP mati di tengah jalan, yang tersisa selalu versi lama atau versi baru, tidak pernah setengah jadi.
 */
fun File.tulisAtomik(isi: ByteArray) {
    parentFile?.mkdirs()
    val baru = File(parentFile, "$name.baru")
    FileOutputStream(baru).use {
        it.write(isi)
        it.fd.sync()
    }
    if (!baru.renameTo(this)) {
        // Windows tidak mau menimpa lewat rename; di Android cabang ini tidak pernah terpakai.
        delete()
        if (!baru.renameTo(this)) throw IOException("tidak bisa mengganti $name")
    }
}

fun File.tulisAtomik(isi: String) = tulisAtomik(isi.toByteArray())

/** Baca berkas teks, atau null kalau tidak ada atau tidak terbaca. */
fun File.teksAtauNull(): String? = try {
    if (isFile) readText() else null
} catch (_: IOException) {
    null
}
