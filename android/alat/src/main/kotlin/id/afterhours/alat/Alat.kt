package id.afterhours.alat

import com.google.gson.JsonParser
import id.afterhours.inti.AturanAlamat
import id.afterhours.inti.DaftarBerkas
import id.afterhours.inti.Manifes
import id.afterhours.inti.Pemasang
import id.afterhours.inti.sha256
import java.io.File
import java.time.Instant
import java.util.Base64
import kotlin.system.exitProcess

/**
 * Perintah untuk mengemas dan menandatangani rilis game. Dipakai Gradle dan GitHub Actions.
 *
 *   kemas   <folder game> <folder keluaran>          paket.zip dan berkas.json
 *   manifes <folder game> <folder keluaran> <repo>   latest.json bertanda tangan (kunci dari variabel AH_ED25519, id dari AH_ID_KUNCI)
 *   periksa <latest.json> <id=kunci publik> [zip] [berkas.json]
 *   kunci                                            pasangan kunci baru
 */
fun main(arg: Array<String>) {
    try {
        when (arg.firstOrNull()) {
            "kemas" -> kemas(File(arg[1]), File(arg[2]))
            "manifes" -> manifes(File(arg[1]), File(arg[2]), arg[3])
            "periksa" -> periksa(File(arg[1]), arg[2], arg.getOrNull(3)?.let(::File), arg.getOrNull(4)?.let(::File))
            "kunci" -> Ed25519.buat().let {
                println("rahasia=" + Base64.getEncoder().encodeToString(it.rahasia))
                println("publik=" + Base64.getEncoder().encodeToString(it.publik))
            }
            else -> error("perintah: kemas | manifes | periksa | kunci")
        }
    } catch (e: Exception) {
        System.err.println("GAGAL: ${e.message}")
        exitProcess(1)
    }
}

private fun kemas(game: File, keluar: File) {
    val h = Kemas.kemas(game)
    keluar.mkdirs()
    File(keluar, "paket.zip").writeBytes(h.zip)
    File(keluar, "berkas.json").writeText(h.daftar.keJson())
    // Bukti bahwa aplikasi nanti bisa membongkarnya: pakai pembongkar yang sama persis.
    val coba = File(keluar, "coba-bongkar").apply { deleteRecursively(); mkdirs() }
    Pemasang.bongkar(h.zip.inputStream(), DaftarBerkas.baca(h.daftar.keJson()), h.daftar.keJson().toByteArray(), coba)
    coba.deleteRecursively()
    println("versi ${h.daftar.versi}: ${h.daftar.berkas.size} berkas, ${h.daftar.total} byte, ZIP ${h.zip.size} byte, sha256 ${sha256(h.zip)}")
}

private fun manifes(game: File, keluar: File, repo: String) {
    val rahasia = System.getenv("AH_ED25519")?.trim().orEmpty()
    if (rahasia.isEmpty()) error("AH_ED25519 kosong: kunci penanda tangan belum dipasang di GitHub Secrets")
    val zip = File(keluar, "paket.zip")
    val daftar = File(keluar, "berkas.json")
    val v = DaftarBerkas.baca(daftar.readText())
    val info = JsonParser.parseString(File(game, "versi.json").readText()).asJsonObject
    // AH_DASAR_URL hanya untuk uji dengan server tiruan
    val uji = System.getenv("AH_DASAR_URL")?.takeIf { it.isNotBlank() }
    val dasar = "${uji ?: "https://github.com/$repo/releases/download"}/v${v.versi}"
    val m = Manifes(
        versi = v.versi, nativeMin = v.nativeMin, tag = "v${v.versi}",
        paketUrl = "$dasar/${namaPaket(v)}", paketUkuran = zip.length(), paketSha256 = sha256(zip),
        daftarUrl = "$dasar/${namaDaftar(v)}", daftarUkuran = daftar.length(), daftarSha256 = sha256(daftar),
        wajib = info["wajib"]?.asBoolean ?: false, catatan = info["catatan"].asJsonArray.map { it.asString },
        terbit = Instant.now().toString().take(19) + "Z", halaman = "https://github.com/$repo/releases/tag/v${v.versi}",
    )
    val isi = m.keJson()
    Manifes.isi(isi, if (uji != null) null else AturanAlamat(emptyList(), listOf("https://github.com/$repo/releases/download/"), listOf("github.com")))
    val tanda = Ed25519.tandai(Base64.getDecoder().decode(rahasia), isi.toByteArray())
    File(keluar, "latest.json").writeText(Manifes.amplop(isi, System.getenv("AH_ID_KUNCI") ?: "ah1", tanda))
    println("manifes v${v.versi} ditandatangani")
}

fun namaPaket(d: DaftarBerkas) = "after-hours-${d.versi}.zip"
fun namaDaftar(d: DaftarBerkas) = "berkas-${d.versi}.json"

private fun periksa(latest: File, kunci: String, zip: File?, daftar: File?) {
    val (id, publik) = kunci.split("=", limit = 2)
    val m = Manifes.buka(
        latest.readBytes(), mapOf(id to Base64.getDecoder().decode(publik)), Ed25519.pemeriksa,
        AturanAlamat(emptyList(), listOf("https://github.com/"), listOf("github.com")),
    )
    zip?.let { check(it.length() == m.paketUkuran && sha256(it) == m.paketSha256) { "ZIP tidak cocok dengan manifes" } }
    daftar?.let { check(it.length() == m.daftarUkuran && sha256(it) == m.daftarSha256) { "daftar berkas tidak cocok dengan manifes" } }
    println("manifes ${m.versi} sah, butuh aplikasi versi ${m.nativeMin}, paket ${m.paketUkuran} byte")
}
