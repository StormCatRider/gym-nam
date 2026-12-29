# Memoria del proyecto: Gym & Ñam

> Registro detallado de cómo se construyó la app, qué se decidió y por qué, cómo funciona por dentro y qué queda pendiente.
> Sirve para retomar el proyecto en el futuro (tú o Claude en otra conversación) sin perder contexto.
>
> **Última actualización:** 28 de diciembre de 2026 · **Versión del código:** 1.2.0 (versionCode 8) · **Repositorio:** `StormCatRider/gym-nam` (público)

---

## Índice
1. [Resumen](#1-resumen)
2. [Estado actual](#2-estado-actual)
3. [Cronología](#3-cronología)
4. [Requisitos y decisiones del usuario](#4-requisitos-y-decisiones-del-usuario)
5. [Tecnología y versiones](#5-tecnología-y-versiones)
6. [Arquitectura y estructura de carpetas](#6-arquitectura-y-estructura-de-carpetas)
7. [Datos: base de datos, ajustes y respaldos](#7-datos-base-de-datos-ajustes-y-respaldos)
8. [Fórmulas y lógica](#8-fórmulas-y-lógica)
9. [Privacidad y permisos](#9-privacidad-y-permisos)
10. [Fuentes de datos, licencias y derechos de autor](#10-fuentes-de-datos-licencias-y-derechos-de-autor)
11. [Compilación, CI y versiones publicadas](#11-compilación-ci-y-versiones-publicadas)
12. [Problemas encontrados y cómo se resolvieron](#12-problemas-encontrados-y-cómo-se-resolvieron)
13. [Pruebas y verificación](#13-pruebas-y-verificación)
14. [Compatibilidad con la app de gimnasio (Gym Cat)](#14-compatibilidad-con-la-app-de-gimnasio-gym-cat)
15. [Pendientes e ideas](#15-pendientes-e-ideas)
16. [Forma de trabajar (preferencias del usuario)](#16-forma-de-trabajar-preferencias-del-usuario)
17. [Cómo retomar el proyecto](#17-cómo-retomar-el-proyecto)

---

## 1. Resumen

**Gym & Ñam** es una app Android personal para contar calorías, pensada para ser bonita, fácil de usar y respetuosa con la privacidad. Funciona sin internet por defecto. Combina:

- **Registro de comidas:**
  - lista integrada de 1,038 alimentos;
  - mis alimentos y mis comidas;
  - búsqueda en Open Food Facts;
  - código de barras;
  - captura manual.
- **Seguimiento:**
  - anillo de calorías y macros;
  - peso con tendencia de 7 días;
  - agua;
  - ejercicio;
  - rachas;
  - calendario de días pasados;
  - registro de ánimo ("¿Cómo te sientes?").
- **Refrigerador y recetas:**
  - lo que tienes en casa, con fechas de caducidad;
  - recetas que puedes hacer con eso: integradas, de TheMealDB o tuyas;
  - al cocinar, la app descuenta los ingredientes.
- **Metas:** cálculo de calorías y macros con fórmulas estándar (Mifflin-St Jeor o Katch-McArdle).
- **Extras:**
  - widget de pantalla de inicio;
  - recordatorios;
  - candado con PIN o huella;
  - Health Connect opcional;
  - respaldo en CSV;
  - inglés y español;
  - unidades imperiales o métricas;
  - avisos de alergias y dieta.

Se construyó con Claude entre el 5 y el 7 de noviembre de 2026. Fue por etapas: primero las preguntas, luego 5 etapas de construcción, una auditoría y la versión 1.1.

---

## 2. Estado actual

| Tema | Estado |
|---|---|
| Código | v1.2.0; todas las funciones pedidas están construidas |
| Compilación | ✅ Compila en GitHub Actions (debug + release + pruebas) y en Android Studio del usuario |
| Pruebas automáticas | ✅ `LogicTest.kt` pasa (unidades, metas, alérgenos, detonantes) |
| Repositorio | Público en GitHub (`StormCatRider/gym-nam`), sin archivo de licencia todavía |
| Versiones publicadas en GitHub | `v1.0.0` (6 nov 2026) y `v1.0.1` (7 nov 2026) |
| Ícono | Sigue siendo la hoja dentro de un anillo sobre fondo menta. Se previsualizaron un mango medio pelado y un huevo cocido; el usuario dijo "aún no", así que no está decidido. Para el logo de la barra superior eligió la hoja |
| Uso real | El usuario la compila e instala desde Android Studio (versión debug y release) |

---

## 3. Cronología

| Fecha | Qué pasó |
|---|---|
| 5 nov 2026 | Varias rondas de preguntas de opción múltiple para definir requisitos (el usuario pidió "más preguntas" varias veces) |
| 5 nov | **Etapa 1:** base (Kotlin + Compose + Room), registro de comidas, anillo de calorías, paletas pastel |
| 5 nov | **Etapa 2:** mis alimentos/comidas, búsqueda, Open Food Facts, código de barras |
| 5 nov | **Etapa 3:** refrigerador y recetas (integradas, TheMealDB, propias) con descuento al cocinar |
| 5 nov | **Etapa 4:** progreso, peso, agua, ejercicio, rachas, respaldo CSV, widget |
| 5 nov | **Etapa 5:** configuración inicial, cálculo de metas, candado, Health Connect, recordatorios → v1.0 |
| 5 nov | **Auditoría:** derechos de autor, base de datos revisada 2 veces contra USDA (11 alimentos corregidos), revisión de código → v1.0.1 |
| 5 nov | Comentarios en lenguaje sencillo en todo el código + `docs/CODE_GUIDE.md` |
| 6 nov | Repositorio creado en GitHub. Primera compilación real: 5 rondas de errores corregidos |
| 6 nov | CI en GitHub Actions para compilar sin depender de la PC |
| 6 nov | **v1.1.0:** unidades métricas, tema claro/oscuro, barra superior con foto, página "Yo", alergias, ánimo, calendario, versión release |
| 7 nov | Se quitó la revisión "lint" del release (fallaba sin internet). El repositorio pasó a público |
| 12 dic | Esta memoria |
| 28 dic | **v1.2.0:** revisión del código, 6 errores corregidos, respaldo completo, firma fija y mejoras de uso (sección 18) |

---

## 4. Requisitos y decisiones del usuario

Todas estas decisiones las tomó el usuario. Se respetan en cualquier cambio futuro.

### Generales
- **Nombre:** "Gym & Ñam".
- **Plataforma:** Android 10 o superior (minSdk 29), en Kotlin, Jetpack Compose y Material 3.
- **Idiomas:** inglés y español; sigue al teléfono. El español siempre debe estar, en esta y en todas sus apps.
- **Diseño:**
  - estético y fácil de navegar;
  - pasteles suaves con 5 paletas (menta, durazno, lavanda, cielo, rosa);
  - tarjetas redondeadas, emojis de comida, animaciones suaves y vibración háptica.
- **Navegación:**
  - pestañas Hoy · Refri · Progreso · Ajustes;
  - barra inferior con un botón **+** grande al centro;
  - anillo de calorías grande en Hoy.
- **Tema:** Teléfono / Claro / Oscuro, a elegir en Ajustes (v1.1).
- **Barra superior (v1.1):**
  - del color de la paleta elegida;
  - logo y nombre un poco hacia la izquierda;
  - se puede poner una foto de perfil en lugar del logo;
  - al tocarla abre la página "Yo".

### Comida
- **Formas de agregar comida:** lista integrada (más de 1,000), mis alimentos y comidas, Open Food Facts, captura manual y código de barras.
- **Cantidades:** en gramos o en porciones.
- **Secciones:** desayuno, comida, cena y colación.
- **Avisos de alergias y dieta (v1.1):**
  - en alimentos y recetas;
  - siempre con el consejo de **revisar la etiqueta**, como pidió explícitamente el usuario.

### Refrigerador y recetas
- **Refrigerador:** captura manual, código de barras, fechas de caducidad y descuento automático al cocinar.
- **Recetas:** de tres fuentes (integradas, TheMealDB y propias, calculadas por ingredientes o con totales escritos a mano). El usuario las ordena dentro de la app.

### Metas y seguimiento
- **Fórmula del metabolismo basal:** se elige en la app (Mifflin-St Jeor o Katch-McArdle).
- **Proteína:** en gramos por libra de peso.
- **Objetivo:** bajar, mantener o subir.
- **Sugerencia automática:** cuando la tendencia de peso cambia 5 lb, la app sugiere actualizar las metas.
- **Lo que se registra:** peso (lb) con tendencia de 7 días, agua (fl oz), ejercicio (manual + Health Connect), rachas, historial y gráficas.
- **Unidades (v1.1):**
  - **imperial** (lb, ft/in, fl oz) o **métrico** (kg, cm, ml **y litros**);
  - se elige al inicio y se cambia en Ajustes.
- **Ánimo (v1.1):** sección donde se puede indicar que una comida te hizo daño.
- **Calendario (v1.1):** para ver qué comiste en días pasados.

### Privacidad (prioridad alta)
- Internet **apagado por defecto**, con un interruptor en Ajustes.
- Candado con PIN o huella: **opcional**.
- Ocultar el peso en el widget: **opcional**.
- Health Connect: **opcional y apagado por defecto**, con los permisos mínimos.
- Respaldo: exportar e importar, más un respaldo semanal automático.
- Notificaciones: recordatorio de registro y resumen semanal (ambas opcionales).

### Otros
- **App de gimnasio:** separada, se hará después (Gym Cat). Mantener los datos compatibles, sin construirla aquí.
- **iOS:** se habló de él (lo recomendado es Kotlin Multiplatform). No se ha empezado.
- **Compartir con otras personas:** se explicaron las opciones (sección 15).

---

## 5. Tecnología y versiones

| Pieza | Versión |
|---|---|
| Kotlin + plugin compose | 2.1.0 |
| Android Gradle Plugin | 8.9.1 (mínimo exigido por Health Connect 1.1.0) |
| Gradle | 8.11.1 |
| KSP | 2.1.0-1.0.29 |
| compileSdk / targetSdk / minSdk | 36 / 35 / 29 |
| Java | 17 |
| Compose BOM | 2024.12.01 (Material 3 + iconos extendidos) |
| Room | 2.6.1 (base de datos v6) |
| DataStore Preferences | 1.1.1 |
| Navigation Compose | 2.8.5 |
| Lifecycle | 2.8.7 |
| CameraX | 1.4.1 + ZXing core 3.5.3 (códigos de barras en el teléfono, sin Google) |
| Guava | 33.3.1-android (necesario para `ListenableFuture` de CameraX/Glance) |
| Glance (widget) | 1.1.1 |
| WorkManager | 2.10.0 |
| Biometric | 1.1.0 |
| Health Connect | connect-client 1.1.0 |
| Profile installer | 1.4.1 (hace más fluida la versión release) |
| Pruebas | JUnit 4.13.2 |

- **Paquete:** `com.gymnam.app`.
- **Inyección de dependencias:** manual. `GymNamApp` es la "caja de herramientas" y `AppViewModelFactory` crea los ViewModels.

---

## 6. Arquitectura y estructura de carpetas

Hay tres capas. Cada pantalla tiene su **Screen** (lo que se ve) y su **ViewModel** (el "cerebro"), y los datos viven en la carpeta **data/**:

```
Pantalla (…Screen.kt)  →  ViewModel (…ViewModel.kt)  →  data/ (Dao, SettingsStore, Catalog…)
        ▲                                                     │
        └──────────── actualizaciones en vivo (Flow) ◄────────┘
```

**Mapa detallado de archivos:** [`docs/CODE_GUIDE.md`](CODE_GUIDE.md). Todos los archivos empiezan con un recuadro **PLAIN-ENGLISH GUIDE** y tienen comentarios `//` en lenguaje sencillo, pensados para alguien que casi no programa.

### Resumen rápido

**Raíz:**
- `GymNamApp.kt`: arranque y procesos en segundo plano (respaldo, recordatorios, Health Connect, widget).
- `MainActivity.kt`: candado → configuración inicial → app.

**`data/`:**
- Diario: `FoodEntry`/`FoodDao`.
- Alimentos: `FoodItem`, `Catalog`.
- Guardados: `SavedFood`.
- Seguimiento: `Tracking` (peso, agua, ejercicio).
- Refrigerador y recetas: `Fridge`, `Recipe`, `BuiltInRecipes`, `FridgeMatch`.
- Metas: `Profile` (todas las fórmulas de metas).
- Ajustes: `SettingsStore`.
- Base de datos: `AppDatabase`.
- Servicios en línea: `OpenFoodFacts`, `MealDb`.
- Respaldo: `Backup`.
- Notificaciones: `Reminders`.
- Health Connect: `HealthSync`.
- Agregados en v1.1: `Units`, `Allergens`, `Mood`, `ProfilePhoto`.

**`ui/`:**
- `nav/`: `MainScaffold` (mapa de pantallas, barra inferior) y `AppTopBar`.
- Pantallas: `today/`, `picker/`, `add/`, `scan/`, `fridge/`, `recipes/`, `progress/`, `settings/`, `setup/`, `quick/`.
- Agregadas en v1.1: `me/`, `calendar/`.
- Comunes: `common/` (tarjetas, avatar, avisos), `theme/` (paletas).

**`widget/`:** widget de pantalla de inicio.

**Otras carpetas:**
- `assets/`: `foods.csv` (1,038 alimentos) y `recipes.json` (34 recetas).
- `tools/`: scripts de Python que **generan** esos dos archivos y los revisan. Para corregir un alimento se edita la fuente en `tools/` y se regenera; no se edita el CSV a mano.
- `app/src/test/`: pruebas automáticas.
- `.github/workflows/build.yml`: compilación en GitHub.

---

## 7. Datos: base de datos, ajustes y respaldos

### Base de datos (Room, archivo `gymnam.db`, versión 6)

| Tabla | Para qué | Desde |
|---|---|---|
| `food_entries` | Diario de comidas | v1 |
| `saved_foods`, `saved_meals` | Mis alimentos / mis comidas | v2 |
| `fridge_items`, `recipes` | Refrigerador / recetas propias | v3 |
| `weight_entries` (uno por día), `water_entries`, `exercise_entries` (`source` = manual o hc) | Seguimiento | v4 |
| `mood_entries` | Registro de ánimo: mood 1–5, síntomas, comidas sospechosas, nota | v5 (app 1.1) |
| `goal_history` | Qué meta tenías desde cada fecha, y cuánta actividad ya incluye | v6 (app 1.2) |

Las migraciones `1→2→3→4→5→6` conservan los datos.

> **Regla:** si se agrega una tabla o columna, hay que subir `version` y escribir una migración nueva. Si no, la app falla en teléfonos con la versión anterior.

### Convenciones
- **Fechas:** se guardan como `epochDay`, es decir, días desde el 1 de enero de 1970 (el 5 de noviembre de 2026 = 20,762).
- **Horas:** en milisegundos.
- **Unidades guardadas:** siempre imperiales (lb, pulgadas, fl oz). El sistema métrico solo cambia cómo se **muestra** y se **escribe**, así que cambiar de unidades nunca altera los datos.

### Ajustes (DataStore)

Claves guardadas (no se deben renombrar):
- **Metas:** `goal_calories`, `goal_protein`, `goal_carbs`, `goal_fat`.
- **Apariencia:** `palette`, `theme_mode`, `metric_units`.
- **Privacidad e integraciones:** `internet_enabled`, `lock_enabled`, `health_connect`.
- **Agua y widget:** `water_goal_floz`, `widget_show_weight`.
- **Respaldo:** `auto_backup`, `last_backup_millis`.
- **Perfil:** `onboarded`, `profile_json`, `dismissed_suggestion_lb`.
- **Recordatorios:** `log_reminder`, `log_reminder_hour`, `weekly_summary`.
- **Página "Yo":** `user_name`, `allergies`, `diets`, `other_allergies`, `photo_version`.

Valores por defecto: **internet apagado, candado apagado, Health Connect apagado, recordatorios apagados, peso oculto en el widget**.

### Respaldo (zip de CSV, UTF-8 con BOM, fechas AAAA-MM-DD)
- **Archivos incluidos:**
  - `food_log.csv`, `weight.csv`, `water.csv`, `exercise.csv`;
  - `mood.csv` (v1.1);
  - `my_foods.csv`, `my_meals.csv`, `fridge.csv`, `recipes.csv`;
  - `settings.csv` y `goal_history.csv` (v1.2): metas, perfil, apariencia, unidades, alergias y dietas.
- **Restaurar:** reemplaza todo en una sola transacción (todo o nada). Si un respaldo viejo no trae `mood.csv`, el registro de ánimo actual se conserva.
- **Respaldo automático semanal:** va a `Descargas/GymNam` y guarda los últimos 4.
- **El semanal no incluye** ánimo, síntomas, alergias ni dietas, salvo que se active en Ajustes. El manual incluye todo.
- **No se respaldan:** candado, internet, Health Connect, recordatorios, peso en el widget ni la foto de perfil.

---

## 8. Fórmulas y lógica

### Meta diaria (`data/Profile.kt`)
1. **Convertir unidades:** W (kg) = lb ÷ 2.2046; H (cm) = in × 2.54.
2. **Metabolismo basal (BMR):**
   - **Mifflin-St Jeor:** BMR = 10·W + 6.25·H − 5·A + s, donde A = edad y s = +5 en hombres o −161 en mujeres.
   - **Katch-McArdle:** BMR = 370 + 21.6·LBM, donde LBM = W × (1 − % de grasa). Requiere el % de grasa corporal.
3. **Gasto diario (TDEE)** = BMR × factor de actividad (1.2 / 1.375 / 1.55 / 1.725 / 1.9).
4. **Ajuste por objetivo** = ±(lb por semana × 3,500 ÷ 7). Bajar 1 lb por semana equivale a −500 kcal al día.
5. **Piso de seguridad:** 1,500 kcal (hombres) o 1,200 kcal (mujeres), y nunca menos que el BMR al bajar. El resultado se redondea a la decena más cercana.
6. **Macros:**
   - proteína = g/lb × lb;
   - grasa = el mayor entre 25 % de las kcal ÷ 9 y 0.3 g/lb;
   - carbohidratos = lo que sobra ÷ 4 (mínimo 50 g).

**Ejemplo comprobado** (hombre, 30 años, 69 in, 180 lb, actividad moderada, bajar 1 lb por semana, 0.8 g/lb):
- BMR = 1,767; TDEE = 2,739; resultado = **2,240 kcal**.
- Proteína 144 g, grasa 62 g, carbohidratos 277 g.

### Otras fórmulas

| Qué | Fórmula | Dónde |
|---|---|---|
| Calorías de una porción | kcal por porción × (gramos ÷ gramos de la porción) | `FoodItem.kt` |
| Calorías a partir de macros | 4P + 4C + 9G | `FoodEditorViewModel.kt` |
| Ejercicio | kcal = MET × kg × horas. MET: caminar 3.5, correr 9.8, bici 7.5, pesas 5.0, HIIT 8.0, nadar 8.0, deportes 7.0, yoga 2.5, otro 5.0 | `QuickAdd.kt` |
| Presupuesto del día | meta + ejercicio que cuenta aparte (sección 18) | `DailyGoal.kt` |
| Tendencia de peso | promedio de los pesajes de los últimos 7 días | `ProgressViewModel.kt` |
| Sugerir actualizar metas | la tendencia se aleja 5 lb o más del peso con que se calcularon | `TodayViewModel.kt` |
| Rachas | días seguidos con registro; cuenta desde hoy o desde ayer | `TodayViewModel.kt` |
| Unidades | kg = lb ÷ 2.20462 · cm = in × 2.54 · ml = fl oz × 29.5735. Agua en métrico: menos de 1 L en ml (750 ml); 1 L o más en litros redondeado a 50 ml (1.9 L, 1.25 L) | `Units.kt` |
| Medidas de cocina a gramos | 1 taza = 240 g (o el peso de la taza de ese alimento), cda 15 g, cdta 5 g, lb 453.6 g, oz 28.35 g… | `MealDb.kt` |

### Refrigerador ↔ ingredientes (`FridgeMatch.kt`)
- **Llaves de varias palabras:** deben aparecer como frase completa.
- **Llaves de una palabra:** deben ser la palabra completa, con plural permitido. Así "papa" coincide con "Papas", pero no con "Papaya".
- **Llaves de 5 letras o más:** también coinciden con el inicio de una palabra.
- **Listas de exclusión:** "Caldo de pollo" no cuenta como pollo.
- **Elección del artículo:** se usa el que caduca antes.

### Avisos de alergias y dieta (`Allergens.kt`, v1.1)
- **Alergias:** los 9 alérgenos principales de la ley de EE. UU. (FALCPA 2004 + FASTER Act 2021), más mariscos moluscos. El usuario puede agregar palabras propias en "Otra".
- **Dietas:** vegetariana, vegana, sin cerdo, sin lactosa.
- **Cómo detecta:**
  - busca palabras clave en inglés y español, con las mismas reglas de palabra completa que el refrigerador;
  - antes quita frases que darían falsas alarmas: "peanut butter" no es lácteo, "almond milk" no es leche, "turkey bacon" no es cerdo, "Tuna (fruta)" no es pescado.
- **Productos escaneados:** también usa los `allergens_tags` de la etiqueta en Open Food Facts.
- **Revisión:** se probó contra los 1,038 alimentos y las 34 recetas para eliminar falsos positivos.
- **Límite:** solo lee nombres. Por eso todos los avisos dicen **"revisa siempre la etiqueta"**.

### Posibles detonantes (`Mood.kt`)
- Se cuentan las comidas marcadas en registros con ánimo 1–2.
- Aparecen las que se repiten 2 o más veces (máximo 5).
- Se presenta como patrón, **no como diagnóstico**.

---

## 9. Privacidad y permisos

- **Sin cuentas, sin analíticas, sin anuncios.** `allowBackup=false`.
- **Internet:** cada llamada (Open Food Facts, TheMealDB) pasa primero por el interruptor de Ajustes. Si está apagado, no se conecta. Solo se envía el texto buscado o el código de barras.
- **Permisos y cuándo se piden:**
  - `INTERNET`;
  - `CAMERA`: solo al escanear;
  - `POST_NOTIFICATIONS`: solo al activar un recordatorio;
  - `USE_BIOMETRIC`;
  - Health Connect, solo 4 permisos: leer calorías activas y pasos; escribir nutrición y peso. Se piden solo al activarlo.
- **Foto de perfil:**
  - se elige con el Photo Picker de Android, que comparte solo la foto elegida y no pide permiso de galería;
  - se guarda como copia de 512 px en la carpeta privada de la app;
  - nunca se sube ni entra al respaldo.
- **Candado:** usa el aviso biométrico de Android. La app nunca ve ni guarda la huella ni el PIN. Se vuelve a bloquear después de 60 segundos en segundo plano.
- **⚠️ Punto abierto:** el respaldo automático semanal se guarda en la carpeta pública de Descargas e incluye ahora ánimo y síntomas. El usuario eligió esta opción. Se sugirió apagarla por defecto o cifrarla; queda pendiente de decisión.

---

## 10. Fuentes de datos, licencias y derechos de autor

- **Lista de alimentos:**
  - escrita desde cero con valores tipo USDA FoodData Central;
  - nombres de marca genéricos, por ejemplo "… (Takis type)".
- **Recetas integradas:** originales, generadas con `tools/recipes/`.
- **Open Food Facts:** datos con licencia ODbL. **La atribución es obligatoria** y ya aparece en la app (buscador y créditos).
- **TheMealDB:** la clave gratuita "1" es para uso personal. **Antes de publicar en una tienda hace falta la clave de supporter** o desactivar esa búsqueda.
- **Ícono:** diseño propio en vector.
- **Recursos de terceros:** no se incluyen imágenes, fuentes ni textos copiados. Los emojis son Unicode.
- **Licencia del repo:** aún no tiene. Sin licencia, otros pueden ver el código pero no reutilizarlo legalmente. Opciones sugeridas: MIT o GPL.
- **Detalles:** en `THIRD_PARTY_NOTICES.md`.

---

## 11. Compilación, CI y versiones publicadas

### En la PC (Android Studio)
1. **Git → Pull**, y después **Sync**. Pide instalar el SDK de Android 16 (API 36) si falta.
2. **Versión rápida para usar a diario:** Build → Select Build Variant → **release**, y luego ▶ Run.
   - La versión "debug" siempre es más lenta.
   - El release se firma con la llave debug de la PC, así que se instala encima sin perder datos.
3. Para publicar en Google Play haría falta una llave de subida real.

### En GitHub (Actions)
- **Cuándo corre:** con cada push a `main`. El archivo es `.github/workflows/build.yml`.
- **Qué hace:** `gradle testDebugUnitTest assembleDebug assembleRelease`.
- **APKs:** pestaña **Actions** → última ejecución → **Artifacts** → `GymNam-apks`. Contiene `app-release.apk` (rápida) y `app-debug.apk`.
- **Registros:** el log completo se guarda en la rama **`ci-logs`** (`build.log`, `errors.txt`, `commit.txt`). Claude los lee para corregir errores sin depender de la PC.
- Esto existe porque el espacio de trabajo de Claude no puede descargar de Maven ni de Google.

### Versiones
- **En GitHub:** `v1.0.0` y `v1.0.1`.
- **En el código:** `1.2.0` / versionCode 8.
- **Para el siguiente release:** usar la etiqueta `v1.2.0` (la `v1.1.0` nunca se publicó).
- **Cuidado al instalar un APK descargado:** si la app vino de Android Studio, hay que desinstalarla primero, porque la firma es distinta, y eso borra los datos. Conviene hacer un respaldo antes.

---

## 12. Problemas encontrados y cómo se resolvieron

| Problema | Causa | Solución |
|---|---|---|
| Sin acceso a Maven/Google desde el espacio de Claude | Proxy restringido | Revisión estática + pruebas espejo en Python; después, CI en GitHub Actions |
| `connect-client 1.1.0` pide compileSdk 36 y AGP ≥ 8.9.1 | Versión de Health Connect | AGP 8.9.1, compileSdk 36 (targetSdk se queda en 35) |
| `Unresolved reference 'initializer'` | Se llamaba una función de extensión con su ruta completa | Importarla y llamarla por su nombre corto |
| `Cannot access ListenableFuture` (escáner y widget) | Faltaba Guava | `guava:33.3.1-android` |
| `actionStartActivity` sin tipo | Import equivocado (`appwidget.action`) | `androidx.glance.action.actionStartActivity` |
| "Platform declaration clash: setQuery / setGoal" | `var query` ya genera `setQuery()` | Renombrar a `updateQuery()` y `chooseGoal()` |
| Texto negro ilegible en modo oscuro (configuración inicial y candado) | Columnas sin `Surface` usaban el color de texto por defecto | Envolver en `Surface` |
| Desplazamiento lento | La versión debug de Compose es lenta | Versión release (R8 + baseline profiles), Ajustes como lista "lazy", claves estables en listas |
| `lintVitalAnalyzeRelease` falló ("No such host") | El release descarga una herramienta de lint y se cayó el internet | `lint { checkReleaseBuilds = false }` |
| `25% de` en texto con formato | `%` sin escapar falla en tiempo de ejecución | Escribir `25%%` |
| Coincidencias falsas en refrigerador y alergias (papaya → papa, panela → pan, etc.) | Coincidencia por subcadena | Reglas de palabra completa + listas de exclusión, probadas contra todo el catálogo |
| 11 alimentos con valores incorrectos | Errores en carnes cocidas, cortes y tortilla de harina | Corregidos contra USDA (p. ej. molida 80/20 cocida → 272 kcal / 27 g P / 17.4 g G) |
| La app se cerraba al exportar, restaurar, elegir foto o pedir permisos ("Can only use lower 16 bits for requestCode") | `biometric` traía `fragment` 1.2.5, incompatible con las ventanas de Android que devuelven una respuesta | `androidx.fragment:fragment:1.8.5` (v1.2) |
| Cambio de día a medianoche | La pantalla quedaba en el día anterior | `todayFlow` + `TodayViewModel.onResume` |

---

## 13. Pruebas y verificación

- **`app/src/test/.../LogicTest.kt`** (corre en cada compilación de GitHub). Cubre:
  - conversiones de unidades (180 lb = 81.6 kg; 64 fl oz = 1.9 L; 69 in = 175 cm);
  - la meta del ejemplo (2,240 kcal, 144 g de proteína);
  - alérgenos: aciertos y ausencia de falsas alarmas;
  - etiquetas de Open Food Facts;
  - conteo de detonantes.
- **`tools/foods/check_foods.py`:**
  - comprueba los alimentos con la regla Atwater 4/4/9 (±20 %), masas, porciones y rangos por categoría;
  - comprueba que cada receta coincide con la suma de sus ingredientes;
  - resultado: 0 alertas.
- **Revisión manual:** 26 alimentos comparados contra USDA (11 corregidos).
- **Verificación de comentarios:** se comprobó que, quitando los comentarios, el código era idéntico al anterior, es decir, solo se agregaron comentarios.

---

## 14. Compatibilidad con la app de gimnasio (Gym Cat)

Son apps separadas; se conectan por **Health Connect** y por **respaldos CSV con el mismo formato**. El documento completo de traspaso está en el proyecto "Apps" de Claude (`gym-app-handoff.md`).

**Health Connect:**
- Gym & Ñam **lee** calorías activas y pasos (crea una entrada diaria "Daily activity").
- Gym & Ñam **escribe** nutrición y peso.
- Gym Cat debe escribir `ExerciseSessionRecord` + `ActiveCaloriesBurnedRecord`. Así sus calorías suman solas al presupuesto de Gym & Ñam.
- **Doble conteo:** si un entrenamiento está a mano y en Health Connect, solo se suma el mayor (v1.2).

**Convenciones compartidas:**
- `epochDay` para fechas;
- peso guardado en lb;
- MET para el ejercicio;
- la misma configuración de unidades;
- las mismas paletas y colores (menta `#7CC6AE`, etc.).

---

## 15. Pendientes e ideas

- [x] Respaldo automático en la carpeta pública: desde la v1.2 omite los datos de salud, salvo que se activen.
- [ ] Poner la llave de firma en GitHub (`docs/FIRMA.md`).
- [ ] Agregar licencia al repo (MIT o GPL), ya que es público.
- [ ] Publicar la versión `v1.2.0` en GitHub con los APK adjuntos, después de poner la llave.
- [ ] Selector de idioma dentro de la app (📱 Teléfono · English · Español) que funcione en Android 10+. Hoy, en Android 13+, el botón abre el ajuste de idioma de Android; en Android 10–12, la app solo sigue el idioma del teléfono.
- [ ] Ícono de la app: decidir entre la hoja actual, el huevo cocido y el mango medio pelado (hay vistas previas de los dos últimos).
- [ ] Antes de publicar para otras personas: llave de firma real, clave de TheMealDB (o quitar esa búsqueda) y política de privacidad.
- **Compartir la app:**
  - **Android:** APK por enlace hoy. Desde 2027 Google exigirá desarrolladores verificados (hay una cuenta gratuita para aficionados, de hasta 20 dispositivos). Play Store cuesta $25 y exige 12 probadores durante 14 días.
  - **iPhone:** requiere Mac + Apple Developer ($99 al año) para TestFlight o App Store.
- [ ] Versión iOS: recomendada con Kotlin Multiplatform (comparte 70–80 % del código). No se ha empezado.
- [ ] Idea: mostrar en Gym & Ñam los nombres de los entrenamientos de Gym Cat leyendo `ExerciseSessionRecord`.

---

## 16. Forma de trabajar (preferencias del usuario)

- **Perfil:** el usuario es ingeniero y se describe como "casi no programador" que está aprendiendo. Quiere explicaciones sencillas.
- **Antes de construir:** hacer **muchas preguntas de opción múltiple**. El usuario suele pedir "más preguntas".
- **Construir por etapas:** el usuario dice "go", "do stage 2", etc.
- **Cambios visuales:** **mostrar una vista previa primero** y esperar su visto bueno.
- **Comentarios en el código** para no programadores, más una guía (`CODE_GUIDE.md`).
- **Al terminar:** revisar derechos de autor y privacidad, revisar la base de datos dos veces y revisar el código.
- **Unidades:** imperiales por defecto. La app permite métrico.
- **Idiomas:** siempre inglés y español en sus apps.
- **Herramientas:** trabaja por este chat + GitHub + Android Studio/VS Code. No quiere la app de escritorio de Claude.

---

## 17. Cómo retomar el proyecto

1. Leer esta memoria, `README.md` y `docs/CODE_GUIDE.md`.
2. Clonar `StormCatRider/gym-nam` (rama `main`).
3. Hacer los cambios con comentarios en lenguaje sencillo y los textos nuevos en **los dos** `strings.xml` (inglés y español).
4. Hacer push. GitHub compila y prueba solo. Para ver el resultado:
   - el estado de la ejecución, en Actions;
   - los detalles, en `errors.txt` y `build.log` de la rama `ci-logs`.
5. Si se tocó la base de datos: subir `version` en `AppDatabase.kt` y agregar la migración.
6. Si se tocaron alimentos o recetas: editar `tools/`, regenerar y correr `check_foods.py`.
7. Subir `versionCode` y `versionName` en `app/build.gradle.kts` antes de cada versión publicada.
8. Actualizar esta memoria al terminar.

---

## 18. Cambios de la v1.2.0

### El ejercicio cuenta una sola vez (`data/DailyGoal.kt`)
- **Problema:** el factor de actividad ya incluía los entrenamientos y la app volvía a sumarlos.
- **Ahora:** el nivel de actividad describe el día **sin** entrenar, y cada entrenamiento se suma aparte.
- **Health Connect** mide el movimiento de todo el día. Solo se suma lo que pasa de lo ya incluido:
  - incluido = TDEE × 0.9 − BMR. TDEE es el gasto diario, BMR el gasto en reposo y 0.9 descuenta el ~10 % que se usa en digerir.
  - Ejemplo: BMR 1,767 y TDEE 2,430 → 420 kcal. Si el reloj marca 700, se suman 280.
- **Perfiles anteriores:** el ejercicio no suma hasta revisar el nivel de actividad. Una tarjeta en Hoy lo pide.

### Otros errores corregidos
- **Editar la cantidad** recalcula calorías y macros (`FoodEditorViewModel.kt`).
- **Búsqueda:** entiende plurales e ignora palabras como "de" y "al" (`Catalog.kt`).
- **Recordatorios:** cada aviso programa el siguiente, así que respetan la hora elegida (`Reminders.kt`).
- **Candado:** si Android cierra la app, abre bloqueada. La vista previa de recientes queda oculta (`MainActivity.kt`).
- **Días pasados:** se comparan con la meta que había entonces (`goal_history`).

### Mejoras de uso
- Después de agregar un alimento te quedas en el buscador; "Listo (n)" regresa a Hoy.
- Copiar una comida (menú ⋮) o un día completo de las últimas 2 semanas.
- Texto de botones más oscuro: contraste mínimo de 4.6 : 1 (`accentText()` en `Theme.kt`).
- Opciones visibles: ⋮ en alimentos y bote de basura en ejercicio y ánimo.
- Widget con modo oscuro y botón +.

---

## 19. Versión web (28 dic 2026)
- **Motivo:** un amigo usa iPhone y el usuario no quiere pagar la cuenta de Apple.
- **Decisiones del usuario:** versión web con login; Firebase como servidor gratis.
- **Cómo está hecha:** PWA en `web/`, JavaScript sin herramientas de compilación, publicada con GitHub Pages. Detalles, configuración y pendientes en [`docs/WEB.md`](WEB.md).
- **Rama:** `web-pwa`.
