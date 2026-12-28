package id.afterhours.game

import android.app.ActivityManager
import android.app.ApplicationExitInfo
import android.content.ActivityNotFoundException
import android.content.ClipData
import android.content.ClipboardManager
import android.content.Context
import android.content.Intent
import android.media.AudioAttributes
import android.media.AudioManager
import android.media.MediaPlayer
import android.net.ConnectivityManager
import android.net.Network
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.os.SystemClock
import android.view.View
import android.view.WindowManager
import android.widget.FrameLayout
import android.widget.Toast
import androidx.activity.ComponentActivity
import androidx.activity.OnBackPressedCallback
import androidx.core.splashscreen.SplashScreen.Companion.installSplashScreen
import androidx.core.view.ViewCompat
import androidx.core.view.WindowCompat
import androidx.core.view.WindowInsetsCompat
import androidx.core.view.WindowInsetsControllerCompat
import androidx.webkit.WebViewCompat
import com.google.gson.JsonObject
import com.google.gson.JsonParser
import id.afterhours.inti.Galat
import id.afterhours.inti.Keadaan
import id.afterhours.inti.Otomatis
import id.afterhours.inti.Sebab
import id.afterhours.inti.Tahap
import id.afterhours.inti.Versi
import java.util.concurrent.TimeUnit
import kotlin.concurrent.thread

/** Satu-satunya layar: intro logo di depan, WebView berisi game di belakangnya. */
class MainActivity : ComponentActivity() {
    private val app get() = application as Aplikasi
    private val utama = Handler(Looper.getMainLooper())
    private lateinit var akar: FrameLayout

    private var layar: LayarGame? = null
    private var tirai: IntroView? = null
    private var darurat: View? = null
    private var suara: MediaPlayer? = null

    /** Versi game yang sedang dimuat atau dimainkan. */
    private var versi: Versi? = null

    /** Game sudah melapor siap. Sejak saat ini versinya dianggap sehat. */
    private var siap = false

    /** Naik tiap kali game dibuka dari awal, supaya hasil kerja lama yang terlambat datang diabaikan. */
    private var giliran = 0
    private var tampil = false
    private var tepi = intArrayOf(0, 0)
    private var papan = 0
    private var tekanKembali = 0L

    // ---------- dibuka ----------

    override fun onCreate(savedInstanceState: Bundle?) {
        val pembuka = installSplashScreen()
        // Keadaan lama tidak dipulihkan: game selalu melanjutkan dari simpanannya sendiri.
        super.onCreate(null)
        app.catatan.tulis("dibuka: aplikasi ${BuildConfig.VERSI_NATIVE} (APK ${BuildConfig.VERSION_NAME}), Android ${Build.VERSION.RELEASE}, ${Build.MANUFACTURER} ${Build.MODEL}, WebView ${WebViewCompat.getCurrentWebViewPackage(this)?.versionName}")
        WindowCompat.setDecorFitsSystemWindows(window, false)
        window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
        volumeControlStream = AudioManager.STREAM_MUSIC
        akar = FrameLayout(this).apply { setBackgroundColor(getColor(R.color.malam)) }
        setContentView(akar)
        pasangTepi()
        sembunyikanBilah()
        onBackPressedDispatcher.addCallback(this, object : OnBackPressedCallback(true) {
            override fun handleOnBackPressed() = tombolKembali()
        })
        app.pendengar = pendengar
        pantauJaringan()
        if (!webViewCukupBaru()) return

        pasangTirai()
        siapkanSuara()
        var introSiap = false
        pembuka.setKeepOnScreenCondition { !introSiap }
        pembuka.setOnExitAnimationListener {
            it.remove()
            mulaiIntro()
        }
        // WebView dibuat selagi layar pembuka sistem masih tampil, karena pembuatannya menahan thread utama sesaat.
        utama.post {
            if (layar == null && darurat == null) buatLayar()
            introSiap = true
            // Sebagian HP tidak memanggil akhir layar pembuka.
            utama.postDelayed(::mulaiIntro, 900)
        }
        catatAkhirSebelumnya()
        val macet = pengingat.getInt(BELUM_SIAP, 0)
        bukaGame {
            app.simpanan.awalSesi()
            app.gudang.mulai().also {
                // Versi percobaan punya jalan sendiri (dikembalikan otomatis); versi lama yang terus macet butuh pilihan pemain.
                if (macet >= MACET_MAKS && app.gudang.baca().coba == null) throw MacetBerulang(it)
            }
        }
        utama.postDelayed({ if (versi == null) tirai?.keterangan = getString(R.string.menyiapkan) }, 1500)
    }

    /** Aplikasi berhenti sebelum game siap beberapa kali berturut-turut, biasanya karena mesin gambar HP. */
    private class MacetBerulang(val versi: Versi) : Exception("berhenti sebelum siap $MACET_MAKS kali berturut-turut")

    private val pengingat by lazy { getSharedPreferences("mulai", Context.MODE_PRIVATE) }

    /** Ditulis saat itu juga (commit), karena justru dibutuhkan kalau prosesnya mati sesaat kemudian. */
    private fun hitungBelumSiap(n: Int) {
        if (n != pengingat.getInt(BELUM_SIAP, 0)) pengingat.edit().putInt(BELUM_SIAP, n).commit()
    }

    /** Sebab proses terakhir berhenti menurut Android, supaya masalah yang mematikan aplikasi tetap terbaca di catatan. */
    private fun catatAkhirSebelumnya() {
        if (Build.VERSION.SDK_INT < 30) return
        val a = (getSystemService(Context.ACTIVITY_SERVICE) as ActivityManager).getHistoricalProcessExitReasons(null, 0, 1).firstOrNull() ?: return
        val sebab = when (a.reason) {
            ApplicationExitInfo.REASON_CRASH -> "kesalahan Kotlin"
            ApplicationExitInfo.REASON_CRASH_NATIVE -> "kesalahan mesin (native)"
            ApplicationExitInfo.REASON_ANR -> "tidak menjawab (ANR)"
            ApplicationExitInfo.REASON_LOW_MEMORY -> "memori HP habis"
            ApplicationExitInfo.REASON_INITIALIZATION_FAILURE -> "gagal disiapkan"
            ApplicationExitInfo.REASON_EXCESSIVE_RESOURCE_USAGE -> "terlalu banyak memakai HP"
            ApplicationExitInfo.REASON_DEPENDENCY_DIED -> "komponen yang dipakainya diganti, misalnya WebView baru diperbarui"
            ApplicationExitInfo.REASON_SIGNALED -> "dihentikan sistem (sinyal ${a.status})"
            else -> return
        }
        if (a.timestamp == pengingat.getLong(AKHIR_TERCATAT, 0)) return
        pengingat.edit().putLong(AKHIR_TERCATAT, a.timestamp).apply()
        app.catatan.tulis("sebelumnya aplikasi berhenti karena $sebab: ${a.description.orEmpty().take(300)}")
    }

    private fun webViewCukupBaru(): Boolean {
        val p = WebViewCompat.getCurrentWebViewPackage(this)
        val besar = p?.versionName?.substringBefore('.')?.toIntOrNull()
        if (p != null && (besar == null || besar >= LayarGame.CHROME_MIN)) return true
        tampilDarurat(
            getString(R.string.webview_judul), getString(R.string.webview_isi),
            listOf(
                getString(R.string.buka_play) to { bukaPlayStore(p?.packageName ?: "com.google.android.webview") },
                getString(R.string.coba_lagi) to { recreate() },
            ),
        )
        return false
    }

    private fun bukaPlayStore(paket: String) {
        for (u in listOf("market://details?id=$paket", "https://play.google.com/store/apps/details?id=$paket")) {
            try {
                startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(u)))
                return
            } catch (_: ActivityNotFoundException) {
            }
        }
    }

    // ---------- intro ----------

    private fun pasangTirai() {
        tirai?.let {
            it.hentikan()
            akar.removeView(it)
        }
        tirai = IntroView(this).also { t ->
            t.saatSelesai = {
                akar.removeView(t)
                if (tirai === t) tirai = null
            }
            akar.addView(t, FrameLayout.LayoutParams(FrameLayout.LayoutParams.MATCH_PARENT, FrameLayout.LayoutParams.MATCH_PARENT))
        }
    }

    private var introMulai = 0L

    private fun mulaiIntro() {
        val t = tirai ?: return
        if (t.sudahMulai) return
        t.mulai()
        introMulai = SystemClock.uptimeMillis()
        if (tampil) suara?.start()
    }

    /** Suara logo mengikuti volume efek yang diatur pemain di dalam game. */
    private fun siapkanSuara() = thread(name = "suara") {
        val k = app.simpanan.semua().kunci
        fun volume(isi: String?, dalam: Boolean): Float? = try {
            JsonParser.parseString(isi ?: "").asJsonObject.let { if (dalam) it["set"].asJsonObject else it }["sfx"].asFloat
        } catch (_: Exception) {
            null
        }
        val utamaKunci = if (k["jamkosong.mode"] == "bebas") "jamkosong.bebas" else "jamkosong.save"
        val v = volume(k[utamaKunci], true) ?: volume(k["jamkosong.set"], false) ?: .8f
        if (v <= .01f) return@thread
        val p = try {
            val atribut = AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_GAME).setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION).build()
            MediaPlayer.create(applicationContext, R.raw.intro, atribut, AudioManager.AUDIO_SESSION_ID_GENERATE)
        } catch (_: Exception) {
            null
        } ?: return@thread
        p.setVolume(v, v)
        utama.post {
            if (isDestroyed) {
                p.release()
                return@post
            }
            suara = p
            p.setOnCompletionListener { lepasSuara() }
            val lewat = SystemClock.uptimeMillis() - introMulai
            if (introMulai > 0 && tampil && lewat < 500) {
                p.seekTo(lewat.toInt())
                p.start()
            }
        }
    }

    private fun lepasSuara() {
        suara?.release()
        suara = null
    }

    // ---------- game ----------

    private fun buatLayar(): LayarGame? {
        try {
            lateinit var l: LayarGame
            l = LayarGame(
                layar = this,
                simpanan = {
                    // Tulisan yang masih antre diselesaikan dulu, baru dibaca.
                    try {
                        app.penulis.submit {}.get(3, TimeUnit.SECONDS)
                    } catch (_: Exception) {
                    }
                    app.simpanan.semua()
                },
                pesan = { t, o -> if (layar === l) pesan(t, o) },
                rusak = { s -> if (layar === l) gagalJalan(s, true) },
                mati = { macet -> if (layar === l) webViewMati(macet) },
                catat = app.catatan::tulis,
            )
            layar = l
            akar.addView(l.web, 0)
            return l
        } catch (e: Exception) {
            app.catatan.tulis("WebView tidak bisa dibuat: $e")
            tampilDarurat(
                getString(R.string.webview_judul), getString(R.string.webview_isi),
                listOf(getString(R.string.buka_play) to { bukaPlayStore("com.google.android.webview") }, getString(R.string.coba_lagi) to { recreate() }),
            )
            return null
        }
    }

    private fun tutupLayar() {
        layar?.tutup()
        layar = null
    }

    /** Tentukan versi di thread simpanan (setelah semua tulisan sebelumnya selesai), lalu muat game. */
    private fun bukaGame(tentukan: () -> Versi) {
        val no = ++giliran
        siap = false
        app.penulis.execute {
            val hasil = runCatching(tentukan)
            utama.post {
                if (no != giliran || isDestroyed) return@post
                hasil.onSuccess { muat(it) }.onFailure {
                    if (it is MacetBerulang) return@post tawarkanRingan(it.versi)
                    app.catatan.tulis("isi game tidak bisa disiapkan: $it")
                    val penuh = it is Galat && it.sebab == Sebab.RUANG || filesDir.usableSpace < 40_000_000
                    tampilDarurat(
                        getString(R.string.pasang_judul), getString(if (penuh) R.string.pasang_penuh else R.string.pasang_isi),
                        listOf(getString(R.string.coba_lagi) to { recreate() }, tombolCatatan()),
                    )
                }
            }
        }
    }

    private fun tawarkanRingan(v: Versi) {
        app.catatan.tulis("versi $v berhenti sebelum siap berulang kali")
        hitungBelumSiap(0)
        tampilDarurat(
            getString(R.string.macet_judul), getString(R.string.macet_isi),
            listOf(
                getString(R.string.coba_lagi) to { ulangi { app.gudang.mulai() } },
                getString(R.string.grafis_ringan) to {
                    ringan = true
                    ulangi { app.gudang.mulai() }
                },
                getString(R.string.pasang_ulang) to { ulangi { app.gudang.pasangUlang() } },
                tombolCatatan(),
            ),
        )
    }

    /** Paksa kualitas grafis paling rendah untuk pembukaan berikutnya. */
    private var ringan = false

    private fun muat(v: Versi) {
        val l = layar ?: buatLayar() ?: return
        versi = v
        siap = false
        app.catatan.tulis("memuat versi $v")
        if (tampil) hitungBelumSiap(pengingat.getInt(BELUM_SIAP, 0) + 1)
        l.muat(v.toString(), app.gudang.folder(v), ringan)
        ringan = false
        if (!tampil) l.web.onPause()
        sisaMuat = BATAS_MUAT
        utama.removeCallbacks(penjaga)
        utama.postDelayed(penjaga, 1000)
    }

    /** Detik yang tersisa sebelum versi yang belum terbukti dianggap macet. Hanya berjalan selama aplikasi tampil. */
    private var sisaMuat = 0
    private var kesalahan = ""
    private val penjaga = object : Runnable {
        override fun run() {
            if (siap || layar == null) return
            if (tampil && --sisaMuat <= 0) {
                gagalJalan(kesalahan.ifEmpty { "tidak selesai dimuat" }, false)
                return
            }
            utama.postDelayed(this, 1000)
        }
    }

    /**
     * Game tidak bisa mulai. Versi baru yang belum terbukti langsung dikembalikan ke versi sebelumnya; versi lama ditawari jalan keluar.
     * @param pasti game sudah jelas tidak akan pernah siap, bukan sekadar lama
     */
    private fun gagalJalan(sebab: String, pasti: Boolean) {
        val v = versi ?: return
        if (siap) return
        val no = ++giliran
        app.penulis.execute {
            val percobaan = app.gudang.baca().coba?.versi == v
            utama.post {
                if (no != giliran || isDestroyed || siap) return@post
                if (percobaan) {
                    // Layar ditutup dulu supaya versi yang rusak tidak bisa menulis simpanan lagi setelah dipulihkan.
                    tutupTirai(getString(R.string.mengembalikan))
                    tutupLayar()
                    bukaGame { app.gudang.gagal(v, sebab) ?: app.gudang.mulai() }
                } else if (pasti) {
                    app.catatan.tulis("versi $v tidak bisa jalan: $sebab")
                    tutupLayar()
                    tampilDarurat(
                        getString(R.string.rusak_judul), getString(R.string.rusak_isi, sebab.take(200)),
                        listOf(
                            getString(R.string.coba_lagi) to { ulangi { app.gudang.mulai() } },
                            getString(R.string.pasang_ulang) to { ulangi { app.gudang.pasangUlang() } },
                            tombolCatatan(),
                        ),
                    )
                }
            }
        }
    }

    private fun ulangi(tentukan: () -> Versi) {
        tutupTirai(null)
        bukaGame(tentukan)
    }

    /** Pasang kembali logo sebagai tirai selama game dibuka ulang. */
    private fun tutupTirai(keterangan: String?) {
        darurat?.let(akar::removeView)
        darurat = null
        pasangTirai()
        tirai?.keterangan = keterangan
        tirai?.mulai(langsungLogo = true)
    }

    private var matiTerakhir = 0L
    private var bukaSaatKembali = false

    /** Proses WebView berhenti: macet, atau dihentikan Android karena memori. Permainan terakhir sudah tersimpan di berkas aplikasi. */
    private fun webViewMati(macet: Boolean) {
        tutupLayar()
        if (!tampil) {
            // Dihentikan saat aplikasi di latar: dibuka lagi nanti saat pemain kembali.
            bukaSaatKembali = true
            return
        }
        val v = versi
        val kini = SystemClock.elapsedRealtime()
        val beruntun = kini - matiTerakhir < 60_000
        matiTerakhir = kini
        val belumSiap = !siap
        val no = ++giliran
        app.penulis.execute {
            val percobaan = v != null && belumSiap && macet && app.gudang.baca().coba?.versi == v
            utama.post {
                if (no != giliran || isDestroyed) return@post
                if (percobaan) {
                    tutupTirai(getString(R.string.mengembalikan))
                    bukaGame { app.gudang.gagal(v!!, "mesin gambar berhenti saat memuat") ?: app.gudang.mulai() }
                } else if (beruntun) {
                    tampilDarurat(
                        getString(R.string.berhenti_judul), getString(R.string.berhenti_isi),
                        listOf(getString(R.string.coba_lagi) to { ulangi { app.gudang.mulai() } }, tombolCatatan()),
                    )
                } else {
                    ulangi { v ?: app.gudang.mulai() }
                }
            }
        }
    }

    private fun tampilDarurat(judul: String, isi: String, tombol: List<Pair<String, () -> Unit>>) {
        tirai?.let {
            it.hentikan()
            akar.removeView(it)
        }
        tirai = null
        darurat?.let(akar::removeView)
        darurat = LayarDarurat(this, judul, isi, tombol).also(akar::addView)
    }

    private fun tombolCatatan() = getString(R.string.salin_catatan) to {
        salin(app.catatan.baca())
        Toast.makeText(this, R.string.catatan_tersalin, Toast.LENGTH_SHORT).show()
    }

    // ---------- pesan dari game ----------

    private fun balas(o: JsonObject, isi: JsonObject.() -> Unit) {
        val i = o["i"]?.asInt ?: return
        layar?.kirim(JsonObject().apply {
            addProperty("t", o["t"].asString)
            addProperty("i", i)
            isi()
        })
    }

    private fun pesan(t: String, o: JsonObject) {
        fun teks(k: String) = o[k]?.takeIf { it.isJsonPrimitive }?.asString
        when (t) {
            "simpan" -> {
                val k = teks("k") ?: return
                val v = teks("v") ?: return
                val n = o["n"]?.asLong ?: 0
                app.penulis.execute { app.simpanan.tulis(k, v, n) }
            }
            "hapus" -> {
                val k = teks("k") ?: return
                val n = o["n"]?.asLong ?: 0
                app.penulis.execute { app.simpanan.hapus(k, n) }
            }
            "muat" -> {
                val w = o["w"]?.asFloat ?: return
                val skala = akar.width / (o["W"]?.asFloat ?: return)
                tirai?.tempatLogo(o["x"].asFloat * skala, o["y"].asFloat * skala, w * skala)
            }
            "maju" -> tirai?.kemajuan((o["p"]?.asFloat ?: 0f) / 100)
            "siap" -> gameSiap(o["ms"]?.asInt ?: 0)
            "gagal" -> {
                val s = teks("pesan") ?: "tanpa keterangan"
                app.catatan.tulis("game melapor: $s")
                if (o["pasti"]?.asInt == 1) gagalJalan(s, true) else if (!siap) {
                    kesalahan = s
                    sisaMuat = minOf(sisaMuat, SISA_SETELAH_SALAH)
                }
            }
            "catat" -> app.catatan.tulis("game: ${teks("v")}")
            "keluar" -> if (o["tanya"] != null) tanyaKeluar() else keluar()
            "perbarui" -> perintahPembaruan(teks("a") ?: return, teks("v"))
            "salin" -> balas(o) { addProperty("ok", salin(teks("v") ?: "")) }
            "tempel" -> balas(o) { addProperty("v", tempelan()) }
            "bagikan" -> bagikan(teks("v") ?: return)
            "buka" -> bukaHalaman(teks("url"))
            "layar" -> aturLayar(o)
            "perangkat" -> balas(o) { Perangkat.baca(this@MainActivity, versi.toString()).entrySet().forEach { (a, b) -> add(a, b) } }
            "catatan" -> balas(o) { addProperty("v", app.catatan.baca()) }
            else -> app.catatan.tulis("pesan $t tidak dikenal aplikasi versi ${BuildConfig.VERSI_NATIVE}")
        }
    }

    private fun gameSiap(ms: Int) {
        if (siap) return
        siap = true
        hitungBelumSiap(0)
        val v = versi ?: return
        app.catatan.tulis("siap: versi $v dalam $ms ms")
        app.penulis.execute {
            app.gudang.lulus(v)
            app.pembaruan.buka(v)
        }
    }

    // ---------- pembaruan ----------

    private val pendengar: (Keadaan) -> Unit = { kirimPembaruan(it) }

    private fun kirimPembaruan(k: Keadaan) {
        layar?.kirim(JsonObject().apply {
            addProperty("t", "perbarui")
            add("k", k.keJson())
        })
    }

    private fun perintahPembaruan(a: String, v: String?) {
        val p = app.pembaruan
        when (a) {
            "keadaan" -> {
                kirimTepi()
                kirimPembaruan(if (siap) p.keadaan else Keadaan(Tahap.DIAM, versi ?: return))
            }
            "periksa" -> p.periksa(otomatis = false)
            "unduh" -> p.unduh()
            "batal" -> p.batalkan()
            "otomatis" -> p.aturOtomatis(Otomatis.dari(v))
            "terapkan" -> if (p.keadaan.tahap == Tahap.SIAP) {
                tutupTirai(getString(R.string.memasang, p.keadaan.baru.toString()))
                tutupLayar()
                bukaGame { app.gudang.mulai() }
            }
        }
    }

    private val jaringanKembali = object : ConnectivityManager.NetworkCallback() {
        override fun onAvailable(network: Network) {
            utama.postDelayed({
                val k = app.pembaruan.keadaan
                if (siap && !isDestroyed && (k.tahap == Tahap.LURING || k.tahap == Tahap.GAGAL && k.sebab == Sebab.JARINGAN)) app.pembaruan.periksa(otomatis = true)
            }, 2000)
        }
    }

    private fun pantauJaringan() = try {
        (getSystemService(Context.CONNECTIVITY_SERVICE) as ConnectivityManager).registerDefaultNetworkCallback(jaringanKembali)
    } catch (e: RuntimeException) {
        app.catatan.tulis("jaringan tidak bisa dipantau: $e")
    }

    // ---------- layar, papan ketik, tombol kembali ----------

    private fun sembunyikanBilah() = WindowInsetsControllerCompat(window, akar).run {
        systemBarsBehavior = WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE
        hide(WindowInsetsCompat.Type.systemBars())
    }

    /** Bilah yang dimunculkan sesuatu di luar game disembunyikan lagi. Yang digeser pemain hilang sendiri dan tidak terhitung tampil. */
    private val rapikanBilah = Runnable { if (tampil && papan == 0) sembunyikanBilah() }

    private fun pasangTepi() = ViewCompat.setOnApplyWindowInsetsListener(akar) { _, i ->
        val t = i.getInsets(WindowInsetsCompat.Type.displayCutout())
        if (t.left != tepi[0] || t.right != tepi[1]) {
            tepi = intArrayOf(t.left, t.right)
            kirimTepi()
        }
        val k = i.getInsets(WindowInsetsCompat.Type.ime()).bottom
        if (k != papan) {
            papan = k
            layar?.kirim(JsonObject().apply {
                addProperty("t", "papan")
                addProperty("tinggi", k / resources.displayMetrics.density)
            })
            if (k == 0) sembunyikanBilah()
        }
        utama.removeCallbacks(rapikanBilah)
        if (k == 0 && i.isVisible(WindowInsetsCompat.Type.statusBars())) utama.postDelayed(rapikanBilah, 1200)
        // Ditangani sendiri di sini; kalau diteruskan, WebView ikut menggeser isinya.
        WindowInsetsCompat.CONSUMED
    }

    private fun kirimTepi() = layar?.kirim(JsonObject().apply {
        val dp = resources.displayMetrics.density
        addProperty("t", "tepi")
        addProperty("kiri", tepi[0] / dp)
        addProperty("kanan", tepi[1] / dp)
    })

    private fun aturLayar(o: JsonObject) {
        o["nyala"]?.let { if (it.asBoolean) window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON) else window.clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON) }
        o["hz"]?.let { window.attributes = window.attributes.apply { preferredRefreshRate = it.asFloat } }
    }

    private fun tombolKembali() {
        val l = layar
        if (l == null || darurat != null || tirai != null) tanyaKeluar() else l.kirim(JsonObject().apply { addProperty("t", "kembali") })
    }

    private fun tanyaKeluar() {
        val kini = SystemClock.elapsedRealtime()
        if (kini - tekanKembali < 2500) return keluar()
        tekanKembali = kini
        Toast.makeText(this, R.string.tekan_lagi, Toast.LENGTH_SHORT).show()
    }

    private fun keluar() {
        layar?.web?.onPause()
        finishAndRemoveTask()
    }

    // ---------- papan klip dan halaman luar ----------

    private fun salin(v: String): Boolean = try {
        (getSystemService(Context.CLIPBOARD_SERVICE) as ClipboardManager).setPrimaryClip(ClipData.newPlainText("AFTER HOURS", v))
        true
    } catch (_: RuntimeException) {
        false
    }

    private fun tempelan(): String = try {
        (getSystemService(Context.CLIPBOARD_SERVICE) as ClipboardManager).primaryClip?.getItemAt(0)?.coerceToText(this)?.toString()?.take(4_000_000) ?: ""
    } catch (_: RuntimeException) {
        ""
    }

    private fun bagikan(v: String) = startActivity(Intent.createChooser(Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_TEXT, v), null))

    /** Hanya halaman rilis game ini yang boleh dibuka dari dalam game. */
    private fun bukaHalaman(url: String?) {
        val u = url?.takeIf { it.startsWith(BuildConfig.HALAMAN) } ?: BuildConfig.HALAMAN
        try {
            startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(u)))
        } catch (_: ActivityNotFoundException) {
            Toast.makeText(this, u, Toast.LENGTH_LONG).show()
        }
    }

    // ---------- pindah aplikasi ----------

    private val tidurkan = Runnable { layar?.web?.pauseTimers() }

    override fun onResume() {
        super.onResume()
        tampil = true
        utama.removeCallbacks(tidurkan)
        layar?.web?.run {
            resumeTimers()
            onResume()
        }
        if (introMulai > 0) suara?.start()
        sembunyikanBilah()
        if (bukaSaatKembali) {
            bukaSaatKembali = false
            ulangi { app.gudang.mulai() }
        }
        // Aplikasi yang dibiarkan terbuka berhari-hari tetap menanyakan pembaruan sesekali.
        if (siap && System.currentTimeMillis() - app.pembaruan.keadaan.terakhir > JEDA_PERIKSA) app.pembaruan.periksa(otomatis = true)
    }

    override fun onPause() {
        tampil = false
        suara?.takeIf { it.isPlaying }?.pause()
        // onPause membuat halaman tahu dirinya tersembunyi: game menyimpan dan menidurkan suaranya sendiri. Timer baru dihentikan sesudah itu sempat jalan.
        layar?.web?.onPause()
        utama.postDelayed(tidurkan, 600)
        super.onPause()
    }

    override fun onStop() {
        // Ditutup atau ditinggal pemain sebelum siap itu wajar, bukan tanda macet.
        if (!siap) hitungBelumSiap(0)
        super.onStop()
    }

    override fun onWindowFocusChanged(hasFocus: Boolean) {
        super.onWindowFocusChanged(hasFocus)
        if (hasFocus && papan == 0) sembunyikanBilah()
    }

    override fun onDestroy() {
        giliran++
        utama.removeCallbacksAndMessages(null)
        if (app.pendengar === pendengar) app.pendengar = null
        try {
            (getSystemService(Context.CONNECTIVITY_SERVICE) as ConnectivityManager).unregisterNetworkCallback(jaringanKembali)
        } catch (_: IllegalArgumentException) {
        }
        lepasSuara()
        tirai?.hentikan()
        layar?.web?.resumeTimers()
        tutupLayar()
        super.onDestroy()
    }

    private companion object {
        /** Cukup longgar untuk HP lambat; di HP target game siap dalam beberapa detik. */
        const val BATAS_MUAT = 150
        const val SISA_SETELAH_SALAH = 25
        const val JEDA_PERIKSA = 6 * 3_600_000L
        const val MACET_MAKS = 2
        const val BELUM_SIAP = "belum-siap"
        const val AKHIR_TERCATAT = "akhir-tercatat"
    }
}
