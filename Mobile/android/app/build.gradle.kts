plugins {
    id("com.android.application")
    // The Flutter Gradle Plugin must be applied after the Android and Kotlin Gradle plugins.
    id("dev.flutter.flutter-gradle-plugin")
}

val selangaAppId = providers.environmentVariable("SELANGA_APPLICATION_ID")
    .orElse("id.selanga.selanga_mobile")
val selangaAppName = providers.environmentVariable("SELANGA_APP_NAME")
    .orElse("Selanga Mobile")
val selangaVersionName = providers.environmentVariable("SELANGA_VERSION_NAME")
val selangaVersionCode = providers.environmentVariable("SELANGA_VERSION_CODE")
val releaseStoreFile = providers.environmentVariable("SELANGA_ANDROID_KEYSTORE_PATH")
val releaseStorePassword = providers.environmentVariable("SELANGA_ANDROID_KEYSTORE_PASSWORD")
val releaseKeyAlias = providers.environmentVariable("SELANGA_ANDROID_KEY_ALIAS")
val releaseKeyPassword = providers.environmentVariable("SELANGA_ANDROID_KEY_PASSWORD")
val hasReleaseSigning = listOf(
    releaseStoreFile,
    releaseStorePassword,
    releaseKeyAlias,
    releaseKeyPassword,
).all { it.isPresent }
val releaseBuildRequested = gradle.startParameter.taskNames.any {
    it.contains("assembleRelease", ignoreCase = true) ||
        it.contains("bundleRelease", ignoreCase = true)
}

if (releaseBuildRequested && !hasReleaseSigning) {
    throw GradleException(
        "Signing release belum dikonfigurasi. Build release menolak fallback debug.",
    )
}

android {
    buildFeatures {
        resValues = true
    }
    namespace = "id.selanga.selanga_mobile"
    compileSdk = flutter.compileSdkVersion
    ndkVersion = flutter.ndkVersion

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }

    defaultConfig {
        // Keep this package identifier stable for the white-label application.
        applicationId = selangaAppId.get()
        // You can update the following values to match your application needs.
        // For more information, see: https://flutter.dev/to/review-gradle-config.
        minSdk = flutter.minSdkVersion
        targetSdk = flutter.targetSdkVersion
        // Uses the version code from pubspec.yaml. When using split APKs, 1000 * ABI_VERSION
        // is added automatically by Flutter. (https://developer.android.com/studio/build/configure-apk-splits#configure-APK-versions)
        // You can force using the value of versionCode by specifying the `-P force-version-code-ignoring-abi=true`
        // flag during build.
        versionCode = selangaVersionCode.orNull?.toIntOrNull() ?: flutter.versionCode
        versionName = selangaVersionName.orNull ?: flutter.versionName
        resValue("string", "app_name", selangaAppName.get())
    }

    signingConfigs {
        if (hasReleaseSigning) {
            create("release") {
                storeFile = file(releaseStoreFile.get())
                storePassword = releaseStorePassword.get()
                keyAlias = releaseKeyAlias.get()
                keyPassword = releaseKeyPassword.get()
            }
        }
    }

    buildTypes {
        release {
            signingConfig = signingConfigs.findByName("release")
        }
    }
}

kotlin {
    compilerOptions {
        jvmTarget = org.jetbrains.kotlin.gradle.dsl.JvmTarget.JVM_17
    }
}

flutter {
    source = "../.."
}
