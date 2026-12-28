package id.afterhours.game

import android.animation.ValueAnimator
import android.content.Context
import android.graphics.Canvas
import android.graphics.LinearGradient
import android.graphics.Paint
import android.graphics.Path
import android.graphics.RectF
import android.graphics.Shader
import android.view.Choreographer
import android.view.View
import kotlin.math.PI
import kotlin.math.cos
import kotlin.math.max
import kotlin.math.min
import kotlin.math.pow
import kotlin.math.sin

/**
 * Intro saat aplikasi dibuka: jam di dalam logo berjalan dari pukul 12 sampai pukul 5 sore, lalu nama AFTER HOURS keluar dari baliknya
 * dan lampu kota menyala. Sesudahnya logo meluncur ke tempat logo di layar muat game, jadi perpindahannya tidak terlihat.
 *
 * Digambar aplikasi, bukan WebView, supaya tetap halus selagi game dimuat di belakangnya.
 */
internal class IntroView(context: Context) : View(context) {
    /** Dipanggil sekali setelah layar muat game mengambil alih. */
    var saatSelesai: (() -> Unit)? = null

    private val dp = resources.displayMetrics.density
    private val kapur = context.getColor(R.color.kapur)
    private val lampu = context.getColor(R.color.lampu)
    private val malam = context.getColor(R.color.malam)

    private val isi = Paint(Paint.ANTI_ALIAS_FLAG)
    private val garis = Paint(Paint.ANTI_ALIAS_FLAG).apply { style = Paint.Style.STROKE }
    private val langit = Paint()
    private val tulisan = Paint(Paint.ANTI_ALIAS_FLAG).apply {
        color = 0xFFC8CFD2.toInt()
        textAlign = Paint.Align.CENTER
        textSize = 14 * dp
    }
    private val huruf: List<Path> = GambarLogo.HURUF.map { Jalur.baca(it.jalur) }
    private val jauh = Jalur.baca(GambarLogo.JAUH)
    private val kabel = Jalur.baca(GambarLogo.KABEL)
    private val dekat = GambarLogo.DEKAT.map { Jalur.baca(it) }
    private val busur = RectF(-GambarLogo.JARI, -GambarLogo.JARI, GambarLogo.JARI, GambarLogo.JARI)

    private var jalan = false
    private var mulaiDi = 0L
    private var waktu = 0f
    private var terakhir = 0L

    /** Kemajuan muat dari game, 0 sampai 1; menentukan berapa jendela yang sudah menyala. */
    private var maju = 0f
    private var majuHalus = 0f

    /** Tempat logo di layar muat game, dalam piksel layar: x, y, dan skala. */
    private var tujuan: FloatArray? = null
    private var luncur = -1f
    private var pudar = -1f
    private var lewati = false

    /** Keterangan kecil di bawah logo, hanya untuk kerja yang memang lama (memasang isi game). */
    var keterangan: String? = null
        set(v) {
            field = v
            invalidate()
        }

    private val detak = object : Choreographer.FrameCallback {
        override fun doFrame(t: Long) {
            if (!jalan) return
            maju(t)
            invalidate()
            if (jalan) Choreographer.getInstance().postFrameCallback(this)
        }
    }

    init {
        isClickable = true
        setOnClickListener { lewati = true }
        contentDescription = context.getString(R.string.nama_aplikasi)
    }

    /** @param langsungLogo mulai dari logo yang sudah terbentuk, dipakai sebagai tirai saat berganti versi */
    fun mulai(langsungLogo: Boolean = false) {
        if (jalan) return
        jalan = true
        waktu = if (langsungLogo || !ValueAnimator.areAnimatorsEnabled()) LOGO_JADI else 0f
        mulaiDi = 0L
        terakhir = 0L
        Choreographer.getInstance().postFrameCallback(detak)
    }

    val sudahMulai: Boolean get() = jalan

    fun kemajuan(p: Float) {
        maju = max(maju, p.coerceIn(0f, 1f))
    }

    /** Layar muat game sudah tergambar di belakang, dengan logo di kotak ini. */
    fun tempatLogo(x: Float, y: Float, lebar: Float) {
        val s = lebar / GambarLogo.LEBAR
        tujuan = floatArrayOf(x, y + 2 * s, s)
    }

    fun hentikan() {
        jalan = false
        Choreographer.getInstance().removeFrameCallback(detak)
    }

    private fun maju(t: Long) {
        // Lompatan panjang (WebView sedang disiapkan) tidak memotong animasi: waktunya ikut tertahan.
        val dt = if (terakhir == 0L) 0f else min((t - terakhir) / 1e9f, 0.05f)
        terakhir = t
        waktu += dt * if (lewati && waktu < LOGO_JADI) 4f else 1f
        majuHalus += (maju - majuHalus) * min(1f, dt * 6)
        if (luncur < 0 && tujuan != null && waktu >= LOGO_JADI) luncur = 0f
        if (luncur in 0f..1f) luncur = min(1.0001f, luncur + dt / LAMA_LUNCUR)
        if (luncur > 1f && pudar < 0) pudar = 0f
        if (pudar >= 0f) {
            pudar += dt / LAMA_PUDAR
            alpha = (1 - pudar).coerceIn(0f, 1f)
            if (pudar >= 1f) {
                hentikan()
                saatSelesai?.invoke()
                saatSelesai = null
            }
        }
    }

    // ---------- gambar ----------

    private fun ruas(a: Float, b: Float) = ((waktu - a) / (b - a)).coerceIn(0f, 1f)
    private fun keluar(x: Float) = 1 - (1 - x).pow(3)
    private fun masukKeluar(x: Float) = if (x < .5f) 4 * x * x * x else 1 - (-2 * x + 2).pow(3) / 2
    private fun campur(a: Float, b: Float, k: Float) = a + (b - a) * k

    override fun onDraw(c: Canvas) {
        val w = width.toFloat()
        val h = height.toFloat()
        if (w < 1 || h < 1) return
        c.drawColor(malam)
        val terang = keluar(ruas(1.55f, 2.45f))
        if (terang > 0) {
            if (langit.shader == null || langitTinggi != h) {
                langit.shader = LinearGradient(0f, h * .4f, 0f, h, 0x0019222B, 0xFF19222B.toInt(), Shader.TileMode.CLAMP)
                langitTinggi = h
            }
            langit.alpha = (terang * 255).toInt()
            c.drawRect(0f, 0f, w, h, langit)
        }
        val u = min(h, w * .5625f) / 100
        gambarKota(c, w, h, u)

        val s0 = 96 * dp / 102.3f
        val s1 = u * 84 / GambarLogo.LEBAR
        val buka = masukKeluar(ruas(1.22f, 1.72f))
        val g = if (luncur < 0) 0f else masukKeluar(luncur.coerceIn(0f, 1f))
        val t = tujuan ?: floatArrayOf(0f, 0f, s1)
        val sl = campur(s1, t[2], g)
        val lx = campur((w - GambarLogo.LEBAR * s1) / 2, t[0], g)
        val ly = campur((h - GambarLogo.TINGGI * s1) / 2 - u * 4 * terang, t[1], g)
        val s = campur(s0, sl, buka)
        val cx = campur(w / 2, lx + GambarLogo.O_X * sl, buka)
        val cy = campur(h / 2, ly + GambarLogo.O_Y * sl, buka)

        gambarGarisJam(c, w / 2, h / 2, s0)
        gambarHuruf(c, cx, cy, s, h)
        val sudut = campur(150 * masukKeluar(ruas(.12f, 1.30f)), maju * 350.8f, g)
        val denyut = 1 + .045f * sin(PI.toFloat() * ruas(1.28f, 1.46f)) * (1 - buka)
        gambarCincin(c, cx, cy, s * denyut, sudut)

        keterangan?.let {
            tulisan.alpha = (255 * keluar(ruas(1.9f, 2.4f)) * (1 - g)).toInt()
            c.drawText(it, w / 2, ly + (GambarLogo.TINGGI + 2) * sl + 30 * dp, tulisan)
        }
    }

    private var langitTinggi = 0f

    private fun gambarKota(c: Canvas, w: Float, h: Float, u: Float) {
        val j = keluar(ruas(1.45f, 2.35f))
        if (j <= 0) return
        val d = keluar(ruas(1.60f, 2.55f))
        val tinggi = u * 44
        val s = max(w / GambarLogo.KOTA_LEBAR, tinggi / GambarLogo.KOTA_TINGGI)
        val x = (w - GambarLogo.KOTA_LEBAR * s) / 2
        val y = h - GambarLogo.KOTA_TINGGI * s
        val nyala = (majuHalus * GambarLogo.JENDELA.size / 4).toInt()

        c.save()
        c.translate(x, y + (1 - j) * tinggi * .75f)
        c.scale(s, s)
        isi.color = 0xFF1C2731.toInt()
        c.drawPath(jauh, isi)
        gambarJendela(c, nyala, false)
        c.restore()

        c.save()
        c.translate(x, y + (1 - d) * tinggi * .9f)
        c.scale(s, s)
        garis.color = 0xFF0A1015.toInt()
        garis.strokeWidth = 1.6f
        garis.strokeCap = Paint.Cap.BUTT
        c.drawPath(kabel, garis)
        isi.color = 0xFF0A1015.toInt()
        for (p in dekat) c.drawPath(p, isi)
        gambarJendela(c, nyala, true)
        c.restore()
    }

    private fun gambarJendela(c: Canvas, nyala: Int, rumah: Boolean) {
        val r = GambarLogo.JENDELA
        for (i in 0 until r.size / 4) {
            val l = r[i * 4 + 2]
            if ((l > 10) != rumah) continue
            isi.color = if (i >= nyala) 0xFF22303B.toInt() else if ((i + 1) % 3 == 0) 0xFFFFD08A.toInt() else lampu
            val a = r[i * 4]
            val b = r[i * 4 + 1]
            c.drawRoundRect(a, b, a + l, b + r[i * 4 + 3], 1f, 1f, isi)
        }
    }

    /** Dua belas garis jam di sekeliling cincin; yang sudah dilewati jarum menyala kuning. */
    private fun gambarGarisJam(c: Canvas, x: Float, y: Float, s: Float) {
        val tampak = ruas(.05f, .3f) * (1 - ruas(1.12f, 1.3f))
        if (tampak <= 0) return
        val sudut = 150 * masukKeluar(ruas(.12f, 1.30f))
        garis.strokeWidth = 2.4f * s
        garis.strokeCap = Paint.Cap.ROUND
        for (i in 0 until 12) {
            val panjang = keluar(ruas(.04f + i * .016f, .30f + i * .016f))
            val lewat = i <= 5 && i * 30 <= sudut + .5f
            val r = i * PI.toFloat() / 6
            val dalam = 61 * s
            val luar = (61 + (if (i % 3 == 0) 8f else 4.5f) * panjang) * s
            garis.color = if (lewat) lampu else kapur
            garis.alpha = (255 * tampak * if (lewat) 1f else .32f).toInt()
            c.drawLine(x + sin(r) * dalam, y - cos(r) * dalam, x + sin(r) * luar, y - cos(r) * luar, garis)
        }
        garis.alpha = 255
    }

    /** HOURS keluar dari balik cincin, AFTER naik dari balik HOURS. */
    private fun gambarHuruf(c: Canvas, cx: Float, cy: Float, s: Float, h: Float) {
        val buka = keluar(ruas(1.30f, 1.80f))
        val geser = (1 - buka) * 46 * s
        val tepi = 50 * s
        GambarLogo.HURUF.forEachIndexed { i, f ->
            val atas = f.y == 0f
            val k = if (atas) keluar(ruas(1.46f + i * .035f, 1.88f + i * .035f)) else buka
            if (k <= 0) return@forEachIndexed
            val x = cx + (f.x - GambarLogo.O_X) * s
            val y = cy + (f.y - GambarLogo.O_Y) * s
            c.save()
            if (atas) {
                val kiri = cx - (GambarLogo.O_X + 6) * s
                val puncak = cy - (GambarLogo.O_Y + 6) * s
                c.clipRect(kiri, puncak, kiri + (GambarLogo.LEBAR + 12) * s, puncak + 115 * s)
                c.translate(x, y + (1 - k) * 104 * s)
            } else if (f.nama == 'H') {
                c.clipRect(cx - tepi - 104 * k * s, 0f, cx - tepi, h)
                c.translate(x + geser, y)
            } else {
                c.clipRect(cx + tepi, 0f, cx + tepi + 300 * k * s, h)
                c.translate(x - geser, y)
            }
            c.scale(s, s)
            if (f.nama == 'S') {
                garis.color = kapur
                garis.strokeWidth = GambarLogo.TEBAL
                garis.strokeCap = Paint.Cap.BUTT
                c.drawPath(huruf[i], garis)
            } else {
                isi.color = kapur
                c.drawPath(huruf[i], isi)
            }
            c.restore()
        }
    }

    private fun gambarCincin(c: Canvas, x: Float, y: Float, s: Float, sudut: Float) {
        c.save()
        c.translate(x, y)
        c.scale(s, s)
        garis.strokeWidth = GambarLogo.TEBAL
        garis.strokeCap = Paint.Cap.BUTT
        if (sudut > .2f) {
            garis.color = lampu
            c.drawArc(busur, -90f, sudut, false, garis)
        }
        garis.color = kapur
        val sisa = 355.4f - (sudut + 4.6f)
        if (sisa > 0) c.drawArc(busur, -90f + sudut + 4.6f, sisa, false, garis)
        c.restore()
    }

    companion object {
        /** Detik saat logo sudah terbentuk lengkap dan boleh mulai meluncur. */
        const val LOGO_JADI = 2.45f
        private const val LAMA_LUNCUR = .62f
        private const val LAMA_PUDAR = .22f
    }
}
