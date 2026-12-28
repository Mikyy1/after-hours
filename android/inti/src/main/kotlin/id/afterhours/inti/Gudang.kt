package id.afterhours.inti

import com.google.gson.JsonNull
import com.google.gson.JsonObject
import com.google.gson.JsonParser
import java.io.File
import java.io.IOException

/** Paket game yang ikut di dalam APK: selalu ada, jadi selalu bisa menjadi pijakan terakhir. */
interface PaketBawaan {
    val versi: Versi

    /** Sidik jari daftar berkasnya, untuk membedakan dua APK yang nomor versi gamenya sama. */
    val sidik: String

    /** Bongkar paket ke folder kosong [ke], lengkap dengan berkas.json. */
    fun bongkar(ke: File)
}

/** Pelindung simpanan pemain di sekitar pergantian versi. */
interface PelindungSimpanan {
    fun cadangkan(dari: Versi, ke: Versi)
    fun pulihkan(dari: Versi, ke: Versi)
}

/**
 * Tempat semua versi game di penyimpanan privat aplikasi.
 *
 * game/versions/<versi>/   isi game yang sudah terbukti utuh, tidak pernah diubah lagi
 * game/staging/            tempat unduhan dan bongkaran yang belum selesai
 * game/active_version.json versi yang dipakai, versi sebelumnya, versi yang menunggu, dan versi yang pernah gagal
 *
 * Folder versi hanya muncul lewat satu kali ganti nama dari staging, jadi game tidak pernah menunjuk ke isi yang setengah jadi.
 */
class Gudang(
    val akar: File,
    private val bawaan: PaketBawaan,
    private val simpanan: PelindungSimpanan,
    private val catat: (String) -> Unit = {},
) {
    /** Versi baru yang sedang dibuktikan: dianggap lulus setelah game melapor siap. */
    data class Coba(val versi: Versi, val kali: Int)

    /** Kabar untuk ditampilkan sekali di layar: "berhasil" atau "dikembalikan". */
    data class Kabar(val jenis: String, val dari: Versi, val ke: Versi, val sebab: String = "")

    data class Status(
        val aktif: Versi? = null,
        val sebelum: Versi? = null,
        val tunggu: Versi? = null,
        val coba: Coba? = null,
        val gagal: Map<Versi, String> = emptyMap(),
        val kabar: Kabar? = null,
    )

    val folderVersi = File(akar, "versions")
    val staging = File(akar, "staging")
    private val berkasStatus = File(akar, "active_version.json")

    fun folder(v: Versi) = File(folderVersi, v.toString())

    // ---------- status ----------

    @Synchronized
    fun baca(): Status {
        val teks = berkasStatus.teksAtauNull()
        if (teks != null) {
            try {
                val o = JsonParser.parseString(teks).asJsonObject
                fun v(k: String) = o[k]?.takeUnless { it.isJsonNull }?.let { Versi.baca(it.asString) }
                val c = o["trial"]?.takeIf { it.isJsonObject }?.asJsonObject
                val k = o["news"]?.takeIf { it.isJsonObject }?.asJsonObject
                return Status(
                    aktif = v("active"), sebelum = v("previous"), tunggu = v("pending"),
                    coba = c?.let { Versi.baca(it["version"].asString)?.let { cv -> Coba(cv, c["attempts"].asInt) } },
                    gagal = o["failed"]?.asJsonObject?.entrySet()?.mapNotNull { (a, b) -> Versi.baca(a)?.let { it to b.asString } }?.toMap() ?: emptyMap(),
                    kabar = k?.let {
                        val d = Versi.baca(it["from"].asString)
                        val t = Versi.baca(it["to"].asString)
                        if (d != null && t != null) Kabar(it["type"].asString, d, t, it["reason"]?.asString ?: "") else null
                    },
                )
            } catch (e: Exception) {
                catat("active_version.json rusak, disusun ulang: ${e.message}")
            }
        }
        // Berkas status hilang atau rusak: pakai versi tertinggi yang masih utuh.
        return Status(aktif = terpasang().sortedDescending().firstOrNull { utuh(it, true) })
    }

    @Synchronized
    fun tulis(s: Status) {
        val o = JsonObject()
        fun v(k: String, x: Versi?) = if (x == null) o.add(k, JsonNull.INSTANCE) else o.addProperty(k, x.toString())
        v("active", s.aktif)
        v("previous", s.sebelum)
        v("pending", s.tunggu)
        s.coba?.let { c ->
            o.add("trial", JsonObject().apply {
                addProperty("version", c.versi.toString())
                addProperty("attempts", c.kali)
            })
        }
        if (s.gagal.isNotEmpty()) o.add("failed", JsonObject().apply { s.gagal.forEach { (a, b) -> addProperty(a.toString(), b) } })
        s.kabar?.let { k ->
            o.add("news", JsonObject().apply {
                addProperty("type", k.jenis)
                addProperty("from", k.dari.toString())
                addProperty("to", k.ke.toString())
                addProperty("reason", k.sebab)
            })
        }
        berkasStatus.tulisAtomik(o.toString())
    }

    fun terpasang(): List<Versi> = folderVersi.list()?.mapNotNull { Versi.baca(it) } ?: emptyList()

    fun daftar(v: Versi): DaftarBerkas? = daftarDi(folder(v))

    private fun sidikTerpasang(v: Versi): String? = File(folder(v), DaftarBerkas.NAMA).takeIf { it.isFile }?.let { sha256(it) }

    private fun daftarDi(f: File): DaftarBerkas? = File(f, DaftarBerkas.NAMA).teksAtauNull()?.let {
        try {
            DaftarBerkas.baca(it)
        } catch (_: Galat) {
            null
        }
    }

    /** Semua berkas ada dengan ukuran yang benar; [penuh] ikut mencocokkan sidik jari tiap berkas. */
    fun utuh(v: Versi, penuh: Boolean): Boolean = utuhDi(folder(v), v, penuh)

    private fun utuhDi(f: File, v: Versi, penuh: Boolean): Boolean {
        val d = daftarDi(f) ?: return false
        if (d.versi != v) return false
        return d.berkas.all {
            val x = File(f, it.jalur)
            x.length() == it.ukuran && x.isFile && (!penuh || sha256(x) == it.sha256)
        }
    }

    // ---------- saat aplikasi dibuka ----------

    /** Dipanggil sekali tiap aplikasi dibuka, sebelum game dimuat. Hasilnya versi yang harus dijalankan. */
    @Synchronized
    fun mulai(): Versi {
        var s = baca()

        // Versi baru yang terakhir dicoba belum pernah melapor siap.
        s.coba?.let { c ->
            when {
                c.versi != s.aktif -> s = s.copy(coba = null)
                c.kali >= MAKS_COBA -> s = mundur(s, "tidak selesai dimuat setelah ${c.kali} kali dibuka")
                !utuh(c.versi, true) -> s = mundur(s, "berkasnya rusak")
                else -> {
                    tulis(s.copy(coba = c.copy(kali = c.kali + 1)))
                    return c.versi
                }
            }
        }

        // Pembaruan yang sudah selesai dipasang, menunggu game dibuka kembali.
        s.tunggu?.let { t ->
            val a = s.aktif
            if (a != null && t > a && t > bawaan.versi && t !in s.gagal && utuh(t, true)) {
                s = aktifkan(s, t)
            } else {
                catat("versi $t yang menunggu dilewati")
                if (t != a && t != s.sebelum) buang(folder(t))
                s = s.copy(tunggu = null)
                tulis(s)
            }
        }

        // Pertama kali dibuka, atau APK baru membawa isi game yang lebih baru.
        val a = s.aktif
        if (a == null) {
            pasangBawaan()
            s = s.copy(aktif = bawaan.versi)
            tulis(s)
        } else if (bawaan.versi > a && bawaan.versi !in s.gagal) {
            pasangBawaan()
            s = aktifkan(s, bawaan.versi)
        }

        // APK dipasang ulang dengan isi berbeda di nomor yang sama (biasa terjadi selama pengembangan): pakai isi dari APK.
        if (s.aktif == bawaan.versi && s.coba == null && sidikTerpasang(bawaan.versi).let { it != null && it != bawaan.sidik }) {
            buang(folder(bawaan.versi))
            pasangBawaan()
        }

        if (!utuh(s.aktif!!, false)) s = perbaiki(s)
        return s.aktif!!
    }

    private fun aktifkan(s: Status, v: Versi): Status {
        val a = s.aktif!!
        simpanan.cadangkan(a, v)
        val b = s.copy(aktif = v, sebelum = a, tunggu = null, coba = Coba(v, 1), kabar = null)
        tulis(b)
        catat("versi $v diaktifkan, sebelumnya $a")
        return b
    }

    private fun pasangBawaan() {
        val v = bawaan.versi
        if (utuh(v, true)) return
        val s = File(staging, "bawaan")
        buang(s)
        if (!s.mkdirs()) throw IOException("tidak bisa membuat folder staging")
        bawaan.bongkar(s)
        pindahkan(s, v)
        catat("paket bawaan $v dipasang")
    }

    /** Versi aktif rusak di penyimpanan (bukan karena isinya salah): pakai versi sebelumnya, atau pasang ulang bawaan APK. */
    private fun perbaiki(s: Status): Status {
        val rusak = s.aktif!!
        catat("versi $rusak rusak di penyimpanan")
        val p = s.sebelum
        val tujuan = if (rusak != bawaan.versi && p != null && utuh(p, true)) p else bawaan.versi
        if (rusak != tujuan) buang(folder(rusak))
        if (tujuan == bawaan.versi) pasangBawaan()
        val b = s.copy(
            aktif = tujuan, sebelum = null, coba = null,
            kabar = if (tujuan == rusak) s.kabar else Kabar("dikembalikan", rusak, tujuan, "berkasnya rusak di penyimpanan"),
        )
        tulis(b)
        return b
    }

    // ---------- lulus dan mundur ----------

    /** Game melapor siap: versi ini terbukti jalan, yang lebih lama dari versi sebelumnya boleh dihapus. */
    @Synchronized
    fun lulus(v: Versi) {
        var s = baca()
        if (s.coba?.versi == v) {
            s = s.copy(coba = null, kabar = Kabar("berhasil", s.sebelum ?: v, v))
            tulis(s)
            catat("versi $v lulus")
        }
        rapikan(s)
    }

    /**
     * Versi [v] gagal dijalankan saat ini juga.
     * @return versi yang harus dijalankan sebagai gantinya, atau null kalau [v] bukan versi percobaan
     */
    @Synchronized
    fun gagal(v: Versi, sebab: String): Versi? {
        val s = baca()
        if (s.coba?.versi != v) return null
        return mundur(s, sebab).aktif
    }

    private fun mundur(s: Status, sebab: String): Status {
        val v = s.coba!!.versi
        val p = s.sebelum
        val tujuan = if (p != null && utuh(p, true)) p else bawaan.versi.also { pasangBawaan() }
        simpanan.pulihkan(p ?: tujuan, v)
        val b = s.copy(
            aktif = tujuan, sebelum = null, tunggu = null, coba = null,
            gagal = s.gagal + (v to sebab), kabar = Kabar("dikembalikan", v, tujuan, sebab),
        )
        tulis(b)
        if (tujuan != v) buang(folder(v))
        catat("versi $v dibatalkan ($sebab), kembali ke $tujuan")
        return b
    }

    /** Jalan keluar terakhir yang diminta pemain: buang semua isi game dan pasang lagi yang dari APK. Simpanan tidak disentuh. */
    @Synchronized
    fun pasangUlang(): Versi {
        buang(folder(bawaan.versi))
        pasangBawaan()
        val s = Status(aktif = bawaan.versi)
        tulis(s)
        rapikan(s)
        return bawaan.versi
    }

    @Synchronized
    fun kabarDibaca() {
        val s = baca()
        if (s.kabar != null) tulis(s.copy(kabar = null))
    }

    /** Pemain meminta versi yang pernah gagal dicoba sekali lagi. */
    @Synchronized
    fun lupakanGagal(v: Versi) {
        val s = baca()
        if (v in s.gagal) tulis(s.copy(gagal = s.gagal - v))
    }

    // ---------- menerima versi baru ----------

    fun folderStaging(v: Versi) = File(staging, v.toString())

    /** Pindahkan isi staging yang sudah lengkap menjadi versi yang menunggu dibuka kembali. Versi aktif tidak tersentuh. */
    @Synchronized
    fun terima(v: Versi) {
        val s = baca()
        if (v == s.aktif || v == s.coba?.versi) throw Galat(Sebab.AKTIVASI, "versi $v sedang dipakai")
        val f = folderStaging(v)
        if (!utuhDi(f, v, true)) throw Galat(Sebab.PAKET, "isi versi $v tidak utuh")
        pindahkan(f, v)
        tulis(s.copy(tunggu = v, gagal = s.gagal - v))
        catat("versi $v siap, menunggu game dibuka kembali")
    }

    private fun pindahkan(dari: File, v: Versi) {
        val ke = folder(v)
        if (ke.exists()) buang(ke)
        folderVersi.mkdirs()
        if (!dari.renameTo(ke)) throw Galat(Sebab.AKTIVASI, "tidak bisa memindahkan versi $v")
    }

    private fun rapikan(s: Status) {
        val pakai = setOfNotNull(s.aktif, s.sebelum, s.tunggu)
        for (v in terpasang()) if (v !in pakai) buang(folder(v))
        for (f in staging.listFiles() ?: return) {
            // Sisa unduhan untuk versi yang lebih baru dibiarkan supaya bisa dilanjutkan.
            val v = Versi.baca(f.name.split(".").take(3).joinToString("."))
            if (v == null || (s.aktif != null && v <= s.aktif)) f.deleteRecursively()
        }
    }

    /** Hapus folder tanpa pernah menyisakan folder versi yang tampak lengkap padahal sudah terhapus sebagian. */
    private fun buang(f: File) {
        if (!f.exists()) return
        staging.mkdirs()
        val t = File(staging, "buang-${System.nanoTime()}")
        (if (f.renameTo(t)) t else f).deleteRecursively()
    }

    companion object {
        /** Versi baru boleh gagal selesai dimuat sebanyak ini sebelum dikembalikan. */
        const val MAKS_COBA = 2
    }
}
