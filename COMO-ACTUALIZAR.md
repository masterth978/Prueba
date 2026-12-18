<!-- coderabbit-ai-generated:v1 -->

# Crear y actualizar Tribuna

`Tribuna-android.zip` contiene el proyecto Android completo. GitHub Actions compila ese ZIP cuando se reemplaza en el repositorio o cuando se ejecuta manualmente **Crear APK de Tribuna** desde la pestaña **Actions**. La carpeta `android/` es una copia del código para consultarlo; Actions usa el ZIP.

## Configuración inicial de la firma

Para que Android acepte las nuevas versiones sobre las APK entregadas anteriormente, hay que conservar la misma clave. Descarga el archivo privado `Tribuna-clave-privada.txt` entregado con este trabajo y guárdalo en un lugar seguro. En GitHub abre **Settings → Secrets and variables → Actions → New repository secret**, crea `TRIBUNA_KEYSTORE_BASE64` y pega todo el contenido del archivo. No añadas la clave al repositorio ni la compartas. Sin este secreto la compilación termina con un error de firma.

La clave procede de la APK de prueba existente y usa las credenciales estándar de Android para depuración. Sirve para mantener la compatibilidad con esa APK; para distribuir una aplicación de producción conviene migrar a una clave privada de publicación y planificar la reinstalación o una migración de firma compatible.

<!-- coderabbit-ai-generated:v1 -->

<!-- coderabbit-ai-generated-section:v1:7bb575a285b1d0518d7c6901f99f0e30b331159d9338877f9fd6f055fcf59e4f -->

## Crear una nueva versión

1. Incorpora el flujo a `main` y configura el secreto de firma.
2. Edita el proyecto y comprímelo con `gradlew`, `settings.gradle`, `app/` y `gradle/` en la raíz. Conserva el identificador `com.kicomods.tribuna`, la opción Gradle `tribunaVersionCode` y el código de actualización. No incluyas cachés ni claves.
3. Reemplaza `Tribuna-android.zip` en `main`. Actions asigna una versión mayor, verifica la firma y publica `Tribuna.apk` en **Releases**. También puedes descargar el artefacto desde **Actions**.
4. Instala una vez el APK que incluye el aviso sobre la versión anterior. A partir de ahí, al abrir Tribuna o volver a ella, la app comprueba si hay una versión más reciente. Si la detecta, bloquea el catálogo hasta que la instales. El botón abre la descarga en el navegador y Android pide confirmar la instalación.

La primera comprobación necesita conexión. Una actualización ya detectada sigue siendo obligatoria aunque se pierda la conexión. Conserva el APK de la publicación detectada o publica uno más nuevo. Mantén la publicación de Tribuna como **Latest** en este repositorio público, el mismo flujo y la misma clave de firma para conservar la secuencia y la compatibilidad.

<!-- /coderabbit-ai-generated:v1 -->
