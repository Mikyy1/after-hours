pluginManagement {
    repositories {
        google()
        mavenCentral()
        gradlePluginPortal()
    }
}

dependencyResolutionManagement {
    repositoriesMode.set(RepositoriesMode.FAIL_ON_PROJECT_REPOS)
    repositories {
        google()
        mavenCentral()
    }
}

rootProject.name = "after-hours"

// inti : aturan versi, unduhan, verifikasi, aktivasi, rollback, dan simpanan (Kotlin murni, bisa diuji di komputer)
// alat : pengemas paket game dan penanda tangan manifes, tidak ikut ke dalam APK
// app  : aplikasi Android
include(":inti", ":alat", ":app")
