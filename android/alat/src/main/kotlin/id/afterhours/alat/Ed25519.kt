package id.afterhours.alat

import id.afterhours.inti.PemeriksaTandaTangan
import java.security.KeyFactory
import java.security.KeyPairGenerator
import java.security.Signature
import java.security.spec.PKCS8EncodedKeySpec
import java.security.spec.X509EncodedKeySpec

/** Tanda tangan Ed25519 di sisi pembuat rilis, memakai JDK biasa. */
object Ed25519 {
    private val AWALAN = byteArrayOf(0x30, 0x2a, 0x30, 0x05, 0x06, 0x03, 0x2b, 0x65, 0x70, 0x03, 0x21, 0x00)

    class Pasangan(val rahasia: ByteArray, val publik: ByteArray)

    fun buat(): Pasangan {
        val k = KeyPairGenerator.getInstance("Ed25519").generateKeyPair()
        return Pasangan(k.private.encoded, k.public.encoded.copyOfRange(AWALAN.size, k.public.encoded.size))
    }

    fun tandai(rahasia: ByteArray, isi: ByteArray): ByteArray = Signature.getInstance("Ed25519").run {
        initSign(KeyFactory.getInstance("Ed25519").generatePrivate(PKCS8EncodedKeySpec(rahasia)))
        update(isi)
        sign()
    }

    val pemeriksa = PemeriksaTandaTangan { kunci, isi, tanda ->
        Signature.getInstance("Ed25519").run {
            initVerify(KeyFactory.getInstance("Ed25519").generatePublic(X509EncodedKeySpec(AWALAN + kunci)))
            update(isi)
            verify(tanda)
        }
    }
}
