package id.afterhours.game

import android.app.Activity
import android.app.ActivityManager
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.os.BatteryManager
import android.os.Build
import android.os.PowerManager
import androidx.webkit.WebViewCompat
import com.google.gson.JsonObject

/** Keterangan HP untuk "Rekam performa": yang tidak bisa dibaca dari halaman web. Hanya ditampilkan ke pemain, tidak dikirim. */
internal object Perangkat {
    private val PANAS = arrayOf("normal", "agak hangat", "hangat", "panas", "sangat panas", "darurat", "mati paksa")

    fun baca(a: Activity, versiGame: String): JsonObject = JsonObject().apply {
        addProperty("model", "${Build.MANUFACTURER} ${Build.MODEL}".trim())
        addProperty("chip", if (Build.VERSION.SDK_INT >= 31) "${Build.SOC_MANUFACTURER} ${Build.SOC_MODEL}" else Build.HARDWARE)
        addProperty("android", Build.VERSION.RELEASE)
        addProperty("webview", WebViewCompat.getCurrentWebViewPackage(a)?.versionName ?: "tidak ada")
        addProperty("game", versiGame)
        @Suppress("DEPRECATION")
        addProperty("hz", (if (Build.VERSION.SDK_INT >= 30) a.display else a.windowManager.defaultDisplay)?.refreshRate ?: 0f)
        val baterai = a.registerReceiver(null, IntentFilter(Intent.ACTION_BATTERY_CHANGED))
        addProperty("suhu", (baterai?.getIntExtra(BatteryManager.EXTRA_TEMPERATURE, 0) ?: 0) / 10.0)
        val daya = a.getSystemService(Context.POWER_SERVICE) as PowerManager
        addProperty("panas", if (Build.VERSION.SDK_INT >= 29) PANAS.getOrElse(daya.currentThermalStatus) { "?" } else "tidak terbaca")
        val m = ActivityManager.MemoryInfo()
        (a.getSystemService(Context.ACTIVITY_SERVICE) as ActivityManager).getMemoryInfo(m)
        addProperty("sisa", m.availMem / 1048576)
        addProperty("ram", m.totalMem / 1048576)
    }
}
