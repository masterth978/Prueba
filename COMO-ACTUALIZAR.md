<!-- coderabbit-ai-generated:v1 -->

# Crear y actualizar Tribuna

`Tribuna-android.zip` contiene el proyecto Android completo. GitHub Actions compila ese ZIP cuando se reemplaza en el repositorio o cuando se ejecuta manualmente **Crear APK de Tribuna** desde la pestaña **Actions**. La carpeta `android/` es una copia del código para consultarlo; Actions usa el ZIP.

## Configuración inicial de la firma

Para que Android acepte las nuevas versiones sobre las APK entregadas anteriormente, hay que conservar la misma clave. Descarga el archivo privado `Tribuna-clave-privada.txt` entregado con este trabajo y guárdalo en un lugar seguro. En GitHub abre **Settings → Secrets and variables → Actions → New repository secret**, crea `TRIBUNA_KEYSTORE_BASE64` y pega todo el contenido del archivo. No añadas la clave al repositorio ni la compartas. Sin este secreto la compilación termina con un error de firma.

La clave procede de la APK de prueba existente y usa las credenciales estándar de Android para depuración. Sirve para mantener la compatibilidad con esa APK; para distribuir una aplicación de producción conviene migrar a una clave privada de publicación y planificar la reinstalación o una migración de firma compatible.

## Crear una nueva versión

1. Edita el proyecto Android y comprímelo con `gradlew`, `settings.gradle`, `app/` y `gradle/` en la raíz del ZIP, sin una carpeta adicional por encima. Conserva el identificador `com.kicomods.tribuna` y la propiedad Gradle `tribunaVersionCode` del proyecto incluido. No incluyas cachés ni claves.
2. Sube el archivo como `Tribuna-android.zip`, reemplazando el anterior, en la rama donde está este flujo.
3. En **Actions**, abre la ejecución de **Crear APK de Tribuna** y descarga el artefacto **Tribuna-APK**. Descomprime el artefacto para obtener `Tribuna.apk`. Los artefactos se conservan 90 días.
4. Instala la APK descargada sobre la anterior. Android puede pedir permiso para instalar aplicaciones de esa fuente.

El flujo genera un número de versión creciente a partir del número de ejecución y comprueba el identificador y la clave antes de guardar el APK. Mantén el mismo flujo para conservar esa secuencia. Si se borra o recrea el flujo, asegúrate de que el siguiente número de versión sea mayor que el de la última APK instalada. La instalación de la APK y la comprobación de nuevas versiones son manuales; este flujo no añade un aviso dentro de la aplicación.
