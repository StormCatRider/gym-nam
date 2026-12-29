// ==============================================================================
// GUÍA EN LENGUAJE SENCILLO
// Respaldo en un archivo .json. Al restaurar no se confía en el archivo: cada dato
// se revisa y se reconstruye, y lo que no tenga sentido se descarta.
// ==============================================================================
import { FACTORS } from "./calc.js";
const n = (v, max = 1e6) => (Number.isFinite(+v) ? Math.min(Math.max(+v, 0), max) : 0);
const s = (v, len = 120) => String(v ?? "").slice(0, len);
const pick = (v, list, def) => (list.includes(v) ? v : def);
const isObj = (o) => o && typeof o === "object" && !Array.isArray(o);
const map = (o, fn, ok = () => true) => Object.fromEntries(Object.entries(isObj(o) ? o : {})
  .filter(([k, v]) => /^[A-Za-z0-9]{1,40}$/.test(k) && isObj(v) && ok(v)).map(([k, v]) => [k, fn(v)]));
const goal = (g) => ({ kcal: n(g.kcal, 2e4), p: n(g.p, 2e3), c: n(g.c, 3e3), f: n(g.f, 2e3) });
const macros = (e) => ({ kcal: n(e.kcal, 1e5), p: n(e.p), c: n(e.c), f: n(e.f) });

export const MEALS = ["BREAKFAST", "LUNCH", "DINNER", "SNACK"];

export function cleanMain(m) {
  if (!isObj(m) || !isObj(m.targets)) throw new Error("bad backup");
  const st = isObj(m.settings) ? m.settings : {}, p = m.profile;
  return {
    v: 1,
    settings: {
      palette: pick(st.palette, ["mint", "peach", "lavender", "sky", "rose"], "mint"),
      theme: pick(st.theme, ["system", "light", "dark"], "system"), lang: pick(st.lang, ["auto", "es", "en"], "auto"),
      metric: st.metric === true, waterGoal: n(st.waterGoal, 500) || 64,
    },
    profile: isObj(p) ? {
      sex: pick(p.sex, ["MALE", "FEMALE"], "MALE"), age: n(p.age, 100) || 30, heightIn: n(p.heightIn, 96) || 69,
      weightLb: n(p.weightLb, 800) || 180, bodyFat: p.bodyFat == null ? null : n(p.bodyFat, 60),
      activity: pick(p.activity, Object.keys(FACTORS), "SEDENTARY"), goal: pick(p.goal, ["LOSE", "MAINTAIN", "GAIN"], "MAINTAIN"),
      rate: n(p.rate, 3), formula: pick(p.formula, ["MIFFLIN", "KATCH"], "MIFFLIN"), proteinPerLb: n(p.proteinPerLb, 2) || 0.8,
    } : null,
    targets: goal(m.targets),
    goals: map(m.goals, goal),
    foods: map(m.foods, (f) => ({ name: s(f.name), emoji: s(f.emoji, 16) || "🍽️", serving: s(f.serving, 60), g: n(f.g), ...macros(f) }), (f) => f.name),
    dismissedLb: m.dismissedLb == null ? null : n(m.dismissedLb, 800),
  };
}
export function cleanDay(d) {
  if (!isObj(d) || !Number.isInteger(d.day) || d.day < 0 || d.day > 999999) return null;
  const o = {
    day: d.day,
    food: map(d.food, (e) => ({ meal: pick(e.meal, MEALS, "SNACK"), name: s(e.name), emoji: s(e.emoji, 16) || "🍽️",
      amount: n(e.amount) || 1, unit: pick(e.unit, ["GRAM", "SERVING"], "SERVING"), ...macros(e), t: n(e.t, 1e14) }), (e) => e.name),
    water: map(d.water, (w) => ({ oz: n(w.oz, 1e4), t: n(w.t, 1e14) })),
    ex: map(d.ex, (x) => ({ name: s(x.name), emoji: s(x.emoji, 16), min: n(x.min, 1440), kcal: n(x.kcal, 2e4), t: n(x.t, 1e14) })),
  };
  const lb = n(d.weight, 800);
  if (lb) o.weight = lb;
  return o;
}
/** Texto del archivo -> { main, days } ya revisado. Lanza un error si no es un respaldo de esta app. */
export function parseBackup(text) {
  const b = JSON.parse(text);
  if (b?.app !== "gym-nam-web" || !Array.isArray(b.days)) throw new Error("bad backup");
  return { main: cleanMain(b.main), days: b.days.map(cleanDay).filter(Boolean) };
}
