package id.afterhours.inti

/**
 * Nomor versi game, selalu tiga angka: 1.0.0.
 * Dipakai juga sebagai nama folder, jadi bentuknya dijaga ketat.
 */
data class Versi(val besar: Int, val kecil: Int, val tambal: Int) : Comparable<Versi> {
    override fun compareTo(other: Versi): Int = compareValuesBy(this, other, Versi::besar, Versi::kecil, Versi::tambal)

    override fun toString(): String = "$besar.$kecil.$tambal"

    companion object {
        private val POLA = Regex("""(\d{1,4})\.(\d{1,4})\.(\d{1,4})""")

        fun baca(teks: String?): Versi? {
            val (a, b, c) = POLA.matchEntire(teks ?: return null)?.destructured ?: return null
            return Versi(a.toInt(), b.toInt(), c.toInt())
        }
    }
}
