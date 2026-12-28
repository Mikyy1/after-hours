plugins {
    id("org.jetbrains.kotlin.jvm")
    application
}

java {
    sourceCompatibility = JavaVersion.VERSION_17
    targetCompatibility = JavaVersion.VERSION_17
}

kotlin {
    compilerOptions.jvmTarget.set(org.jetbrains.kotlin.gradle.dsl.JvmTarget.JVM_17)
}

application {
    mainClass.set("id.afterhours.alat.AlatKt")
}

dependencies {
    implementation(project(":inti"))
    testImplementation("junit:junit:4.13.2")
}

tasks.named<JavaExec>("run") {
    // jalur di perintah dihitung dari akar repo
    workingDir = rootDir.parentFile
}

tasks.test {
    testLogging {
        events("passed", "failed", "skipped")
        exceptionFormat = org.gradle.api.tasks.testing.logging.TestExceptionFormat.FULL
    }
}
