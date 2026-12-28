package id.afterhours.game

import android.util.Log
import java.io.File
import java.io.IOException
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

/** Catatan kejadian penting (pergantian versi, pembaruan gagal, WebView berhenti) untuk mencari sebab masalah. Tidak pernah dikirim sendiri. */
class Catatan(private val berkas: File) {
    private val jam = SimpleDateFormat("yyyy-MM-dd HH:mm:ss", Locale.US)

    @Synchronized
    fun tulis(pesan: String) {
        Log.i(TAG, pesan)
        try {
            berkas.parentFile?.mkdirs()
            if (berkas.length() > MAKS) berkas.writeText(berkas.readText().takeLast(MAKS / 2).substringAfter('\n'))
            berkas.appendText("${jam.format(Date())} ${pesan.replace('\n', ' ').take(600)}\n")
        } catch (e: IOException) {
            Log.w(TAG, "catatan tidak bisa ditulis", e)
        }
    }

    @Synchronized
    fun baca(): String = try {
        if (berkas.isFile) berkas.readText() else ""
    } catch (_: IOException) {
        ""
    }

    companion object {
        const val TAG = "AfterHours"
        private const val MAKS = 96 * 1024
    }
}
