// ==============================================================================
// GUÍA EN LENGUAJE SENCILLO
// Todas las cuentas de la app, sin nada de pantalla. Son las MISMAS fórmulas que
// la app de Android (Profile.kt, Units.kt, QuickAdd.kt, TodayViewModel.kt).
//
//  1) W (kg) = lb / 2.2046          H (cm) = in x 2.54
//  2) BMR = calorías que gasta el cuerpo en reposo total
//       Mifflin-St Jeor:  10*W + 6.25*H - 5*A + s   (A = edad; s = +5 hombre, -161 mujer)
//       Katch-McArdle:    370 + 21.6*LBM            (LBM = W x (1 - % de grasa))
//  3) TDEE (gasto del día) = BMR x factor de actividad
//  4) Ajuste = lb por semana x 3,500 / 7
//  5) Mínimo seguro: 1,500 kcal (hombre) o 1,200 (mujer); al bajar, nunca menos que el BMR
//  6) Proteína = g/lb x lb; grasa = mayor entre 25% de kcal / 9 y 0.3 g/lb;
//     carbohidratos = lo que sobra / 4 (mínimo 50 g)
// Todo se GUARDA en lb, pulgadas y fl oz. El sistema métrico solo cambia lo que se ve.
// ==============================================================================
export const LB_PER_KG = 2.20462, CM_PER_IN = 2.54, ML_PER_FLOZ = 29.5735;
export const FACTORS = { SEDENTARY: 1.2, LIGHT: 1.375, MODERATE: 1.55, ACTIVE: 1.725, VERY_ACTIVE: 1.9 };

// Ejercicio: MET = cuántas veces más energía gasta que estar sentado.
export const ACTIVITIES = [
  ["walk", "🚶", 3.5], ["run", "🏃", 9.8], ["bike", "🚴", 7.5], ["weights", "🏋️", 5], ["hiit", "🔥", 8],
  ["swim", "🏊", 8], ["sports", "⚽", 7], ["yoga", "🧘", 2.5], ["other", "💪", 5],
];
/** kcal = MET x kg x horas. Ejemplo: correr 30 min con 180 lb = 9.8 x 81.65 x 0.5 = 400. */
export const burnEstimate = (met, minutes, lb) => Math.round(met * (lb / 2.2046) * (minutes / 60));

export function calcGoal(p) {
  const kg = p.weightLb / 2.2046, cm = p.heightIn * CM_PER_IN;
  const katch = p.formula === "KATCH" && p.bodyFat != null;
  const lean = p.bodyFat != null ? kg * (1 - p.bodyFat / 100) : null;
  const bmr = katch ? 370 + 21.6 * lean : 10 * kg + 6.25 * cm - 5 * p.age + (p.sex === "MALE" ? 5 : -161);
  const tdee = bmr * FACTORS[p.activity];
  const adj = (p.goal === "LOSE" ? -1 : p.goal === "GAIN" ? 1 : 0) * p.rate * 3500 / 7;
  const floor = Math.max(p.sex === "MALE" ? 1500 : 1200, p.goal === "LOSE" ? bmr : 0);
  const kcal = Math.round(Math.max(tdee + adj, floor) / 10) * 10;
  const prot = Math.round(p.proteinPerLb * p.weightLb);
  const fat = Math.round(Math.max(kcal * 0.25 / 9, 0.3 * p.weightLb));
  const carbs = Math.max(50, Math.round((kcal - prot * 4 - fat * 9) / 4));
  return { kg, cm, lean, katch, bmr: Math.round(bmr), tdee: Math.round(tdee), adj: Math.round(adj),
    floor: Math.round(floor), clamped: tdee + adj < floor, targets: { kcal, p: prot, c: carbs, f: fat } };
}

// ---------- Fechas: "día" = días desde el 1 de enero de 1970, igual que en Android ----------
export const dayOf = (d = new Date()) => Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5;
export const dateOf = (day) => { const u = new Date(day * 864e5); return new Date(u.getUTCFullYear(), u.getUTCMonth(), u.getUTCDate()); };

// ---------- Números ----------
/** 2.0 -> "2"; 2.25 -> "2.3" */
export const fmt = (n) => String(Math.round(n * 10) / 10);
/** Lee lo que escribiste; acepta coma o punto decimal. null = no es un número válido. */
export function num(s) {
  const t = String(s ?? "").trim().replace(",", ".");
  return /^\d+(\.\d*)?$|^\.\d+$/.test(t) ? Number(t) : null;
}

// ---------- Unidades ----------
export const weightVal = (lb, metric) => Math.round((metric ? lb / LB_PER_KG : lb) * 10) / 10;
export const lbFrom = (v, metric) => metric ? v * LB_PER_KG : v;
export const weightText = (lb, metric) => `${fmt(weightVal(lb, metric))} ${metric ? "kg" : "lb"}`;
export function waterText(oz, metric) {
  if (!metric) return `${Math.round(oz)} fl oz`;
  const ml = Math.round(oz * ML_PER_FLOZ / 10) * 10;
  return ml < 1000 ? `${ml} ml` : `${Math.round(ml / 50) * 50 / 1000} L`;
}
export const waterPresets = (metric) => metric ? [250, 330, 500, 750, 1000].map((x) => x / ML_PER_FLOZ) : [8, 12, 16, 20, 32];

// ---------- Resúmenes del día ----------
export function totals(doc) {
  const t = { kcal: 0, p: 0, c: 0, f: 0 };
  for (const e of Object.values(doc?.food ?? {})) { t.kcal += e.kcal; t.p += e.p; t.c += e.c; t.f += e.f; }
  return t;
}
const sum = (o, pick = (x) => x) => Object.values(o ?? {}).reduce((a, x) => a + pick(x), 0);
export const waterOf = (doc) => sum(doc?.water, (w) => w.oz);
export const burnedOf = (doc) => sum(doc?.ex, (x) => x.kcal);

/** La meta de un día: hoy = la actual; un día pasado = la que tenías entonces. */
export function goalFor(day, today, targets, history) {
  if (day >= today) return targets;
  const keys = Object.keys(history ?? {}).map(Number).sort((a, b) => a - b);
  const k = keys.filter((x) => x <= day).pop() ?? keys[0];
  return k == null ? targets : history[k];
}

/** Racha = días seguidos con comida registrada, hasta hoy (o hasta ayer si hoy aún no registras). */
export function streak(days, today) {
  const s = new Set(days);
  let d = s.has(today) ? today : today - 1, n = 0;
  while (s.has(d)) { n++; d--; }
  return n;
}

/** Tendencia = promedio de los pesajes de los 7 días que terminan en `day`. null = no hay pesajes. */
export function trend(weights, day) {
  const w = weights.filter((x) => x.day > day - 7 && x.day <= day);
  return w.length ? w.reduce((a, x) => a + x.lb, 0) / w.length : null;
}
