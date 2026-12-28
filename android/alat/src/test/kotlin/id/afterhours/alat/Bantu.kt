package id.afterhours.alat

import com.sun.net.httpserver.HttpExchange
import com.sun.net.httpserver.HttpServer
import id.afterhours.inti.AturanAlamat
import id.afterhours.inti.DaftarBerkas
import id.afterhours.inti.Gudang
import id.afterhours.inti.Jaringan
import id.afterhours.inti.Keadaan
import id.afterhours.inti.Manifes
import id.afterhours.inti.PaketBawaan
import id.afterhours.inti.Pemasang
import id.afterhours.inti.Pembaruan
import id.afterhours.inti.Pengunduh
import id.afterhours.inti.Simpanan
import id.afterhours.inti.Tahap
import id.afterhours.inti.Versi
import id.afterhours.inti.sha256
import java.io.File
import java.net.InetSocketAddress
import java.nio.file.Files
import java.util.concurrent.Executors
import java.util.concurrent.atomic.AtomicInteger
import java.util.concurrent.atomic.AtomicLong
import kotlin.random.Random

/** GitHub tiruan di komputer sendiri: Pages untuk manifes, Releases untuk paket, lengkap dengan pengalihan dan gangguan yang bisa diatur. */
class GitHubTiruan : AutoCloseable {
    val isi = HashMap<String, ByteArray>()
    val permintaan = ArrayList<String>()
    val terkirim = AtomicLong()

    /** Putuskan sambungan setelah sekian byte, sebanyak [putusKali] permintaan. */
    @Volatile var putusSetelah = Int.MAX_VALUE
    val putusKali = AtomicInteger(0)
    @Volatile var tanpaRentang = false
    @Volatile var kode = 0
    @Volatile var lambat = 0L
    @Volatile var alihkanKe: String? = null

    private val server = HttpServer.create(InetSocketAddress("127.0.0.1", 0), 0).apply {
        executor = Executors.newCachedThreadPool { Thread(it).apply { isDaemon = true } }
        createContext("/") { x -> try { layani(x) } catch (_: Exception) { } finally { x.close() } }
        start()
    }
    val alamat = "http://127.0.0.1:${server.address.port}"

    private fun layani(x: HttpExchange) {
        val p = x.requestURI.path
        val r = x.requestHeaders.getFirst("Range")
        synchronized(permintaan) { permintaan.add(p + (r?.let { " $it" } ?: "")) }
        if (kode != 0) return x.sendResponseHeaders(kode, -1)
        if (p.startsWith("/repo/")) {
            // seperti GitHub: berkas rilis selalu dialihkan ke gudang lain
            x.responseHeaders.add("Location", (alihkanKe ?: "$alamat/gudang/") + p.removePrefix("/repo/"))
            return x.sendResponseHeaders(302, -1)
        }
        val b = isi[p] ?: return x.sendResponseHeaders(404, -1)
        val etag = "\"${sha256(b).take(16)}\""
        x.responseHeaders.add("ETag", etag)
        if (x.requestHeaders.getFirst("If-None-Match") == etag) return x.sendResponseHeaders(304, -1)
        var dari = 0
        var sampai = b.size
        if (r != null && !tanpaRentang) {
            val (a, z) = Regex("""bytes=(\d+)-(\d*)""").find(r)!!.destructured
            dari = a.toInt()
            if (z.isNotEmpty()) sampai = minOf(b.size, z.toInt() + 1)
            if (dari >= b.size) return x.sendResponseHeaders(416, -1)
            x.responseHeaders.add("Content-Range", "bytes $dari-${sampai - 1}/${b.size}")
        }
        x.sendResponseHeaders(if (r != null && !tanpaRentang) 206 else 200, (sampai - dari).toLong())
        val putus = p.endsWith(".zip") && putusKali.get() > 0
        if (putus) putusKali.decrementAndGet()
        var n = 0
        while (dari + n < sampai) {
            val l = minOf(8192, sampai - dari - n)
            if (putus && n + l > putusSetelah) {
                x.responseBody.write(b, dari + n, maxOf(0, putusSetelah - n)); x.responseBody.flush()
                throw IllegalStateException("putus")
            }
            x.responseBody.write(b, dari + n, l)
            terkirim.addAndGet(l.toLong())
            n += l
            if (lambat > 0) Thread.sleep(lambat)
        }
        x.responseBody.close()
    }

    override fun close() = server.stop(0)
}

/** Meja uji lengkap: folder game berbagai versi, kunci, server tiruan, dan satu HP tiruan. */
class Meja(versiBawaan: String = "1.0.0", private val versiNative: Int = 1) : AutoCloseable {
    val dasar: File = Files.createTempDirectory("ah-uji").toFile()
    val kunci = Ed25519.buat()
    val github = GitHubTiruan()
    val catatan = ArrayList<String>()
    val riwayat = ArrayList<Keadaan>()
    @Volatile var jaringan = Jaringan.BEBAS
    @Volatile var ruang = Long.MAX_VALUE / 4
    @Volatile var jam = 1_800_000_000_000L

    /** Bikin folder game kecil yang bentuknya seperti game asli. */
    fun game(versi: String, native: Int = 1, ubah: (MutableMap<String, ByteArray>) -> Unit = {}): File {
        val acak = Random(7)
        val m = linkedMapOf(
            "index.html" to "<!DOCTYPE html><script type=module src=js/main.js></script>".toByteArray(),
            "css/game.css" to "body{margin:0}".repeat(300).toByteArray(),
            "js/app.js" to "export const a=1;".repeat(200).toByteArray(),
            "js/main.js" to "import './app.js';// $versi\n".repeat(500).toByteArray(),
            "js/cerita.js" to "export const E='satu';".repeat(2000).toByteArray(),
        )
        repeat(24) { m["tex/f$it.webp"] = acak.nextBytes(20_000 + it * 1500) }
        ubah(m)
        m["versi.json"] = """{"versi":"$versi","native":$native,"catatan":["Isi versi $versi"]}""".toByteArray()
        val f = File(dasar, "game-$versi").apply { deleteRecursively() }
        m.forEach { (j, b) -> File(f, j).apply { parentFile.mkdirs() }.writeBytes(b) }
        return f
    }

    val folderBawaan = game(versiBawaan)
    var paketBawaan = Kemas.kemas(folderBawaan)

    val simpanan by lazy { Simpanan(File(dasar, "hp/files/saves")) { catatan.add(it) } }
    private val aturan
        get() = AturanAlamat(
            manifes = listOf("${github.alamat}/pages/latest.json", "${github.alamat}/repo/latest.json"),
            awalanPaket = listOf("${github.alamat}/repo/"), hostAlihan = listOf("127.0.0.1"), bolehHttp = true,
        )

    fun gudang(bawaan: Kemas.Hasil = paketBawaan) = Gudang(File(dasar, "hp/files/game"), object : PaketBawaan {
        override val versi = bawaan.daftar.versi
        override val sidik = sha256(bawaan.daftar.keJson().toByteArray())
        override fun bongkar(ke: File) = Pemasang.bongkar(bawaan.zip.inputStream(), bawaan.daftar, bawaan.daftar.keJson().toByteArray(), ke)
    }, simpanan) { catatan.add(it) }

    fun pembaruan(g: Gudang) = Pembaruan(
        gudang = g,
        unduhan = Pengunduh(aturan, "uji", jeda = longArrayOf(1, 1, 1), tidur = { Thread.sleep(it) }),
        aturan = aturan, kunci = mapOf("ah1" to kunci.publik), ttd = Ed25519.pemeriksa, versiNative = versiNative,
        cache = File(dasar, "hp/files/cache"), jaringan = { jaringan }, ruang = { ruang },
        lapor = { k -> synchronized(riwayat) { riwayat.add(k) } }, catat = { catatan.add(it) }, jam = { jam },
    )

    /** Rilis versi baru di GitHub tiruan. */
    fun rilis(
        folder: File, di: List<String> = listOf("/pages/latest.json", "/gudang/latest.json"), rahasia: ByteArray = kunci.rahasia,
        rusak: (ByteArray) -> ByteArray = { it }, ubahManifes: (String) -> String = { it },
    ): Kemas.Hasil {
        val h = Kemas.kemas(folder)
        val teks = h.daftar.keJson().toByteArray()
        val v = h.daftar.versi
        val m = Manifes(
            v, h.daftar.nativeMin, "v$v", "${github.alamat}/repo/v$v/paket.zip", h.zip.size.toLong(), sha256(h.zip),
            "${github.alamat}/repo/v$v/berkas.json", teks.size.toLong(), sha256(teks), false, listOf("Isi versi $v"), "2026-12-28T00:00:00Z", "",
        )
        val isi = ubahManifes(m.keJson())
        val amplop = Manifes.amplop(isi, "ah1", Ed25519.tandai(rahasia, isi.toByteArray())).toByteArray()
        di.forEach { github.isi[it] = amplop }
        github.isi["/gudang/v$v/paket.zip"] = rusak(h.zip)
        github.isi["/gudang/v$v/berkas.json"] = teks
        return h
    }

    fun tahap(): List<Tahap> = synchronized(riwayat) { riwayat.map { it.tahap } }.fold(ArrayList()) { a, t -> if (a.lastOrNull() != t) a.add(t); a }

    fun samaPersis(v: Versi, g: Gudang, h: Kemas.Hasil): Boolean =
        h.daftar.berkas.all { sha256(File(g.folder(v), it.jalur)) == it.sha256 } &&
            g.folder(v).walkTopDown().filter { it.isFile && it.name != DaftarBerkas.NAMA }.count() == h.daftar.berkas.size

    override fun close() {
        github.close()
        dasar.deleteRecursively()
    }
}
