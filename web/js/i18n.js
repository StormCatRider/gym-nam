// ==============================================================================
// GUÍA EN LENGUAJE SENCILLO
// Todos los textos: [español, inglés]. {x} se cambia por un valor.
// Para corregir un texto, cambia lo que está entre comillas; no cambies la clave.
// ==============================================================================
const T = {
  today: ["Hoy", "Today"], yesterday: ["Ayer", "Yesterday"], progress: ["Progreso", "Progress"], settings: ["Ajustes", "Settings"],
  add: ["Agregar", "Add"], prev_day: ["Día anterior", "Previous day"], next_day: ["Día siguiente", "Next day"],
  kcal_left: ["kcal restantes", "kcal left"], kcal_over: ["kcal de más", "kcal over"],
  eaten_of: ["{a} de {b} kcal", "{a} of {b} kcal"], eaten_burned: ["{a} de {b} kcal (+{x} por ejercicio)", "{a} of {b} kcal (+{x} from exercise)"],
  protein: ["Proteína", "Protein"], carbs: ["Carbos", "Carbs"], fat: ["Grasa", "Fat"],
  BREAKFAST: ["Desayuno", "Breakfast"], LUNCH: ["Comida", "Lunch"], DINNER: ["Cena", "Dinner"], SNACK: ["Botanas", "Snacks"],
  meal_empty: ["Nada todavía, toca + para agregar", "Nothing yet, tap + to add"],
  add_what: ["¿Qué quieres agregar?", "What do you want to add?"], food: ["Alimento", "Food"], water: ["Agua", "Water"],
  exercise: ["Ejercicio", "Exercise"], weight: ["Peso", "Weight"], exercise_empty: ["Toca + para registrar un entrenamiento.", "Tap + to log a workout."],
  search: ["Buscar alimentos", "Search foods"], search_hint: ["Busca entre más de 1,000 alimentos en español o inglés.", "Search over 1,000 foods in Spanish or English."],
  no_results: ["Sin resultados. Prueba otra palabra o agrégalo a mano.", "No results. Try another word or add it by hand."],
  recent: ["Recientes", "Recent"], mine: ["Mis alimentos", "My foods"], by_hand: ["Agregar a mano", "Add by hand"],
  foods_failed: ["No se pudo cargar la lista de alimentos. Revisa tu conexión y vuelve a abrir la app.", "The food list couldn't load. Check your connection and reopen the app."],
  values_note: ["Los valores son de referencia y pueden variar. Con productos empacados, usa la etiqueta.", "Values are reference estimates and can vary. For packaged food, use the label."],
  amount: ["Cantidad", "Amount"], grams: ["Gramos", "Grams"], serving: ["porción", "serving"], servings: ["Porciones", "Servings"], less: ["Menos", "Less"], more: ["Más", "More"],
  meal: ["Comida del día", "Meal"], save: ["Guardar", "Save"], cancel: ["Cancelar", "Cancel"], delete: ["Eliminar", "Delete"], close: ["Cerrar", "Close"], undo: ["Deshacer", "Undo"], deleted: ["Eliminado", "Deleted"], added: ["Agregado", "Added"], saved: ["Guardado", "Saved"],
  name: ["Nombre", "Name"], calories: ["Calorías (kcal)", "Calories (kcal)"], calories_t: ["Calorías", "Calories"], need_name: ["Agrega un nombre y calorías (o macros).", "Add a name and calories (or macros)."],
  kcal_auto: ["Si la dejas vacía se calcula: 4·P + 4·C + 9·G", "Leave empty to calculate: 4·P + 4·C + 9·F"],
  save_mine: ["Guardar en Mis alimentos", "Save to My foods"], edit: ["Editar", "Edit"], bad_number: ["Revisa el número.", "Check the number."],
  minutes: ["Minutos", "Minutes"], burned: ["Calorías quemadas", "Calories burned"], burn_note: ["Estimado con tu peso. Cámbialo si tu reloj dice otra cosa.", "Estimated from your weight. Change it if your watch says otherwise."],
  walk: ["Caminar", "Walk"], run: ["Correr", "Run"], bike: ["Bici", "Bike"], weights: ["Pesas", "Weights"], hiit: ["HIIT", "HIIT"], swim: ["Nadar", "Swim"], sports: ["Deportes", "Sports"], yoga: ["Yoga", "Yoga"], other: ["Otro", "Other"],
  weight_tip: ["Pésate a la misma hora, de preferencia en la mañana. Si ya registraste ese día, se reemplaza.", "Weigh in at the same time, ideally in the morning. Logging again replaces that day's weight."],
  weight_empty: ["Registra tu peso para ver tu tendencia.", "Log your weight to see your trend."], log_weight: ["Registrar peso", "Log weight"],
  trend7: ["Tendencia 7 días", "7-day trend"], latest: ["Último", "Latest"], change30: ["Cambio 30 días", "30-day change"], trend_note: ["Puntos = pesajes · línea = promedio de 7 días.", "Dots = weigh-ins · line = 7-day average."],
  last7: ["Últimos 7 días", "Last 7 days"], avg_day: ["Promedio", "Average"], avg_protein: ["Prom. proteína", "Avg. protein"], streak: ["Racha", "Streak"], days: ["{n} días", "{n} days"], day1: ["1 día", "1 day"], goal: ["Meta", "Goal"], bars_note: ["Promedios de los días con registro. Línea = meta de cada día.", "Averages of logged days. Line = that day's goal."],
  suggest_t: ["¿Actualizamos tus metas?", "Update your goals?"], suggest_b: ["Tu tendencia de 7 días es {a}; tus metas usan {b}. ¿Cambiar de {x} a {y} kcal?", "Your 7-day trend is {a}; your goals use {b}. Change from {x} to {y} kcal?"], not_now: ["Ahora no", "Not now"], update: ["Actualizar", "Update"],
  login_t: ["Entrar", "Sign in"], signup_t: ["Crear cuenta", "Create account"], email: ["Correo", "Email"], password: ["Contraseña", "Password"], password_new: ["Contraseña (mínimo 8 caracteres)", "Password (at least 8 characters)"],
  to_signup: ["¿Primera vez? Crea tu cuenta", "New here? Create an account"], to_login: ["Ya tengo cuenta", "I already have an account"], forgot: ["Olvidé mi contraseña", "I forgot my password"],
  reset_sent: ["Si hay una cuenta con ese correo, te llegará un enlace. Revisa también spam.", "If that email has an account, a link is on its way. Check spam too."], reset_need: ["Escribe tu correo arriba primero.", "Type your email above first."],
  privacy: ["Tus comidas, peso y perfil se guardan en Google Firebase, en tu cuenta. No hay anuncios ni analíticas. Quien administra el proyecto podría ver los datos desde su consola. Puedes exportarlos o borrar todo en Ajustes.", "Your meals, weight and profile are stored in Google Firebase, in your account. No ads or analytics. Whoever runs the project could see the data from their console. You can export or delete everything in Settings."],
  accept_privacy: ["Entiendo cómo se guardan mis datos", "I understand how my data is stored"], need_accept: ["Marca la casilla de privacidad para continuar.", "Tick the privacy box to continue."],
  e_cred: ["Correo o contraseña incorrectos.", "Wrong email or password."], e_used: ["Ese correo ya tiene cuenta. Usa “Ya tengo cuenta”.", "That email already has an account. Use “I already have an account”."], e_email: ["Revisa el correo.", "Check the email."], e_weak: ["Usa una contraseña más larga (mínimo 8 caracteres).", "Use a longer password (at least 8 characters)."], e_net: ["No hay conexión. Intenta de nuevo.", "No connection. Try again."], e_many: ["Demasiados intentos. Espera unos minutos.", "Too many attempts. Wait a few minutes."], e_closed: ["El registro está cerrado o la app aún no está configurada. Avísale a quien te la compartió.", "Sign-up is closed or the app isn't set up yet. Tell whoever shared it with you."], e_other: ["Algo falló: {x}", "Something failed: {x}"], e_perm: ["Firebase no permitió leer o guardar. Faltan publicar las reglas o crear la base de datos.", "Firebase refused to read or save. The rules or the database are not set up yet."],
  demo: ["Modo de prueba: los datos se guardan solo en este navegador.", "Test mode: data is stored only in this browser."], connecting: ["Cargando tus datos… La primera vez necesitas internet.", "Loading your data… The first time you need internet."],
  s_about: ["Sobre ti", "About you"], s_about_b: ["Solo se usa para calcular tu meta diaria.", "Only used to calculate your daily goal."], s_day: ["¿Cómo es tu día, sin contar el ejercicio?", "What is your day like, not counting exercise?"], s_goal: ["¿Cuál es tu objetivo?", "What is your goal?"], s_result: ["Tu meta diaria", "Your daily goal"],
  units: ["Unidades", "Units"], imperial: ["Imperial (lb, ft)", "Imperial (lb, ft)"], metric: ["Métrico (kg, cm)", "Metric (kg, cm)"], sex: ["Sexo (para la fórmula)", "Sex (for the formula)"], MALE: ["Hombre", "Male"], FEMALE: ["Mujer", "Female"], age: ["Edad", "Age"], height: ["Estatura", "Height"], body_fat: ["Grasa corporal % (opcional)", "Body fat % (optional)"],
  SEDENTARY: ["Sedentario: sentado casi todo el día", "Sedentary: sitting most of the day"], LIGHT: ["Ligero: de pie parte del día", "Light: on your feet part of the day"], MODERATE: ["Moderado: de pie o caminando casi todo el día", "Moderate: standing or walking most of the day"], ACTIVE: ["Activo: trabajo físico casi todo el día", "Active: physical work most of the day"], VERY_ACTIVE: ["Muy activo: trabajo muy pesado todo el día", "Very active: very heavy work all day"],
  LOSE: ["Bajar de peso", "Lose weight"], MAINTAIN: ["Mantener", "Maintain"], GAIN: ["Subir de peso", "Gain weight"], rate: ["Qué tan rápido, por semana", "How fast, per week"], rate_note: ["Más lento es más fácil de mantener y cuida mejor el músculo.", "Slower is easier to keep up and protects muscle better."],
  formula: ["Fórmula", "Formula"], protein_per: ["Proteína por {u} de peso", "Protein per {u} of body weight"], how: ["Cómo lo calculamos", "How we calculated it"], clamped: ["Se subió al mínimo seguro de {x} kcal.", "Raised to the safe minimum of {x} kcal."],
  bmr: ["Gasto en reposo (BMR)", "Resting burn (BMR)"], tdee: ["Gasto del día (TDEE)", "Daily burn (TDEE)"], adjust: ["Ajuste por objetivo", "Goal adjustment"],
  disclaimer: ["Son estimaciones con fórmulas estándar, no consejo médico. Si estás embarazada, tienes una enfermedad o antecedentes con la alimentación, consulta a un profesional antes de seguir una meta.", "These are estimates from standard formulas, not medical advice. If you are pregnant, have a condition or a history around eating, ask a professional before following a goal."],
  next: ["Siguiente", "Next"], back: ["Atrás", "Back"], start: ["Empezar", "Start"], s_bad: ["Revisa edad (16–100), estatura y peso.", "Check age (16–100), height and weight."], s_katch: ["Katch-McArdle necesita tu % de grasa (3–60).", "Katch-McArdle needs your body fat % (3–60)."], bf_bad: ["La grasa corporal va de 3 a 60, o vacía.", "Body fat goes from 3 to 60, or empty."],
  look: ["Apariencia", "Look"], mint: ["Menta", "Mint"], peach: ["Durazno", "Peach"], lavender: ["Lavanda", "Lavender"], sky: ["Cielo", "Sky"], rose: ["Rosa", "Rose"], theme: ["Tema", "Theme"], system: ["Teléfono", "Phone"], light: ["Claro", "Light"], dark: ["Oscuro", "Dark"], language: ["Idioma", "Language"],
  goals: ["Metas", "Goals"], recalc: ["Recalcular metas", "Recalculate goals"], edit_goals: ["Escribir mis números", "Type my own numbers"], water_goal: ["Meta de agua", "Water goal"], goals_low: ["Usa al menos 1,200 kcal. Menos que eso debe supervisarlo un profesional.", "Use at least 1,200 kcal. Less than that needs professional supervision."],
  backup: ["Respaldo", "Backup"], backup_b: ["Descarga un archivo con todo lo que registras. No contiene tu contraseña.", "Downloads a file with everything you log. It doesn't contain your password."], export: ["Exportar", "Export"], restore: ["Restaurar", "Restore"], restore_q: ["¿Restaurar este respaldo?", "Restore this backup?"], restore_b: ["Reemplaza todo lo que tienes ahora con los {n} días del archivo.", "Replaces everything you have now with the file's {n} days."], restored: ["Respaldo restaurado", "Backup restored"], bad_backup: ["Ese archivo no es un respaldo de esta app.", "That file isn't a backup from this app."],
  account: ["Cuenta", "Account"], logout: ["Cerrar sesión", "Sign out"], unsynced: ["Hay cambios sin subir", "Some changes haven't uploaded"], unsynced_b: ["Si cierras sesión ahora se pierden. Conéctate a internet y vuelve a intentar.", "If you sign out now they're lost. Connect to the internet and try again."], logout_anyway: ["Salir de todos modos", "Sign out anyway"],
  del_account: ["Borrar mi cuenta", "Delete my account"], del_b: ["Borra para siempre tu cuenta y todo lo que registraste. No se puede deshacer. Escribe tu contraseña para confirmar.", "Permanently deletes your account and everything you logged. This can't be undone. Type your password to confirm."], wipe_demo: ["Borrar los datos de prueba", "Delete test data"], wipe_q: ["¿Borrar todo lo guardado en este navegador?", "Delete everything stored in this browser?"],
  install: ["Para usarla como app en iPhone: Safari → Compartir → Agregar a inicio.", "To use it as an app on iPhone: Safari → Share → Add to Home Screen."], new_version: ["Hay una versión nueva", "A new version is ready"], working: ["Un momento…", "One moment…"],
  privacy_t: ["Privacidad", "Privacy"], offline: ["Sin internet: se guarda en el teléfono", "Offline: saved on this phone"],
};
let lang = "es";
export function setLang(pref) {
  lang = pref === "es" || pref === "en" ? pref : (navigator.language ?? "es").toLowerCase().startsWith("es") ? "es" : "en";
  document.documentElement.lang = lang;
}
export const isEs = () => lang === "es";
export const locale = () => (lang === "es" ? "es-MX" : "en-US");
export function t(key, vars = {}) {
  const s = T[key]?.[lang === "es" ? 0 : 1] ?? key;
  return s.replace(/\{(\w+)\}/g, (_, k) => vars[k] ?? "");
}
export const TEXTS = T;
