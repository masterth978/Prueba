<!-- coderabbit-ai-generated:v1 -->

# Tribuna para Android

La aplicación incluye la página de `nuevoKico.zip` en un WebView. El catálogo y los favoritos se guardan en el dispositivo; las imágenes y las transmisiones necesitan conexión. Las rutas del reproductor reproducen los destinos de `netlify.toml` del ZIP. Los proveedores externos pueden cambiar o dejar de responder.

## Compilar

Instala JDK 17 y Android SDK Platform 35. Desde esta carpeta ejecuta `./gradlew assembleDebug`. El APK de prueba queda en `app/build/outputs/apk/debug/app-debug.apk`. Está firmado con una clave de desarrollo y no está preparado para publicarse en Google Play.
