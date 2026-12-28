package id.afterhours.game

import android.app.Application
import android.content.Context
import android.net.ConnectivityManager
import android.net.NetworkCapabilities
import android.os.Build
import android.os.Handler
import android.os.Looper
import com.google.crypto.tink.subtle.Ed25519Verify
import id.afterhours.inti.AturanAlamat
import id.afterhours.inti.DaftarBerkas
import id.afterhours.inti.Gudang
import id.afterhours.inti.Jaringan
import id.afterhours.inti.Keadaan
import id.afterhours.inti.PaketBawaan
import id.afterhours.inti.Pemasang
import id.afterhours.inti.Pembaruan
import id.afterhours.inti.PemeriksaTandaTangan
import id.afterhours.inti.Pengunduh
import id.afterhours.inti.Simpanan
import id.afterhours.inti.Versi
import id.afterhours.inti.sha256
import java.io.File
import java.util.Base64
import java.util.concurrent.ExecutorService
import java.util.concurrent.Executors

/**
 * Bagian yang hidup selama proses aplikasi, terpisah dari layar.
 *
 * files/game/   isi game per versi
 * files/saves/  simpanan pemain
 * files/cache/  manifes terakhir, waktu periksa, dan catatan kejadian
 */
class Aplikasi : Application() {
    val catatan by lazy { Catatan(File(filesDir, "cache/catatan.txt")) }
    val simpanan by lazy { Simpanan(File(filesDir, "saves"), catatan::tulis) }
    val gudang by lazy { Gudang(File(filesDir, "game"), PaketApk(this), simpanan, catatan::tulis) }

    /** Semua tulisan simpanan lewat satu thread ini, jadi urutannya sama dengan urutan game menyimpan. */
    val penulis: ExecutorService = Executors.newSingleThreadExecutor { Thread(it, "simpanan") }

    private val utama = Handler(Looper.getMainLooper())

    /** Layar yang sedang tampil, untuk menerima kabar pembaruan. Selalu dipanggil di thread utama. */
    var pendengar: ((Keadaan) -> Unit)? = null

    val pembaruan by lazy {
        val aturan = AturanAlamat(
            manifes = BuildConfig.MANIFES.split(","),
            awalanPaket = BuildConfig.AWALAN_PAKET.split(","),
            hostAlihan = BuildConfig.HOST.split(","),
            bolehHttp = BuildConfig.BOLEH_HTTP,
        )
        val kunci = BuildConfig.KUNCI_PUBLIK.split(",").filter { '=' in it }.associate {
            val (id, isi) = it.split("=", limit = 2)
            id to Base64.getDecoder().decode(isi)
        }
        Pembaruan(
            gudang = gudang,
            unduhan = Pengunduh(aturan, "AfterHours/${BuildConfig.VERSI_NATIVE} Android/${Build.VERSION.SDK_INT}"),
            aturan = aturan,
            kunci = kunci,
            ttd = PemeriksaTink,
            versiNative = BuildConfig.VERSI_NATIVE,
            cache = File(filesDir, "cache"),
            jaringan = ::jaringan,
            ruang = { filesDir.usableSpace },
            lapor = { k -> utama.post { pendengar?.invoke(k) } },
            catat = catatan::tulis,
        )
    }

    private fun jaringan(): Jaringan {
        val m = getSystemService(Context.CONNECTIVITY_SERVICE) as ConnectivityManager
        val k = m.getNetworkCapabilities(m.activeNetwork ?: return Jaringan.PUTUS) ?: return Jaringan.PUTUS
        if (!k.hasCapability(NetworkCapabilities.NET_CAPABILITY_INTERNET)) return Jaringan.PUTUS
        return if (m.isActiveNetworkMetered) Jaringan.HEMAT else Jaringan.BEBAS
    }
}

/** Tanda tangan diperiksa dengan pustaka Tink dari Google, karena Ed25519 bawaan Android baru ada sejak Android 13. */
internal object PemeriksaTink : PemeriksaTandaTangan {
    override fun sah(kunciPublik: ByteArray, isi: ByteArray, tandaTangan: ByteArray): Boolean = try {
        Ed25519Verify(kunciPublik).verify(tandaTangan, isi)
        true
    } catch (_: java.security.GeneralSecurityException) {
        false
    }
}

/** Paket game yang ikut di dalam APK. */
internal class PaketApk(private val konteks: Context) : PaketBawaan {
    private val teks by lazy { konteks.assets.open("paket/${DaftarBerkas.NAMA}").use { it.readBytes() } }
    private val daftar by lazy { DaftarBerkas.baca(String(teks, Charsets.UTF_8)) }

    override val versi: Versi get() = daftar.versi

    override val sidik: String by lazy { sha256(teks) }

    override fun bongkar(ke: File) = konteks.assets.open("paket/paket.zip").use { Pemasang.bongkar(it, daftar, teks, ke) }
}
