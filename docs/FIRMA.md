# Firma fija: actualizar la app sin perder datos

Android solo instala una versión nueva **encima** de la anterior si las dos están firmadas con la misma llave. Las máquinas de GitHub se crean desde cero cada vez, así que hay que darles tu llave una sola vez.

Se usa la llave de depuración de la PC con la que instalas la app desde Android Studio. Así, el APK de GitHub se instala encima de la app que ya tienes.

## Pasos (una sola vez, en esa PC)

1. **Copia la llave como texto.**
   - Windows (PowerShell):
     ```powershell
     [Convert]::ToBase64String([IO.File]::ReadAllBytes("$env:USERPROFILE\.android\debug.keystore")) | Set-Clipboard
     ```
   - Linux (terminal), y luego copia el texto que aparece:
     ```bash
     base64 -w0 ~/.android/debug.keystore
     ```
2. **Pégala en GitHub.** Repositorio → **Settings** → **Secrets and variables** → **Actions** → **New repository secret**.
   - Name: `ANDROID_KEYSTORE_B64`
   - Secret: pega el texto.
3. **Vuelve a compilar.** Pestaña **Actions** → **Build APK** → **Run workflow**.

## Cuidados

- Guarda una copia de `debug.keystore` en un lugar seguro. Si la pierdes, no podrás actualizar sin desinstalar.
- No subas el archivo al repositorio ni pegues su texto en un chat: el repositorio es público.
- Si usas dos PC, cada una tiene su propia llave. Copia el mismo `debug.keystore` a la carpeta `.android` de la otra.
- Para Google Play hace falta otra llave. Esos datos irían en `ANDROID_KEYSTORE_PASSWORD` y `ANDROID_KEY_ALIAS`; con la llave de depuración no se necesitan.
