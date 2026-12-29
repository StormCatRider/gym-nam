// ==============================================================================
// GUÍA EN LENGUAJE SENCILLO
// Este archivo dibuja las pantallas y responde a tus toques.
//
// CÓMO FUNCIONA
//  1. render() arma el texto HTML de la pantalla actual y lo pone en <main>.
//  2. Cada botón lleva data-do="acción". Al tocarlo se ejecuta ACTIONS[acción].
//  3. La acción guarda algo en `store`; el almacén avisa que cambió y se vuelve a
//     dibujar. Las pantallas nunca cambian los números directamente.
//  4. Las ventanas que suben desde abajo ("hojas") se abren con sheet().
//
// SEGURIDAD: todo texto escrito por una persona pasa por esc() antes de mostrarse,
// para que nunca pueda ejecutarse como código.
// ==============================================================================
import { firebaseConfig } from "./config.js";
import * as C from "./calc.js";
import { parseFoods, search, normalize } from "./foods.js";
import { t, setLang, isEs, locale } from "./i18n.js";
import { localStore, DEL } from "./store.js";
import { parseBackup, cleanMain, cleanDay, MEALS } from "./backup.js";

const $ = (s, el = document) => el.querySelector(s);
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7); // clave única de cada registro
const int = (n) => Math.round(n).toLocaleString(locale());
const EMOJI = { BREAKFAST: "🍳", LUNCH: "🥗", DINNER: "🍲", SNACK: "🍿" };
const DEFAULTS = { palette: "mint", theme: "system", lang: "auto", metric: false, waterGoal: 64 };

// ---------- Estado: lo que la pantalla necesita recordar ----------
let store = null, cloud = null, user = null;
let mode = "loading";          // loading | login | waiting | ready
let tab = "today", signup = false, day = C.dayOf(), lastToday = day;
let foods = null;              // lista integrada (null = aún no carga)
let setup = null;              // respuestas del cuestionario mientras está abierto
let busy = false;              // true mientras se restaura o se borra la cuenta
let leaving = false;           // true mientras se cierra la sesión

const main = () => store?.main ?? null;
const cfg = () => ({ ...DEFAULTS, ...(main()?.settings ?? {}) });
const doc = (d) => store.days.get(d);
const targetsFor = (d) => C.goalFor(d, C.dayOf(), main().targets, main().goals);
const weightsList = () => [...store.days.values()].filter((d) => d.weight).map((d) => ({ day: d.day, lb: d.weight })).sort((a, b) => a.day - b.day);
const latestLb = () => weightsList().pop()?.lb ?? main()?.profile?.weightLb ?? 170;

// ---------- Aviso corto abajo, con botón opcional ("Deshacer") ----------
let toastTimer;
function toast(msg, label, fn, keep) {
  const el = $("#toast");
  el.innerHTML = `<span>${esc(msg)}</span>${label ? `<button>${esc(label)}</button>` : ""}`;
  if (label) $("button", el).onclick = () => { el.innerHTML = ""; fn(); };
  // Una hoja abierta tapa todo lo demás, así que el aviso se muestra dentro de ella.
  ($("#sheet").open ? $("#sheet") : document.body).append(el);
  clearTimeout(toastTimer);
  if (!keep) toastTimer = setTimeout(() => { el.innerHTML = ""; }, 5000);
}

// ---------- Hojas ----------
function sheet(html, onOpen) {
  const d = $("#sheet");
  if (d.contains($("#toast"))) document.body.append($("#toast"));
  d.innerHTML = html;
  if (!d.open) d.showModal();
  d.scrollTop = 0;
  onOpen?.(d);
}
const closeSheet = () => $("#sheet").close();
$("#sheet").addEventListener("close", () => document.body.append($("#toast")));
$("#sheet").addEventListener("click", (e) => { if (e.target.id === "sheet" && !busy) closeSheet(); }); // toque fuera = cerrar
$("#sheet").addEventListener("cancel", (e) => { if (busy) e.preventDefault(); });
const head = (title) => `<div class="row"><h1 class="grow">${esc(title)}</h1><button class="ico" data-do="close" aria-label="${t("close")}">✕</button></div>`;
const chips = (group, list, value, cls = "") => `<div class="chips ${cls}" data-group="${group}">${list.map(([v, label]) =>
  `<button type="button" class="chip" data-chip="${esc(v)}" aria-pressed="${String(v) === String(value)}">${label}</button>`).join("")}</div>`;
/** Conecta los botones de elegir uno. Llama a fn(valor) al cambiar. */
function wireChips(el, group, fn) {
  $(`[data-group=${group}]`, el).addEventListener("click", (e) => {
    const b = e.target.closest("[data-chip]"); if (!b) return;
    b.parentElement.querySelectorAll("[data-chip]").forEach((x) => x.setAttribute("aria-pressed", x === b));
    fn(b.dataset.chip);
  });
}
const field = (id, label, value = "", attrs = 'inputmode="decimal"') => `<label>${label}<input id="${id}" value="${esc(value)}" autocomplete="off" ${attrs}></label>`;

// ==============================================================================
// PANTALLAS
// ==============================================================================
const LEAF = `<svg viewBox="28 28 52 52" aria-hidden="true"><path d="M54,32 A22,22 0 1,1 32.1,52" fill="none" stroke="#2F5D50" stroke-width="6" stroke-linecap="round"/><path fill="#2F5D50" d="M54,44 C64,44 66,54 62,62 C54,62 46,58 46,50 C46,47 49,44 54,44 Z"/></svg>`;

function applyLook() {
  const s = cfg(), root = document.documentElement;
  setLang(s.lang);
  root.dataset.palette = s.palette;
  const dark = s.theme === "dark" || (s.theme === "system" && matchMedia("(prefers-color-scheme: dark)").matches);
  root.toggleAttribute("data-dark", dark);
  $('meta[name="theme-color"]').content = getComputedStyle(root).getPropertyValue(dark ? "--ad" : "--a").trim();
}

function render() {
  if (busy) return;
  applyLook();
  const ready = mode === "ready" && main()?.targets && !setup;
  $("#tabs").hidden = !ready;
  const n = ready ? C.streak([...store.days.values()].filter((d) => Object.keys(d.food ?? {}).length).map((d) => d.day), C.dayOf()) : 0;
  $("#top").innerHTML = `${LEAF}<span>Gym &amp; Ñam</span><span>${n ? `🔥 ${n}` : ""}</span>`;
  const v = $("#view");
  if (mode === "loading") v.innerHTML = "";
  else if (mode === "login") { if (!$("#login")) viewLogin(); } // no borrar lo que se está escribiendo
  else if (mode === "waiting") v.innerHTML = `<div class="card">${t("connecting")}</div>`;
  else if (!main()?.targets || setup) { if (!$("#setup")) viewSetup(); }
  else {
    $("#tabs").innerHTML = [["today", "🍽️"], ["plus"], ["progress", "📈"], ["settings", "⚙️"]].map(([id, ic]) => id === "plus"
      ? `<button class="plus" data-do="plus" aria-label="${t("add")}">+</button>`
      : `<button data-do="tab" data-v="${id}" ${tab === id ? 'aria-current="page"' : ""}><span>${ic}</span>${t(id)}</button>`).join("");
    const banner = (!store.cloud ? `<div class="banner">🧪 ${t("demo")}</div>` : "") + (store.cloud && !navigator.onLine ? `<div class="banner">📴 ${t("offline")}</div>` : "");
    v.innerHTML = banner + { today: viewToday, progress: viewProgress, settings: viewSettings }[tab]();
  }
}

function dayLabel(d) {
  const n = C.dayOf();
  return d === n ? t("today") : d === n - 1 ? t("yesterday") : C.dateOf(d).toLocaleDateString(locale(), { day: "numeric", month: "short", year: "numeric" });
}

// ---------- Hoy ----------
function ring(eaten, goal) {
  const R = 104, L = 2 * Math.PI * R, f = eaten / Math.max(goal, 1), left = goal - eaten;
  // stroke-dasharray = cuánto del círculo se pinta. Pasado el 100 % se dibuja otro arco encima.
  const arc = (color, k) => k > 0 ? `<circle cx="115" cy="115" r="${R}" stroke="${color}" stroke-dasharray="${Math.min(k, 1) * L} ${L}"/>` : "";
  return `<div class="ring"><svg viewBox="0 0 230 230" aria-hidden="true"><circle cx="115" cy="115" r="${R}" style="stroke:color-mix(in srgb,var(--acc) 22%,transparent)"/>${arc("var(--acc)", f)}${arc("var(--over)", f - 1)}</svg>
    <div class="mid"><b ${left < 0 ? 'style="color:var(--overt)"' : ""}>${int(Math.abs(left))}</b><span class="soft">${t(left < 0 ? "kcal_over" : "kcal_left")}</span></div></div>`;
}
const macroBar = (label, val, goal, c) => `<div style="--c:var(${c})">${label}<div class="bar"><i style="width:${Math.min(100, val / Math.max(goal, 1) * 100)}%"></i></div><span class="soft">${Math.round(val)} / ${goal} g</span></div>`;
const amountText = (e) => e.unit === "GRAM" ? `${C.fmt(e.amount)} g` : `${C.fmt(e.amount)} ${e.amount === 1 ? t("serving") : t("servings").toLowerCase()}`;

function suggestion() {
  const p = main().profile, tr = C.trend(weightsList(), C.dayOf()), no = main().dismissedLb;
  if (!p || tr == null || Math.abs(tr - p.weightLb) < 5 || (no != null && Math.abs(tr - no) < 5)) return null;
  const np = { ...p, weightLb: Math.round(tr * 10) / 10 };
  return { np, g: C.calcGoal(np).targets };
}

function viewToday() {
  const d = doc(day), g = targetsFor(day), tot = C.totals(d), burned = C.burnedOf(d), oz = C.waterOf(d), s = cfg(), sg = day === C.dayOf() && suggestion();
  const entries = Object.entries(d?.food ?? {}).sort((a, b) => a[1].t - b[1].t);
  const glass = s.metric ? 250 / C.ML_PER_FLOZ : 8;
  return `
  <div class="row"><h1 class="grow">${dayLabel(day)}</h1>
    <button class="ico" data-do="day" data-v="-1" aria-label="${t("prev_day")}">‹</button><button class="ico" data-do="day" data-v="1" aria-label="${t("next_day")}" ${day >= C.dayOf() ? "disabled" : ""}>›</button></div>
  ${sg ? `<div class="banner"><b>⚖️ ${t("suggest_t")}</b><p>${t("suggest_b", { a: C.weightText(sg.np.weightLb, s.metric), b: C.weightText(main().profile.weightLb, s.metric), x: int(main().targets.kcal), y: int(sg.g.kcal) })}</p>
    <button class="link" data-do="sugNo">${t("not_now")}</button> <button class="link" data-do="sugYes">${t("update")}</button></div>` : ""}
  <section class="card">${ring(tot.kcal, g.kcal + burned)}
    <p class="soft" style="text-align:center">${burned ? t("eaten_burned", { a: int(tot.kcal), b: int(g.kcal), x: int(burned) }) : t("eaten_of", { a: int(tot.kcal), b: int(g.kcal) })}</p>
    <div class="macros">${macroBar(t("protein"), tot.p, g.p, "--prot")}${macroBar(t("carbs"), tot.c, g.c, "--carb")}${macroBar(t("fat"), tot.f, g.f, "--fatc")}</div></section>
  <section class="card" style="--c:var(--prot)"><div class="row"><h2 class="grow">💧 ${t("water")}</h2>${oz ? `<button class="link" data-do="waterUndo">${t("undo")}</button>` : ""}<button class="ico plain" data-do="water" data-v="${glass}" aria-label="${t("water")} +">+</button></div>
    <div class="bar"><i style="width:${Math.min(100, oz / s.waterGoal * 100)}%"></i></div><span class="soft">${C.waterText(oz, s.metric)} / ${C.waterText(s.waterGoal, s.metric)}</span></section>
  ${MEALS.map((m) => { const l = entries.filter(([, e]) => e.meal === m); return `<section class="card"><div class="row"><h2 class="grow">${EMOJI[m]} ${t(m)}</h2>${l.length ? `<span class="soft">${int(l.reduce((a, [, e]) => a + e.kcal, 0))} kcal</span>` : ""}
    <button class="ico plain" data-do="search" data-v="${m}" aria-label="${t("add")}: ${t(m)}">+</button></div>
    ${l.length ? l.map(([id, e]) => `<button class="item" data-do="editFood" data-v="${esc(id)}"><span class="ico">${esc(e.emoji)}</span><span class="grow"><div>${esc(e.name)}</div><span class="soft">${amountText(e)}</span></span><b>${int(e.kcal)} kcal</b></button>`).join("") : `<p class="soft">${t("meal_empty")}</p>`}</section>`; }).join("")}
  <section class="card"><div class="row"><h2 class="grow">🏃 ${t("exercise")}</h2><button class="ico plain" data-do="exercise" aria-label="${t("add")}: ${t("exercise")}">+</button></div>
    ${Object.entries(d?.ex ?? {}).map(([id, x]) => `<div class="item"><span class="ico">${esc(x.emoji)}</span><span class="grow"><div>${esc(x.name)}</div><span class="soft">${x.min} min</span></span><b>${int(x.kcal)} kcal</b><button class="ico plain" style="font-size:16px" data-do="delEx" data-v="${esc(id)}" aria-label="${t("delete")}">🗑️</button></div>`).join("") || `<p class="soft">${t("exercise_empty")}</p>`}</section>`;
}

// ---------- Progreso ----------
function weightChart(w, metric) {
  const now = C.dayOf(), from = now - 29, pts = w.filter((x) => x.day >= from);
  if (!pts.length) return "";
  const val = (lb) => metric ? lb / C.LB_PER_KG : lb;
  const line = []; for (let d = pts[0].day; d <= pts.at(-1).day; d++) { const v = C.trend(w, d); if (v != null) line.push([d, val(v)]); }
  const all = [...pts.map((p) => val(p.lb)), ...line.map((l) => l[1])], lo = Math.floor(Math.min(...all) - 1), hi = Math.ceil(Math.max(...all) + 1);
  const X = (d) => 34 + (d - from) / 29 * 276, Y = (v) => 10 + (hi - v) / (hi - lo) * 110;
  return `<svg class="chart" viewBox="0 0 320 142" role="img" aria-label="${t("weight")}">${[lo, (lo + hi) / 2, hi].map((v) => `<line x1="34" x2="310" y1="${Y(v)}" y2="${Y(v)}" stroke="var(--line)"/><text x="28" y="${Y(v) + 4}" text-anchor="end">${C.fmt(v)}</text>`).join("")}
    <polyline points="${line.map(([d, v]) => `${X(d)},${Y(v)}`).join(" ")}" fill="none" stroke="var(--atx)" stroke-width="2.5" stroke-linejoin="round"/>
    ${pts.map((p) => `<circle cx="${X(p.day)}" cy="${Y(val(p.lb))}" r="4" fill="var(--acc)"/>`).join("")}
    ${[from, now].map((d, i) => `<text x="${i ? 310 : 34}" y="138" text-anchor="${i ? "end" : "start"}">${C.dateOf(d).toLocaleDateString(locale(), { day: "numeric", month: "short" })}</text>`).join("")}</svg>`;
}
function kcalChart() {
  const now = C.dayOf(), ds = [...Array(7)].map((_, i) => now - 6 + i).map((d) => ({ d, k: C.totals(doc(d)).kcal, g: targetsFor(d).kcal }));
  const hi = Math.max(...ds.map((x) => Math.max(x.k, x.g))) * 1.15, Y = (v) => 22 + (1 - v / hi) * 98;
  return `<svg class="chart" viewBox="0 0 320 142" role="img" aria-label="${t("calories_t")}">${ds.map((x, i) => { const cx = 28 + i * 44; return `
    ${x.k ? `<rect x="${cx - 13}" width="26" y="${Y(x.k)}" height="${120 - Y(x.k)}" rx="5" fill="var(${x.k > x.g ? "--over" : "--acc"})"/><text x="${cx}" y="${Math.min(Y(x.k), Y(x.g)) - 5}" text-anchor="middle">${int(x.k)}</text>` : ""}
    <line x1="${cx - 18}" x2="${cx + 18}" y1="${Y(x.g)}" y2="${Y(x.g)}" stroke="var(--ink)" stroke-width="1.5"/>
    <text x="${cx}" y="137" text-anchor="middle">${C.dateOf(x.d).toLocaleDateString(locale(), { weekday: "short" })}</text>`; }).join("")}</svg>`;
}
function viewProgress() {
  const s = cfg(), w = weightsList(), now = C.dayOf(), tr = C.trend(w, now), m30 = w.filter((x) => x.day >= now - 29);
  const logged = [...Array(7)].map((_, i) => C.totals(doc(now - i))).filter((x) => x.kcal), avg = (k) => logged.length ? int(logged.reduce((a, x) => a + x[k], 0) / logged.length) : "–";
  const n = C.streak([...store.days.values()].filter((d) => Object.keys(d.food ?? {}).length).map((d) => d.day), now);
  const ch = m30.length > 1 ? C.weightVal(m30.at(-1).lb - m30[0].lb, s.metric) : null;
  return `<h1>${t("progress")}</h1>
  <section class="card"><h2>⚖️ ${t("weight")}</h2>${w.length ? `${weightChart(w, s.metric)}<p class="soft">${t("trend_note")}</p><div class="stats" style="margin:12px 0"><div><b>${C.weightText(w.at(-1).lb, s.metric)}</b><span class="soft">${t("latest")}</span></div><div><b>${tr == null ? "–" : C.weightText(tr, s.metric)}</b><span class="soft">${t("trend7")}</span></div><div><b>${ch == null ? "–" : `${ch > 0 ? "+" : ch < 0 ? "−" : ""}${C.fmt(Math.abs(ch))} ${s.metric ? "kg" : "lb"}`}</b><span class="soft">${t("change30")}</span></div></div>` : `<p class="soft" style="margin:8px 0 14px">${t("weight_empty")}</p>`}
    <button class="btn alt full" data-do="weight">${t("log_weight")}</button></section>
  <section class="card"><h2>🔥 ${t("calories_t")} · ${t("last7")}</h2>${kcalChart()}<div class="stats" style="margin-top:12px"><div><b>${avg("kcal")}</b><span class="soft">${t("avg_day")} kcal</span></div><div><b>${avg("p")} g</b><span class="soft">${t("avg_protein")}</span></div><div><b>${n === 1 ? t("day1") : t("days", { n })}</b><span class="soft">${t("streak")}</span></div></div><p class="soft" style="margin-top:10px">${t("bars_note")}</p></section>`;
}

// ---------- Ajustes ----------
function viewSettings() {
  const s = cfg(), g = main().targets;
  const set = (key, list) => `<div class="chips">${list.map(([v, l]) => `<button class="chip" data-do="set" data-k="${key}" data-v="${v}" aria-pressed="${String(s[key]) === String(v)}">${l}</button>`).join("")}</div>`;
  const sw = { mint: "#7CC6AE", peach: "#F2A983", lavender: "#A99BE0", sky: "#86B9E6", rose: "#E8A0B4" };
  return `<h1>${t("settings")}</h1>
  <section class="card grid"><h2>🎯 ${t("goals")}</h2><p><span class="big">${int(g.kcal)}</span> kcal</p><p class="soft">${t("protein")} ${g.p} g · ${t("carbs")} ${g.c} g · ${t("fat")} ${g.f} g</p>
    <div class="row wrap"><button class="btn alt" data-do="recalc">${t("recalc")}</button><button class="btn alt" data-do="editGoals">${t("edit_goals")}</button></div></section>
  <section class="card grid"><h2>🎨 ${t("look")}</h2>${set("palette", Object.keys(sw).map((k) => [k, `<i class="swatch" style="background:${sw[k]}"></i>${t(k)}`]))}
    <span class="soft">${t("theme")}</span>${set("theme", ["system", "light", "dark"].map((k) => [k, t(k)]))}
    <span class="soft">${t("language")}</span>${set("lang", [["auto", t("system")], ["es", "Español"], ["en", "English"]])}
    <span class="soft">${t("units")}</span>${set("metric", [["false", t("imperial")], ["true", t("metric")]])}</section>
  <section class="card grid"><h2>💾 ${t("backup")}</h2><p class="soft">${t("backup_b")}</p><div class="row wrap"><button class="btn alt" data-do="export">${t("export")}</button><button class="btn alt" data-do="restore">${t("restore")}</button></div></section>
  <section class="card grid"><h2>👤 ${t("account")}</h2>${store.cloud ? `<p style="overflow-wrap:anywhere">${esc(user.email)}</p><button class="btn alt" data-do="logout">${t("logout")}</button><button class="btn bad" data-do="delAccount">${t("del_account")}</button>`
    : `<p class="soft">${t("demo")}</p><button class="btn bad" data-do="wipeDemo">${t("wipe_demo")}</button>`}</section>
  ${store.cloud ? `<section class="card grid"><h2>🔒 ${t("privacy_t")}</h2><p class="soft">${t("privacy")}</p></section>` : ""}
  <p class="soft">📱 ${t("install")}</p>`;
}

// ---------- Entrar / crear cuenta ----------
function viewLogin(email = "") {
  $("#view").innerHTML = `<form class="card grid" id="login"><h1>${t(signup ? "signup_t" : "login_t")}</h1>
    <label>${t("email")}<input id="email" type="email" autocomplete="username" autocapitalize="none" spellcheck="false" required value="${esc(email)}"></label>
    <label>${t(signup ? "password_new" : "password")}<input id="pass" type="password" autocomplete="${signup ? "new-password" : "current-password"}" required></label>
    ${signup ? `<p class="soft">🔒 ${t("privacy")}</p><label class="check"><input type="checkbox" id="accept">${t("accept_privacy")}</label>` : ""}
    <p class="err" role="alert"></p><button class="btn full">${t(signup ? "signup_t" : "login_t")}</button>
    ${signup ? "" : `<button type="button" class="link" id="forgot">${t("forgot")}</button>`}<button type="button" class="link" id="swap">${t(signup ? "to_login" : "to_signup")}</button>
    <p class="soft">📱 ${t("install")}</p></form>`;
  const f = $("#login"), err = (m) => { $(".err", f).textContent = m; };
  $("#swap").onclick = () => { signup = !signup; viewLogin($("#email").value); };
  if (!signup) $("#forgot").onclick = async () => {
    const mail = $("#email").value.trim(); if (!mail) return err(t("reset_need"));
    try { await cloud.reset(mail); err(t("reset_sent")); } catch (e) { err(e.code === "auth/user-not-found" ? t("reset_sent") : authError(e)); }
  };
  f.onsubmit = async (e) => {
    e.preventDefault(); err("");
    const mail = $("#email").value.trim(), pass = $("#pass").value, b = $(".btn", f);
    if (signup && pass.length < 8) return err(t("e_weak"));
    if (signup && !$("#accept").checked) return err(t("need_accept"));
    b.disabled = true;
    try { await (signup ? cloud.signUp : cloud.signIn)(mail, pass); } // al lograrlo, onUser() abre la app
    catch (x) { err(authError(x)); b.disabled = false; }
  };
}
/** Convierte los códigos de error de Firebase en frases claras. */
function authError(e) {
  const k = { "auth/invalid-credential": "e_cred", "auth/wrong-password": "e_cred", "auth/user-not-found": "e_cred", "auth/email-already-in-use": "e_used", "auth/invalid-email": "e_email", "auth/missing-password": "e_cred",
    "auth/weak-password": "e_weak", "auth/password-does-not-meet-requirements": "e_weak", "auth/network-request-failed": "e_net", unavailable: "e_net", "auth/too-many-requests": "e_many", "auth/admin-restricted-operation": "e_closed", "auth/operation-not-allowed": "e_closed", "auth/configuration-not-found": "e_closed", "permission-denied": "e_perm" }[e?.code];
  return k ? t(k) : t("e_other", { x: e?.code ?? e?.message ?? e });
}

// ---------- Configuración inicial: 3 pasos ----------
function viewSetup() {
  if (!setup) {
    const p = main()?.profile;
    setup = { step: 0, metric: cfg().metric, sex: "MALE", activity: "SEDENTARY", goal: "MAINTAIN", rate: 0, formula: "MIFFLIN", proteinPerLb: 0.8, bodyFat: null, ...(p ?? {}) };
    if (p) setup.weightLb = Math.round((C.trend(weightsList(), C.dayOf()) ?? p.weightLb) * 10) / 10;
  }
  const s = setup, v = $("#view"), h = s.heightIn, kg = C.LB_PER_KG;
  const foot = `<p class="err" role="alert"></p><div class="row">${s.step || main()?.targets ? `<button type="button" class="btn alt" id="back">${t(s.step ? "back" : "cancel")}</button>` : ""}<button class="btn grow">${t(s.step === 2 ? "start" : "next")}</button></div>`;
  let body;
  if (s.step === 0) body = `<h1>${t("s_about")}</h1><p class="soft">${t("s_about_b")}</p><span class="soft">${t("units")}</span>${chips("metric", [["false", t("imperial")], ["true", t("metric")]], s.metric)}
    <span class="soft">${t("sex")}</span>${chips("sex", ["MALE", "FEMALE"].map((x) => [x, t(x)]), s.sex)}${field("age", t("age"), s.age ?? "", 'inputmode="numeric"')}
    ${s.metric ? field("cm", `${t("height")} (cm)`, h ? Math.round(h * 2.54) : "") : `<div class="two">${field("ft", `${t("height")} (ft)`, h ? Math.floor(h / 12) : "", 'inputmode="numeric"')}${field("inch", "in", h ? C.fmt(h % 12) : "")}</div>`}
    ${field("wt", `${t("weight")} (${s.metric ? "kg" : "lb"})`, s.weightLb ? C.fmt(C.weightVal(s.weightLb, s.metric)) : "")}${field("bf", t("body_fat"), s.bodyFat ?? "")}`;
  else if (s.step === 1) {
    const rates = s.goal === "MAINTAIN" ? [] : s.metric ? (s.goal === "LOSE" ? [0.25, 0.5, 0.75, 1] : [0.1, 0.25]).map((x) => [x * kg, `${x} kg`]) : (s.goal === "LOSE" ? [0.5, 1, 1.5, 2] : [0.25, 0.5]).map((x) => [x, `${x} lb`]);
    if (!rates.length) s.rate = 0; else if (!rates.some(([r]) => r === s.rate)) s.rate = rates[s.goal === "LOSE" ? 1 : 0][0];
    body = `<h2>${t("s_day")}</h2>${chips("activity", Object.keys(C.FACTORS).map((x) => [x, t(x)]), s.activity, "col")}<h2>${t("s_goal")}</h2>${chips("goal", ["LOSE", "MAINTAIN", "GAIN"].map((x) => [x, t(x)]), s.goal)}
      ${rates.length ? `<span class="soft">${t("rate")}</span>${chips("rate", rates, s.rate)}<p class="soft">${t("rate_note")}</p>` : ""}`;
  } else {
    const r = C.calcGoal(s), g = r.targets, pro = [0.6, 0.7, 0.8, 0.9, 1];
    body = `<h1>${t("s_result")}</h1><p><span class="big">${int(g.kcal)}</span> kcal</p><p>${t("protein")} ${g.p} g · ${t("carbs")} ${g.c} g · ${t("fat")} ${g.f} g</p>${r.clamped ? `<p class="soft">${t("clamped", { x: int(r.floor) })}</p>` : ""}
      ${s.bodyFat != null ? `<span class="soft">${t("formula")}</span>${chips("formula", [["MIFFLIN", "Mifflin-St Jeor"], ["KATCH", "Katch-McArdle"]], s.formula)}` : ""}
      <span class="soft">${t("protein_per", { u: s.metric ? "kg" : "lb" })}</span>${chips("proteinPerLb", pro.map((x) => [x, `${C.fmt(s.metric ? x * kg : x)} g`]), s.proteinPerLb)}
      <details><summary>${t("how")}</summary><p class="soft">${r.katch ? `370 + 21.6 × ${C.fmt(r.lean)}` : `10 × ${C.fmt(r.kg)} kg + 6.25 × ${C.fmt(r.cm)} cm − 5 × ${s.age} ${s.sex === "MALE" ? "+ 5" : "− 161"}`} = ${int(r.bmr)}</p>
        <table><tr><td>${t("bmr")}</td><td>${int(r.bmr)}</td></tr><tr><td>${t("tdee")}: × ${C.FACTORS[s.activity]}</td><td>${int(r.tdee)}</td></tr><tr><td>${t("adjust")}</td><td>${int(r.adj)}</td></tr><tr><td>${t("goal")}</td><td>${int(g.kcal)}</td></tr></table></details>
      <p class="soft">${t("disclaimer")}</p>`;
  }
  v.innerHTML = `<form class="card grid" id="setup">${body}${foot}</form>`;
  const f = $("#setup"), err = (m) => { $(".err", f).textContent = m; };
  // Lee los campos del paso 1. Devuelve un mensaje si algo no cuadra.
  const read = () => {
    if (s.step !== 0) return null;
    const n = (id) => C.num($("#" + id, f)?.value), bfText = $("#bf", f).value.trim();
    s.age = n("age"); s.bodyFat = bfText ? C.num(bfText) : null;
    const wt = n("wt"); s.weightLb = wt == null ? null : C.lbFrom(wt, $("#cm", f) != null);
    s.heightIn = $("#cm", f) ? (n("cm") ?? 0) / 2.54 : (n("ft") ?? 0) * 12 + (n("inch") ?? 0);
    if (s.bodyFat == null || s.bodyFat < 3) s.formula = "MIFFLIN";
    if (bfText && !(s.bodyFat >= 3 && s.bodyFat <= 60)) return t("bf_bad");
    return Number.isInteger(s.age) && s.age >= 16 && s.age <= 100 && s.weightLb >= 70 && s.weightLb <= 700 && s.heightIn >= 48 && s.heightIn <= 96 ? null : t("s_bad");
  };
  f.querySelectorAll("[data-group]").forEach((el) => wireChips(f, el.dataset.group, (val) => {
    read();
    const k = el.dataset.group;
    s[k] = k === "metric" ? val === "true" : k === "rate" || k === "proteinPerLb" ? +val : val;
    if (["metric", "goal", "formula", "proteinPerLb"].includes(k)) viewSetup();
  }));
  $("#back", f)?.addEventListener("click", () => { if (s.step) { s.step--; viewSetup(); } else { setup = null; $("#view").innerHTML = ""; render(); } });
  f.onsubmit = (e) => {
    e.preventDefault();
    const bad = read(); if (bad) return err(bad);
    if (s.step < 2) { s.step++; viewSetup(); return scrollTo(0, 0); }
    const { step, metric, ...profile } = s, first = !main()?.targets, targets = C.calcGoal(profile).targets, now = C.dayOf();
    setup = null; $("#view").innerHTML = "";
    store.setMain({ v: 1, settings: { ...cfg(), metric }, profile, targets, goals: { [now]: targets }, dismissedLb: null });
    if (first) store.setDay(now, { weight: profile.weightLb });
    tab = "today"; render(); scrollTo(0, 0);
  };
}

// ==============================================================================
// HOJAS PARA AGREGAR Y EDITAR
// ==============================================================================
/** Guarda una comida en el día que se está viendo. */
function logFood(e) {
  const id = uid(), d = day;
  store.setDay(d, { food: { [id]: { ...e, t: Date.now() } } });
  toast(t("added"), t("undo"), () => store.setDay(d, { food: { [id]: DEL } }));
}
/** Alimentos distintos que registraste hace poco, el más nuevo primero. */
function recents() {
  const seen = new Map();
  [...store.days.values()].sort((a, b) => b.day - a.day).slice(0, 21).flatMap((d) => Object.values(d.food ?? {}).sort((a, b) => b.t - a.t))
    .forEach((e) => { const k = e.name + e.unit; if (!seen.has(k) && seen.size < 20) seen.set(k, e); });
  // Se regresa a "una porción" (o 1 gramo) para poder cambiar la cantidad.
  return [...seen.values()].map((e) => { const g = e.unit === "GRAM", k = (g ? 100 : 1) / e.amount;
    return { name: e.name, emoji: e.emoji, serving: g ? "100 g" : `1 ${t("serving")}`, g: g ? 100 : 0, kcal: e.kcal * k, p: e.p * k, c: e.c * k, f: e.f * k }; });
}
const mealByHour = () => { const h = new Date().getHours(); return h < 11 ? "BREAKFAST" : h < 17 ? "LUNCH" : h < 22 ? "DINNER" : "SNACK"; };

function sheetSearch(meal = mealByHour()) {
  sheet(`<div class="grid">${head(t("search"))}<input id="q" type="search" placeholder="${t("search")}" aria-label="${t("search")}" autocomplete="off" enterkeyhint="search"><button class="btn alt" id="hand">✏️ ${t("by_hand")}</button><div id="res"></div></div>`, (d) => {
    let list = [];
    const mine = Object.entries(main().foods ?? {}).map(([id, f]) => ({ ...f, mineId: id })).sort((a, b) => a.name.localeCompare(b.name));
    const show = () => {
      const q = $("#q", d).value, words = normalize(q); list = [];
      const block = (title, items) => items.length ? `<h2 style="margin:10px 0 2px">${title}</h2>` + items.map((it) => { list.push(it); return `<button class="item" data-i="${list.length - 1}"><span class="ico">${esc(it.emoji)}</span><span class="grow"><div>${esc(it.name)}</div><span class="soft">${esc(servingText(it))}</span></span><b>${int(it.kcal)} kcal</b></button>`; }).join("") : "";
      const m = words ? mine.filter((f) => normalize(f.name).includes(words)) : mine;
      const all = words && foods ? search(foods, q, isEs()) : [];
      $("#res", d).innerHTML = block(t("mine"), m) + (words ? block(t("food"), all) : block(t("recent"), recents()))
        + (words && !foods ? `<p class="soft">${t("foods_failed")}</p>` : words && !m.length && !all.length ? `<p class="soft">${t("no_results")}</p>` : `<p class="soft" style="margin-top:12px">${t(words ? "values_note" : "search_hint")}</p>`);
    };
    show();
    $("#q", d).oninput = show; $("#q", d).focus();
    $("#hand", d).onclick = () => sheetManual(meal, $("#q", d).value);
    $("#res", d).onclick = (e) => { const b = e.target.closest("[data-i]"); if (b) sheetPortion(list[+b.dataset.i], meal); };
  });
}
const servingText = (it) => it.g > 0 && !/ g$/.test(it.serving) ? `${it.serving} (${C.fmt(it.g)} g)` : it.serving;

function sheetPortion(it, meal) {
  let grams = false;
  sheet(`<div class="grid">${head(`${it.emoji} ${it.name}`)}<p class="soft">${esc(servingText(it))}</p><p><span class="big" id="k"></span> kcal</p><p class="soft" id="m"></p>
    ${it.g > 0 ? chips("u", [["s", t("servings")], ["g", t("grams")]], "s") : ""}<div class="row"><button class="ico" id="dn" aria-label="${t("less")}">−</button><div class="grow">${field("amt", t("amount"), 1)}</div><button class="ico" id="up" aria-label="${t("more")}">+</button></div>
    <span class="soft">${t("meal")}</span>${chips("meal", MEALS.map((x) => [x, `${EMOJI[x]} ${t(x)}`]), meal)}<p class="err" role="alert"></p><button class="btn full" id="ok">${t("add")}</button>${it.mineId ? `<button class="btn bad" id="rm">${t("delete")}: ${t("mine")}</button>` : ""}</div>`, (d) => {
    const amt = $("#amt", d), val = () => C.num(amt.value) ?? 0, k = () => grams ? val() / it.g : val();
    const show = () => { $("#k", d).textContent = int(it.kcal * k()); $("#m", d).textContent = `${t("protein")} ${C.fmt(it.p * k())} g · ${t("carbs")} ${C.fmt(it.c * k())} g · ${t("fat")} ${C.fmt(it.f * k())} g`; };
    const step = (s) => { const x = grams ? 10 : 0.5; amt.value = C.fmt(Math.max(x, val() + s * x)); show(); };
    show(); amt.oninput = show; $("#dn", d).onclick = () => step(-1); $("#up", d).onclick = () => step(1);
    // Al cambiar de unidad se conserva la misma cantidad: 1 porción de 158 g <-> 158 g.
    if (it.g > 0) wireChips(d, "u", (v) => { const g = v === "g"; if (g !== grams) { amt.value = C.fmt(g ? val() * it.g : val() / it.g); grams = g; show(); } });
    wireChips(d, "meal", (v) => { meal = v; });
    $("#ok", d).onclick = () => {
      if (!(val() > 0 && val() <= 10000)) return void ($(".err", d).textContent = t("bad_number"));
      const x = k(); closeSheet();
      logFood({ meal, name: it.name, emoji: it.emoji, amount: val(), unit: grams ? "GRAM" : "SERVING", kcal: Math.round(it.kcal * x), p: it.p * x, c: it.c * x, f: it.f * x });
    };
    if (it.mineId) $("#rm", d).onclick = () => { const { mineId, ...copy } = it; closeSheet(); store.setMain({ foods: { [mineId]: DEL } }); toast(t("deleted"), t("undo"), () => store.setMain({ foods: { [mineId]: copy } })); };
  });
}

// Lee nombre, kcal y macros de una hoja. Sin kcal las calcula: 4P + 4C + 9G.
function readFood(d) {
  const g = (id) => { const s = $("#" + id, d).value.trim(); return s ? C.num(s) : 0; }, p = g("fp"), c = g("fc"), f = g("ff"), k = $("#fk", d).value.trim() ? C.num($("#fk", d).value) : null;
  if ([p, c, f].includes(null) || ($("#fk", d).value.trim() && k == null)) return t("bad_number");
  const kcal = k ?? 4 * p + 4 * c + 9 * f, name = $("#fn", d).value.trim();
  if (!name || (k == null && !kcal)) return t("need_name");
  if (kcal > 20000 || Math.max(p, c, f) > 5000) return t("bad_number");
  return { name: name.slice(0, 120), kcal: Math.round(kcal), p, c, f };
}
const foodFields = (e = {}) => `${field("fn", t("name"), e.name ?? "", 'maxlength="120"')}${field("fk", t("calories"), e.kcal ?? "")}<div class="tiles" style="grid-template-columns:repeat(3,1fr)">${field("fp", `${t("protein")} g`, e.p == null ? "" : C.fmt(e.p))}${field("fc", `${t("carbs")} g`, e.c == null ? "" : C.fmt(e.c))}${field("ff", `${t("fat")} g`, e.f == null ? "" : C.fmt(e.f))}</div>`;

function sheetManual(meal, name) {
  sheet(`<div class="grid">${head(t("by_hand"))}${foodFields({ name })}<p class="soft">${t("kcal_auto")}</p><label class="check"><input type="checkbox" id="mine">${t("save_mine")}</label><span class="soft">${t("meal")}</span>${chips("meal", MEALS.map((x) => [x, `${EMOJI[x]} ${t(x)}`]), meal)}<p class="err" role="alert"></p><button class="btn full" id="ok">${t("add")}</button></div>`, (d) => {
    wireChips(d, "meal", (v) => { meal = v; });
    $("#ok", d).onclick = () => {
      const r = readFood(d); if (typeof r === "string") return void ($(".err", d).textContent = r);
      const mine = $("#mine", d).checked; closeSheet();
      if (mine) store.setMain({ foods: { [uid()]: { ...r, emoji: "🍽️", serving: `1 ${t("serving")}`, g: 0 } } });
      logFood({ ...r, meal, emoji: "🍽️", amount: 1, unit: "SERVING" });
    };
  });
}

function sheetEdit(id) {
  const e = doc(day)?.food?.[id], d0 = day; if (!e) return;
  let meal = e.meal;
  sheet(`<div class="grid">${head(t("edit"))}${field("amt", `${t("amount")} (${e.unit === "GRAM" ? "g" : t("servings").toLowerCase()})`, C.fmt(e.amount))}${foodFields(e)}<span class="soft">${t("meal")}</span>${chips("meal", MEALS.map((x) => [x, `${EMOJI[x]} ${t(x)}`]), meal)}<p class="err" role="alert"></p><button class="btn full" id="ok">${t("save")}</button><button class="btn bad" id="rm">${t("delete")}</button></div>`, (d) => {
    wireChips(d, "meal", (v) => { meal = v; });
    // Cambiar la cantidad recalcula lo demás: k = cantidad nueva / cantidad original.
    $("#amt", d).oninput = () => { const a = C.num($("#amt", d).value); if (!(a > 0)) return; const k = a / e.amount; $("#fk", d).value = Math.round(e.kcal * k); $("#fp", d).value = C.fmt(e.p * k); $("#fc", d).value = C.fmt(e.c * k); $("#ff", d).value = C.fmt(e.f * k); };
    $("#ok", d).onclick = () => {
      const a = C.num($("#amt", d).value), r = a > 0 && a <= 10000 ? readFood(d) : t("bad_number"); if (typeof r === "string") return void ($(".err", d).textContent = r);
      closeSheet(); store.setDay(d0, { food: { [id]: { ...e, ...r, amount: a, meal } } });
    };
    $("#rm", d).onclick = () => { closeSheet(); store.setDay(d0, { food: { [id]: DEL } }); toast(t("deleted"), t("undo"), () => store.setDay(d0, { food: { [id]: e } })); };
  });
}

function sheetExercise() {
  let a = C.ACTIVITIES[0], typed = false; const lb = latestLb(), d0 = day;
  sheet(`<div class="grid">${head(t("exercise"))}${chips("act", C.ACTIVITIES.map(([k, e]) => [k, `${e} ${t(k)}`]), a[0])}${field("min", t("minutes"), 30, 'inputmode="numeric"')}${field("kc", t("burned"), "", 'inputmode="numeric"')}<p class="soft">${t("burn_note")}</p><p class="err" role="alert"></p><button class="btn full" id="ok">${t("save")}</button></div>`, (d) => {
    const est = () => { if (!typed) $("#kc", d).value = C.burnEstimate(a[2], C.num($("#min", d).value) ?? 0, lb); };
    est(); $("#min", d).oninput = est; $("#kc", d).oninput = () => { typed = true; };
    wireChips(d, "act", (v) => { a = C.ACTIVITIES.find((x) => x[0] === v); typed = false; est(); });
    $("#ok", d).onclick = () => {
      const min = C.num($("#min", d).value), kcal = C.num($("#kc", d).value); if (!(min > 0 && min <= 1440 && kcal != null && kcal <= 20000)) return void ($(".err", d).textContent = t("bad_number"));
      closeSheet(); store.setDay(d0, { ex: { [uid()]: { name: t(a[0]), emoji: a[1], min: Math.round(min), kcal: Math.round(kcal), t: Date.now() } } });
    };
  });
}
function sheetWeight() {
  const m = cfg().metric, d0 = day;
  sheet(`<div class="grid">${head(`${t("log_weight")} · ${dayLabel(day)}`)}${field("w", `${t("weight")} (${m ? "kg" : "lb"})`, C.fmt(C.weightVal(doc(day)?.weight ?? latestLb(), m)))}<p class="soft">${t("weight_tip")}</p><p class="err" role="alert"></p><button class="btn full" id="ok">${t("save")}</button></div>`, (d) => {
    $("#ok", d).onclick = () => { const v = C.num($("#w", d).value), lb = v == null ? 0 : C.lbFrom(v, m); if (lb < 50 || lb > 800) return void ($(".err", d).textContent = t("bad_number")); closeSheet(); store.setDay(d0, { weight: lb }); toast(t("saved")); };
  });
}
function sheetWater() {
  const m = cfg().metric;
  sheet(`<div class="grid">${head(t("water"))}<div class="chips">${C.waterPresets(m).map((oz) => `<button class="chip" data-do="water" data-v="${oz}">${C.waterText(oz, m)}</button>`).join("")}</div></div>`);
}
function sheetGoals() {
  const g = main().targets, s = cfg(), w = s.metric ? C.fmt(s.waterGoal * C.ML_PER_FLOZ / 1000) : s.waterGoal;
  sheet(`<div class="grid">${head(t("goals"))}${field("gk", t("calories"), g.kcal)}<div class="tiles" style="grid-template-columns:repeat(3,1fr)">${field("gp", `${t("protein")} g`, g.p)}${field("gc", `${t("carbs")} g`, g.c)}${field("gf", `${t("fat")} g`, g.f)}</div>${field("gw", `${t("water_goal")} (${s.metric ? "L" : "fl oz"})`, w)}<p class="err" role="alert"></p><button class="btn full" id="ok">${t("save")}</button></div>`, (d) => {
    $("#ok", d).onclick = () => {
      const [kcal, p, c, f, wg] = ["gk", "gp", "gc", "gf", "gw"].map((id) => C.num($("#" + id, d).value)), err = (m) => { $(".err", d).textContent = m; };
      if ([kcal, p, c, f, wg].includes(null) || kcal > 10000 || Math.max(p, c, f) > 2000 || !(wg > 0)) return err(t("bad_number"));
      if (kcal < 1200) return err(t("goals_low"));
      const oz = s.metric ? wg * 1000 / C.ML_PER_FLOZ : wg; if (oz > 500) return err(t("bad_number"));
      const g2 = { kcal: Math.round(kcal), p: Math.round(p), c: Math.round(c), f: Math.round(f) };
      closeSheet(); store.setMain({ targets: g2, goals: { [C.dayOf()]: g2 }, settings: { waterGoal: oz } }); toast(t("saved"));
    };
  });
}
/** Ventana de confirmación. fn recibe la hoja; si lanza un error, se muestra ahí mismo. */
function confirm(title, body, label, fn, extra = "") {
  sheet(`<div class="grid">${head(title)}<p>${esc(body)}</p>${extra}<p class="err" role="alert"></p><button class="btn full" id="ok">${label}</button><button class="btn alt full" data-do="close">${t("cancel")}</button></div>`, (d) => {
    $("#ok", d).onclick = async () => {
      const b = $("#ok", d); b.disabled = true; b.textContent = t("working"); busy = true;
      try { await fn(d); busy = false; closeSheet(); render(); } catch (e) { busy = false; b.disabled = false; b.textContent = label; $(".err", d).textContent = authError(e); }
    };
  });
}

// ==============================================================================
// ACCIONES: qué hace cada botón con data-do="..."
// ==============================================================================
const ACTIONS = {
  close: closeSheet,
  tab: (v) => { tab = v; render(); scrollTo(0, 0); },
  day: (v) => { day = Math.min(C.dayOf(), day + +v); store.watchDay(day); render(); },
  plus: () => sheet(`<div class="grid">${head(t("add_what"))}<div class="tiles"><button data-do="search"><span>🍽️</span>${t("food")}</button><button data-do="waterSheet"><span>💧</span>${t("water")}</button><button data-do="exercise"><span>🏃</span>${t("exercise")}</button><button data-do="weight"><span>⚖️</span>${t("weight")}</button></div></div>`),
  search: (v) => sheetSearch(v || undefined), editFood: sheetEdit, exercise: sheetExercise, weight: sheetWeight, waterSheet: sheetWater, editGoals: sheetGoals,
  water: (v) => { closeSheet(); store.setDay(day, { water: { [uid()]: { oz: +v, t: Date.now() } } }); },
  waterUndo: () => { const last = Object.entries(doc(day)?.water ?? {}).sort((a, b) => b[1].t - a[1].t)[0]; if (last) store.setDay(day, { water: { [last[0]]: DEL } }); },
  delEx: (id) => { const x = doc(day)?.ex?.[id], d = day; store.setDay(d, { ex: { [id]: DEL } }); toast(t("deleted"), t("undo"), () => store.setDay(d, { ex: { [id]: x } })); },
  set: (v, el) => store.setMain({ settings: { [el.dataset.k]: el.dataset.k === "metric" ? v === "true" : v } }),
  recalc: () => { setup = null; viewSetup(); $("#tabs").hidden = true; scrollTo(0, 0); },
  sugYes: () => { const s = suggestion(); if (s) store.setMain({ profile: s.np, targets: s.g, goals: { [C.dayOf()]: s.g }, dismissedLb: null }); },
  sugNo: () => { const s = suggestion(); if (s) store.setMain({ dismissedLb: s.np.weightLb }); },
  async export() {
    try {
      const b = await store.exportAll(), text = JSON.stringify({ app: "gym-nam-web", version: 1, exported: new Date().toISOString(), main: cleanMain(b.main), days: b.days.map(cleanDay).filter(Boolean) }, null, 1);
      const file = new File([text], `gym-nam-${new Date().toLocaleDateString("sv")}.json`, { type: "application/json" });
      // En el teléfono se abre el menú Compartir (de ahí, "Guardar en Archivos"); en la PC se descarga.
      if (matchMedia("(pointer: coarse)").matches && navigator.canShare?.({ files: [file] })) {
        try { return await navigator.share({ files: [file] }); } catch (e) { if (e.name === "AbortError") return; }
      }
      const a = document.createElement("a"); a.href = URL.createObjectURL(file); a.download = file.name;
      document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000);
    } catch (e) { toast(authError(e)); }
  },
  restore() {
    const i = document.createElement("input"); i.type = "file"; i.accept = ".json,application/json"; i.hidden = true; document.body.append(i);
    i.onchange = async () => {
      const f = i.files[0]; i.remove(); if (!f) return;
      let b; try { b = parseBackup(await f.text()); } catch { return toast(t("bad_backup")); }
      confirm(t("restore_q"), t("restore_b", { n: b.days.length }), t("restore"), async () => { await store.restore(b); toast(t("restored")); });
    };
    i.click();
  },
  async logout() {
    toast(t("working"), null, null, true);
    const ok = await cloud.synced().catch(() => false); $("#toast").innerHTML = "";
    const go = async () => { leaving = true; store.stop(); await cloud.signOut(); location.reload(); };
    if (ok) go(); else confirm(t("unsynced"), t("unsynced_b"), t("logout_anyway"), go);
  },
  delAccount: () => confirm(t("del_account"), t("del_b"), t("del_account"), async (d) => {
    await cloud.confirmPassword($("#pw", d).value); // si está mal, no se borra nada
    store.stop(); await store.wipe(); await cloud.deleteUser(); await cloud.clearLocal(); location.reload();
  }, `<label>${t("password")}<input id="pw" type="password" autocomplete="current-password"></label>`),
  wipeDemo: () => confirm(t("wipe_demo"), t("wipe_q"), t("delete"), async () => { await store.wipe(); tab = "today"; }),
};
document.addEventListener("click", (e) => { const b = e.target.closest("[data-do]"); if (b && !busy) ACTIONS[b.dataset.do]?.(b.dataset.v, b); });

// ==============================================================================
// ARRANQUE
// ==============================================================================
const callbacks = {
  change: () => { if (store.main !== undefined) mode = "ready"; render(); },
  waiting: () => { mode = "waiting"; render(); },
  error: (e) => { console.error(e); if (!busy) toast(authError(e)); },
};
// Si la app quedó abierta pasada la medianoche viendo "hoy", salta al nuevo día.
document.addEventListener("visibilitychange", () => { const n = C.dayOf(); if (!document.hidden && n !== lastToday) { if (day === lastToday) day = n; lastToday = n; if (mode === "ready") render(); } });
matchMedia("(prefers-color-scheme: dark)").addEventListener("change", render);
addEventListener("online", render); addEventListener("offline", render);

setLang("auto");
fetch("data/foods.csv").then((r) => r.ok ? r.text() : Promise.reject(r.status)).then((x) => { foods = parseFoods(x); }).catch(console.error);
if (firebaseConfig.apiKey) {
  // La librería de Firebase solo se carga si ya la configuraste.
  import("./cloud.js").then((m) => {
    cloud = m.openCloud(firebaseConfig, isEs() ? "es" : "en");
    cloud.onUser((u) => {
      if (u?.uid === user?.uid && mode !== "loading") return;
      user = u;
      if (!u) {
        if (!store) { mode = "login"; render(); }
        else if (!busy && !leaving) { store.stop(); location.reload(); } // la sesión se cerró en otro lado
        return;
      }
      $("#view").innerHTML = ""; store = cloud.store(u.uid, callbacks); store.start();
    });
  }).catch((e) => { $("#view").textContent = authError(e); });
} else { store = localStore(callbacks); store.start(); }

// Copia para usar sin internet + aviso cuando hay versión nueva.
if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").then((reg) => {
  const offer = (w) => toast(t("new_version"), t("update"), () => w.postMessage("update"), true);
  if (reg.waiting && navigator.serviceWorker.controller) offer(reg.waiting);
  reg.addEventListener("updatefound", () => { const w = reg.installing; w?.addEventListener("statechange", () => { if (w.state === "installed" && navigator.serviceWorker.controller) offer(w); }); });
  const had = !!navigator.serviceWorker.controller; let done = false;
  navigator.serviceWorker.addEventListener("controllerchange", () => { if (had && !done) { done = true; location.reload(); } });
}).catch(console.error);
