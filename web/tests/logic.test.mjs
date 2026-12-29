// Pruebas de las cuentas y del respaldo. Se corren con:  node --test web/tests/*.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import * as C from "../js/calc.js";
import { parseFoods, search } from "../js/foods.js";
import { parseBackup, cleanDay } from "../js/backup.js";
import { merge, DEL } from "../js/store.js";

const web = new URL("../", import.meta.url), read = (p) => readFileSync(new URL(p, web), "utf8");
const rows = parseFoods(read("data/foods.csv"));
const man = { sex: "MALE", age: 30, heightIn: 69, weightLb: 180, bodyFat: null, activity: "MODERATE", goal: "LOSE", rate: 1, formula: "MIFFLIN", proteinPerLb: 0.8 };

test("meta: mismo ejemplo que la app de Android", () => {
  const r = C.calcGoal(man);
  assert.deepEqual([r.bmr, r.tdee, r.targets], [1767, 2739, { kcal: 2240, p: 144, c: 277, f: 62 }]);
});
test("meta: respeta el mínimo seguro", () => {
  const r = C.calcGoal({ ...man, sex: "FEMALE", weightLb: 110, heightIn: 60, activity: "SEDENTARY", rate: 2 });
  assert.ok(r.clamped && r.targets.kcal >= 1200);
});
test("Katch-McArdle usa masa magra", () => assert.equal(C.calcGoal({ ...man, bodyFat: 20, formula: "KATCH" }).bmr, 1781));
test("unidades y números", () => {
  assert.equal(C.weightText(180, true), "81.6 kg"); assert.equal(C.waterText(64, true), "1.9 L"); assert.equal(C.waterText(64, false), "64 fl oz");
  assert.equal(C.num("80,5"), 80.5); assert.equal(C.num("-3"), null); assert.equal(C.num("abc"), null); assert.equal(C.num(""), null);
  assert.equal(C.burnEstimate(9.8, 30, 180), 400);
});
test("fechas: 5 nov 2026 = 20762, igual que Android", () => { assert.equal(C.dayOf(new Date(2026, 10, 5, 23, 59)), 20762); assert.equal(C.dateOf(20762).getDate(), 5); });
test("racha y meta de días pasados", () => {
  assert.equal(C.streak([1, 2, 3, 5], 5), 1); assert.equal(C.streak([3, 4], 5), 2); assert.equal(C.streak([], 5), 0);
  assert.equal(C.goalFor(12, 20, "hoy", { 10: "a", 15: "b" }), "a"); assert.equal(C.goalFor(20, 20, "hoy", { 10: "a" }), "hoy");
});
test("lista de alimentos: copia al día y buscador bilingüe", () => {
  assert.equal(read("data/foods.csv"), readFileSync(new URL("../app/src/main/assets/foods.csv", web), "utf8"));
  assert.equal(rows.length, 1038);
  assert.match(search(rows, "platano", true)[0].name, /^Plátano/);
  assert.ok(search(rows, "tortillas de maiz", true).length > 0); assert.ok(search(rows, "egg", true).length > 0);
});
test("mezcla y borrado", () => assert.deepEqual(merge({ food: { a: { k: 1 }, b: { k: 2 } } }, { food: { a: DEL, c: { k: 3 } } }), { food: { b: { k: 2 }, c: { k: 3 } } }));
test("respaldo: rechaza archivos ajenos y limpia datos raros", () => {
  assert.throws(() => parseBackup("{}")); assert.throws(() => parseBackup("hola"));
  assert.equal(cleanDay({ day: "x" }), null);
  const d = cleanDay({ day: 5, food: { a: { name: "x", kcal: "NaN", meal: "HACK" }, "../b": { name: "y" } }, extra: 1 });
  assert.deepEqual(Object.keys(d), ["day", "food", "water", "ex"]); assert.deepEqual([d.food.a.kcal, d.food.a.meal, Object.keys(d.food).length], [0, "SNACK", 1]);
});
test("todos los textos están en los dos idiomas y ninguno falta", () => {
  const src = read("js/i18n.js"), app = read("js/app.js"), keys = new Set([...src.matchAll(/([A-Za-z_0-9]+): \["(?:[^"\\]|\\.)+", "(?:[^"\\]|\\.)+"\]/g)].map((m) => m[1]));
  for (const m of app.matchAll(/\bt\("([A-Za-z_0-9]+)"/g)) assert.ok(keys.has(m[1]), m[1]);
});
test("el modo sin internet incluye todos los archivos", () => {
  const sw = read("sw.js"); for (const f of ["app", "backup", "calc", "cloud", "config", "foods", "i18n", "store"]) assert.ok(sw.includes(`js/${f}.js`), f);
});
