package id.afterhours.inti

/** Penyebab kegagalan yang dibedakan di layar pembaruan. */
enum class Sebab(val kode: String) {
    JARINGAN("jaringan"),
    LAYANAN("layanan"),
    MANIFES("manifes"),
    TANDA_TANGAN("tanda-tangan"),
    PAKET("paket"),
    RUANG("ruang"),
    AKTIVASI("aktivasi"),
    BATAL("batal"),
}

class Galat(val sebab: Sebab, pesan: String, asal: Throwable? = null) : Exception(pesan, asal)
