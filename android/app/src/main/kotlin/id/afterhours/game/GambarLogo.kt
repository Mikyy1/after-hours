package id.afterhours.game

/**
 * Bentuk logo dan siluet kota, sama dengan js/merek.js dan layar muat di index.html milik game.
 * Kalau logo di game berubah, samakan lagi di sini supaya intro tetap mendarat tepat di layar muat.
 */
internal object GambarLogo {
    const val LEBAR = 482f
    const val TINGGI = 226f

    /** Titik tengah huruf O, yaitu cincin jam. */
    const val O_X = 146.5f
    const val O_Y = 176f
    const val JARI = 41.75f
    const val TEBAL = 18.8f

    class Huruf(val nama: Char, val x: Float, val y: Float, val jalur: String)

    val HURUF = listOf(
        Huruf('A', 0f, 0f, "M0 100L38.500 0H67.500L106 100H83L75.800 79H30.200L23 100ZM36.600 60.500H69.400L53 17Z"),
        Huruf('F', 116f, 0f, "M0 0H74L67.900 18H20V42H64L57.900 60H20V100H0Z"),
        Huruf('T', 195f, 0f, "M6.100 0H92L85.900 18H56V100H36V18H0Z"),
        Huruf('E', 303.5f, 0f, "M0 0H75L68.900 18H20V41H66L59.900 59H20V82H75L68.900 100H0Z"),
        Huruf('R', 396f, 0f, "M0 0H49C68 0 80 12.500 80 31C80 45.500 72.500 56 60.500 60L86 100H62.500L39 62H20V100H0ZM20 18V45H47C55 45 6" +
            "0 39.500 60 31.500C60 23.500 55 18 47 18Z"),
        Huruf('H', 0f, 126f, "M0 0H20V41H64V0H84V100H64V59H20V100H0Z"),
        Huruf('U', 209f, 126f, "M0 0H20V60C20 74 28.500 82 42 82C55.500 82 64 74 64 60V0H84V60C84 85.500 67.500 101.500 42 101.500C16.500 10" +
            "1.500 0 85.500 0 60Z"),
        Huruf('R', 309f, 126f, "M0 0H49C68 0 80 12.500 80 31C80 45.500 72.500 56 60.500 60L86 100H62.500L39 62H20V100H0ZM20 18V45H47C55 45 6" +
            "0 39.500 60 31.500C60 23.500 55 18 47 18Z"),
        Huruf('S', 402f, 126f, "M72.500 30.500C70 17 58 9 41.500 9C24.500 9 12 17.200 12 30C12 60.500 69.500 41.500 69.500 70.700C69.500 83." +
            "500 57 91.300 41 91.300C23.500 91.300 11 82.500 8.500 68.500"),
    )

    /** Siluet dalam bidang 1600 x 440, menempel di tepi bawah layar. */
    const val KOTA_LEBAR = 1600f
    const val KOTA_TINGGI = 440f
    const val JAUH =
        "M0 440V250H0V250H60H60V196h18v-22h4v22H106H106V268H180H180V150h21v-22h4v22H232H232V210H262H262V256H348H348V1" +
            "20H406H406V190h16v-22h4v22H446H446V262H538H538V176h19v-22h4v22H586H586V236H656H656V92h22v-22h4v22H710H710V16" +
            "0h14v-22h4v22H746H746V254H844H844V168H904H904V222H948H948V262H1028H1028V134h20v-22h4v22H1078H1078V214H1142H1" +
            "142V258H1232H1232V158h18v-22h4v22H1278H1278V226H1350H1350V108H1406H1406V184h19v-22h4v22H1454H1454V252H1600V4" +
            "40z"
    const val KABEL =
        "M-10 226Q109 254 228 226M272 226Q408 245 544 208M588 208Q712 241 836 218M880 218Q997 252 1114 230M1158 230Q1" +
            "317 249 1476 212M1520 212Q1556 250 1612 214"
    val DEKAT = listOf(
        "M0 440V352L0 352L75 306L150 352L158 322H234.8v-20h-7v-30q0-7 7-7h26q7 0 7 7v30h-7v20H278L286 362L352 320L418" +
            " 362L424 300H574L582 356L646 312L710 356L716 346L786 298L856 346L862 316H933.6800000000001v-20h-7v-30q0-7 7-" +
            "7h26q7 0 7 7v30h-7v20H974L980 360L1055 314L1130 360L1138 330H1234L1240 350L1308 306L1376 350L1382 308H1458.8" +
            "v-20h-7v-30q0-7 7-7h26q7 0 7 7v30h-7v20H1502L1508 356L1568 314L1628 356V440z",
        "M247 440V214h6V440zM226 226h48v4h-48zM232 240h36v4h-36z",
        "M563 440V196h6V440zM542 208h48v4h-48zM548 222h36v4h-36z",
        "M855 440V206h6V440zM834 218h48v4h-48zM840 232h36v4h-36z",
        "M1133 440V218h6V440zM1112 230h48v4h-48zM1118 244h36v4h-36z",
        "M1495 440V200h6V440zM1474 212h48v4h-48zM1480 226h36v4h-36z",
    )

    /** Jendela rumah dan gedung (x, y, lebar, tinggi), menurut urutan menyalanya. */
    val JENDELA = floatArrayOf(
        1375f, 148f, 7f, 10f, 1375f, 122f, 7f, 10f, 338f, 296f, 7f, 10f, 1036f, 148f, 7f, 10f,
        1240f, 172f, 7f, 10f, 1392f, 174f, 7f, 10f, 610f, 374f, 15f, 19f, 85f, 288f, 7f, 10f,
        1375f, 252f, 7f, 10f, 628f, 302f, 7f, 10f, 315f, 380f, 15f, 19f, 522f, 276f, 7f, 10f,
        1036f, 278f, 7f, 10f, 373f, 264f, 7f, 10f, 414f, 282f, 7f, 10f, 803f, 364f, 15f, 19f,
        1547f, 266f, 7f, 10f, 1534f, 374f, 15f, 19f, 852f, 208f, 7f, 10f, 205f, 190f, 7f, 10f,
        25f, 264f, 7f, 10f, 1392f, 304f, 7f, 10f, 390f, 134f, 7f, 10f, 645f, 250f, 7f, 10f,
        1270f, 368f, 15f, 19f, 698f, 288f, 7f, 10f, 522f, 302f, 7f, 10f, 912f, 314f, 7f, 10f,
        1358f, 200f, 7f, 10f, 929f, 314f, 7f, 10f, 628f, 276f, 7f, 10f, 1375f, 174f, 7f, 10f,
        188f, 242f, 7f, 10f, 1496f, 266f, 7f, 10f, 852f, 312f, 7f, 10f, 165f, 308f, 7f, 10f,
        1303f, 266f, 7f, 10f, 681f, 314f, 7f, 10f, 878f, 338f, 20f, 16f, 1303f, 292f, 7f, 10f,
        1198f, 352f, 20f, 16f, 68f, 288f, 7f, 10f, 1086f, 228f, 7f, 10f, 563f, 294f, 7f, 10f,
        440f, 322f, 20f, 16f, 218f, 344f, 20f, 16f, 1053f, 226f, 7f, 10f, 1013f, 378f, 15f, 19f,
        222f, 164f, 7f, 10f, 1257f, 250f, 7f, 10f, 368f, 380f, 15f, 19f, 8f, 264f, 7f, 10f,
        1073f, 378f, 15f, 19f, 922f, 338f, 20f, 16f, 1442f, 330f, 20f, 16f, 1257f, 198f, 7f, 10f,
        373f, 290f, 7f, 10f, 33f, 370f, 15f, 19f, 304f, 270f, 7f, 10f, 1218f, 272f, 7f, 10f,
        93f, 370f, 15f, 19f, 822f, 268f, 7f, 10f, 528f, 322f, 20f, 16f, 661f, 374f, 15f, 19f,
        1103f, 306f, 7f, 10f, 1257f, 172f, 7f, 10f, 1324f, 368f, 15f, 19f, 747f, 364f, 15f, 19f,
        390f, 264f, 7f, 10f, 1547f, 292f, 7f, 10f, 1358f, 304f, 7f, 10f,
    )
}
