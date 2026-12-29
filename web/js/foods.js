// ==============================================================================
// GUÍA EN LENGUAJE SENCILLO
// La lista integrada de alimentos y su buscador (igual que Catalog.kt en Android).
// data/foods.csv es una COPIA de app/src/main/assets/foods.csv: no la edites aquí.
// Los valores del archivo son por 100 g; aquí se convierten a UNA porción.
// ==============================================================================
const JOINERS = new Set(["de", "del", "al", "a", "la", "el", "los", "las", "con", "y", "of", "the", "with", "and"]);

/** "Plátano" -> "platano": minúsculas, sin acentos ni símbolos raros. */
export const normalize = (s) => s.toLowerCase().normalize("NFD").replace(/\p{Mn}+/gu, "")
  .replace(/[^a-z0-9%/ ,]/g, " ").replace(/\s+/g, " ").trim();

export function parseFoods(csv) {
  return csv.split(/\r?\n/).slice(1).map((l) => l.split(";")).filter((t) => t.length >= 11).map((t) => ({
    en: t[0], es: t[1], emoji: t[2], kcal: +t[4], p: +t[5], c: +t[6], f: +t[7],
    sEn: t[8], sEs: t[9], g: +t[10], kEn: normalize(t[0]), kEs: normalize(t[1]),
  }));
}

/** Alimento por porción: k = gramos de la porción / 100. Un huevo de 50 g -> 143 x 0.5 = 72 kcal. */
export function toItem(r, es) {
  const k = r.g / 100;
  return { name: es ? r.es : r.en, emoji: r.emoji, serving: es ? r.sEs : r.sEn, g: r.g,
    kcal: r.kcal * k, p: r.p * k, c: r.c * k, f: r.f * k };
}

// tortillas -> tortilla; tamales -> tamal; nueces -> nuez; berries -> berry
function singulars(w) {
  if (w.length < 4 || !w.endsWith("s")) return [];
  const o = [w.slice(0, -1)];
  if (w.length >= 5 && w.endsWith("es")) o.push(w.slice(0, -2));
  if (w.length >= 5 && w.endsWith("ces")) o.push(w.slice(0, -3) + "z");
  if (w.length >= 5 && w.endsWith("ies")) o.push(w.slice(0, -3) + "y");
  return o;
}
export function searchWords(q) {
  const all = normalize(q).split(/[ ,]/).filter(Boolean), w = all.filter((x) => !JOINERS.has(x));
  return w.length ? w : all;
}
export function matches(name, words) {
  const parts = name.split(/[ ,/]/);
  return words.every((w) => name.includes(w) || singulars(w).some((x) => parts.includes(x)));
}

/** Busca en español E inglés. Primero lo que empieza con tu texto; luego los nombres más cortos. */
export function search(rows, query, es, limit = 50) {
  const q = normalize(query);
  if (!q) return [];
  const words = searchWords(query), hits = [];
  for (const r of rows) {
    const inEn = matches(r.kEn, words), inEs = matches(r.kEs, words);
    if (!inEn && !inEs) continue;
    const key = (es && inEs) || !inEn ? r.kEs : r.kEn;
    hits.push([key.startsWith(q) ? 0 : key.includes(" " + q) || key.includes("," + q) ? 1 : 2, key.length, r]);
  }
  return hits.sort((a, b) => a[0] - b[0] || a[1] - b[1]).slice(0, limit).map((h) => toItem(h[2], es));
}
