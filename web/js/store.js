// ==============================================================================
// GUÍA EN LENGUAJE SENCILLO
// Dónde se guardan los datos. Hay dos "almacenes" con las mismas funciones, así
// que las pantallas no saben (ni les importa) cuál se está usando:
//   localStore  -> modo de prueba: solo en este navegador.
//   cloudStore  -> Firebase: en la cuenta, con copia en el teléfono para usarla
//                  sin internet. Los cambios suben solos al volver la conexión.
//
// FORMA DE LOS DATOS
//   users/{uid}             perfil, metas, ajustes y "Mis alimentos"
//   users/{uid}/days/{día}  comidas, agua, ejercicio y peso de ESE día
// Un documento por día gasta pocas lecturas del plan gratis. Cada comida va con su
// propia clave dentro del día, así dos teléfonos pueden agregar cosas a la vez.
//
// DEL es una marca que significa "borra este dato".
// ==============================================================================
export const DEL = Symbol("delete");
const RECENT = 120; // días que se cargan al abrir; los más viejos se piden al visitarlos

/** Mezcla `patch` dentro de `base` sin perder lo demás. Imita el "merge" de Firestore. */
export function merge(base, patch) {
  const o = { ...(base ?? {}) };
  for (const [k, v] of Object.entries(patch)) {
    if (v === DEL) delete o[k];
    else if (v && typeof v === "object" && !Array.isArray(v)) o[k] = merge(o[k], v);
    else o[k] = v;
  }
  return o;
}

export function localStore(cb) {
  const KEY = "gymnam-web-demo";
  let main = null, days = new Map();
  try {
    const s = JSON.parse(localStorage.getItem(KEY) ?? "null");
    if (s) { main = s.main; days = new Map(s.days.map((d) => [d.day, d])); }
  } catch { /* datos dañados o sin permiso: se empieza de cero */ }
  const save = () => {
    try { localStorage.setItem(KEY, JSON.stringify({ main, days: [...days.values()] })); } catch (e) { cb.error(e); }
    cb.change();
  };
  return {
    cloud: false, get main() { return main; }, get days() { return days; },
    start() { cb.change(); },
    setMain(p) { main = merge(main, p); save(); },
    setDay(day, p) { days.set(day, merge(days.get(day) ?? { day }, p)); save(); },
    watchDay() {},
    async exportAll() { return { main, days: [...days.values()] }; },
    async restore(b) { main = b.main; days = new Map(b.days.map((d) => [d.day, d])); save(); },
    async wipe() { main = null; days = new Map(); localStorage.removeItem(KEY); },
    stop() {},
  };
}

/** fs = librería de Firestore, db = la conexión, uid = identificador de la persona. */
export function cloudStore(fs, db, uid, cb) {
  let main, days = new Map(), offs = [];
  const watched = new Set();
  const mainRef = fs.doc(db, "users", uid), daysCol = fs.collection(db, "users", uid, "days");
  const dayRef = (d) => fs.doc(daysCol, String(d));
  // Cambia la marca DEL por la orden de borrar de Firestore.
  const conv = (v) => v === DEL ? fs.deleteField()
    : v && typeof v === "object" && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, conv(x)])) : v;
  // No se espera la respuesta: sin internet el cambio ya quedó en el teléfono.
  const send = (ref, p) => { fs.setDoc(ref, conv(p), { merge: true }).catch(cb.error); };
  const today = Math.floor(Date.now() / 864e5);

  // Firestore acepta hasta 500 cambios por lote; se usan 400.
  async function inBatches(list, fn) {
    for (let i = 0; i < list.length; i += 400) {
      const b = fs.writeBatch(db);
      list.slice(i, i + 400).forEach((x) => fn(b, x));
      await b.commit();
    }
  }
  return {
    cloud: true, get main() { return main; }, get days() { return days; },
    start() {
      offs.push(fs.onSnapshot(mainRef, { includeMetadataChanges: true }, (s) => {
        // "No existe" solo se cree si lo dijo el servidor. Si viene de la copia local,
        // puede que aún no haya bajado y no hay que mostrarle la configuración inicial.
        if (s.exists()) main = s.data();
        else if (!s.metadata.fromCache) main = null;
        else if (main === undefined) return cb.waiting();
        cb.change();
      }, cb.error));
      offs.push(fs.onSnapshot(fs.query(daysCol, fs.where("day", ">=", today - RECENT)), (q) => {
        q.docChanges().forEach((c) => c.type === "removed" ? days.delete(+c.doc.id) : days.set(+c.doc.id, c.doc.data()));
        cb.change();
      }, cb.error));
    },
    setMain(p) { send(mainRef, p); },
    setDay(day, p) { send(dayRef(day), { day, ...p }); },
    watchDay(day) {
      if (day >= today - RECENT || watched.has(day)) return;
      watched.add(day);
      offs.push(fs.onSnapshot(dayRef(day), (s) => { if (s.exists()) days.set(day, s.data()); else days.delete(day); cb.change(); }, cb.error));
    },
    async exportAll() {
      const [m, q] = await Promise.all([fs.getDoc(mainRef), fs.getDocs(daysCol)]);
      return { main: m.data() ?? null, days: q.docs.map((d) => d.data()) };
    },
    // Primero escribe lo del respaldo y al final borra lo que sobra: si se corta a la
    // mitad, no te quedas sin datos y puedes repetirlo.
    async restore(b) {
      const old = await fs.getDocsFromServer(daysCol), keep = new Set(b.days.map((d) => String(d.day)));
      await inBatches(b.days, (w, d) => w.set(dayRef(d.day), d));
      await fs.setDoc(mainRef, b.main);
      await inBatches(old.docs.filter((d) => !keep.has(d.id)), (w, d) => w.delete(d.ref));
    },
    async wipe() {
      const q = await fs.getDocsFromServer(daysCol);
      await inBatches(q.docs, (w, d) => w.delete(d.ref));
      await fs.deleteDoc(mainRef);
    },
    stop() { offs.forEach((f) => f()); offs = []; },
  };
}
