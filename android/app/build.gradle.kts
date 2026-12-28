import org.jetbrains.kotlin.gradle.dsl.JvmTarget

plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
}

/** Repo GitHub tempat manifes dan paket game diterbitkan. Ganti di satu tempat ini kalau pindah repo. */
val repoRilis = "Mikyy1/after-hours"

/** Naikkan kalau ada perubahan di sisi Android, lalu pakai angka yang sama di "native" game/versi.json yang membutuhkannya. */
val versiNative = 1

/** Nomor versi game yang ikut di dalam APK, dibaca dari game/versi.json. */
val versiGame = Regex(""""versi"\s*:\s*"(\d+)\.(\d+)\.(\d+)"""").find(rootProject.file("../game/versi.json").readText())
    ?.groupValues?.drop(1)?.map { it.toInt() } ?: error("game/versi.json tidak punya nomor versi")

val pemilik = repoRilis.substringBefore("/").lowercase()
val namaRepo = repoRilis.substringAfter("/")
val kunciPublik = rootProject.file("kunci-publik.txt").takeIf { it.isFile }?.readLines()?.map { it.trim() }
    ?.filter { it.isNotEmpty() && !it.startsWith("#") }?.joinToString(",").orEmpty()

fun env(nama: String): String? = System.getenv(nama)?.takeIf { it.isNotBlank() }

android {
    namespace = "id.afterhours.game"
    compileSdk = 36

    defaultConfig {
        applicationId = "id.afterhours.game"
        minSdk = 26
        targetSdk = 36
        // Selalu naik bersama isi game, jadi APK yang lebih lama tidak bisa menimpa yang lebih baru.
        versionCode = versiNative * 10_000_000 + versiGame[0] * 100_000 + versiGame[1] * 1_000 + versiGame[2]
        versionName = versiGame.joinToString(".")

        buildConfigField("int", "VERSI_NATIVE", "$versiNative")
        buildConfigField(
            "String", "MANIFES",
            "\"https://$pemilik.github.io/$namaRepo/manifest/latest.json,https://github.com/$repoRilis/releases/latest/download/latest.json\"",
        )
        buildConfigField("String", "AWALAN_PAKET", "\"https://github.com/$repoRilis/releases/download/\"")
        buildConfigField("String", "HOST", "\"github.com,.github.io,.githubusercontent.com\"")
        buildConfigField("String", "HALAMAN", "\"https://github.com/$repoRilis/releases\"")
        buildConfigField("String", "KUNCI_PUBLIK", "\"$kunciPublik\"")
        buildConfigField("boolean", "BOLEH_HTTP", "false")
    }

    signingConfigs {
        create("rilis") {
            env("AH_KEYSTORE")?.let {
                storeFile = file(it)
                storePassword = env("AH_KEYSTORE_SANDI")
                keyAlias = env("AH_KEYSTORE_ALIAS") ?: "after-hours"
                keyPassword = env("AH_KEYSTORE_SANDI")
            }
        }
    }

    buildTypes {
        release {
            isMinifyEnabled = true
            isShrinkResources = true
            proguardFiles(getDefaultProguardFile("proguard-android-optimize.txt"), "proguard-rules.pro")
            signingConfig = signingConfigs.getByName("rilis").takeIf { it.storeFile != null }
        }
        // Isinya sama dengan rilis, tapi bisa diperiksa dari komputer dan bertanya ke server uji. Tidak pernah dibagikan ke pemain.
        create("uji") {
            initWith(getByName("release"))
            isDebuggable = true
            applicationIdSuffix = ".uji"
            versionNameSuffix = "-uji"
            signingConfig = signingConfigs.getByName("debug")
            matchingFallbacks += "release"
            val server = env("AH_SERVER_UJI") ?: "http://10.0.2.2:8099"
            buildConfigField("String", "MANIFES", "\"$server/pages/latest.json,$server/repo/latest.json\"")
            buildConfigField("String", "AWALAN_PAKET", "\"$server/repo/\"")
            buildConfigField("String", "HOST", "\"10.0.2.2,127.0.0.1,localhost\"")
            buildConfigField("String", "KUNCI_PUBLIK", "\"${env("AH_KUNCI_UJI") ?: kunciPublik}\"")
            buildConfigField("boolean", "BOLEH_HTTP", "true")
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }

    buildFeatures {
        buildConfig = true
    }

    androidResources {
        noCompress += "zip"
    }

    packaging {
        resources.excludes += setOf("META-INF/*.version", "META-INF/LICENSE*", "META-INF/NOTICE*", "DebugProbesKt.bin", "kotlin/**")
    }

    lint {
        abortOnError = false
        checkReleaseBuilds = false
    }
}

kotlin {
    compilerOptions.jvmTarget.set(JvmTarget.JVM_17)
}

/** Alat pengemas dijalankan sebagai program Java biasa saat membangun APK. */
val alat: Configuration by configurations.creating {
    isCanBeConsumed = false
    attributes {
        attribute(Usage.USAGE_ATTRIBUTE, objects.named(Usage.JAVA_RUNTIME))
        attribute(LibraryElements.LIBRARY_ELEMENTS_ATTRIBUTE, objects.named(LibraryElements.JAR))
    }
}

dependencies {
    implementation(project(":inti"))
    implementation("androidx.core:core:1.17.0")
    implementation("androidx.core:core-splashscreen:1.0.1")
    implementation("androidx.activity:activity:1.11.0")
    implementation("androidx.webkit:webkit:1.14.0")
    implementation("com.google.crypto.tink:tink-android:1.18.0")
    alat(project(":alat"))
}

/** Paket game awal yang ikut di dalam APK, dibuat dari folder game/ dengan pengemas yang sama seperti rilis GitHub. */
abstract class KemasGame @Inject constructor(private val jalankan: ExecOperations) : DefaultTask() {
    @get:InputDirectory
    @get:PathSensitive(PathSensitivity.RELATIVE)
    abstract val game: DirectoryProperty

    @get:Classpath
    abstract val pengemas: ConfigurableFileCollection

    @get:OutputDirectory
    abstract val keluaran: DirectoryProperty

    @TaskAction
    fun kemas() {
        val folder = keluaran.get().asFile
        folder.deleteRecursively()
        jalankan.javaexec {
            classpath = pengemas
            mainClass.set("id.afterhours.alat.AlatKt")
            args("kemas", game.get().asFile.path, folder.resolve("paket").path)
        }
    }
}

androidComponents {
    onVariants { varian ->
        val tugas = tasks.register<KemasGame>("kemasGame${varian.name.replaceFirstChar { it.uppercase() }}") {
            game.set(rootProject.layout.projectDirectory.dir("../game"))
            pengemas.from(alat)
        }
        varian.sources.assets?.addGeneratedSourceDirectory(tugas, KemasGame::keluaran)
    }
}
