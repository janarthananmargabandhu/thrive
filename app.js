(() => {
"use strict";

/* =========================================================
   Thrive — personal daily tracker
   Health (water in litres, sleep, steps, mood, weight), tasks,
   habits + daily skill, journal, tips, weekly review.
   All data lives in this browser's localStorage.
   ========================================================= */

/* ---------- helpers ---------- */
const $ = (s) => document.querySelector(s);
const esc = (v) => String(v ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const pad = (n) => String(n).padStart(2, "0");
const dkey = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const today = () => dkey(new Date());
const addDays = (key, n) => { const [y, m, d] = key.split("-").map(Number); return dkey(new Date(y, m - 1, d + n)); };
const parseKey = (key) => { const [y, m, d] = key.split("-").map(Number); return new Date(y, m - 1, d); };
const WD = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const fmtShort = (key) => { const t = today(); if (key === t) return "Today"; if (key === addDays(t, 1)) return "Tomorrow"; if (key === addDays(t, -1)) return "Yesterday"; const d = parseKey(key); return `${WD[d.getDay()]} ${d.getDate()} ${d.toLocaleString(undefined, { month: "short" })}`; };
const fmtLong = (key) => parseKey(key).toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "long" });
const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lsGet = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
const lsSet = (k, v) => { try { localStorage.setItem(k, v); } catch {} };
const buzz = (ms = 12) => { try { navigator.vibrate && navigator.vibrate(ms); } catch {} };
const isTyping = (el) => el && (/INPUT|TEXTAREA|SELECT/.test(el.tagName) || el.isContentEditable);
const fmtL = (ml) => `${((Math.round((ml || 0) / 10) / 100).toFixed(2)).replace(/\.?0+$/, "")} L`;
const pct = (v) => `${Math.round(v * 100)}%`;
const MOODS = ["Awful", "Low", "Okay", "Good", "Great"];
const HCOLORS = ["--h0", "--h1", "--h2", "--h3", "--h4", "--h5"];
const NICKS = ["Sunshine", "Champ", "Superstar", "Cupcake", "Honey Bee", "Rockstar", "Sweet Pea", "Tiger", "Moonbeam", "Sparkle", "Buttercup", "Bestie", "Cutie Pie", "Little Star"];
const AVATARS = ["🐼", "🐱", "🐶", "🦊", "🐰", "🐻", "🐨", "🦄", "🐥", "🐸", "🌸", "🌻"];
function shownName() { const p = S.profile; return p.nickDaily ? NICKS[dayIndex() % NICKS.length] : (p.nick || p.name || ""); }
function avatarInner() {
  const p = S.profile;
  if (/^data:image\//.test(p.photo || "")) return `<img src="${esc(p.photo)}" alt="">`;
  if (p.avatar) return `<span class="emo">${esc(p.avatar)}</span>`;
  const n = shownName(); return n ? esc(n.trim().charAt(0).toUpperCase()) : ICONS.me;
}

/* ---------- tips ---------- */
const TIPS = [
  { c: "Hydration", t: "Keep a filled bottle where you work. People drink more when water is within arm's reach." },
  { c: "Hydration", t: "Drink 250–500 ml of water right after you wake up, before tea or coffee." },
  { c: "Hydration", t: "Pale yellow urine is a simple sign you're drinking enough. Darker means drink more." },
  { c: "Hydration", t: "Have a glass of water with every meal. That alone adds about 0.75 L a day." },
  { c: "Sleep", t: "Go to bed and wake up at the same time every day, weekends too. Your body clock likes routine." },
  { c: "Sleep", t: "Put your phone away 30 minutes before bed. Screen light delays the sleep hormone melatonin." },
  { c: "Sleep", t: "Keep your bedroom cool, dark and quiet. Around 18–20 °C suits most people." },
  { c: "Sleep", t: "Stop caffeine after about 2 pm. It can stay in your system for 6 hours or more." },
  { c: "Sleep", t: "Get 10 minutes of daylight soon after waking. Morning light helps you sleep better at night." },
  { c: "Movement", t: "Stand up and walk for 2–3 minutes every hour you sit." },
  { c: "Movement", t: "A 10-minute walk after meals helps keep blood sugar steady." },
  { c: "Movement", t: "Take the stairs for anything up to three floors. It adds up to real exercise over a week." },
  { c: "Movement", t: "Aim for 150 minutes of moderate activity a week. That's about 20 minutes a day." },
  { c: "Movement", t: "Do 10 squats while the kettle boils. Small habits beat big plans you skip." },
  { c: "Nutrition", t: "Fill half your plate with vegetables first, then add protein and grains." },
  { c: "Nutrition", t: "Eat slowly. It takes about 20 minutes for your brain to register that you're full." },
  { c: "Nutrition", t: "Keep fruit and nuts in sight and sweets out of sight. You eat what you see." },
  { c: "Nutrition", t: "Add protein to breakfast, like eggs, curd, paneer or sprouts, to stay full longer." },
  { c: "Nutrition", t: "Swap one sugary drink a day for water, buttermilk or lemon water without sugar." },
  { c: "Mind", t: "Try box breathing when stressed: in for 4, hold for 4, out for 4, hold for 4. Repeat 4 times." },
  { c: "Mind", t: "Write down three things that went well today. It trains your attention toward the good." },
  { c: "Mind", t: "Pick one task and do only that for 25 minutes. Multitasking makes everything slower." },
  { c: "Mind", t: "Spend 10 minutes outside without your phone. Nature lowers stress quickly." },
  { c: "Mind", t: "Call or message one friend today. Good relationships are one of the strongest health factors." },
];
const dayIndex = () => Math.floor(parseKey(today()).getTime() / 86400000);
function personalTip() {
  const t = today(), y = addDays(t, -1);
  const dT = S.days[t] || {}, dY = S.days[y] || {};
  const pick = (cat, why) => { const list = TIPS.map((x, i) => i).filter(i => TIPS[i].c === cat); return { i: list[dayIndex() % list.length], why }; };
  const sleep = dT.sleep || dY.sleep;
  if (sleep && sleep < 6.5) return pick("Sleep", `Because you logged ${sleep} h of sleep`);
  const hour = new Date().getHours();
  if (hour >= 13 && (dT.waterMl || 0) < S.profile.waterGoalMl / 2) return pick("Hydration", `Because you're at ${fmtL(dT.waterMl)} of ${fmtL(S.profile.waterGoalMl)}`);
  if (hour >= 16 && (dT.steps || 0) < S.profile.stepsGoal / 2) return pick("Movement", "Because your steps are low today");
  if (dT.mood && dT.mood <= 2) return pick("Mind", "Because you logged a low mood");
  return null;
}

/* ---------- state ---------- */
const DEFAULT_REM = { on: true, waterEvery: 90, wake: "07:00", bed: "22:30", skillAt: "19:00" };
const DEFAULT_PROFILE = { name: "", nick: "", nickDaily: false, photo: "", avatar: "", skill: "", skillGoal: 20, waterGoalMl: 2500, cupMl: 250, sleepGoal: 8, stepsGoal: 8000, heightCm: 0, targetKg: 0, habits: [], favTips: [], theme: "system", notify: false, welcomed: false, lastBackup: 0, rem: { ...DEFAULT_REM } };
function normProfile(p) {
  const o = { ...DEFAULT_PROFILE, ...(p || {}), rem: { ...DEFAULT_REM, ...((p && p.rem) || {}) } };
  if (p && !p.waterGoalMl && p.waterGoal) o.waterGoalMl = p.waterGoal * 250; // old versions counted glasses
  delete o.waterGoal;
  if (!Array.isArray(o.habits)) o.habits = [];
  if (!Array.isArray(o.favTips)) o.favTips = [];
  return o;
}
function normDays(days) {
  const out = days && typeof days === "object" ? days : {};
  for (const k of Object.keys(out)) {
    const d = out[k] || {};
    if (d.waterMl == null && d.water) d.waterMl = d.water * 250;
    delete d.water;
    out[k] = d;
  }
  return out;
}
let S = { profile: normProfile(), tasks: [], days: {} };
const LS_KEY = "daybook-v1"; // kept from the first version so existing data carries over
const ui = { view: "today", taskFilter: "today", noteOpen: false, range: 7, wRange: 30, label: "", healthDay: today(), jDay: today(), jq: "", tipOffset: 0, showSaved: false, chimed: false, audio: null };
let timer = { running: false, start: 0, acc: 0 };
try { const t = JSON.parse(lsGet("daybook-timer") || "null"); if (t && typeof t.acc === "number") timer = t; } catch {}
const saveTimer = () => lsSet("daybook-timer", JSON.stringify(timer));

function day(key = today()) { if (!S.days[key]) S.days[key] = { waterMl: 0, sleep: 0, steps: 0, mood: 0, skillMin: 0, notes: [] }; return S.days[key]; }
const hasData = () => S.tasks.length > 0 || Object.keys(S.days).length > 0 || !!S.profile.skill || S.profile.habits.length > 0;

/* ---------- persistence ---------- */
const store = { error: "" };
let syncHook = null; let applyingRemote = false; // cloud sync (sync.js) plugs in here when Firebase is set up
function saveLocal() {
  try {
    localStorage.setItem(LS_KEY, JSON.stringify(S)); if (store.error) { store.error = ""; renderSaveLine(); }
    if (!applyingRemote) { lsSet("thrive-updated", String(Date.now())); if (syncHook) syncHook(); }
  }
  catch { store.error = "Couldn't save. Your browser storage may be full or turned off."; renderSaveLine(); }
}
const persist = () => saveLocal();
function loadLocal() {
  try { const raw = JSON.parse(lsGet(LS_KEY) || "null"); if (raw && typeof raw === "object") S = { profile: normProfile(raw.profile), tasks: Array.isArray(raw.tasks) ? raw.tasks : [], days: normDays(raw.days) }; } catch {}
}
window.addEventListener("storage", (e) => { if (e.key === LS_KEY) { loadLocal(); applyTheme(); softRender(); } });
try { navigator.storage && navigator.storage.persist && navigator.storage.persist().catch(() => {}); } catch {}

/* ---------- undo ---------- */
let undoSnap = null;
const snap = () => { undoSnap = JSON.stringify(S); };
function undo() {
  if (!undoSnap) return;
  try { const raw = JSON.parse(undoSnap); S = { profile: normProfile(raw.profile), tasks: raw.tasks || [], days: normDays(raw.days) }; } catch { return; }
  undoSnap = null; persist(); applyTheme(); render(); toast("Undone");
}

/* ---------- theme ---------- */
function applyTheme() {
  const t = S.profile.theme; const root = document.documentElement;
  if (t === "light" || t === "dark") root.setAttribute("data-theme", t); else root.removeAttribute("data-theme");
}

/* ---------- habits ---------- */
const habitColor = (h) => `var(${HCOLORS[(h.color || 0) % HCOLORS.length]})`;
const habitScheduled = (h, k) => (!h.days || !h.days.length || h.days.includes(parseKey(k).getDay())) && k >= (h.created || "0000-00-00");
const habitDone = (h, k) => !!((S.days[k] || {}).habits || {})[h.id];
const habitsFor = (k) => S.profile.habits.filter(h => habitScheduled(h, k));
function habitStreak(h) {
  let k = today(), n = 0, guard = 0;
  if (habitScheduled(h, k) && !habitDone(h, k)) k = addDays(k, -1);
  while (guard++ < 1000 && k >= (h.created || "0000-00-00")) {
    if (!habitScheduled(h, k)) { k = addDays(k, -1); continue; }
    if (!habitDone(h, k)) break;
    n++; k = addDays(k, -1);
  }
  return n;
}
function habitBest(h) {
  let best = 0, cur = 0, k = h.created || today(); const t = today(); let guard = 0;
  while (k <= t && guard++ < 2000) { if (habitScheduled(h, k)) { if (habitDone(h, k)) { cur++; best = Math.max(best, cur); } else if (k !== t) cur = 0; } k = addDays(k, 1); }
  return best;
}
function habitRate(h, n = 30) {
  let sched = 0, done = 0; const t = today();
  for (let i = 0; i < n; i++) { const k = addDays(t, -i); if (habitScheduled(h, k)) { sched++; if (habitDone(h, k)) done++; } }
  return sched ? done / sched : 0;
}
const HABIT_IDEAS = ["Meditate 10 min", "Take vitamins", "Read 10 pages", "No sugar", "Walk 30 min", "Stretch", "No phone in bed", "Eat a fruit"];

/* ---------- derived ---------- */
function dayScore(k = today()) {
  const d = S.days[k] || {}; const p = S.profile; const parts = [];
  parts.push({ label: "Water", v: clamp((d.waterMl || 0) / p.waterGoalMl, 0, 1) });
  parts.push({ label: "Sleep", v: clamp((d.sleep || 0) / p.sleepGoal, 0, 1) });
  parts.push({ label: "Steps", v: clamp((d.steps || 0) / p.stepsGoal, 0, 1) });
  const hs = habitsFor(k); if (hs.length) parts.push({ label: "Habits", v: hs.filter(h => habitDone(h, k)).length / hs.length });
  if (p.skill) parts.push({ label: "Skill", v: clamp((d.skillMin || 0) / p.skillGoal, 0, 1) });
  return { pct: parts.reduce((a, x) => a + x.v, 0) / parts.length, parts };
}
function goalFlags() {
  const k = today(), d = S.days[k] || {}, hs = habitsFor(k);
  return { water: (d.waterMl || 0) >= S.profile.waterGoalMl, habits: hs.length > 0 && hs.every(h => habitDone(h, k)), score: dayScore().pct >= 0.999 };
}
function skillStreak() {
  const goal = S.profile.skillGoal || 1; let n = 0; let k = today();
  if (!((S.days[k] || {}).skillMin >= goal)) k = addDays(k, -1);
  while ((S.days[k] || {}).skillMin >= goal) { n++; k = addDays(k, -1); }
  return n;
}
const cmp = (a, b) => (a < b ? -1 : a > b ? 1 : 0);
function taskBuckets() {
  const t = today(); const open = S.tasks.filter(x => !x.done);
  const byWhen = (a, b) => cmp(a.due || "9999", b.due || "9999") || cmp(a.time || "99", b.time || "99") || (a.p - b.p);
  return {
    today: open.filter(x => x.due && x.due <= t).sort((a, b) => cmp(a.time || "99", b.time || "99") || (a.p - b.p) || cmp(a.due, b.due)),
    upcoming: open.filter(x => !x.due || x.due > t).sort(byWhen),
    done: S.tasks.filter(x => x.done).sort((a, b) => (b.doneAt || 0) - (a.doneAt || 0)),
    overdue: open.filter(x => x.due && x.due < t),
  };
}
function timerMs() { return timer.acc + (timer.running ? Date.now() - timer.start : 0); }
const fmtClock = (ms) => { const s = Math.floor(ms / 1000); const h = Math.floor(s / 3600); return h ? `${h}:${pad(Math.floor(s / 60) % 60)}:${pad(s % 60)}` : `${pad(Math.floor(s / 60))}:${pad(s % 60)}`; };
const ago = (ts) => { if (!ts) return "never"; const d = Math.floor((Date.now() - ts) / 86400000); return d <= 0 ? "today" : d === 1 ? "yesterday" : `${d} days ago`; };
function weights(n) { const t = today(); const out = []; for (let i = n - 1; i >= 0; i--) { const k = addDays(t, -i); const w = (S.days[k] || {}).weight; if (w) out.push({ k, v: w }); } return out; }
function latestWeight() { const ks = Object.keys(S.days).filter(k => S.days[k].weight).sort(); return ks.length ? { k: ks[ks.length - 1], v: S.days[ks[ks.length - 1]].weight } : null; }
function bmiOf(kg) { const h = S.profile.heightCm / 100; if (!kg || !h) return null; const b = kg / (h * h); return { b, cat: b < 18.5 ? "Underweight" : b < 25 ? "Healthy" : b < 30 ? "Overweight" : "Obese" }; }
const hasJournal = (d) => d && d.journal && ((d.journal.text || "").trim() || (d.journal.good || []).some(g => (g || "").trim()));

/* ---------- quick-add parsing ---------- */
const WDN = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"];
const MON = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
const WD_RE = "(sunday|sun|monday|mon|tuesday|tues|tue|wednesday|wed|thursday|thurs|thu|friday|fri|saturday|sat)";
const MON_RE = "(january|jan|february|feb|march|mar|april|apr|may|june|jun|july|jul|august|aug|september|sept|sep|october|oct|november|nov|december|dec)";
function nextWd(name, allowToday) {
  const wi = WDN.indexOf(name.toLowerCase().slice(0, 3)); const t = today(); const cur = parseKey(t).getDay();
  let diff = (wi - cur + 7) % 7; if (diff === 0 && !allowToday) diff = 7; return addDays(t, diff);
}
function dayMonth(dd, mm) {
  const t = today(); const y = parseKey(t).getFullYear();
  if (mm < 1 || mm > 12 || dd < 1 || dd > 31) return "";
  let k = `${y}-${pad(mm)}-${pad(dd)}`; if (k < t) k = `${y + 1}-${pad(mm)}-${pad(dd)}`; return k;
}
function parseQuick(text) {
  let s = " " + text.trim().replace(/\s+/g, " ") + " ";
  let due = "", time = "", p = 4, label = "", repeat = ""; const t = today();
  const take = (re, fn) => { s = s.replace(re, (...m) => (fn(...m) === false ? m[0] : " ")); };
  take(/\s#([\w-]{1,24})(?=\s)/i, (m, l) => { label = l.toLowerCase(); });
  take(/\s(p[1-4])(?=\s)/i, (m, x) => { p = Number(x[1]); });
  take(/\s(every\s+day|everyday|daily)(?=\s)/i, () => { repeat = "daily"; });
  take(/\s(every\s+weekday|weekdays)(?=\s)/i, () => { repeat = "weekdays"; });
  take(new RegExp("\\severy\\s+" + WD_RE + "(?=\\s)", "i"), (m, w) => { repeat = "weekly"; due = nextWd(w, true); });
  take(/\s(every\s+week|weekly)(?=\s)/i, () => { repeat = "weekly"; });
  take(/\s(every\s+month|monthly)(?=\s)/i, () => { repeat = "monthly"; });
  take(/\s(?:at\s+)?(\d{1,2})(?::([0-5]\d))?\s?(am|pm)(?=\s)/i, (m, h, mi, ap) => {
    h = Number(h); if (h < 1 || h > 12) return false;
    if (ap.toLowerCase() === "pm" && h < 12) h += 12; if (ap.toLowerCase() === "am" && h === 12) h = 0;
    time = `${pad(h)}:${mi || "00"}`;
  });
  if (!time) take(/\s(?:at\s+)?([01]?\d|2[0-3]):([0-5]\d)(?=\s)/i, (m, h, mi) => { time = `${pad(Number(h))}:${mi}`; });
  take(/\s(tonight)(?=\s)/i, () => { due = due || t; time = time || "20:00"; });
  take(/\s(today)(?=\s)/i, () => { due = due || t; });
  take(/\s(tomorrow|tmrw|tmr)(?=\s)/i, () => { due = due || addDays(t, 1); });
  take(/\snext\s+week(?=\s)/i, () => { due = due || nextWd("mon"); });
  take(/\sin\s+(\d{1,3})\s+(days?|weeks?)(?=\s)/i, (m, n, u) => { due = due || addDays(t, Number(n) * (u.toLowerCase().startsWith("week") ? 7 : 1)); });
  take(new RegExp("\\s(?:on\\s+)?(\\d{1,2})(?:st|nd|rd|th)?\\s+" + MON_RE + "(?=\\s)", "i"), (m, d, mo) => { const k = dayMonth(Number(d), MON.indexOf(mo.toLowerCase().slice(0, 3)) + 1); if (!k) return false; due = due || k; });
  take(new RegExp("\\s(?:on\\s+)?" + MON_RE + "\\s+(\\d{1,2})(?:st|nd|rd|th)?(?=\\s)", "i"), (m, mo, d) => { const k = dayMonth(Number(d), MON.indexOf(mo.toLowerCase().slice(0, 3)) + 1); if (!k) return false; due = due || k; });
  take(/\s(?:on\s+)?(\d{1,2})\/(\d{1,2})(?=\s)/, (m, d, mo) => { const k = dayMonth(Number(d), Number(mo)); if (!k) return false; due = due || k; });
  take(new RegExp("\\s(?:on\\s+|next\\s+|this\\s+)?" + WD_RE + "(?=\\s)", "i"), (m, w) => { if (due) return false; due = nextWd(w); });
  if (repeat && !due) due = repeat === "weekdays" ? nextWeekday(addDays(t, -1)) : t;
  if (time && !due) due = t;
  const title = s.replace(/\s+(on|at|by|for)\s*$/i, " ").replace(/\s+/g, " ").trim();
  return { title, due, time, p, label, repeat };
}
function nextWeekday(k) { let d = addDays(k, 1); while ([0, 6].includes(parseKey(d).getDay())) d = addDays(d, 1); return d; }
function stepRepeat(k, rep) {
  if (rep === "daily") return addDays(k, 1);
  if (rep === "weekdays") return nextWeekday(k);
  if (rep === "weekly") return addDays(k, 7);
  if (rep === "monthly") { const d = parseKey(k); const want = d.getDate(); const n = new Date(d.getFullYear(), d.getMonth() + 1, 1); const last = new Date(n.getFullYear(), n.getMonth() + 1, 0).getDate(); n.setDate(Math.min(want, last)); return dkey(n); }
  return k;
}
function nextDue(x) { let k = x.due || today(); let guard = 0; do { k = stepRepeat(k, x.repeat); } while (k <= today() && ++guard < 400); return k; }
const REPEAT_LABEL = { daily: "Every day", weekdays: "Weekdays", weekly: "Every week", monthly: "Every month" };
const fmtTime = (hm) => { if (!hm) return ""; const [h, m] = hm.split(":").map(Number); const ap = h >= 12 ? "pm" : "am"; const h12 = h % 12 || 12; return `${h12}${m ? ":" + pad(m) : ""} ${ap}`; };
function previewHtml(text, fallbackDue) {
  if (!text.trim()) return "";
  const q = parseQuick(text); const due = q.due || fallbackDue || ""; const bits = [];
  if (due) bits.push(`<span class="pv date">${esc(fmtShort(due))}</span>`);
  if (q.time) bits.push(`<span class="pv">${esc(fmtTime(q.time))}</span>`);
  if (q.repeat) bits.push(`<span class="pv">↻ ${esc(REPEAT_LABEL[q.repeat])}</span>`);
  if (q.p < 4) bits.push(`<span class="pv p${q.p}">P${q.p}</span>`);
  if (q.label) bits.push(`<span class="pv lbl">#${esc(q.label)}</span>`);
  return bits.length ? `<span class="pv-title">${q.title ? esc(q.title) : "<em>Add a title</em>"}</span>${bits.join("")}` : "";
}

/* ---------- icons ---------- */
const I = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
const ICONS = {
  today: I('<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>'),
  health: I('<path d="M3 12h4l2-5 4 10 2-5h6"/>'),
  tasks: I('<rect x="4" y="4" width="16" height="16" rx="4"/><path d="M8.5 12l2.5 2.5 4.5-5"/>'),
  habits: I('<path d="M12 3c1 3 5 5 5 10a5 5 0 0 1-10 0c0-2 1-3.5 2-4.5 0 2 1 3 2 3 0-3-1-5 1-8.5z"/>'),
  journal: I('<path d="M6 3h11a2 2 0 0 1 2 2v16H7a3 3 0 0 1-3-3V5a2 2 0 0 1 2-2z"/><path d="M4 18a3 3 0 0 1 3-3h12M9 7h6M9 10h4"/>'),
  me: I('<circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/>'),
  water: I('<path d="M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11z"/>'),
  moon: I('<path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/>'),
  scale: I('<rect x="3" y="4" width="18" height="16" rx="4"/><path d="M8 9a5 5 0 0 1 8 0l-3 3"/>'),
  bulb: I('<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z"/>'),
  clock: I('<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2M10 2h4"/>'),
};
const VIEWS = [["today", "Today"], ["health", "Health"], ["tasks", "Tasks"], ["habits", "Habits"], ["journal", "Journal"], ["me", "Me"]];
const ALIASES = { skill: "habits", tips: "today" };
const ic = (kind, icon) => `<span class="ic ${kind}">${ICONS[icon]}</span>`;
function renderTabs() {
  const due = taskBuckets().today.length;
  $("#tabs").innerHTML = VIEWS.map(([id, label], i) => `<a href="#${id}" ${ui.view === id ? 'aria-current="page"' : ""} title="${label} (${i + 1})"><span class="pill">${ICONS[id]}</span><span>${label}</span>${id === "tasks" && due ? `<b class="badge num" aria-label="${due} due">${due}</b>` : ""}</a>`).join("");
}

/* ---------- shared pieces ---------- */
function saveLineHtml() {
  if (store.error) return `<span class="dot warn"></span>${esc(store.error)}`;
  return `<span class="dot on"></span>Saved in this browser`;
}
function renderSaveLine() { const el = document.getElementById("saveline"); if (el) el.innerHTML = saveLineHtml(); }
const addForm = (id, form, placeholder, label) => `<form class="addform" data-form="${form}"><div class="addbar"><input type="text" id="${id}" placeholder="${placeholder}" aria-label="${label}" autocomplete="off" enterkeyhint="done"><button class="btn primary">Add</button></div><div class="preview" id="${id}-pv" aria-live="polite"></div></form>`;
function taskItem(x, hideDate) {
  const t = today(); const over = !x.done && x.due && x.due < t;
  const when = x.due ? (hideDate && !over ? (x.time ? esc(fmtTime(x.time)) : "") : `${over ? "Overdue · " : ""}${esc(fmtShort(x.due))}${x.time ? " · " + esc(fmtTime(x.time)) : ""}`) : "No date";
  const meta = [when ? `<span class="${over ? "overdue" : ""}">${when}</span>` : "", x.repeat ? `<span>↻ ${esc(REPEAT_LABEL[x.repeat] || "")}</span>` : "", x.p < 4 ? `<span class="pt p${x.p}">P${x.p}</span>` : "", x.label ? `<span class="lbl-chip">#${esc(x.label)}</span>` : ""].filter(Boolean).join("");
  return `<li class="task ${x.done ? "is-done" : ""}">
    <button class="check p${x.p} ${x.done ? "done" : ""}" data-act="toggle" data-id="${esc(x.id)}" aria-label="${x.done ? "Mark not done" : "Mark done"}: ${esc(x.title)}"></button>
    <button class="tbody" data-act="edit" data-id="${esc(x.id)}" aria-label="Edit ${esc(x.title)}"><span class="title">${esc(x.title)}</span>${meta ? `<span class="meta">${meta}</span>` : ""}</button>
    <button class="del" data-act="deltask" data-id="${esc(x.id)}" aria-label="Delete ${esc(x.title)}">×</button></li>`;
}
const overdueBar = (b) => b.overdue.length ? `<div class="overdue-bar"><span><b class="num">${b.overdue.length}</b> overdue</span><button class="btn small-btn" data-act="movetoday">Move to today</button></div>` : "";
function waterBlock(k, withLog) {
  const p = S.profile; const d = day(k); const f = clamp((d.waterMl || 0) / p.waterGoalMl, 0, 1); const left = Math.max(0, p.waterGoalMl - (d.waterMl || 0));
  const sizes = [[250, "Glass"], [500, "Bottle"], [750, "Large"], [1000, "Litre"]];
  const log = (d.waterLog || []);
  return `<div class="water-card">
      <div class="tank" id="tank" role="img" aria-label="${fmtL(d.waterMl)} of ${fmtL(p.waterGoalMl)}"><div class="lvl" style="height:${(f * 100).toFixed(0)}%"></div><div class="tlabel num">${pct(f)}</div></div>
      <div class="water-info">
        <div class="water-amt num">${fmtL(d.waterMl)} <small>of ${fmtL(p.waterGoalMl)}</small></div>
        <div class="small ${left ? "muted" : "good"}">${left ? `${fmtL(left)} to go` : "Goal reached. Well done!"}</div>
        <div class="quick-add">${sizes.map(([ml, l]) => `<button class="qa" data-act="water" data-v="${ml}" data-k="${k}" aria-label="Add ${ml} ml">+${ml >= 1000 ? "1 L" : ml}<small>${ml >= 1000 ? l : "ml"}</small></button>`).join("")}</div>
      </div></div>
    ${withLog ? `<form class="row" data-form="water-custom"><input type="number" id="w-ml" inputmode="numeric" min="10" max="3000" step="10" placeholder="Other amount (ml)" style="flex:1" aria-label="Other amount in ml"><button class="btn">Add</button></form>
      ${log.length ? `<ul class="wlog" aria-label="Water log">${log.map((e, i) => `<li><span class="num">${new Date(e.at).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })} · ${e.ml} ml</span><button class="del" data-act="wdel" data-k="${k}" data-i="${i}" aria-label="Remove ${e.ml} ml">×</button></li>`).join("")}</ul>` : ""}` : ""}`;
}
function habitPill(h, k) {
  const done = habitDone(h, k);
  return `<button class="hpill" style="--hc:${habitColor(h)}" data-act="habit" data-id="${esc(h.id)}" data-k="${k}" aria-pressed="${done}"><span class="tick"></span>${esc(h.name)}</button>`;
}
function tipCard() {
  const pt = personalTip(); const n = TIPS.length;
  const base = pt ? pt.i : dayIndex() % n; const i = ((base + ui.tipOffset) % n + n) % n; const x = TIPS[i];
  const fav = S.profile.favTips.includes(i); const saved = S.profile.favTips.filter(j => TIPS[j]);
  return `<section class="card tip"><div class="section-head"><div class="title-ic">${ic("tip", "bulb")}<h2>Healthy tip</h2></div>
      <div class="tipnav"><button class="icon-btn" data-act="tipnav" data-v="-1" aria-label="Previous tip">‹</button><button class="icon-btn" data-act="tipnav" data-v="1" aria-label="Next tip">›</button></div></div>
    <div class="row between"><span class="tag">${esc(x.c)}${pt && ui.tipOffset === 0 ? " · For you" : ""}</span><button class="star" data-act="fav" data-i="${i}" aria-pressed="${fav}" aria-label="${fav ? "Remove from saved tips" : "Save tip"}">${fav ? "★" : "☆"}</button></div>
    <p class="tiptext">${esc(x.t)}</p>${pt && ui.tipOffset === 0 ? `<span class="why">${esc(pt.why)}</span>` : ""}
    ${saved.length ? `<button class="link" data-act="showsaved" aria-expanded="${ui.showSaved}">${ui.showSaved ? "Hide" : "Show"} saved tips (${saved.length})</button>` : ""}
    ${ui.showSaved && saved.length ? `<ul class="savedtips">${saved.map(j => `<li><span>${esc(TIPS[j].t)}</span><button class="star" data-act="fav" data-i="${j}" aria-pressed="true" aria-label="Remove from saved tips">★</button></li>`).join("")}</ul>` : ""}
  </section>`;
}
function scoreRing(f) {
  const r = 40, c = 2 * Math.PI * r;
  return `<div class="score-ring" role="img" aria-label="Today's score ${pct(f)}"><svg viewBox="0 0 96 96"><circle class="trk" cx="48" cy="48" r="${r}" fill="none" stroke-width="9"/><circle class="arc" cx="48" cy="48" r="${r}" fill="none" stroke-width="9" stroke-linecap="round" stroke-dasharray="${c.toFixed(2)}" stroke-dashoffset="${(c * (1 - f)).toFixed(2)}" transform="rotate(-90 48 48)"/></svg><div class="lbl"><b class="num">${Math.round(f * 100)}</b><span>Score</span></div></div>`;
}

/* ---------- views ---------- */
function viewToday() {
  const t = today(); const d = day(); const p = S.profile; const b = taskBuckets(); const sc = dayScore();
  const h = new Date().getHours(); const greet = h < 5 ? "Good night" : h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
  const hs = habitsFor(t); const hDone = hs.filter(x => habitDone(x, t)).length;
  const streak = skillStreak(); const top = b.today.slice(0, 4);
  const best = S.profile.habits.reduce((m, x) => Math.max(m, habitStreak(x)), 0);
  const skillPct = p.skillGoal ? clamp(d.skillMin / p.skillGoal, 0, 1) : 0;
  const j = d.journal || {}; const nm = shownName();
  return `<section class="hero">
      <div class="hero-top"><div><div class="hero-date">${esc(fmtLong(t))}</div>
        <h1 class="greet">${greet},<br>${nm ? `<button class="hero-name" data-act="setname" aria-label="Change nickname, now ${esc(nm)}">${esc(nm)}</button>` : `<button class="name-add" data-act="setname">pick a nickname</button>`}</h1></div>
        <button class="avatar ${p.photo || p.avatar ? "has" : ""}" data-act="photo" aria-label="Change profile picture">${avatarInner()}</button></div>
      <div class="score">${scoreRing(sc.pct)}<div class="score-parts">${sc.parts.map(x => `<div class="sp"><span>${x.label}</span><span class="bar"><i style="width:${(x.v * 100).toFixed(0)}%"></i></span><span class="pc num">${pct(x.v)}</span></div>`).join("")}</div></div>
      <div class="hero-chips">${best ? `<span class="hchip coral">${best}-day habit streak</span>` : ""}${streak ? `<span class="hchip">${streak}-day skill streak</span>` : ""}${b.today.length ? `<span class="hchip">${b.today.length} task${b.today.length === 1 ? "" : "s"} today</span>` : `<span class="hchip">No tasks due</span>`}</div>
      <div class="saveline" id="saveline" hidden>${saveLineHtml()}</div>
    </section>
  <div class="stack" style="margin-top:14px">
    <section class="card"><div class="section-head"><div class="title-ic">${ic("water", "water")}<h2>Water</h2></div><button class="link" data-act="go-health">Log & history</button></div>
      ${waterBlock(t, false)}</section>

    <section class="card"><div class="section-head"><div class="title-ic">${ic("habit", "habits")}<h2>Habits</h2></div>${hs.length ? `<span class="small muted num">${hDone} of ${hs.length} done</span>` : ""}</div>
      ${hs.length ? `<div class="habit-chips">${hs.map(x => habitPill(x, t)).join("")}</div>`
        : `<div class="empty">Build small daily habits. Tap one to tick it off.</div><div class="chips" style="justify-content:center">${HABIT_IDEAS.slice(0, 4).map(n => `<button class="chip" data-act="hquick" data-v="${esc(n)}">+ ${esc(n)}</button>`).join("")}</div>`}
      ${hs.length ? `<a class="link" href="#habits">Manage habits</a>` : ""}</section>

    <section class="card"><div class="section-head"><div class="title-ic">${ic("task", "tasks")}<h2>Today's tasks</h2></div><a class="link" href="#tasks">All tasks</a></div>
      ${overdueBar(b)}
      ${top.length ? `<ul class="tasks">${top.map(x => taskItem(x, true)).join("")}</ul>${b.today.length > top.length ? `<a class="link" href="#tasks">+${b.today.length - top.length} more due today</a>` : ""}`
        : `<div class="empty">Nothing due today. Try “Pay electricity bill 6pm p1”.</div>`}
      ${addForm("quick-today", "quick", "Add a task for today", "Add a task for today")}
    </section>

    <section class="card"><div class="section-head"><div class="title-ic">${ic("body", "moon")}<h2>Quick log</h2></div><button class="link" data-act="go-health">More</button></div>
      <div class="field">Sleep last night <span class="small num" style="color:var(--fg)">${d.sleep ? `${d.sleep} h` : ""}</span><div class="chips">${[5, 6, 7, 7.5, 8, 9].map(v => `<button class="chip" data-act="sleepset" data-v="${v}" aria-pressed="${d.sleep === v}">${v} h</button>`).join("")}</div></div>
      <div class="field">Mood<div class="moods">${MOODS.map((m, i) => `<button class="mood" data-act="mood" data-v="${i + 1}" aria-pressed="${d.mood === i + 1}"><b>${i + 1}</b>${m}</button>`).join("")}</div></div>
      <form class="field" data-form="steps">Steps today<div class="row"><input type="number" id="steps-input" inputmode="numeric" min="0" max="100000" value="${d.steps || ""}" placeholder="0" style="flex:1" aria-label="Steps today"><button class="btn">Save</button></div></form>
    </section>

    ${p.skill ? `<section class="card"><div class="section-head"><div class="title-ic">${ic("skill", "clock")}<h2>${esc(p.skill)}</h2></div><span class="small muted num">${d.skillMin} / ${p.skillGoal} min</span></div>
        ${timer.running ? `<span class="small num live">${fmtClock(timerMs())} running</span>` : ""}
        <div class="progress" role="progressbar" aria-valuemin="0" aria-valuemax="${p.skillGoal}" aria-valuenow="${d.skillMin}" aria-label="Skill minutes today"><span style="width:${(skillPct * 100).toFixed(0)}%"></span></div>
        <div class="row"><button class="btn primary" data-act="timer-toggle">${timer.running ? "Pause" : timerMs() > 0 ? "Resume" : skillPct >= 1 ? "Practise more" : `Start ${Math.max(1, p.skillGoal - d.skillMin)} min`}</button>${skillPct >= 1 ? '<span class="small good">Goal done for today</span>' : ""}</div></section>` : ""}

    <section class="card"><div class="section-head"><div class="title-ic">${ic("journal", "journal")}<h2>Journal</h2></div><a class="link" href="#journal">${hasJournal(d) ? "Open" : "Write"}</a></div>
      ${hasJournal(d) ? `<p style="margin:0" class="small">${esc((j.text || (j.good || []).filter(Boolean).join(" · ")).slice(0, 160))}</p>`
        : `<a class="btn ghost" href="#journal" style="text-align:center;text-decoration:none">How was your day? Write one line →</a>`}</section>

    ${tipCard()}
  </div>`;
}

function stepper(label, sub, key, value, unit, k) {
  return `<div class="logrow"><div class="name"><h3>${label}</h3><span class="small muted">${sub}</span></div>
    <div class="stepper"><button class="icon-btn" data-act="step" data-k="${key}" data-d="-1" aria-label="Less ${label.toLowerCase()}">−</button>
    <span class="v num" aria-live="polite">${value}${unit}</span><button class="icon-btn" data-act="step" data-k="${key}" data-d="1" aria-label="More ${label.toLowerCase()}">+</button></div></div>`;
}
function lineChart(pts, target) {
  if (pts.length < 2) return `<div class="empty">Log your weight on two different days to see your trend.</div>`;
  const W = 320, H = 150, pl = 34, pr = 12, pt = 12, pb = 24;
  const vals = pts.map(x => x.v).concat(target ? [target] : []);
  let mn = Math.min(...vals), mx = Math.max(...vals); if (mx - mn < 1) { mx += 0.5; mn -= 0.5; }
  const padv = (mx - mn) * 0.12; mn -= padv; mx += padv;
  const t0 = parseKey(pts[0].k).getTime(), t1 = parseKey(pts[pts.length - 1].k).getTime();
  const X = (k) => pl + (W - pl - pr) * ((parseKey(k).getTime() - t0) / Math.max(1, t1 - t0));
  const Y = (v) => pt + (H - pt - pb) * (1 - (v - mn) / (mx - mn));
  const line = pts.map(x => `${X(x.k).toFixed(1)},${Y(x.v).toFixed(1)}`).join(" ");
  const last = pts[pts.length - 1];
  const area = `${X(pts[0].k).toFixed(1)},${H - pb} ${line} ${X(last.k).toFixed(1)},${H - pb}`;
  return `<svg viewBox="0 0 ${W} ${H}" class="line-chart" role="img" aria-label="Weight trend from ${pts[0].v} to ${last.v} kg">
    ${[0, 0.5, 1].map(f => { const v = mn + (mx - mn) * f; const y = Y(v).toFixed(1); return `<line x1="${pl}" x2="${W - pr}" y1="${y}" y2="${y}" class="grid"/><text x="${pl - 6}" y="${(+y + 3.5).toFixed(1)}" class="axis" text-anchor="end">${v.toFixed(1)}</text>`; }).join("")}
    ${target ? `<line x1="${pl}" x2="${W - pr}" y1="${Y(target).toFixed(1)}" y2="${Y(target).toFixed(1)}" class="target"/><text x="${W - pr}" y="${(Y(target) - 4).toFixed(1)}" class="tlabel" text-anchor="end">Target ${target} kg</text>` : ""}
    <polygon points="${area}" class="area"/><polyline points="${line}" class="line"/>
    ${pts.map((x, i) => `<circle cx="${X(x.k).toFixed(1)}" cy="${Y(x.v).toFixed(1)}" r="${i === pts.length - 1 ? 5 : 2.8}" class="${i === pts.length - 1 ? "end" : "pt"}"><title>${esc(fmtShort(x.k))}: ${x.v} kg</title></circle>`).join("")}
    <text x="${pl}" y="${H - 6}" class="axis">${esc(fmtShort(pts[0].k))}</text><text x="${W - pr}" y="${H - 6}" class="axis" text-anchor="end">${esc(fmtShort(last.k))}</text></svg>`;
}
function viewHealth() {
  const p = S.profile; const t = today(); const hk = ui.healthDay > t ? t : ui.healthDay; const d = day(hk); const isToday = hk === t;
  const n = ui.range; const week = Array.from({ length: n }, (_, i) => addDays(t, i - (n - 1)));
  const cols = `grid-template-columns:repeat(${n},minmax(0,1fr));gap:${n > 7 ? 2 : 6}px`;
  const val = (k, key) => (S.days[k] || {})[key] || 0;
  const avgOf = (key) => { const vals = week.map(k => val(k, key)).filter(v => v > 0); return vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : 0; };
  const bars = (key, goal, color, fmt) => {
    const max = Math.max(goal, ...week.map(k => val(k, key))) || 1;
    return `<div class="chart"><div class="bars" style="${cols}" role="img" aria-label="${key} for the last ${n} days">${week.map(k => { const v = val(k, key); return `<button class="bar ${k === hk ? "sel" : ""}" data-act="hpick" data-v="${k}" title="${esc(fmtShort(k))}: ${fmt(v)}" aria-label="${esc(fmtShort(k))}: ${fmt(v)}. Open this day"><span class="bv num">${v && n <= 7 ? fmt(v) : ""}</span><span class="fill" style="height:${(v / max * 100).toFixed(0)}%;background:${color};${!goal || v >= goal ? "" : "opacity:.5"}"></span></button>`; }).join("")}</div>
      <div class="goal-wrap">${goal ? `<span class="goal-line" style="bottom:${(goal / max * 100).toFixed(1)}%" aria-hidden="true"></span>` : ""}</div></div>
      <div class="daylbls" style="${cols}">${week.map((k, i) => `<span class="${k === t ? "is-today" : ""}">${n <= 7 ? (k === t ? "Today" : WD[parseKey(k).getDay()]) : (i % 7 === (n - 1) % 7 ? parseKey(k).getDate() : "")}</span>`).join("")}</div>`;
  };
  const head = (title, key, unit, fmt) => { const a = avgOf(key); return `<div class="section-head"><h2>${title}</h2><span class="small muted num">${a ? `avg ${fmt(a)}` : unit}</span></div>`; };
  const lw = latestWeight(); const wpts = weights(ui.wRange); const bmi = bmiOf(lw && lw.v);
  const first = wpts[0]; const change = lw && first && first.k !== lw.k ? lw.v - first.v : null;
  return `<header class="top"><div><div class="eyebrow">Health</div><h1>${isToday ? "Log today" : `Log ${esc(fmtShort(hk) === "Yesterday" ? "yesterday" : fmtShort(hk))}`}</h1></div></header>
  <div class="stack">
    <div class="daynav"><button class="icon-btn" data-act="hday" data-v="-1" aria-label="Previous day">‹</button>
      <div class="daynav-mid"><b>${esc(fmtLong(hk))}</b>${isToday ? "" : `<button class="link" data-act="hpick" data-v="${t}">Back to today</button>`}</div>
      <button class="icon-btn" data-act="hday" data-v="1" aria-label="Next day" ${isToday ? "disabled" : ""}>›</button></div>
    <section class="card"><div class="section-head"><div class="title-ic">${ic("water", "water")}<h2>Water</h2></div><span class="small muted">Tap × to remove an entry</span></div>${waterBlock(hk, true)}</section>
    <section class="card"><div class="title-ic">${ic("body", "moon")}<h2>Sleep, steps & mood</h2></div>
      ${stepper("Sleep", `${isToday ? "Last night" : "The night before"} · goal ${p.sleepGoal} h`, "sleep", d.sleep || 0, " h")}
      <div class="chips" role="group" aria-label="Set sleep hours">${[5, 6, 7, 7.5, 8, 9].map(v => `<button class="chip" data-act="sleepset" data-v="${v}" aria-pressed="${d.sleep === v}">${v} h</button>`).join("")}</div>
      <hr class="sep">
      <form class="logrow" data-form="steps"><div class="name"><h3>Steps</h3><span class="small muted">Goal ${p.stepsGoal.toLocaleString()}</span></div>
        <div class="row"><input type="number" id="steps-input" inputmode="numeric" min="0" max="100000" value="${d.steps || ""}" placeholder="0" style="width:100px" aria-label="Steps"><button class="btn">Save</button></div></form>
      <hr class="sep">
      <div class="moods">${MOODS.map((m, i) => `<button class="mood" data-act="mood" data-v="${i + 1}" aria-pressed="${d.mood === i + 1}"><b>${i + 1}</b>${m}</button>`).join("")}</div></section>
    <section class="card"><div class="section-head"><div class="title-ic">${ic("body", "scale")}<h2>Weight & body</h2></div>
        <div class="seg" role="group" aria-label="Range">${[[30, "30 d"], [90, "90 d"]].map(([v, l]) => `<button data-act="wrange" data-v="${v}" aria-pressed="${ui.wRange === v}">${l}</button>`).join("")}</div></div>
      <form class="row" data-form="weight"><input type="number" id="wt-input" inputmode="decimal" min="20" max="300" step="0.1" value="${d.weight || ""}" placeholder="${lw ? lw.v : "e.g. 68.5"}" style="flex:1" aria-label="Weight in kg for ${esc(fmtShort(hk))}"><span class="muted">kg</span><button class="btn primary">Save</button></form>
      <div class="body-stats">
        <div class="stat"><b class="num">${lw ? lw.v : "–"}</b><span>Latest kg</span></div>
        <div class="stat"><b class="num">${change == null ? "–" : `${change > 0 ? "+" : ""}${change.toFixed(1)}`}</b><span>${ui.wRange}-day change</span></div>
        <div class="stat"><b class="num">${bmi ? bmi.b.toFixed(1) : "–"}</b><span>${bmi ? `BMI <span class="bmi-tag ${bmi.cat === "Healthy" ? "ok" : "hi"}">${bmi.cat}</span>` : (p.heightCm ? "BMI" : "Add height for BMI")}</span></div>
      </div>
      ${lineChart(wpts, p.targetKg)}
      ${lw && p.targetKg ? `<p class="small muted" style="margin:0">${Math.abs(lw.v - p.targetKg) < 0.05 ? "You're at your target weight." : `${Math.abs(lw.v - p.targetKg).toFixed(1)} kg to ${lw.v > p.targetKg ? "lose" : "gain"} to reach ${p.targetKg} kg.`} BMI is a rough guide only.</p>` : ""}
    </section>
    <div class="row between"><h2>Trends</h2><div class="seg" role="group" aria-label="Range" style="min-width:180px">${[[7, "7 days"], [30, "30 days"]].map(([v, l]) => `<button data-act="range" data-v="${v}" aria-pressed="${ui.range === v}">${l}</button>`).join("")}</div></div>
    <p class="small muted" style="margin:-6px 0 0">Dashed line is your goal. Faded bars missed it. Tap a bar to open that day.</p>
    <section class="card">${head("Water", "waterMl", "litres", v => fmtL(v))}${bars("waterMl", p.waterGoalMl, "var(--water)", v => (v / 1000).toFixed(1).replace(/\.0$/, ""))}</section>
    <section class="card">${head("Sleep", "sleep", "hours", v => `${v.toFixed(1)} h`)}${bars("sleep", p.sleepGoal, "var(--sleep)", v => v)}</section>
    <section class="card">${head("Steps", "steps", "steps", v => Math.round(v).toLocaleString())}${bars("steps", p.stepsGoal, "var(--steps)", v => v >= 1000 ? (v / 1000).toFixed(1) + "k" : v)}</section>
    <section class="card">${head("Mood", "mood", "out of 5", v => `${v.toFixed(1)} / 5`)}${bars("mood", 0, "var(--coral)", v => v)}</section>
    <section class="card"><h2>Your goals</h2>
      <form class="goalgrid" data-form="goals">
        <label>Water goal (litres)<input type="number" id="g-water" min="0.5" max="8" step="0.25" value="${p.waterGoalMl / 1000}"></label>
        <label>Water reminder adds (ml)<input type="number" id="g-cup" min="50" max="1500" step="50" value="${p.cupMl}"></label>
        <label>Sleep (hours)<input type="number" id="g-sleep" min="4" max="12" step="0.5" value="${p.sleepGoal}"></label>
        <label>Steps<input type="number" id="g-steps" min="1000" max="40000" step="500" value="${p.stepsGoal}"></label>
        <label>Height (cm)<input type="number" id="g-height" min="100" max="250" step="1" value="${p.heightCm || ""}" placeholder="e.g. 170"></label>
        <label>Target weight (kg)<input type="number" id="g-target" min="20" max="300" step="0.5" value="${p.targetKg || ""}" placeholder="optional"></label>
        <label style="grid-column:1/-1"><button class="btn primary">Save goals</button></label>
      </form></section>
  </div>`;
}

function viewTasks() {
  const b = taskBuckets(); const f = ui.taskFilter;
  const labels = [...new Set(S.tasks.filter(x => !x.done && x.label).map(x => x.label))].sort();
  if (ui.label && !labels.includes(ui.label)) ui.label = "";
  const list = ui.label ? b[f].filter(x => x.label === ui.label) : b[f];
  let listHtml = "";
  if (f === "upcoming") {
    const groups = []; for (const x of list) { const g = x.due || ""; if (!groups.length || groups[groups.length - 1].g !== g) groups.push({ g, items: [] }); groups[groups.length - 1].items.push(x); }
    listHtml = groups.map(gr => `<li class="group-h">${esc(gr.g ? fmtShort(gr.g) : "No date")}</li>${gr.items.map(x => taskItem(x, !!gr.g)).join("")}`).join("");
  } else listHtml = list.map(x => taskItem(x, f === "today")).join("");
  const empties = { today: "Nothing due today. Enjoy it, or plan ahead above.", upcoming: "No upcoming tasks. Add one with a date like “tomorrow” or “fri”.", done: "Finished tasks show up here for 30 days." };
  return `<header class="top"><div><div class="eyebrow">Tasks</div><h1>${b.today.length ? `${b.today.length} due today` : "All clear"}</h1></div></header>
  <div class="stack">
    <div class="card">
      ${addForm("task-title", "task", "e.g. Gym every mon 7am #health", "New task")}
      <details class="help"><summary>What can I type?</summary>
        <p class="small muted">Dates: “tomorrow”, “fri”, “15 dec”, “in 3 days”, “next week”. Times: “6pm”, “18:30”, “tonight”. Repeats: “every day”, “every weekday”, “every mon”, “monthly”. Priority: p1 (urgent) to p4. Labels: #work, #home. Tap any task later to change it.</p></details>
    </div>
    <div class="seg" role="group" aria-label="Show">${[["today", `Today ${b.today.length || ""}`], ["upcoming", `Upcoming ${b.upcoming.length || ""}`], ["done", "Done"]].map(([k, l]) => `<button data-act="tf" data-v="${k}" aria-pressed="${f === k}">${l.trim()}</button>`).join("")}</div>
    ${labels.length ? `<div class="chips" role="group" aria-label="Filter by label">${labels.map(l => `<button class="chip" data-act="label" data-v="${esc(l)}" aria-pressed="${ui.label === l}">#${esc(l)}</button>`).join("")}</div>` : ""}
    <section class="card">${f === "today" ? overdueBar(b) : ""}${list.length ? `<ul class="tasks">${listHtml}</ul>` : `<div class="empty">${ui.label ? `No tasks with #${esc(ui.label)} here.` : empties[f]}</div>`}
      ${f === "done" && list.length ? `<button class="btn ghost" data-act="cleardone">Clear finished tasks</button>` : ""}</section>
  </div>`;
}

function skillSection() {
  const p = S.profile; const d = day(); const t = today();
  if (!p.skill) return `<form class="card" data-form="skill"><div class="title-ic">${ic("skill", "clock")}<h2>Daily skill practice</h2></div>
      <p class="small muted" style="margin:0">A timed habit for something you're learning. You'll get a timer, a streak and notes.</p>
      <label class="field" for="skill-name">Skill<input type="text" id="skill-name" placeholder="e.g. Spanish, guitar, coding" maxlength="60" autocomplete="off"></label>
      <div class="chips">${["Spanish", "Guitar", "Coding", "Drawing", "Public speaking", "Typing"].map(s => `<button type="button" class="chip" data-act="pickskill" data-v="${s}">${s}</button>`).join("")}</div>
      <label class="field" for="skill-goal">Minutes per day<select id="skill-goal">${[10, 15, 20, 30, 45, 60].map(m => `<option ${m === 20 ? "selected" : ""}>${m}</option>`).join("")}</select></label>
      <button class="btn primary">Start building this skill</button></form>`;
  const last14 = Array.from({ length: 14 }, (_, i) => addDays(t, i - 13));
  const lvl = (m) => !m ? "" : m >= p.skillGoal ? "l3" : m >= p.skillGoal / 2 ? "l2" : "l1";
  const total = Object.values(S.days).reduce((a, x) => a + (x.skillMin || 0), 0);
  const notes = Object.entries(S.days).flatMap(([k, x]) => (x.notes || []).map((n, i) => ({ ...n, k, i }))).sort((a, b) => (b.at || 0) - (a.at || 0)).slice(0, 6);
  const pc = clamp(d.skillMin / p.skillGoal, 0, 1); const left = Math.max(0, p.skillGoal - d.skillMin); const streak = skillStreak();
  return `<section class="card"><div class="section-head"><div class="title-ic">${ic("skill", "clock")}<h2>${esc(p.skill)}</h2></div>${streak ? `<span class="small num" style="color:var(--coral-text);font-weight:800">${streak}-day streak</span>` : ""}</div>
      <div class="timer num ${timer.running ? "running" : ""}" id="timer" role="timer" aria-label="Practice timer">${fmtClock(timerMs())}</div>
      <p class="small muted" style="margin:-6px 0 0;text-align:center">${left ? `${left} min to today's goal. You'll hear a chime when you get there.` : "Today's goal is done. Anything more is a bonus."}</p>
      <div class="row" style="justify-content:center">
        <button class="btn primary big" data-act="timer-toggle">${timer.running ? "Pause" : timerMs() > 0 ? "Resume" : "Start"}</button>
        <button class="btn big" data-act="timer-finish" ${timerMs() < 1000 ? "disabled" : ""}>Finish & log</button>
        ${timerMs() > 0 && !timer.running ? '<button class="btn ghost" data-act="timer-reset">Reset</button>' : ""}
      </div>
      <div class="row between small"><span class="muted">Today</span><span class="num">${d.skillMin} of ${p.skillGoal} min</span></div>
      <div class="progress" role="progressbar" aria-valuemin="0" aria-valuemax="${p.skillGoal}" aria-valuenow="${d.skillMin}" aria-label="Skill minutes today"><span style="width:${(pc * 100).toFixed(0)}%"></span></div>
      <div class="row small"><span class="muted">No timer?</span>${[5, 10, 15, 30].map(m => `<button class="chip" data-act="addmin" data-v="${m}">+${m} min</button>`).join("")}</div>
      ${ui.noteOpen ? `<form class="stack" data-form="note"><label class="field" for="note-text">What did you learn?<textarea id="note-text" placeholder="One line is enough. e.g. Learned past tense of -ar verbs"></textarea></label><div class="row"><button class="btn primary">Save note</button><button type="button" class="btn ghost" data-act="skipnote">Skip</button></div></form>` : ""}
      <hr class="sep">
      <div class="section-head"><h3>Last 14 days</h3><span class="small muted num">${(total / 60).toFixed(1)} h in total</span></div>
      <div class="heat">${last14.map(k => `<span class="${lvl((S.days[k] || {}).skillMin)}" title="${esc(fmtShort(k))}: ${(S.days[k] || {}).skillMin || 0} min"></span>`).join("")}</div>
      <div class="row between small muted"><span>${esc(fmtShort(last14[0]))}</span><span class="legend"><span class="sw"></span>none <span class="sw l1"></span>some <span class="sw l3"></span>goal</span><span>Today</span></div>
      ${notes.length ? `<hr class="sep"><h3>Notes</h3><ul class="notes">${notes.map(n => `<li><div class="note-row"><div><div>${esc(n.text)}</div><div class="small muted num">${esc(fmtShort(n.k))}${n.min ? ` · ${n.min} min` : ""}</div></div><button class="del" data-act="delnote" data-k="${n.k}" data-i="${n.i}" aria-label="Delete note">×</button></div></li>`).join("")}</ul>` : ""}
      <details class="help"><summary>Skill settings</summary>
        <form class="goalgrid" data-form="skillset" style="margin-top:8px"><label>Skill<input type="text" id="s-name" value="${esc(p.skill)}" maxlength="60"></label><label>Minutes per day<input type="number" id="s-goal" min="5" max="240" step="5" value="${p.skillGoal}"></label>
        <label style="grid-column:1/-1"><button class="btn">Save</button></label></form></details>
    </section>`;
}
function viewHabits() {
  const t = today(); const all = S.profile.habits; const todays = all.filter(h => habitScheduled(h, t)); const other = all.filter(h => !habitScheduled(h, t));
  const done = todays.filter(h => habitDone(h, t)).length;
  const last7 = Array.from({ length: 7 }, (_, i) => addDays(t, i - 6));
  const row = (h) => {
    const st = habitStreak(h); const on = habitDone(h, t); const sched = habitScheduled(h, t);
    return `<li class="habit" style="--hc:${habitColor(h)}">
      ${sched ? `<button class="hcheck" data-act="habit" data-id="${esc(h.id)}" data-k="${t}" aria-pressed="${on}" aria-label="${on ? "Undo" : "Done"}: ${esc(h.name)}"></button>` : `<span class="hcheck" style="opacity:.35" aria-hidden="true"></span>`}
      <button class="hbody" data-act="hopen" data-id="${esc(h.id)}" aria-label="Open ${esc(h.name)}"><span class="hname">${esc(h.name)}</span>
        <span class="hdots" aria-hidden="true">${last7.map(k => `<i class="hdot ${!habitScheduled(h, k) ? "off" : habitDone(h, k) ? "on" : ""} ${k === t ? "today" : ""}"></i>`).join("")}</span></button>
      <span class="hstreak num">${st}<small>day streak</small></span></li>`;
  };
  return `<header class="top"><div><div class="eyebrow">Habits</div><h1>${todays.length ? `${done} of ${todays.length} done today` : "Build your habits"}</h1></div></header>
  <div class="stack">
    ${todays.length ? `<ul class="habits">${todays.map(row).join("")}</ul>` : ""}
    ${other.length ? `<h3 class="muted" style="margin-top:4px">Not scheduled today</h3><ul class="habits">${other.map(row).join("")}</ul>` : ""}
    <form class="card" data-form="habit-add"><div class="title-ic">${ic("habit", "habits")}<h2>Add a habit</h2></div>
      <div class="addbar"><input type="text" id="habit-name" placeholder="e.g. Meditate 10 min" maxlength="50" autocomplete="off" aria-label="New habit"><button class="btn coral">Add</button></div>
      <div class="chips">${HABIT_IDEAS.filter(n => !all.some(h => h.name.toLowerCase() === n.toLowerCase())).map(n => `<button type="button" class="chip" data-act="hquick" data-v="${esc(n)}">+ ${esc(n)}</button>`).join("")}</div>
      <p class="small muted" style="margin:0">Tap a habit's name to change its days, colour, or see its calendar.</p></form>
    ${skillSection()}
  </div>`;
}

function journalListHtml(q) {
  const ql = (q || "").trim().toLowerCase();
  const ks = Object.keys(S.days).filter(k => hasJournal(S.days[k])).sort().reverse();
  const items = ks.filter(k => { if (!ql) return true; const j = S.days[k].journal; return ((j.text || "") + " " + (j.good || []).join(" ")).toLowerCase().includes(ql); }).slice(0, 60);
  if (!items.length) return `<div class="empty">${ql ? "No entries match your search." : "Your entries will show up here."}</div>`;
  return `<ul class="jlist">${items.map(k => { const d = S.days[k]; const j = d.journal; const dt = parseKey(k); const snip = (j.text || (j.good || []).filter(Boolean).join(" · ")).replace(/\s+/g, " ");
    return `<li><button data-act="jpick" data-v="${k}"><span class="jdate"><b class="num">${dt.getDate()}</b><span>${esc(dt.toLocaleString(undefined, { month: "short" }))}</span></span>
      <span class="jsnip"><span class="small muted">${esc(fmtShort(k))}${d.mood ? ` · <span class="jmood">${MOODS[d.mood - 1]}</span>` : ""}</span><span class="t">${esc(snip)}</span></span></button></li>`; }).join("")}</ul>`;
}
function viewJournal() {
  const t = today(); const jk = ui.jDay > t ? t : ui.jDay; const d = day(jk); const j = d.journal || {}; const good = j.good || [];
  const count = Object.keys(S.days).filter(k => hasJournal(S.days[k])).length;
  return `<header class="top"><div><div class="eyebrow">Journal</div><h1>${jk === t ? "How was today?" : esc(fmtShort(jk))}</h1></div>${count ? `<span class="small muted num" style="margin-top:8px">${count} entr${count === 1 ? "y" : "ies"}</span>` : ""}</header>
  <div class="stack">
    <div class="daynav"><button class="icon-btn" data-act="jday" data-v="-1" aria-label="Previous day">‹</button>
      <div class="daynav-mid"><b>${esc(fmtLong(jk))}</b>${jk === t ? "" : `<button class="link" data-act="jpick" data-v="${t}">Back to today</button>`}</div>
      <button class="icon-btn" data-act="jday" data-v="1" aria-label="Next day" ${jk === t ? "disabled" : ""}>›</button></div>
    <section class="card"><h2>Mood</h2>
      <div class="moods">${MOODS.map((m, i) => `<button class="mood" data-act="mood" data-k="${jk}" data-v="${i + 1}" aria-pressed="${d.mood === i + 1}"><b>${i + 1}</b>${m}</button>`).join("")}</div></section>
    <section class="card"><h2>3 good things</h2>
      <div class="good3">${[0, 1, 2].map(i => `<label><span class="n">${i + 1}</span><input type="text" class="jgood" id="jg${i}" data-k="${jk}" value="${esc(good[i] || "")}" maxlength="140" placeholder="${["Something that went well", "Someone you're thankful for", "A small win"][i]}" autocomplete="off"></label>`).join("")}</div></section>
    <section class="card"><label class="field" for="j-text"><span style="font-size:1.12rem;font-family:var(--display);font-weight:700;color:var(--fg)">Notes</span>
      <textarea id="j-text" data-k="${jk}" rows="6" placeholder="What happened today? What did you learn? What's on your mind?">${esc(j.text || "")}</textarea></label>
      <div class="jstatus" id="j-status" aria-live="polite">${j.at ? `Saved ${new Date(j.at).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}` : "Saves as you type."}</div></section>
    <section class="card"><div class="section-head"><h2>Past entries</h2></div>
      <input type="search" id="j-search" placeholder="Search your journal" value="${esc(ui.jq)}" aria-label="Search your journal" autocomplete="off">
      <div id="j-list">${journalListHtml(ui.jq)}</div></section>
  </div>`;
}

/* ---------- weekly review + settings ---------- */
function weekStats(startKey, upto) {
  const p = S.profile; const keys = [];
  for (let i = 0; i < 7; i++) { const k = addDays(startKey, i); if (k > upto) break; keys.push(k); }
  const ds = keys.map(k => S.days[k] || {});
  const avg = (f) => { const v = ds.map(f).filter(x => x > 0); return v.length ? v.reduce((a, b) => a + b, 0) / v.length : 0; };
  let hs = 0, hd = 0; keys.forEach(k => habitsFor(k).forEach(h => { hs++; if (habitDone(h, k)) hd++; }));
  const ws = keys.map(k => (S.days[k] || {}).weight).filter(Boolean);
  return {
    days: keys.length, tasks: ds.reduce((a, d) => a + (d.tasksDone || 0), 0),
    skillMin: ds.reduce((a, d) => a + (d.skillMin || 0), 0), skillDays: ds.filter(d => (d.skillMin || 0) >= p.skillGoal).length,
    waterDays: ds.filter(d => (d.waterMl || 0) >= p.waterGoalMl).length,
    sleep: avg(d => d.sleep || 0), water: avg(d => d.waterMl || 0), steps: avg(d => d.steps || 0), mood: avg(d => d.mood || 0),
    habits: hs ? hd / hs : 0, journal: ds.filter(hasJournal).length, weight: ws.length ? ws[ws.length - 1] : 0,
  };
}
const notifSupport = () => ("Notification" in window) ? Notification.permission : "unsupported";
const isStandalone = () => matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
const isIOS = () => /iphone|ipad|ipod/i.test(navigator.userAgent);
function notifBlock() {
  const st = notifSupport(); const on = S.profile.notify && st === "granted";
  if (st === "unsupported") return `<p class="small muted" style="margin:0">${isIOS() && !isStandalone() ? "On iPhone, add Thrive to your Home Screen first (Safari → Share → Add to Home Screen). Then you can turn on notifications here." : "This browser doesn't support notifications."}</p>`;
  if (st === "denied") return `<p class="small muted" style="margin:0">Notifications are blocked for this site. Allow them in your browser's site settings, then come back here.</p>`;
  return `<div class="switch"><span>Notifications<br><span class="small muted">${on ? "On. You'll get reminders while Thrive is open in the background." : "Get reminders even when you're in another app or tab."}</span></span>
    <button type="button" class="btn ${on ? "" : "primary"}" data-act="notify">${on ? "Turn off" : "Turn on"}</button></div>`;
}
function syncBlock() {
  const s = window.ThriveSync; if (!s) return ""; // only shown once firebase-config.js is filled in
  const when = (ts) => ts ? new Date(ts).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }) : "not yet";
  let body;
  if (!s.ready) body = `<p class="small muted" style="margin:0">Connecting…</p>`;
  else if (!s.user) body = `<p class="small muted" style="margin:0">Sign in to back up your data to the cloud and use Thrive on your phone and computer with the same data.</p><button class="btn primary" data-act="sync-in">Sign in with Google</button>`;
  else body = `<p class="small" style="margin:0"><span class="dot on"></span> Signed in as <b>${esc(s.user.email)}</b><br><span class="muted">Last synced: ${esc(when(s.lastSync))}</span></p>
    <div class="row"><button class="btn" data-act="sync-now">Sync now</button><button class="btn ghost" data-act="sync-out">Sign out</button></div>`;
  return `<section class="card"><h2>Cloud sync</h2>${body}${s.error ? `<p class="small warn-text" style="margin:0">${esc(s.error)}</p>` : ""}</section>`;
}
function viewMe() {
  const t = today(); const p = S.profile; const r = p.rem;
  const dow = (parseKey(t).getDay() + 6) % 7; const mon = addDays(t, -dow);
  const cur = weekStats(mon, t); const prev = weekStats(addDays(mon, -7), addDays(mon, -1));
  const row = (label, now, before, fmt, lowerBetter) => {
    let cls = "", arrow = "";
    if (before > 0 && now > 0) { const diff = now - before; if (Math.abs(diff) > 0.05) { cls = (diff > 0) !== !!lowerBetter ? "up" : "down"; arrow = diff > 0 ? "▲" : "▼"; } }
    return `<div class="r"><span>${label}</span><span class="prev num">last week ${before ? fmt(before) : "–"}</span><span class="now num ${cls}">${now ? fmt(now) : "–"} <small aria-hidden="true">${arrow}</small></span></div>`;
  };
  const lines = [];
  if (p.habits.length) lines.push(`You completed ${pct(cur.habits)} of your habits.`);
  lines.push(`You reached your water goal on ${cur.waterDays} of ${cur.days} days and finished ${cur.tasks} task${cur.tasks === 1 ? "" : "s"}.`);
  if (p.skill) lines.push(`You practised ${p.skill} for ${cur.skillMin} min.`);
  if (cur.sleep) lines.push(cur.sleep < p.sleepGoal - 0.5 ? `Sleep is averaging ${cur.sleep.toFixed(1)} h, under your ${p.sleepGoal} h goal.` : `Sleep is averaging ${cur.sleep.toFixed(1)} h. Keep it up.`);
  if (cur.journal) lines.push(`You wrote in your journal ${cur.journal} time${cur.journal === 1 ? "" : "s"}.`);
  const opt = (v, label) => `<option value="${v}" ${r.waterEvery === v ? "selected" : ""}>${label}</option>`;
  const firstDay = Object.keys(S.days).sort()[0] || t;
  const since = p.lastBackup || parseKey(firstDay).getTime();
  const backupOld = hasData() && Date.now() - since > 14 * 86400000;
  return `<header class="top"><div><div class="eyebrow">Week of ${esc(parseKey(mon).toLocaleDateString(undefined, { day: "numeric", month: "long" }))}</div><h1>${shownName() ? `${esc(shownName())}'s week` : "Your week"}</h1>
      <div class="saveline" id="saveline">${saveLineHtml()}</div></div></header>
  <div class="stack">
    ${syncBlock()}
    <form class="card" data-form="profile"><h2>You</h2>
      <div class="me-row"><button type="button" class="avatar big ${p.photo || p.avatar ? "has" : ""}" data-act="photo" aria-label="Change profile picture">${avatarInner()}</button>
        <div><b style="font-family:var(--display);font-size:1.15rem">${esc(shownName() || "No nickname yet")}</b><br><button type="button" class="link" data-act="photo">${p.photo || p.avatar ? "Change picture" : "Add a picture"}</button></div></div>
      <label class="field" for="m-nick">Nickname<input type="text" id="m-nick" value="${esc(p.nick)}" maxlength="30" placeholder="e.g. Sunshine" autocomplete="off"></label>
      <div class="chips">${NICKS.slice(0, 8).map(n => `<button type="button" class="chip" data-act="nickpick" data-t="#m-nick" data-v="${esc(n)}" aria-pressed="${p.nick === n}">${esc(n)}</button>`).join("")}</div>
      <label class="switch" for="m-daily"><span>A new cute nickname every day</span><input type="checkbox" id="m-daily" ${p.nickDaily ? "checked" : ""}></label>
      <label class="field" for="m-name">Your real name <span class="small muted">(optional)</span><input type="text" id="m-name" value="${esc(p.name)}" maxlength="40" autocomplete="given-name"></label>
      <div class="field">Appearance<div class="seg" role="group" aria-label="Appearance">${[["system", "Auto"], ["light", "Light"], ["dark", "Dark"]].map(([v, l]) => `<button type="button" data-act="theme" data-v="${v}" aria-pressed="${p.theme === v}">${l}</button>`).join("")}</div></div>
      <button class="btn primary">Save</button></form>
    <section class="card"><p class="summary">${lines.map(esc).join(" ")}</p></section>
    <section class="card"><div class="section-head"><h2>This week vs last</h2><span class="small muted">${cur.days} of 7 days so far</span></div>
      <div class="review">
        ${p.habits.length ? row("Habits done", cur.habits, prev.habits, v => pct(v)) : ""}
        ${row("Avg water", cur.water, prev.water, v => fmtL(v))}
        ${row("Avg sleep", cur.sleep, prev.sleep, v => `${v.toFixed(1)} h`)}
        ${row("Avg steps", cur.steps, prev.steps, v => Math.round(v).toLocaleString())}
        ${row("Avg mood", cur.mood, prev.mood, v => `${v.toFixed(1)} / 5`)}
        ${row("Tasks done", cur.tasks, prev.tasks, v => v)}
        ${p.skill ? row("Skill practice", cur.skillMin, prev.skillMin, v => `${v} min`) : ""}
        ${cur.weight || prev.weight ? row("Weight", cur.weight, prev.weight, v => `${v} kg`, p.targetKg ? p.targetKg < (prev.weight || cur.weight) : false) : ""}
        ${row("Journal entries", cur.journal, prev.journal, v => v)}
      </div></section>
    <form class="card" data-form="rem"><h2>Reminders</h2>
      <label class="switch" for="r-on"><span>Show reminders in the app</span><input type="checkbox" id="r-on" ${r.on ? "checked" : ""}></label>
      <div class="goalgrid">
        <label>Water reminder<select id="r-water">${opt(0, "Off")}${opt(60, "Every hour")}${opt(90, "Every 1.5 h")}${opt(120, "Every 2 h")}${opt(180, "Every 3 h")}</select></label>
        <label>Skill reminder at<input type="time" id="r-skill" value="${esc(r.skillAt)}"></label>
        <label>I wake up at<input type="time" id="r-wake" value="${esc(r.wake)}"></label>
        <label>I go to bed at<input type="time" id="r-bed" value="${esc(r.bed)}"></label>
      </div>
      <button class="btn primary">Save reminders</button>
      <hr class="sep">
      ${notifBlock()}
      <p class="small muted" style="margin:0">Browsers can't send reminders once Thrive is fully closed. Keep it open in a tab, or installed and in the background.</p></form>
    ${!isStandalone() && (deferredInstall || isIOS()) ? `<section class="card"><h2>Install Thrive</h2>
      ${deferredInstall ? `<p class="small muted" style="margin:0">Add Thrive to your home screen or desktop. It opens in its own window and works offline.</p><button class="btn primary" data-act="install">Install app</button>`
        : `<p class="small muted" style="margin:0">In Safari, tap Share, then <b>Add to Home Screen</b>. Thrive will open like an app and work offline.</p>`}</section>` : ""}
    <section class="card"><h2>Backup</h2>
      <p class="small muted" style="margin:0">Your data lives only in this browser. Last backup: <b class="${backupOld ? "warn-text" : ""}">${esc(ago(p.lastBackup))}</b>${backupOld ? ". It's a good time to make one." : "."} To move to another device, download a backup here and restore it there.</p>
      <div class="row"><button class="btn ${backupOld ? "primary" : ""}" data-act="export">Download backup</button>
        <label class="btn" for="import-file" tabindex="0" role="button">Restore from backup</label>
        <input type="file" id="import-file" accept="application/json,.json" hidden></div>
    </section>
    <p class="small muted kbd-hint">Keyboard: <kbd>N</kbd> new task, <kbd>1</kbd>–<kbd>6</kbd> switch tabs, <kbd>W</kbd> add water, <kbd>Esc</kbd> close.</p>
  </div>`;
}

/* ---------- reminders ---------- */
const minsOf = (hm) => { const [h, m] = String(hm || "0:0").split(":").map(Number); return (h || 0) * 60 + (m || 0); };
const DISMISS_KEY = () => "daybook-dismissed-" + today();
const NOTIFIED_KEY = () => "daybook-notified-" + today();
let dismissed = new Set(); let notified = new Set();
function loadDismissed() {
  try { dismissed = new Set(JSON.parse(lsGet(DISMISS_KEY()) || "[]")); } catch { dismissed = new Set(); }
  try { notified = new Set(JSON.parse(lsGet(NOTIFIED_KEY()) || "[]")); } catch { notified = new Set(); }
}
function dismiss(id) { dismissed.add(id); lsSet(DISMISS_KEY(), JSON.stringify([...dismissed])); }
function dueReminders() {
  const r = S.profile.rem; if (!r.on) return [];
  const now = new Date(); const nowM = now.getHours() * 60 + now.getMinutes(); const t = today(); const d = S.days[t] || {}; const p = S.profile;
  const wake = minsOf(r.wake), bed = minsOf(r.bed); const awake = bed > wake ? nowM >= wake && nowM < bed : nowM >= wake || nowM < bed;
  const out = [];
  for (const x of S.tasks) {
    if (x.done || x.due !== t || !x.time) continue;
    const tm = minsOf(x.time); if (nowM >= tm - 15) out.push({ id: `task-${x.id}-${x.due}`, kind: nowM > tm + 1 ? "Task is late" : "Task coming up", text: `${fmtTime(x.time)} · ${x.title}`, btn: `<button class="btn primary" data-act="toggle" data-id="${esc(x.id)}">Done</button>` });
  }
  if (awake && nowM >= wake + 30 && !d.sleep) out.push({ id: "sleeplog", kind: "Morning check-in", text: "How many hours did you sleep last night?", btn: `<button class="btn primary" data-act="go-health">Log</button>` });
  if (awake && r.waterEvery > 0 && (d.waterMl || 0) < p.waterGoalMl) {
    const wakeTs = new Date(now.getFullYear(), now.getMonth(), now.getDate(), Math.floor(wake / 60), wake % 60).getTime();
    const last = Math.max(d.lastWater || 0, wakeTs);
    if (Date.now() - last >= r.waterEvery * 60000) out.push({ id: "water-" + (d.lastWater || 0), kind: "Water", text: `Time for some water. You're at ${fmtL(d.waterMl)} of ${fmtL(p.waterGoalMl)}.`, btn: `<button class="btn primary" data-act="water" data-v="${p.cupMl}" data-k="${t}">+${p.cupMl} ml</button>` });
  }
  if (p.skill && nowM >= minsOf(r.skillAt) && (d.skillMin || 0) < p.skillGoal && awake && !timer.running) out.push({ id: "skill", kind: "Daily skill", text: `${p.skill}: ${p.skillGoal - (d.skillMin || 0)} min left today.${skillStreak() ? ` Keep your ${skillStreak()}-day streak going.` : ""}`, btn: `<button class="btn primary" data-act="timer-toggle">Start</button>` });
  const left = habitsFor(t).filter(h => !habitDone(h, t));
  if (awake && nowM >= 20 * 60 && left.length) out.push({ id: "habits", kind: "Habits", text: `${left.length} habit${left.length === 1 ? "" : "s"} left today: ${left.slice(0, 3).map(h => h.name).join(", ")}${left.length > 3 ? "…" : ""}`, btn: `<a class="btn primary" href="#habits" style="text-decoration:none">Open</a>` });
  if (awake && nowM >= 21 * 60 && !hasJournal(d)) out.push({ id: "journal", kind: "Journal", text: "Take a minute to write about your day.", btn: `<a class="btn primary" href="#journal" style="text-decoration:none">Write</a>` });
  const toBed = (bed - nowM + 1440) % 1440;
  if (toBed <= 30) out.push({ id: "bed", kind: "Bedtime", text: toBed ? `Bed in ${toBed} min. Put your phone away and wind down.` : "It's bedtime. Good night.", btn: "" });
  return out.filter(x => !dismissed.has(x.id));
}
let bannerSig = "";
function renderBanners() {
  const list = dueReminders().slice(0, 3); const sig = list.map(x => x.id + x.text).join("|");
  if (sig === bannerSig) return; bannerSig = sig;
  $("#banners").innerHTML = list.map(x => `<div class="banner" role="status"><div class="bt"><span class="bk">${esc(x.kind)}</span>${esc(x.text)}</div><div class="ba">${x.btn}<button class="del" data-act="dismiss" data-id="${esc(x.id)}" aria-label="Dismiss reminder">×</button></div></div>`).join("");
}
async function sendNotification(title, body, tag) {
  if (!S.profile.notify || notifSupport() !== "granted") return;
  const opts = { body, tag, icon: "icon-192.png", badge: "icon-192.png" };
  try { const reg = navigator.serviceWorker && await navigator.serviceWorker.getRegistration(); if (reg) await reg.showNotification(title, opts); else new Notification(title, opts); } catch {}
}
function notifyReminders() {
  if (!document.hidden) return;
  for (const x of dueReminders()) {
    if (notified.has(x.id)) continue;
    notified.add(x.id); lsSet(NOTIFIED_KEY(), JSON.stringify([...notified]));
    sendNotification(x.kind, x.text, x.id);
  }
}

/* ---------- render ---------- */
function focusKey() {
  const a = document.activeElement; if (!a || !$("#app").contains(a)) return null;
  if (a.id) return "#" + CSS.escape(a.id);
  const ds = a.dataset || {}; if (!ds.act) return null;
  let k = `[data-act="${ds.act}"]`;
  for (const f of ["id", "v", "k", "d", "i"]) if (ds[f] !== undefined) k += `[data-${f}="${CSS.escape(ds[f])}"]`;
  return k;
}
function render(enter) {
  flushJournal();
  const fk = focusKey();
  const v = { today: viewToday, health: viewHealth, tasks: viewTasks, habits: viewHabits, journal: viewJournal, me: viewMe }[ui.view] || viewToday;
  const app = $("#app"); app.innerHTML = v(); app.classList.toggle("enter", !!enter);
  renderTabs(); renderBanners(); updateTitle();
  if (fk) { const el = document.querySelector(fk); if (el) el.focus({ preventScroll: true }); }
}
let renderQueued = false;
function softRender() {
  const busy = () => (isTyping(document.activeElement) && document.activeElement.value) || $("#sheet").open;
  if (busy()) { if (!renderQueued) { renderQueued = true; setTimeout(function retry() { if (busy()) return setTimeout(retry, 800); renderQueued = false; render(); }, 800); } return; }
  render();
}
function updateTitle() { document.title = timer.running ? `${fmtClock(timerMs())} · ${S.profile.skill || "Practice"} · Thrive` : "Thrive"; }
let toastT;
function toast(msg, opts = {}) {
  const el = $("#toast");
  el.innerHTML = `<span>${esc(msg)}</span>${opts.undo && undoSnap ? '<button data-act="undo">Undo</button>' : ""}`;
  el.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => { el.hidden = true; }, opts.undo ? 6000 : 2400);
}
function celebrate() {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const c = document.createElement("canvas"); c.className = "confetti"; document.body.appendChild(c);
  const dpr = window.devicePixelRatio || 1; const W = c.width = innerWidth * dpr, H = c.height = innerHeight * dpr; const ctx = c.getContext("2d");
  const css = getComputedStyle(document.documentElement); const cols = ["--accent", "--coral", "--water", "--sleep", "--steps"].map(v => css.getPropertyValue(v).trim() || "#0D9488");
  const ps = Array.from({ length: 90 }, () => ({ x: W / 2, y: H * 0.3, vx: (Math.random() - 0.5) * 16 * dpr, vy: (-Math.random() * 13 - 4) * dpr, s: (5 + Math.random() * 5) * dpr, c: cols[Math.random() * cols.length | 0], r: Math.random() * 6, vr: Math.random() * 0.3 }));
  let f = 0;
  (function step() {
    ctx.clearRect(0, 0, W, H);
    for (const p of ps) { p.x += p.vx; p.y += p.vy; p.vy += 0.42 * dpr; p.vx *= 0.99; p.r += p.vr; ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.r); ctx.fillStyle = p.c; ctx.fillRect(-p.s / 2, -p.s / 3, p.s, p.s * 0.6); ctx.restore(); }
    if (++f < 100) requestAnimationFrame(step); else c.remove();
  })();
}

/* ---------- sheets ---------- */
const sheet = () => $("#sheet");
function openSheet(html, focusSel) {
  const s = sheet(); s.innerHTML = `<div class="sheet-body">${html}</div>`;
  if (!s.open) s.showModal();
  const f = focusSel && s.querySelector(focusSel); if (f) setTimeout(() => f.focus(), 30);
}
function closeSheet() { const s = sheet(); if (s.open) s.close(); }
function openEdit(id) {
  const x = S.tasks.find(t => t.id === id); if (!x) return;
  const t = today(); const labels = [...new Set(S.tasks.filter(y => y.label).map(y => y.label))].sort();
  const sel = (v, cur) => (v === cur ? "selected" : "");
  openSheet(`<form data-form="edit" data-id="${esc(x.id)}" class="stack">
    <div class="row between"><h2 id="sheet-title">Edit task</h2><button type="button" class="del" data-act="sheet-close" aria-label="Close">×</button></div>
    <label class="field" for="e-title">Task<input type="text" id="e-title" value="${esc(x.title)}" maxlength="200" required autocomplete="off"></label>
    <div class="field">Date<div class="chips">${[["Today", t], ["Tomorrow", addDays(t, 1)], ["Next week", nextWd("mon")], ["No date", ""]].map(([l, v]) => `<button type="button" class="chip" data-act="setdate" data-v="${v}" aria-pressed="${(x.due || "") === v}">${l}</button>`).join("")}</div>
      <input type="date" id="e-due" value="${esc(x.due || "")}" aria-label="Date"></div>
    <div class="goalgrid">
      <label>Time<input type="time" id="e-time" value="${esc(x.time || "")}"></label>
      <label>Repeat<select id="e-repeat"><option value="" ${sel("", x.repeat || "")}>Doesn't repeat</option>${Object.entries(REPEAT_LABEL).map(([v, l]) => `<option value="${v}" ${sel(v, x.repeat)}>${l}</option>`).join("")}</select></label>
      <label>Priority<select id="e-p">${[1, 2, 3, 4].map(n => `<option value="${n}" ${sel(n, x.p)}>P${n} · ${["Urgent", "High", "Medium", "Normal"][n - 1]}</option>`).join("")}</select></label>
      <label>Label<input type="text" id="e-label" value="${esc(x.label || "")}" list="label-list" placeholder="e.g. work" maxlength="24" autocomplete="off"></label>
    </div>
    <datalist id="label-list">${labels.map(l => `<option value="${esc(l)}">`).join("")}</datalist>
    <div class="row between"><button type="button" class="btn danger" data-act="sheet-del" data-id="${esc(x.id)}">Delete</button>
      <div class="row"><button type="button" class="btn ghost" data-act="sheet-close">Cancel</button><button class="btn primary">Save</button></div></div>
  </form>`, "#e-title");
}
function openHabit(id) {
  const h = S.profile.habits.find(x => x.id === id); if (!h) return;
  const t = today(); const end = t; const start = addDays(end, -34); const lead = (parseKey(start).getDay() + 6) % 7;
  const cells = [];
  for (let i = 0; i < lead; i++) cells.push(`<span class="c blank"></span>`);
  for (let i = 0; i < 35; i++) { const k = addDays(start, i); cells.push(`<span class="c ${!habitScheduled(h, k) ? "off" : habitDone(h, k) ? "on" : ""} ${k === t ? "today" : ""}" title="${esc(fmtShort(k))}">${parseKey(k).getDate()}</span>`); }
  const days = h.days && h.days.length ? h.days : [0, 1, 2, 3, 4, 5, 6];
  openSheet(`<form data-form="habit-edit" data-id="${esc(h.id)}" class="stack" style="--hc:${habitColor(h)}">
    <div class="row between"><h2 id="sheet-title">${esc(h.name)}</h2><button type="button" class="del" data-act="sheet-close" aria-label="Close">×</button></div>
    <div class="stats3"><div class="stat"><b class="num">${habitStreak(h)}</b><span>Current streak</span></div><div class="stat"><b class="num">${habitBest(h)}</b><span>Best streak</span></div><div class="stat"><b class="num">${pct(habitRate(h))}</b><span>Last 30 days</span></div></div>
    <div class="hcal" aria-label="Last 5 weeks">${["M", "T", "W", "T", "F", "S", "S"].map(w => `<span class="wd">${w}</span>`).join("")}${cells.join("")}</div>
    <label class="field" for="he-name">Name<input type="text" id="he-name" value="${esc(h.name)}" maxlength="50" required autocomplete="off"></label>
    <div class="field">Days<div class="daypick">${[1, 2, 3, 4, 5, 6, 0].map(dw => `<button type="button" class="chip" data-act="hdaytoggle" data-v="${dw}" aria-pressed="${days.includes(dw)}">${WD[dw].slice(0, 2)}</button>`).join("")}</div></div>
    <div class="field">Colour<div class="color-pick">${HCOLORS.map((c, i) => `<button type="button" style="--hc:var(${c})" data-act="hcolor" data-v="${i}" aria-pressed="${(h.color || 0) === i}" aria-label="Colour ${i + 1}"></button>`).join("")}</div></div>
    <div class="row between"><button type="button" class="btn danger" data-act="habit-del" data-id="${esc(h.id)}">Delete</button>
      <div class="row"><button type="button" class="btn ghost" data-act="sheet-close">Cancel</button><button class="btn primary">Save</button></div></div>
  </form>`, null);
}
function openName() {
  const p = S.profile;
  openSheet(`<form data-form="name" class="stack"><h2 id="sheet-title">Pick a cute nickname</h2>
    <p class="small muted" style="margin:0">It shows next to your greeting.</p>
    <input type="text" id="n-nick" maxlength="30" placeholder="Type your own, or pick one below" autocomplete="off" value="${esc(p.nick)}" aria-label="Nickname">
    <div class="chips">${NICKS.map(n => `<button type="button" class="chip" data-act="nickpick" data-t="#n-nick" data-v="${esc(n)}" aria-pressed="${p.nick === n}">${esc(n)}</button>`).join("")}</div>
    <label class="switch" for="n-daily"><span>Surprise me with a new one every day</span><input type="checkbox" id="n-daily" ${p.nickDaily ? "checked" : ""}></label>
    <div class="row between"><button type="button" class="btn ghost" data-act="sheet-close">Cancel</button><button class="btn primary">Save</button></div></form>`, "#n-nick");
}
function openPhoto() {
  const p = S.profile;
  openSheet(`<div class="stack"><div class="row between"><h2 id="sheet-title">Profile picture</h2><button type="button" class="del" data-act="sheet-close" aria-label="Close">×</button></div>
    <div class="pic-preview"><span class="avatar xl">${avatarInner()}</span></div>
    <label class="btn primary" for="photo-file" tabindex="0" role="button" style="text-align:center">Upload a photo</label>
    <input type="file" id="photo-file" accept="image/*" hidden>
    <div class="field">Or pick a cute avatar<div class="emoji-grid">${AVATARS.map(a => `<button type="button" data-act="avatar" data-v="${a}" aria-pressed="${!p.photo && p.avatar === a}" aria-label="Avatar ${a}">${a}</button>`).join("")}</div></div>
    ${p.photo || p.avatar ? `<button type="button" class="btn ghost" data-act="photo-clear">Remove picture</button>` : ""}
  </div>`, null);
}
function openWelcome() {
  const p = S.profile;
  openSheet(`<form data-form="welcome" class="stack">
    <div><div class="eyebrow">Welcome to Thrive</div><h2 id="sheet-title" style="font-size:1.55rem">Let's set up your day</h2>
      <p class="small muted" style="margin:6px 0 0">A few quick choices. You can change all of this later.</p></div>
    <label class="field" for="w-name">Pick a cute nickname<input type="text" id="w-name" maxlength="30" placeholder="e.g. Sunshine" autocomplete="off" value="${esc(p.nick)}"></label>
    <div class="chips">${NICKS.slice(0, 6).map(n => `<button type="button" class="chip" data-act="nickpick" data-t="#w-name" data-v="${esc(n)}" aria-pressed="false">${esc(n)}</button>`).join("")}</div>
    <label class="field" for="w-water">Daily water goal<select id="w-water">${[1.5, 2, 2.5, 3, 3.5, 4].map(l => `<option value="${l}" ${l * 1000 === p.waterGoalMl ? "selected" : ""}>${l} litres</option>`).join("")}</select></label>
    <div class="field">Pick habits to start with<div class="chips" id="w-habits">${HABIT_IDEAS.slice(0, 6).map((n, i) => `<button type="button" class="chip" data-act="wpick" data-v="${esc(n)}" aria-pressed="${i < 2}">${esc(n)}</button>`).join("")}</div></div>
    <div class="goalgrid">
      <label>I wake up at<input type="time" id="w-wake" value="${esc(p.rem.wake)}"></label>
      <label>I go to bed at<input type="time" id="w-bed" value="${esc(p.rem.bed)}"></label>
    </div>
    ${window.THRIVE_FIREBASE ? `<div class="welcome-sync"><span class="small muted">Already use Thrive, or want your data backed up?</span><button type="button" class="btn" data-act="sync-in-welcome">Sign in with Google</button></div>` : ""}
    <div class="row between"><button type="button" class="btn ghost" data-act="wskip">Skip for now</button><button class="btn primary big">Get started</button></div>
  </form>`, "#w-name");
}

/* ---------- actions ---------- */
function addTask(text, due, p, fallbackDue) {
  const q = parseQuick(text);
  if (!q.title) { toast("Type what the task is first."); return null; }
  const x = { id: uid(), title: q.title.slice(0, 200), due: due || q.due || fallbackDue || "", time: q.time || "", repeat: q.repeat || "", label: q.label || "", p: Number(p) || q.p, done: false, created: Date.now() };
  S.tasks.push(x);
  const cutoff = Date.now() - 30 * 86400000; S.tasks = S.tasks.filter(t => !t.done || (t.doneAt || 0) > cutoff);
  persist(); return x;
}
function addHabit(name) {
  name = (name || "").trim().slice(0, 50); if (!name) return null;
  if (S.profile.habits.some(h => h.name.toLowerCase() === name.toLowerCase())) { toast("You already have that habit."); return null; }
  const h = { id: uid(), name, days: [], color: S.profile.habits.length % HCOLORS.length, created: today() };
  S.profile.habits.push(h); persist(); return h;
}
function addWater(k, ml) {
  const d = day(k); ml = Math.round(ml);
  d.waterMl = clamp((d.waterMl || 0) + ml, 0, 20000);
  (d.waterLog = d.waterLog || []).push({ at: Date.now(), ml });
  if (k === today()) d.lastWater = Date.now();
  persist();
}
function logSkill(min) { const d = day(); d.skillMin = (d.skillMin || 0) + min; persist(); }
function resetTimer() { timer = { running: false, start: 0, acc: 0 }; ui.chimed = false; saveTimer(); }
function chime() {
  try {
    const ctx = ui.audio; if (!ctx) return; if (ctx.state === "suspended") ctx.resume();
    [[0, 660], [0.18, 880], [0.36, 1046]].forEach(([at, f]) => {
      const o = ctx.createOscillator(), g = ctx.createGain(); o.type = "sine"; o.frequency.value = f; o.connect(g); g.connect(ctx.destination);
      const t0 = ctx.currentTime + at; g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(0.18, t0 + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.6);
      o.start(t0); o.stop(t0 + 0.65);
    });
  } catch {}
}
function afterGoals(before, keepUndo) {
  const after = goalFlags();
  const msg = !before.score && after.score ? "Every goal done today. Amazing!" : !before.habits && after.habits ? "All habits done today!" : !before.water && after.water ? "Water goal reached!" : "";
  if (msg) { celebrate(); buzz([60, 40, 60]); toast(msg, { undo: keepUndo }); }
}
const UNDOABLE = new Set(["toggle", "deltask", "cleardone", "water", "wdel", "movetoday", "sheet-del", "timer-finish", "addmin", "delnote", "habit", "habit-del"]);

document.addEventListener("click", (e) => {
  if (e.target === sheet()) { closeSheet(); return; }
  const b = e.target.closest("[data-act]"); if (!b || b.disabled) return;
  const act = b.dataset.act; const t = today(); const d = day();
  const hd = () => day(b.dataset.k || (ui.view === "health" ? ui.healthDay : t));
  if (UNDOABLE.has(act)) snap();
  const before = goalFlags();
  switch (act) {
    case "undo": undo(); return;
    case "water": {
      const k = b.dataset.k || t; addWater(k, Number(b.dataset.v)); buzz();
      const dd = day(k); toast(`+${b.dataset.v} ml · ${fmtL(dd.waterMl)} of ${fmtL(S.profile.waterGoalMl)}`, { undo: true });
      render(); const tank = $("#tank"); if (tank) { tank.classList.remove("splash"); void tank.offsetWidth; tank.classList.add("splash"); bg.burst(tank, "w"); }
      afterGoals(before, true); return; }
    case "wdel": { const dd = day(b.dataset.k); const i = Number(b.dataset.i); const e2 = (dd.waterLog || [])[i]; if (e2) { dd.waterLog.splice(i, 1); dd.waterMl = Math.max(0, (dd.waterMl || 0) - e2.ml); persist(); toast(`Removed ${e2.ml} ml`, { undo: true }); } break; }
    case "go-health": closeSheet(); ui.healthDay = t; location.hash = "health"; return;
    case "setname": openName(); return;
    case "photo": openPhoto(); return;
    case "avatar": S.profile.avatar = b.dataset.v; S.profile.photo = ""; persist(); render(); openPhoto(); toast("Avatar set"); return;
    case "photo-clear": S.profile.avatar = ""; S.profile.photo = ""; persist(); render(); openPhoto(); toast("Picture removed"); return;
    case "nickpick": {
      const inp = document.querySelector(b.dataset.t); if (inp) inp.value = b.dataset.v;
      b.parentElement.querySelectorAll(".chip").forEach(c => c.setAttribute("aria-pressed", String(c === b)));
      const daily = b.closest("form") && b.closest("form").querySelector('input[type="checkbox"][id$="daily"]'); if (daily) daily.checked = false;
      return; }
    case "step": { const k = b.dataset.k; const dd = day(ui.view === "health" ? ui.healthDay : t); dd[k] = clamp(Math.round(((dd[k] || 0) + 0.5 * Number(b.dataset.d)) * 2) / 2, 0, 16); persist(); break; }
    case "sleepset": { const dd = hd(); const v = Number(b.dataset.v); dd.sleep = dd.sleep === v ? 0 : v; persist(); break; }
    case "mood": { const dd = hd(); dd.mood = dd.mood === Number(b.dataset.v) ? 0 : Number(b.dataset.v); persist(); break; }
    case "hday": { const nk = addDays(ui.healthDay, Number(b.dataset.v)); ui.healthDay = nk > t ? t : nk; break; }
    case "hpick": ui.healthDay = b.dataset.v; window.scrollTo({ top: 0, behavior: "smooth" }); break;
    case "jday": { saveJournalNow(); const nk = addDays(ui.jDay, Number(b.dataset.v)); ui.jDay = nk > t ? t : nk; break; }
    case "jpick": saveJournalNow(); ui.jDay = b.dataset.v; window.scrollTo({ top: 0, behavior: "smooth" }); break;
    case "wrange": ui.wRange = Number(b.dataset.v); break;
    case "habit": {
      const h = S.profile.habits.find(x => x.id === b.dataset.id); if (!h) break; const k = b.dataset.k || t; const dd = day(k);
      dd.habits = dd.habits || {}; const on = !dd.habits[h.id]; if (on) dd.habits[h.id] = true; else delete dd.habits[h.id];
      persist(); if (on) { buzz(); const st = habitStreak(h); toast(st > 1 ? `${h.name}: ${st}-day streak!` : `${h.name} done`, { undo: true }); }
      render(); const el = document.querySelector(`[data-act="habit"][data-id="${CSS.escape(h.id)}"]`); if (el && on) { el.classList.add("pop"); bg.burst(el, "c", 14); }
      afterGoals(before, true); return; }
    case "hquick": { const h = addHabit(b.dataset.v); if (h) toast(`Added “${h.name}”. Tap it each day you do it.`); break; }
    case "hopen": openHabit(b.dataset.id); return;
    case "hdaytoggle": { b.setAttribute("aria-pressed", String(b.getAttribute("aria-pressed") !== "true")); return; }
    case "hcolor": { b.parentElement.querySelectorAll("button").forEach(x => x.setAttribute("aria-pressed", String(x === b))); b.closest("form").style.setProperty("--hc", `var(${HCOLORS[Number(b.dataset.v)]})`); return; }
    case "habit-del": { const h = S.profile.habits.find(x => x.id === b.dataset.id); S.profile.habits = S.profile.habits.filter(x => x.id !== b.dataset.id); persist(); closeSheet(); toast(`Deleted “${h ? h.name : "habit"}”`, { undo: true }); break; }
    case "wpick": b.setAttribute("aria-pressed", String(b.getAttribute("aria-pressed") !== "true")); return;
    case "toggle": {
      const x = S.tasks.find(x => x.id === b.dataset.id); if (!x) break;
      if (!x.done && x.repeat) { x.due = nextDue(x); d.tasksDone = (d.tasksDone || 0) + 1; buzz(); toast(`Done. Next: ${fmtShort(x.due)}`, { undo: true }); }
      else { x.done = !x.done; x.doneAt = x.done ? Date.now() : 0; d.tasksDone = Math.max(0, (d.tasksDone || 0) + (x.done ? 1 : -1)); if (x.done) { buzz(); toast("Done. Nice work.", { undo: true }); } }
      persist(); bannerSig = "x"; break; }
    case "edit": openEdit(b.dataset.id); return;
    case "setdate": { const inp = $("#e-due"); if (inp) inp.value = b.dataset.v; b.parentElement.querySelectorAll(".chip").forEach(c => c.setAttribute("aria-pressed", String(c === b))); return; }
    case "sheet-close": closeSheet(); return;
    case "sheet-del": { const x = S.tasks.find(y => y.id === b.dataset.id); S.tasks = S.tasks.filter(y => y.id !== b.dataset.id); persist(); closeSheet(); toast(`Deleted “${x ? x.title : "task"}”`, { undo: true }); break; }
    case "deltask": { const x = S.tasks.find(y => y.id === b.dataset.id); S.tasks = S.tasks.filter(y => y.id !== b.dataset.id); persist(); toast(`Deleted “${x ? x.title : "task"}”`, { undo: true }); break; }
    case "movetoday": { const n = taskBuckets().overdue.length; S.tasks.forEach(x => { if (!x.done && x.due && x.due < t) x.due = t; }); persist(); toast(`Moved ${n} task${n === 1 ? "" : "s"} to today`, { undo: true }); break; }
    case "cleardone": { const n = S.tasks.filter(x => x.done).length; S.tasks = S.tasks.filter(x => !x.done); persist(); toast(`Cleared ${n} finished task${n === 1 ? "" : "s"}`, { undo: true }); break; }
    case "label": ui.label = ui.label === b.dataset.v ? "" : b.dataset.v; break;
    case "range": ui.range = Number(b.dataset.v); break;
    case "dismiss": dismiss(b.dataset.id); renderBanners(); return;
    case "tf": ui.taskFilter = b.dataset.v; break;
    case "tipnav": ui.tipOffset += Number(b.dataset.v); break;
    case "showsaved": ui.showSaved = !ui.showSaved; break;
    case "fav": { const i = Number(b.dataset.i); const f = S.profile.favTips; const on = f.includes(i); S.profile.favTips = on ? f.filter(x => x !== i) : [...f, i]; persist(); toast(on ? "Removed from saved tips" : "Tip saved"); break; }
    case "pickskill": { const el = $("#skill-name"); if (el) { el.value = b.dataset.v; el.focus(); } return; }
    case "wskip": S.profile.welcomed = true; persist(); closeSheet(); return;
    case "timer-toggle":
      try { ui.audio = ui.audio || new (window.AudioContext || window.webkitAudioContext)(); if (ui.audio.state === "suspended") ui.audio.resume(); } catch {}
      if (timer.running) { timer.acc += Date.now() - timer.start; timer.running = false; }
      else { timer.start = Date.now(); timer.running = true; }
      saveTimer(); bannerSig = "x"; if (ui.view !== "habits" && timer.running) { location.hash = "habits"; setTimeout(() => { const el = $("#timer"); if (el) el.scrollIntoView({ block: "center", behavior: "smooth" }); }, 60); return; } break;
    case "timer-finish": { const min = Math.max(1, Math.round(timerMs() / 60000)); resetTimer(); logSkill(min); ui.noteOpen = true; ui.lastMin = min; toast(`Logged ${min} min`, { undo: true }); break; }
    case "timer-reset": resetTimer(); break;
    case "addmin": logSkill(Number(b.dataset.v)); ui.noteOpen = true; ui.lastMin = Number(b.dataset.v); toast(`Logged ${b.dataset.v} min`, { undo: true }); break;
    case "skipnote": ui.noteOpen = false; break;
    case "delnote": { const dd = S.days[b.dataset.k]; if (dd && dd.notes) { dd.notes.splice(Number(b.dataset.i), 1); persist(); toast("Note deleted", { undo: true }); } break; }
    case "theme": S.profile.theme = b.dataset.v; persist(); applyTheme(); bg.refresh(); break;
    case "notify": toggleNotifications(); return;
    case "install": if (deferredInstall) { deferredInstall.prompt(); deferredInstall.userChoice.finally(() => { deferredInstall = null; render(); }); } return;
    case "export": exportBackup(); return;
    case "sync-in": if (window.ThriveSync && window.ThriveSync.signIn) window.ThriveSync.signIn(); else toast("Still connecting to the cloud. Try again in a moment."); return;
    case "sync-in-welcome":
      if (!(window.ThriveSync && window.ThriveSync.signIn)) { toast("Still connecting to the cloud. Try again in a moment."); return; }
      S.profile.welcomed = true; persist(); closeSheet(); window.ThriveSync.signIn(); location.hash = "me"; return;
    case "sync-out": if (window.ThriveSync && window.ThriveSync.signOut) window.ThriveSync.signOut().then(() => toast("Signed out. Your data stays on this device.")); return;
    case "sync-now": if (window.ThriveSync && window.ThriveSync.syncNow) window.ThriveSync.syncNow().then(() => toast("Synced")); return;
    default: return;
  }
  render();
  afterGoals(before, UNDOABLE.has(act));
});

async function toggleNotifications() {
  if (S.profile.notify && notifSupport() === "granted") { S.profile.notify = false; persist(); render(); toast("Notifications off"); return; }
  try {
    const res = await Notification.requestPermission();
    S.profile.notify = res === "granted"; persist(); render();
    if (res === "granted") { toast("Notifications on"); sendNotification("Thrive", "Notifications are on. You'll get reminders here.", "welcome-notif"); }
    else toast("Notifications weren't allowed");
  } catch { toast("This browser can't show notifications"); }
}

document.addEventListener("submit", (e) => {
  const f = e.target.closest("[data-form]"); if (!f) return; e.preventDefault();
  const kind = f.dataset.form; const t = today(); const before = goalFlags();
  if (kind === "quick" || kind === "task") {
    const el = kind === "quick" ? $("#quick-today") : $("#task-title");
    const x = addTask(el.value, "", 0, kind === "quick" ? t : ""); if (!x) { el.focus(); return; }
    toast(`Added${x.due ? ` for ${fmtShort(x.due)}` : " with no date"}${x.time ? " at " + fmtTime(x.time) : ""}`);
    if (kind === "task") ui.taskFilter = x.due && x.due <= t ? "today" : "upcoming";
    render(); const again = document.getElementById(el.id); if (again) again.focus(); return;
  }
  if (kind === "habit-add") { const el = $("#habit-name"); const h = addHabit(el.value); if (!h) { el.focus(); return; } toast(`Added “${h.name}”`); render(); const again = $("#habit-name"); if (again) again.focus(); return; }
  if (kind === "habit-edit") {
    const h = S.profile.habits.find(x => x.id === f.dataset.id); if (!h) { closeSheet(); return; }
    const name = $("#he-name").value.trim(); if (!name) { $("#he-name").focus(); return; }
    snap();
    const days = [...f.querySelectorAll('[data-act="hdaytoggle"][aria-pressed="true"]')].map(x => Number(x.dataset.v));
    if (!days.length) { toast("Pick at least one day."); return; }
    h.name = name.slice(0, 50); h.days = days.length === 7 ? [] : days;
    const c = f.querySelector('[data-act="hcolor"][aria-pressed="true"]'); if (c) h.color = Number(c.dataset.v);
    persist(); closeSheet(); toast("Habit updated", { undo: true });
  }
  if (kind === "edit") {
    const x = S.tasks.find(y => y.id === f.dataset.id); if (!x) { closeSheet(); return; }
    const title = $("#e-title").value.trim(); if (!title) { $("#e-title").focus(); return; }
    snap();
    x.title = title.slice(0, 200); x.due = $("#e-due").value || ""; x.time = $("#e-time").value || ""; x.repeat = $("#e-repeat").value || "";
    x.p = Number($("#e-p").value) || 4; x.label = $("#e-label").value.trim().replace(/^#/, "").toLowerCase().replace(/[^\w-]/g, "").slice(0, 24);
    if (x.repeat && !x.due) x.due = t; if (x.time && !x.due) x.due = t;
    persist(); closeSheet(); bannerSig = "x"; toast("Task updated", { undo: true });
  }
  if (kind === "name") { S.profile.nick = $("#n-nick").value.trim().slice(0, 30); S.profile.nickDaily = $("#n-daily").checked; persist(); closeSheet(); toast(shownName() ? `Hi, ${shownName()}!` : "Nickname removed"); }
  if (kind === "welcome") {
    const p = S.profile; const hm = (v, dflt) => (/^\d{2}:\d{2}$/.test(v) ? v : dflt);
    p.nick = $("#w-name").value.trim().slice(0, 30);
    p.waterGoalMl = Math.round((Number($("#w-water").value) || 2.5) * 1000);
    p.rem.wake = hm($("#w-wake").value, DEFAULT_REM.wake); p.rem.bed = hm($("#w-bed").value, DEFAULT_REM.bed);
    [...f.querySelectorAll('[data-act="wpick"][aria-pressed="true"]')].forEach(x => addHabit(x.dataset.v));
    p.welcomed = true; persist(); closeSheet(); toast(shownName() ? `Welcome, ${shownName()}!` : "You're all set");
  }
  if (kind === "water-custom") { const v = Math.round(Number($("#w-ml").value) || 0); if (v < 10 || v > 3000) { toast("Enter an amount between 10 and 3000 ml."); return; } snap(); addWater(ui.healthDay, v); toast(`+${v} ml`, { undo: true }); }
  if (kind === "steps") { const v = clamp(Math.round(Number($("#steps-input").value) || 0), 0, 100000); day(ui.view === "health" ? ui.healthDay : t).steps = v; persist(); toast("Steps saved"); }
  if (kind === "weight") {
    const v = Math.round(Number($("#wt-input").value) * 10) / 10; if (!v || v < 20 || v > 300) { toast("Enter your weight in kg, for example 68.5."); return; }
    snap(); day(ui.healthDay).weight = v; persist(); toast(`Weight saved: ${v} kg`, { undo: true });
  }
  if (kind === "goals") {
    const p = S.profile; const num = (id) => Number($(id).value);
    p.waterGoalMl = Math.round(clamp(num("#g-water") || 2.5, 0.5, 8) * 1000); p.cupMl = Math.round(clamp(num("#g-cup") || 250, 50, 1500));
    p.sleepGoal = clamp(num("#g-sleep") || 8, 4, 12); p.stepsGoal = clamp(Math.round(num("#g-steps") || 8000), 1000, 40000);
    p.heightCm = num("#g-height") ? clamp(Math.round(num("#g-height")), 100, 250) : 0; p.targetKg = num("#g-target") ? clamp(Math.round(num("#g-target") * 10) / 10, 20, 300) : 0;
    persist(); toast("Goals saved");
  }
  if (kind === "skill" || kind === "skillset") {
    const name = (kind === "skill" ? $("#skill-name") : $("#s-name")).value.trim().slice(0, 60);
    const goal = Number((kind === "skill" ? $("#skill-goal") : $("#s-goal")).value) || 20;
    if (!name) { toast("Type a skill name first."); return; }
    S.profile.skill = name; S.profile.skillGoal = clamp(Math.round(goal), 5, 240); persist(); toast("Skill saved");
  }
  if (kind === "profile") { const p = S.profile; p.nick = $("#m-nick").value.trim().slice(0, 30); p.nickDaily = $("#m-daily").checked; p.name = $("#m-name").value.trim().slice(0, 40); persist(); toast("Saved"); }
  if (kind === "rem") {
    const hm = (v, dflt) => (/^\d{2}:\d{2}$/.test(v) ? v : dflt);
    S.profile.rem = { on: $("#r-on").checked, waterEvery: Number($("#r-water").value) || 0, skillAt: hm($("#r-skill").value, DEFAULT_REM.skillAt), wake: hm($("#r-wake").value, DEFAULT_REM.wake), bed: hm($("#r-bed").value, DEFAULT_REM.bed) };
    persist(); bannerSig = "x"; toast("Reminders saved");
  }
  if (kind === "note") {
    const text = $("#note-text").value.trim(); if (!text) { ui.noteOpen = false; render(); return; }
    const d = day(); d.notes = [...(d.notes || []), { text: text.slice(0, 500), min: ui.lastMin || 0, at: Date.now() }].slice(-20); persist(); ui.noteOpen = false; toast("Note saved");
  }
  render();
  afterGoals(before, false);
});

/* journal autosave */
let jTimer = null;
function writeJournal() {
  const ta = document.getElementById("j-text"); if (!ta) return;
  const k = ta.dataset.k; const d = day(k);
  d.journal = { text: ta.value.slice(0, 5000), good: [0, 1, 2].map(i => (document.getElementById("jg" + i) || {}).value || ""), at: Date.now() };
  persist();
  const st = document.getElementById("j-status"); if (st) st.textContent = `Saved ${new Date().toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}`;
  const list = document.getElementById("j-list"); if (list) list.innerHTML = journalListHtml(ui.jq);
}
function saveJournalNow() { if (jTimer) { clearTimeout(jTimer); jTimer = null; writeJournal(); } }
function flushJournal() { saveJournalNow(); }

document.addEventListener("input", (e) => {
  const id = e.target.id;
  if (id === "task-title" || id === "quick-today") { const pv = document.getElementById(id + "-pv"); if (pv) pv.innerHTML = previewHtml(e.target.value, id === "quick-today" ? today() : ""); }
  if (id === "j-text" || e.target.classList.contains("jgood")) { const st = document.getElementById("j-status"); if (st) st.textContent = "Saving…"; clearTimeout(jTimer); jTimer = setTimeout(() => { jTimer = null; writeJournal(); }, 700); }
  if (id === "j-search") { ui.jq = e.target.value; const list = document.getElementById("j-list"); if (list) list.innerHTML = journalListHtml(ui.jq); }
});
document.addEventListener("focusout", (e) => { if (e.target.id === "j-text" || (e.target.classList && e.target.classList.contains("jgood"))) saveJournalNow(); });
document.addEventListener("change", (e) => { if (e.target.id === "steps-input") e.target.form.requestSubmit(); });
document.addEventListener("keydown", (e) => {
  if ((e.key === "Enter" || e.key === " ") && e.target.matches && e.target.matches('label[role="button"][for]')) { e.preventDefault(); const f = document.getElementById(e.target.htmlFor); if (f) f.click(); }
});
/* profile photo: crop to a square and shrink so it fits in local storage */
document.addEventListener("change", (e) => {
  if (e.target.id !== "photo-file" || !e.target.files[0]) return;
  const file = e.target.files[0]; e.target.value = "";
  if (!/^image\//.test(file.type)) { toast("Please choose an image file."); return; }
  const url = URL.createObjectURL(file); const img = new Image();
  img.onload = () => {
    const s = Math.min(img.naturalWidth, img.naturalHeight); const c = document.createElement("canvas"); c.width = c.height = 256;
    const ctx = c.getContext("2d"); ctx.imageSmoothingQuality = "high";
    ctx.drawImage(img, (img.naturalWidth - s) / 2, (img.naturalHeight - s) / 2, s, s, 0, 0, 256, 256);
    URL.revokeObjectURL(url);
    S.profile.photo = c.toDataURL("image/jpeg", 0.85); S.profile.avatar = ""; persist(); render(); if (sheet().open) openPhoto(); toast("Looking good! Photo saved");
  };
  img.onerror = () => { URL.revokeObjectURL(url); toast("Couldn't read that image. Try a JPG or PNG."); };
  img.src = url;
});
window.addEventListener("pagehide", saveJournalNow);

/* keyboard shortcuts */
document.addEventListener("keydown", (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey || isTyping(document.activeElement) || sheet().open) return;
  const k = e.key.toLowerCase();
  if (/^[1-6]$/.test(k)) { location.hash = VIEWS[Number(k) - 1][0]; e.preventDefault(); return; }
  if (k === "n") { e.preventDefault(); if (ui.view !== "tasks") location.hash = "tasks"; setTimeout(() => { const el = $("#task-title"); if (el) el.focus(); }, 40); return; }
  if (k === "w") { e.preventDefault(); const btn = document.createElement("button"); btn.dataset.act = "water"; btn.dataset.v = String(S.profile.cupMl); btn.dataset.k = today(); btn.hidden = true; document.body.appendChild(btn); btn.click(); btn.remove(); }
});

/* timer, chime, reminders, day rollover */
let lastDay = today(); let tick = 0;
setInterval(() => {
  if (today() !== lastDay) { lastDay = today(); ui.healthDay = today(); ui.jDay = today(); loadDismissed(); softRender(); return; }
  if (++tick % 20 === 0) { renderBanners(); notifyReminders(); }
  if (!timer.running) return;
  const el = document.getElementById("timer"); if (el) el.textContent = fmtClock(timerMs());
  updateTitle();
  const p = S.profile; const need = Math.max(0, p.skillGoal - (day().skillMin || 0)) * 60000;
  if (!ui.chimed && p.skill && need > 0 && timerMs() >= need) {
    ui.chimed = true; chime(); buzz([120, 80, 120]); celebrate();
    toast("Skill goal reached! Keep going or tap Finish & log.");
    if (document.hidden) sendNotification("Daily skill", `You've reached today's ${p.skillGoal} min of ${p.skill}.`, "skill-goal");
  }
}, 1000);
document.addEventListener("visibilitychange", () => { if (document.hidden) { saveJournalNow(); notifyReminders(); } else { bannerSig = "x"; renderBanners(); } });

function route() {
  let h = location.hash.slice(1); if (ALIASES[h]) h = ALIASES[h];
  const next = VIEWS.some(v => v[0] === h) ? h : "today";
  if (next !== "health") ui.healthDay = today();
  if (next !== "journal") ui.jDay = today();
  const changed = next !== ui.view;
  if (changed) window.scrollTo(0, 0);
  ui.view = next; ui.noteOpen = ui.view === "habits" && ui.noteOpen; render(changed || !route.done); route.done = true;
}
window.addEventListener("hashchange", route);

/* backup */
function exportBackup() {
  const blob = new Blob([JSON.stringify({ app: "thrive", version: 4, exported: new Date().toISOString(), data: S }, null, 2)], { type: "application/json" });
  const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = `thrive-backup-${today()}.json`;
  document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  S.profile.lastBackup = Date.now(); persist(); render(); toast("Backup downloaded");
}
document.addEventListener("change", (e) => {
  if (e.target.id !== "import-file" || !e.target.files[0]) return;
  const file = e.target.files[0]; e.target.value = "";
  file.text().then((txt) => {
    const raw = JSON.parse(txt); const d = raw && (raw.app === "thrive" || raw.app === "daybook") ? raw.data : null;
    if (!d || typeof d !== "object" || !Array.isArray(d.tasks)) throw new Error("bad");
    snap();
    S = { profile: normProfile(d.profile), tasks: d.tasks, days: normDays(d.days) };
    S.profile.welcomed = true; saveLocal(); applyTheme(); render(); toast("Backup restored", { undo: true });
  }).catch(() => toast("That file isn't a Thrive backup."));
});

/* install + offline */
let deferredInstall = null;
window.addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); deferredInstall = e; if (ui.view === "me") softRender(); });
window.addEventListener("appinstalled", () => { deferredInstall = null; toast("Thrive installed"); if (ui.view === "me") softRender(); });
if ("serviceWorker" in navigator && /^https?:$/.test(location.protocol)) {
  window.addEventListener("load", () => { navigator.serviceWorker.register("sw.js").catch(() => {}); });
}

/* ---------- living background ----------
   Soft bubbles float up behind the app and drift away from your finger or mouse.
   Logging water or ticking a habit sends out a small burst from that spot. */
function setTimeOfDay() {
  const h = new Date().getHours();
  document.documentElement.dataset.tod = h >= 5 && h < 11 ? "morning" : h >= 11 && h < 17 ? "day" : h >= 17 && h < 21 ? "evening" : "night";
}
const bg = (() => {
  const cv = document.getElementById("bg-particles");
  const quiet = matchMedia("(prefers-reduced-motion: reduce)");
  if (!cv || !cv.getContext) return { burst() {} };
  const ctx = cv.getContext("2d");
  const fx = document.createElement("canvas"); fx.className = "fx-layer"; fx.setAttribute("aria-hidden", "true"); document.body.appendChild(fx); const fctx = fx.getContext("2d");
  let W = 0, H = 0, ps = [], raf = 0, last = 0, frames = 0, colKey = "";
  const ptr = { x: -999, y: -999 }; let sprites = {};
  const sprite = (col) => {
    const s = document.createElement("canvas"); s.width = s.height = 64; const c = s.getContext("2d");
    c.fillStyle = col; c.fillRect(0, 0, 64, 64); c.globalCompositeOperation = "destination-in";
    const g = c.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, "rgba(0,0,0,1)"); g.addColorStop(0.4, "rgba(0,0,0,.55)"); g.addColorStop(1, "rgba(0,0,0,0)");
    c.fillStyle = g; c.fillRect(0, 0, 64, 64); return s;
  };
  function loadColors() {
    const cs = getComputedStyle(document.documentElement); const pick = (v, d) => cs.getPropertyValue(v).trim() || d;
    const cols = { a: pick("--accent", "#0D9488"), c: pick("--coral", "#F97360"), w: pick("--water", "#0EA5E9"), b: pick("--blob1", "#14B8A6") };
    const key = Object.values(cols).join(); if (key === colKey) return; colKey = key;
    sprites = {}; for (const k in cols) sprites[k] = sprite(cols[k]);
  }
  const KINDS = ["a", "a", "c", "w", "b"];
  const make = (anyY) => ({ x: Math.random() * W, y: anyY ? Math.random() * H : H + 30, r: 3 + Math.random() * 7, vx: (Math.random() - 0.5) * 0.15, vy: -(0.15 + Math.random() * 0.4), ph: Math.random() * 6.28, a: 0.18 + Math.random() * 0.35, k: KINDS[Math.random() * KINDS.length | 0], ox: 0, oy: 0, life: 0 });
  function size() {
    const dpr = Math.min(2, window.devicePixelRatio || 1); W = innerWidth; H = innerHeight;
    cv.width = fx.width = W * dpr; cv.height = fx.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); fctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const n = Math.round(clamp(W * H / 18000, 14, 42)); const base = ps.filter(p => !p.life);
    while (base.length < n) base.push(make(true)); base.length = n; ps = base;
  }
  function frame(t) {
    raf = requestAnimationFrame(frame);
    if (t - last < 30) return; const dt = Math.min(3, (t - last) / 16.7 || 1); last = t;
    if (++frames % 90 === 0) loadColors();
    ctx.clearRect(0, 0, W, H); fctx.clearRect(0, 0, W, H);
    for (let i = ps.length - 1; i >= 0; i--) {
      const p = ps[i];
      if (p.life) { // burst bubble: flies out, slows, fades
        p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 0.95; p.vy = p.vy * 0.95 - 0.04 * dt; p.life -= 0.022 * dt;
        if (p.life <= 0) { ps.splice(i, 1); continue; }
        fctx.globalAlpha = Math.min(1, p.life) * 0.9; const s = p.r * 5; fctx.drawImage(sprites[p.k], p.x - s / 2, p.y - s / 2, s, s); continue;
      }
      p.ph += 0.012 * dt; p.y += p.vy * dt; p.x += (p.vx + Math.sin(p.ph) * 0.22) * dt;
      const dx = p.x - ptr.x, dy = p.y - ptr.y, d2 = dx * dx + dy * dy;
      if (d2 < 19600) { const d = Math.sqrt(d2) || 1, f = (140 - d) / 140 * 2.4; p.ox += dx / d * f; p.oy += dy / d * f; }
      p.ox *= 0.93; p.oy *= 0.93;
      if (p.y < -30 || p.x < -40 || p.x > W + 40) { Object.assign(p, make(false)); continue; }
      const tw = 0.75 + Math.sin(p.ph * 2.3) * 0.25; // gentle twinkle
      ctx.globalAlpha = p.a * tw; const s = p.r * 5; ctx.drawImage(sprites[p.k], p.x + p.ox - s / 2, p.y + p.oy - s / 2, s, s);
    }
    ctx.globalAlpha = 1; fctx.globalAlpha = 1;
  }
  const start = () => { if (!raf && !quiet.matches && !document.hidden) { last = performance.now(); raf = requestAnimationFrame(frame); } };
  const stop = () => { if (raf) cancelAnimationFrame(raf); raf = 0; ctx.clearRect(0, 0, W, H); fctx.clearRect(0, 0, W, H); ps = ps.filter(p => !p.life); };
  const move = (e) => { ptr.x = e.clientX; ptr.y = e.clientY; };
  window.addEventListener("pointermove", move, { passive: true });
  window.addEventListener("pointerdown", move, { passive: true });
  window.addEventListener("pointerup", (e) => { if (e.pointerType !== "mouse") setTimeout(() => { ptr.x = ptr.y = -999; }, 400); }, { passive: true });
  document.addEventListener("mouseleave", () => { ptr.x = ptr.y = -999; });
  window.addEventListener("resize", size);
  document.addEventListener("visibilitychange", () => (document.hidden ? stop() : start()));
  quiet.addEventListener && quiet.addEventListener("change", () => (quiet.matches ? stop() : start()));
  size(); loadColors(); start();
  return {
    refresh() { colKey = ""; loadColors(); },
    burst(el, kind = "a", n = 18) {
      if (quiet.matches || !el) return; const r = el.getBoundingClientRect(); const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
      for (let i = 0; i < n; i++) { const ang = Math.random() * 6.283, sp = 2 + Math.random() * 5; ps.push({ x: cx, y: cy, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp - 1.5, r: 2 + Math.random() * 5, k: Math.random() < 0.7 ? kind : "c", life: 1 + Math.random() * 0.4 }); }
    },
  };
})();

/* bridge for sync.js (Firebase cloud sync). Unused when Firebase isn't set up. */
window.ThriveApp = {
  snapshot: () => ({ data: JSON.stringify(S), updatedAt: Number(lsGet("thrive-updated") || 0) }),
  hasData: () => hasData(),
  apply(json, updatedAt) {
    let raw; try { raw = JSON.parse(json); } catch { return; }
    if (!raw || typeof raw !== "object") return;
    S = { profile: normProfile(raw.profile), tasks: Array.isArray(raw.tasks) ? raw.tasks : [], days: normDays(raw.days) };
    applyingRemote = true; saveLocal(); applyingRemote = false; lsSet("thrive-updated", String(updatedAt || Date.now()));
    const sh = $("#sheet"); if (sh.open && sh.querySelector('[data-form="welcome"]')) sh.close();
    applyTheme(); bg.refresh(); softRender();
  },
  onLocalSave(fn) { syncHook = fn; },
  refresh() { if (ui.view === "me") softRender(); },
  toast: (m) => toast(m),
};

/* start */
setTimeOfDay(); setInterval(setTimeOfDay, 60000);
loadLocal();
applyTheme();
loadDismissed();
const firstRun = !S.profile.welcomed && !hasData();
route();
if (firstRun) openWelcome();
else if (!S.profile.welcomed) { S.profile.welcomed = true; persist(); }
})();
