package id.afterhours.game

import android.annotation.SuppressLint
import android.graphics.Color
import android.net.Uri
import android.view.View
import android.view.ViewGroup
import android.webkit.ConsoleMessage
import android.webkit.RenderProcessGoneDetail
import android.webkit.WebChromeClient
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import android.webkit.WebView
import android.webkit.WebViewClient
import androidx.webkit.JavaScriptReplyProxy
import androidx.webkit.WebViewAssetLoader
import androidx.webkit.WebViewCompat
import androidx.webkit.WebViewFeature
import com.google.gson.JsonObject
import com.google.gson.JsonParser
import id.afterhours.inti.Simpanan
import java.io.ByteArrayInputStream
import java.io.File
import java.io.FileInputStream
import java.io.IOException

/**
 * WebView yang menjalankan satu versi game dari penyimpanan HP.
 *
 * Semua permintaan dilayani dari folder versi itu lewat WebViewAssetLoader; permintaan ke alamat lain dijawab "ditolak" di sini juga,
 * jadi game tidak pernah menyentuh jaringan. Jembatan pesan hanya disuntikkan untuk alamat game sendiri.
 */
@SuppressLint("ViewConstructor")
internal class LayarGame(
    private val layar: MainActivity,
    private val simpanan: () -> Simpanan.Isi,
    private val pesan: (String, JsonObject) -> Unit,
    private val rusak: (String) -> Unit,
    private val mati: (Boolean) -> Unit,
    private val catat: (String) -> Unit,
) {
    val web = WebView(layar)
    private var balasan: JavaScriptReplyProxy? = null
    private var folder: File? = null
    private var versi = ""
    private var catatanKonsol = 0

    /** Pesan yang dikirim sebelum halaman siap mendengar. */
    private val antre = ArrayList<String>()

    private val pemuat = WebViewAssetLoader.Builder()
        .setDomain(DOMAIN)
        .addPathHandler("/game/") { jalur -> berkasGame(jalur) }
        .addPathHandler("/simpanan/") { jalur ->
            if (jalur == "semua.json") jawab("application/json", simpanan().keJson().toByteArray()) else null
        }
        .build()

    init {
        siapkan()
    }

    @SuppressLint("SetJavaScriptEnabled")
    private fun siapkan() {
        web.layoutParams = ViewGroup.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT)
        web.setBackgroundColor(Color.rgb(13, 20, 26))
        web.overScrollMode = View.OVER_SCROLL_NEVER
        web.isVerticalScrollBarEnabled = false
        web.isHorizontalScrollBarEnabled = false
        web.isHapticFeedbackEnabled = false
        // Tekan lama hanya berguna di kolom isian (untuk menempel kode simpanan).
        web.setOnLongClickListener { web.hitTestResult.type != WebView.HitTestResult.EDIT_TEXT_TYPE }
        with(web.settings) {
            javaScriptEnabled = true
            domStorageEnabled = true
            mediaPlaybackRequiresUserGesture = false
            allowFileAccess = false
            allowContentAccess = false
            blockNetworkLoads = true
            javaScriptCanOpenWindowsAutomatically = false
            setSupportMultipleWindows(false)
            setSupportZoom(false)
            builtInZoomControls = false
            useWideViewPort = true
            loadWithOverviewMode = false
            textZoom = 100
            setGeolocationEnabled(false)
        }
        WebView.setWebContentsDebuggingEnabled(BuildConfig.DEBUG)
        WebViewCompat.addWebMessageListener(web, "AHApp", setOf(ASAL)) { _, isi, asal, utama, balas ->
            if (!utama || asal.toString() != ASAL) return@addWebMessageListener
            val baru = balasan == null
            balasan = balas
            if (baru) kirimAntrean()
            val o = try {
                JsonParser.parseString(isi.data ?: return@addWebMessageListener).asJsonObject
            } catch (_: Exception) {
                return@addWebMessageListener
            }
            pesan(o["t"]?.asString ?: return@addWebMessageListener, o)
        }

        web.webViewClient = object : WebViewClient() {
            override fun shouldInterceptRequest(view: WebView, request: WebResourceRequest): WebResourceResponse? {
                val u = request.url
                if (u.scheme != "https" && u.scheme != "http") return null
                return pemuat.shouldInterceptRequest(u) ?: tolak(if (u.host == DOMAIN) 404 else 403, u)
            }

            override fun shouldOverrideUrlLoading(view: WebView, request: WebResourceRequest): Boolean = request.url.host != DOMAIN

            override fun onReceivedHttpError(view: WebView, request: WebResourceRequest, response: WebResourceResponse) {
                if (request.isForMainFrame) rusak("halaman utama tidak terbaca (${response.statusCode})")
            }

            override fun onRenderProcessGone(view: WebView, detail: RenderProcessGoneDetail): Boolean {
                catat("mesin WebView berhenti, ${if (detail.didCrash()) "macet" else "dihentikan sistem karena memori"}")
                mati(detail.didCrash())
                return true
            }
        }
        web.webChromeClient = object : WebChromeClient() {
            override fun onConsoleMessage(m: ConsoleMessage): Boolean {
                if (m.messageLevel() != ConsoleMessage.MessageLevel.ERROR) return true
                val s = "${m.message()} (${m.sourceId().substringAfterLast('/')}:${m.lineNumber()})"
                if (catatanKonsol++ < 40) catat("konsol: $s")
                // Modul yang salah tulis atau hilang membuat game tidak pernah mulai, dan kodenya sendiri tidak sempat melapor.
                if (KESALAHAN_MODUL.containsMatchIn(m.message())) rusak(s)
                return true
            }
        }
    }

    /** @param ringan minta game memakai kualitas grafis paling rendah */
    fun muat(v: String, f: File, ringan: Boolean = false) {
        folder = f
        versi = v
        balasan = null
        antre.clear()
        web.loadUrl("$ASAL/game/$v/index.html${if (ringan) "?ringan" else ""}")
    }

    fun kirim(o: JsonObject) {
        val b = balasan
        if (b == null) antre.add(o.toString()) else b.postMessage(o.toString())
    }

    private fun kirimAntrean() {
        val b = balasan ?: return
        antre.forEach(b::postMessage)
        antre.clear()
    }

    fun tutup() {
        (web.parent as? ViewGroup)?.removeView(web)
        web.webChromeClient = null
        web.destroy()
    }

    // ---------- berkas ----------

    private fun berkasGame(jalur: String): WebResourceResponse? {
        val akar = folder ?: return null
        val isi = jalur.removePrefix("$versi/")
        if (isi == jalur || isi.isEmpty()) return null
        val f = File(akar, isi)
        if (!f.canonicalPath.startsWith(akar.canonicalPath + File.separator)) return null
        return try {
            jawab(jenis(f.extension), FileInputStream(f), f.length())
        } catch (_: IOException) {
            null
        }
    }

    private fun jawab(jenis: String, isi: ByteArray) = jawab(jenis, ByteArrayInputStream(isi), isi.size.toLong())

    private fun jawab(jenis: String, isi: java.io.InputStream, panjang: Long): WebResourceResponse {
        val teks = jenis.startsWith("text/") || jenis == "application/json"
        val kepala = HashMap<String, String>()
        kepala["Content-Length"] = panjang.toString()
        kepala["Cache-Control"] = "no-store"
        kepala["X-Content-Type-Options"] = "nosniff"
        if (jenis == "text/html") kepala["Content-Security-Policy"] = CSP
        return WebResourceResponse(jenis, if (teks) "utf-8" else null, 200, "OK", kepala, isi)
    }

    private fun tolak(kode: Int, u: Uri): WebResourceResponse {
        catat("permintaan ditolak ($kode): ${u.toString().take(160)}")
        return WebResourceResponse("text/plain", "utf-8", kode, if (kode == 404) "Not Found" else "Forbidden", emptyMap(), ByteArrayInputStream(ByteArray(0)))
    }

    private fun jenis(akhiran: String) = when (akhiran.lowercase()) {
        "html" -> "text/html"
        "js", "mjs" -> "text/javascript"
        "css" -> "text/css"
        "json" -> "application/json"
        "webp" -> "image/webp"
        "png" -> "image/png"
        "jpg", "jpeg" -> "image/jpeg"
        "avif" -> "image/avif"
        "svg" -> "image/svg+xml"
        "woff2" -> "font/woff2"
        "wasm" -> "application/wasm"
        "ogg", "oga" -> "audio/ogg"
        "mp3" -> "audio/mpeg"
        "m4a" -> "audio/mp4"
        "webm" -> "video/webm"
        "mp4" -> "video/mp4"
        "txt" -> "text/plain"
        else -> "application/octet-stream"
    }

    companion object {
        const val DOMAIN = WebViewAssetLoader.DEFAULT_DOMAIN
        const val ASAL = "https://$DOMAIN"

        /** Mesin WebView paling lama yang punya semua yang dipakai game (DecompressionStream deflate-raw). */
        const val CHROME_MIN = 103

        private val KESALAHAN_MODUL = Regex("Uncaught SyntaxError|Failed to load module script|Failed to resolve module specifier|does not provide an export named")

        private const val CSP = "default-src 'none'; script-src 'self' blob: 'wasm-unsafe-eval'; worker-src 'self' blob:; style-src 'self' 'unsafe-inline'; " +
            "img-src 'self' blob: data:; font-src 'self'; media-src 'self' blob: data:; connect-src 'self' blob: data:; base-uri 'none'; form-action 'none'; frame-src 'none'"

        val didukung: Boolean get() = WebViewFeature.isFeatureSupported(WebViewFeature.WEB_MESSAGE_LISTENER)
    }
}
