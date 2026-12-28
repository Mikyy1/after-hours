package id.afterhours.game

import android.graphics.Path

/** Pembaca data jalur SVG secukupnya untuk logo dan siluet kota: M L H V C Q Z, huruf besar maupun kecil. */
internal object Jalur {
    private val BAGIAN = Regex("([MLHVCQZmlhvcqz])|(-?(?:\\d+\\.?\\d*|\\.\\d+))")

    fun baca(data: String): Path {
        val p = Path()
        p.fillType = Path.FillType.EVEN_ODD
        val t = BAGIAN.findAll(data).map { it.value }.toList()
        var i = 0
        var perintah = 'M'
        var x = 0f
        var y = 0f
        var ax = 0f
        var ay = 0f
        fun angka() = t[i++].toFloat()
        while (i < t.size) {
            val c = t[i][0]
            if (c.isLetter()) {
                perintah = c
                i++
            }
            val dx = if (perintah.isLowerCase()) x else 0f
            val dy = if (perintah.isLowerCase()) y else 0f
            when (perintah.uppercaseChar()) {
                'M' -> {
                    x = dx + angka()
                    y = dy + angka()
                    ax = x
                    ay = y
                    p.moveTo(x, y)
                    perintah = if (perintah == 'm') 'l' else 'L'
                }
                'L' -> {
                    x = dx + angka()
                    y = dy + angka()
                    p.lineTo(x, y)
                }
                'H' -> {
                    x = dx + angka()
                    p.lineTo(x, y)
                }
                'V' -> {
                    y = dy + angka()
                    p.lineTo(x, y)
                }
                'Q' -> {
                    val a = dx + angka()
                    val b = dy + angka()
                    x = dx + angka()
                    y = dy + angka()
                    p.quadTo(a, b, x, y)
                }
                'C' -> {
                    val a = dx + angka()
                    val b = dy + angka()
                    val e = dx + angka()
                    val f = dy + angka()
                    x = dx + angka()
                    y = dy + angka()
                    p.cubicTo(a, b, e, f, x, y)
                }
                'Z' -> {
                    p.close()
                    x = ax
                    y = ay
                }
            }
        }
        return p
    }
}
