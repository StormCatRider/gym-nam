# Gym & Ñam versión web (PWA)

Para iPhone o cualquier navegador, sin App Store. La app de Android no cambia.

## Qué incluye la primera versión
- Cuenta con correo y contraseña (Firebase), recuperar contraseña y borrar cuenta.
- Hoy: anillo, macros, comidas, agua, ejercicio y días pasados.
- Los 1,038 alimentos, "Mis alimentos", recientes y captura a mano.
- Metas con las mismas fórmulas de Android; peso con tendencia; últimos 7 días.
- 5 paletas, claro/oscuro, español/inglés, imperial/métrico, uso sin internet y respaldo.

**Aún no:** código de barras, Open Food Facts, refrigerador, recetas, alergias, ánimo, copiar comidas y "Mis comidas". El respaldo web (.json) y el de Android (.zip) no son intercambiables.

## Configurar Firebase (una sola vez)
Los nombres de los botones pueden variar un poco.
1. Entra a <https://console.firebase.google.com> y crea un proyecto. Desactiva Google Analytics. Quédate en el plan **Spark** (gratis).
2. **Authentication → Comenzar → Correo electrónico/contraseña → Habilitar.** Deja apagado el "vínculo del correo".
3. **Firestore Database → Crear base de datos → modo de producción.** Elige una región cercana; después no se puede cambiar.
4. **Firestore → Reglas:** borra lo que haya, pega todo `web/firestore.rules` y toca **Publicar**. Sin este paso la app no puede guardar.
5. **Configuración del proyecto → Tus apps → Web (`</>`)**, ponle nombre y registra. No actives Hosting. Copia los valores de `firebaseConfig`.
6. Pega `apiKey`, `authDomain`, `projectId` y `appId` en `web/js/config.js`. Son datos públicos: identifican el proyecto, no dan acceso. **Nunca** subas una "clave privada" ni un archivo de "cuenta de servicio".

## Publicar en GitHub Pages
1. En GitHub: **Settings → Pages → Source → GitHub Actions**.
2. Une la rama `web-pwa` a `main`. Se publica sola en <https://stormcatrider.github.io/gym-nam/>.

## En el iPhone
1. Abre la dirección en **Safari** → Compartir → **Agregar a inicio**.
2. Abre la app desde el ícono y **ahí** crea la cuenta o entra: Safari y la app instalada guardan la sesión por separado.

## Seguridad y privacidad
- **Cierra el registro** cuando tus amigos ya tengan cuenta: Authentication → Configuración → Acciones del usuario → desmarca permitir la creación. Si no, cualquiera con la dirección puede registrarse y gastar tu cuota gratis.
- Cada persona solo ve lo suyo. Tú, como dueño del proyecto, sí puedes ver los datos desde la consola; la app lo dice antes de registrarse.
- Los datos **no** están cifrados de extremo a extremo.

## Archivos
| Archivo | Para qué |
|---|---|
| `web/js/app.js` | Pantallas y botones |
| `web/js/calc.js` | Fórmulas |
| `web/js/foods.js` | Buscador de alimentos |
| `web/js/store.js` | Guardar datos: en el navegador o en Firebase |
| `web/js/cloud.js` | Cuenta: entrar, salir, borrar |
| `web/js/backup.js` | Revisa los respaldos |
| `web/js/i18n.js` | Textos en español e inglés |
| `web/js/config.js` | Datos de tu proyecto de Firebase |
| `web/sw.js` | Abrir sin internet y avisar de versiones nuevas |
| `web/vendor/` | Librería de Firebase 13.5.1 (no se edita) |

- **Probar en la PC:** `python -m http.server` dentro de `web/` y abrir `http://localhost:8000`. Con `config.js` vacío entra en modo de prueba.
- **Pruebas:** `node --test web/tests/*.test.mjs`.
- **Si cambias alimentos:** copia `app/src/main/assets/foods.csv` a `web/data/foods.csv`; una prueba falla si son distintos.

## Qué falta comprobar
Las reglas, la sincronización, restaurar y borrar la cuenta no se han probado contra un Firebase real, ni la app en un iPhone. Hazlo con una cuenta de prueba antes de compartirla.
