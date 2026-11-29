/* core: helpers, storage, capabilities, audio, router */
"use strict";
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const LET = "ABCD";
const esc = v => String(v ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const pad2 = n => String(n).padStart(2, "0");
const ymd = d => `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
const today = () => ymd(new Date());
const parseYmd = s => { const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d); };
const addDays = (s, n) => { const d = parseYmd(s); d.setDate(d.getDate() + n); return ymd(d); };
const dayDiff = (a, b) => Math.round((parseYmd(b) - parseYmd(a)) / 864e5);
const TH_M = ["ม.ค.", "ก.พ.", "มี.ค.", "เม.ย.", "พ.ค.", "มิ.ย.", "ก.ค.", "ส.ค.", "ก.ย.", "ต.ค.", "พ.ย.", "ธ.ค."];
const TH_D = ["อา.", "จ.", "อ.", "พ.", "พฤ.", "ศ.", "ส."];
const thDate = (s, withYear) => { const d = parseYmd(s); return `${d.getDate()} ${TH_M[d.getMonth()]}${withYear ? " " + (d.getFullYear() + 543) : ""}`; };
const fmtClock = ms => { const s = Math.max(0, Math.round(ms / 1000)); const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), x = s % 60; return h ? `${h}:${pad2(m)}:${pad2(x)}` : `${m}:${pad2(x)}`; };
const fmtMin = ms => { const m = Math.round(ms / 60000); return m < 60 ? `${m} นาที` : `${Math.floor(m / 60)} ชม. ${m % 60} นาที`; };
const pct = (a, b) => b ? Math.round(a * 100 / b) : 0;
const hash = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(16).padStart(8, "0"); };
const norm = s => String(s || "").toLowerCase().replace(/[^a-z0-9 ]/g, "").replace(/\s+/g, " ").trim();
const clone = o => JSON.parse(JSON.stringify(o));
const sleep = ms => new Promise(r => setTimeout(r, ms));
const uid8 = () => Math.random().toString(36).slice(2, 10);

const START = "2026-11-28", EXAM_FROM = "2027-03-26", EXAM_TO = "2027-03-28";
const PHASES = [
  { n: 1, from: "2026-11-28", to: "2026-12-31", name: "Foundation", th: "ปูพื้นฐาน" },
  { n: 2, from: "2027-01-01", to: "2027-01-31", name: "Skill Development", th: "พัฒนาทักษะ" },
  { n: 3, from: "2027-02-01", to: "2027-02-28", name: "Intensive Practice", th: "ฝึกเข้มข้น" },
  { n: 4, from: "2027-03-01", to: "2027-03-25", name: "Final Preparation", th: "เตรียมตัวรอบสุดท้าย" },
  { n: 5, from: "2027-03-26", to: "2027-03-28", name: "Exam Window", th: "ช่วงวันสอบเป้าหมาย" },
];
const phaseOf = d => PHASES.find(p => d >= p.from && d <= p.to) || (d < START ? PHASES[0] : PHASES[4]);

const ERR = {
  vocab: "ไม่รู้คำศัพท์", grammar: "ไม่เข้าใจ Grammar", reading: "อ่านโจทย์ไม่เข้าใจ", speed: "ฟังไม่ทัน",
  keyword: "ฟัง Keyword ไม่เจอ", confuse: "สับสนระหว่างตัวเลือก", time: "อ่านไม่ทันเวลา", basic: "ขาดความรู้พื้นฐาน",
};
const PARTS = {
  1: { name: "Photographs", th: "บรรยายภาพ", sec: "L" }, 2: { name: "Question-Response", th: "ถาม-ตอบ", sec: "L" },
  3: { name: "Conversations", th: "บทสนทนา", sec: "L" }, 4: { name: "Talks", th: "พูดคนเดียว", sec: "L" },
  5: { name: "Incomplete Sentences", th: "เติมประโยค", sec: "R" }, 6: { name: "Text Completion", th: "เติมข้อความ", sec: "R" },
  7: { name: "Reading Comprehension", th: "อ่านจับใจความ", sec: "R" },
};

/* ---------- toast / modal ---------- */
let toastT;
function toast(msg, ms = 2600) { const t = $("#toast"); t.textContent = msg; t.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => t.hidden = true, ms); }
function modal(html, bind) {
  const m = $("#modal"); m.innerHTML = `<div class="box" role="dialog" aria-modal="true">${html}</div>`; m.hidden = false;
  const close = () => { m.hidden = true; m.innerHTML = ""; };
  m.onclick = e => { if (e.target === m) close(); };
  bind && bind(m, close);
  const f = m.querySelector("button"); f && f.focus();
  return close;
}
function ask(title, body, okLabel, cancelLabel = "ยกเลิก") {
  return new Promise(res => modal(`<h3>${title}</h3><div class="small">${body}</div><div class="row" style="justify-content:flex-end"><button class="btn" data-x="0">${cancelLabel}</button><button class="btn pri" data-x="1">${okLabel}</button></div>`,
    (m, close) => m.addEventListener("click", e => { const b = e.target.closest("[data-x]"); if (b) { close(); res(b.dataset.x === "1"); } })));
}

/* ---------- storage ---------- */
const S = { uid: null, db: null, user: null, sample: null, tts: null, mode: "none", profile: null, meta: { seen: null, srs: null, cards: null }, tests: [], mistakes: [], lessons: {}, data: {} };

const writeQ = {};
function queued(path, fn) { const p = (writeQ[path] || Promise.resolve()).then(fn, fn); writeQ[path] = p.catch(() => {}); return p; }

/* Local stores: IndexedDB first (large data), localStorage as fallback. Both keyed by the same relative paths as the account store. */
const LocalStore = {
  name: "localStorage",
  k: p => "toeic1:" + p,
  async get(p) { const v = localStorage.getItem(this.k(p)); return v ? JSON.parse(v) : null; },
  async set(p, o) { localStorage.setItem(this.k(p), JSON.stringify(o)); },
  async update(p, o) { const cur = (await this.get(p)) || {}; await this.set(p, deepMerge(cur, o)); },
  async del(p) { localStorage.removeItem(this.k(p)); },
  async list(col) {
    const out = [], pre = this.k(col + "/");
    for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k.startsWith(pre) && !k.slice(pre.length).includes("/")) out.push({ id: k.slice(pre.length), ...JSON.parse(localStorage.getItem(k)) }); }
    return out;
  },
  async keys() { const out = []; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k.startsWith("toeic1:")) out.push(k.slice(7)); } return out; },
};
const IdbStore = {
  name: "IndexedDB", db: null,
  open() { return new Promise((res, rej) => { const r = indexedDB.open("toeic-all-in-one", 1); r.onupgradeneeded = () => r.result.createObjectStore("kv"); r.onsuccess = () => { this.db = r.result; res(this); }; r.onerror = () => rej(r.error); r.onblocked = () => rej(new Error("blocked")); }); },
  tx(mode, fn) { return new Promise((res, rej) => { const t = this.db.transaction("kv", mode), st = t.objectStore("kv"); let out; const q = fn(st); if (q) q.onsuccess = () => out = q.result; t.oncomplete = () => res(out); t.onerror = () => rej(t.error); t.onabort = () => rej(t.error || new Error("aborted")); }); },
  async get(p) { const v = await this.tx("readonly", st => st.get(p)); return v === undefined ? null : clone(v); },
  async set(p, o) { await this.tx("readwrite", st => st.put(clone(o), p)); },
  async update(p, o) { const cur = (await this.get(p)) || {}; await this.set(p, deepMerge(cur, o)); },
  async del(p) { await this.tx("readwrite", st => st.delete(p)); },
  async list(col) {
    const pre = col + "/", range = IDBKeyRange.bound(pre, pre + "￿");
    const [ks, vs] = await Promise.all([this.tx("readonly", st => st.getAllKeys(range)), this.tx("readonly", st => st.getAll(range))]);
    return ks.map((k, i) => [k, vs[i]]).filter(([k]) => !k.slice(pre.length).includes("/")).map(([k, v]) => ({ id: k.slice(pre.length), ...v }));
  },
  async keys() { return this.tx("readonly", st => st.getAllKeys()); },
};
function deepMerge(a, b) { for (const [k, v] of Object.entries(b)) { if (v && typeof v === "object" && !Array.isArray(v) && a[k] && typeof a[k] === "object" && !Array.isArray(a[k])) deepMerge(a[k], v); else a[k] = v; } return a; }

const DbStore = {
  name: "บัญชี Claude",
  base: () => "data/users/" + S.uid + "/",
  async get(p) { const s = await S.db.doc(this.base() + p).get(); return s.exists ? clone(s.data()) : null; },
  async set(p, o) { return S.db.doc(this.base() + p).set(o); },
  async update(p, o) { const r = S.db.doc(this.base() + p); try { await r.update(o); } catch (e) { if (e && e.code === "invalid_argument") { const cur = await this.get(p); await r.set(deepMerge(cur || {}, o)); } else throw e; } },
  async del(p) { return S.db.doc(this.base() + p).delete(); },
  async list(col) { const q = await S.db.collection(this.base() + col).get(); return q.docs.map(d => ({ id: d.id, ...clone(d.data()) })); },
};
let Store = LocalStore;

/* save status: "Saving…" while writes are pending, "Saved" only after every write resolved, "Save failed" if any write failed */
const SaveState = { pending: 0, failed: null, last: null };
try { const l = localStorage.getItem("toeic1-lastsaved"); if (l) SaveState.last = +l; } catch (e) {}
function drawSaveState() {
  const el = document.getElementById("savestate"); if (!el) return;
  const t = SaveState.last ? new Date(SaveState.last) : null;
  const when = t ? `${thDate(ymd(t))} ${pad2(t.getHours())}:${pad2(t.getMinutes())}` : "–";
  el.className = "savestate " + (SaveState.pending ? "ing" : SaveState.failed ? "fail" : "ok");
  el.innerHTML = SaveState.pending ? `<span class="spin"></span> Saving…` : SaveState.failed ? `Save failed · <span>${esc(SaveState.failed)}</span>` : SaveState.last ? `Saved · Last saved ${when}` : "ยังไม่มีการบันทึก";
}
async function tracked(path, fn) {
  SaveState.pending++; drawSaveState();
  try { await queued(path, () => withRetry(fn)); SaveState.failed = null; SaveState.last = Date.now(); try { localStorage.setItem("toeic1-lastsaved", String(SaveState.last)); } catch (e) {} }
  catch (e) { SaveState.failed = (e && (e.code || e.name || e.message)) || "error"; saveFail(e); }
  finally { SaveState.pending--; drawSaveState(); }
}
const save = {
  set(p, o) { return tracked(p, () => Store.set(p, o)); },
  update(p, o) { return tracked(p, () => Store.update(p, o)); },
  del(p) { return tracked(p, () => Store.del(p)); },
};
async function withRetry(fn) {
  try { return await fn(); } catch (e) {
    if (e && e.code === "unavailable") { await sleep(400 + Math.random() * 800); return fn(); }
    throw e;
  }
}
function saveFail(e) {
  const code = e && (e.code || e.name);
  if (code === "quota_exceeded" || code === "QuotaExceededError") toast("ที่เก็บข้อมูลเต็ม ลบข้อสอบเก่าใน Score History หรือ Export แล้วล้างข้อมูลเก่า", 5000);
  else toast("บันทึกไม่สำเร็จ (" + (code || "error") + ") ข้อมูลล่าสุดอาจไม่ถูกเก็บ", 4000);
  console.warn("save failed", e);
}

async function initLocal() {
  try { if (!window.indexedDB) throw 0; await IdbStore.open(); Store = IdbStore; }
  catch (e) { Store = LocalStore; }
  S.mode = "local";
}
async function initCaps() {
  const c = window.claude;
  if (!c || !c.use) { await initLocal(); return; }
  const [db, user, sample, tts, downloads] = await Promise.all(["db", "user", "sample", "tts", "downloads"].map(n => c.use(n).catch(() => null)));
  S.sample = sample; S.tts = tts; S.user = user; S.downloads = downloads;
  if (db && user) { const id = await user.id().catch(() => null); if (id) { S.db = db; S.uid = id; } }
  if (S.db) {
    try { await Promise.race([S.db.doc("data/users/" + S.uid + "/profile").get(), sleep(10000).then(() => { throw { code: "timeout" }; })]); Store = DbStore; S.mode = "db"; }
    catch (e) { await initLocal(); console.warn("db unreachable", e); }
  } else await initLocal();
}
function renderSaveBox() {
  const dot = $("#savedot"), txt = $("#savetxt");
  if (S.mode === "db") { dot.className = "dotst on"; txt.innerHTML = "<b>บันทึกในบัญชี Claude</b> ของคุณ เปิดจากเครื่องไหนก็เห็นความคืบหน้าเดิม (เห็นเฉพาะคุณ) · Export ไฟล์สำรองได้ที่ Backup &amp; Restore"; }
  else { dot.className = "dotst warn"; txt.innerHTML = `<b>บันทึกในเบราว์เซอร์นี้ (${Store.name})</b> ไม่ซิงก์ข้ามเครื่อง ล้างข้อมูลเบราว์เซอร์แล้วจะหาย Export ไฟล์สำรองไว้เสมอ`; $("#savebox").classList.add("show"); }
  drawSaveState();
}

/* ---------- profile & meta ---------- */
const DEF_PROFILE = () => ({ v: 1, created: today(), level: { L: 1, R: 1 }, days: {}, totalQ: 0, settings: { rate: 0.9, voice: "auto", accent: "en-US" }, lessonsDone: {}, plan: null, vocabSeeded: false });
async function loadAll() {
  S.profile = (await Store.get("profile")) || null;
  if (!S.profile) { S.profile = DEF_PROFILE(); await save.set("profile", S.profile); }
  S.profile = deepMerge(DEF_PROFILE(), S.profile);
  const [seen, srs, cards, tests, mistakes, lessons] = await Promise.all([
    Store.get("profile/meta/seen"), Store.get("profile/meta/srs"), Store.get("profile/meta/cards"),
    Store.list("profile/tests"), Store.list("profile/mistakes"), Store.list("profile/lessons")]);
  S.meta.seen = seen || { h: [], stems: [] };
  S.meta.srs = srs || { m: {} };
  S.meta.cards = cards || { list: [] };
  S.tests = tests.sort((a, b) => (a.created || 0) - (b.created || 0));
  S.mistakes = mistakes.sort((a, b) => (b.created || 0) - (a.created || 0));
  for (const l of lessons) S.lessons[l.id] = l;
}
function saveProfile(fields) { deepMerge(S.profile, clone(fields)); if (fields.settings) { try { localStorage.setItem("toeic1-settings", JSON.stringify(S.profile.settings)); } catch (e) {} } return save.update("profile", fields); }
const saveMeta = k => save.set("profile/meta/" + k, S.meta[k]);

/* study time: counted while the page is visible and you have used it in the last 2 minutes */
const Study = {
  acc: 0, last: Date.now(), act: Date.now(),
  tick() { const now = Date.now(); if (document.visibilityState === "visible" && now - this.act < 120000) this.acc += now - this.last; this.last = now; },
  touch() { this.tick(); this.act = Date.now(); },
  async flush() {
    this.tick(); if (this.acc < 30000) return; const add = this.acc; this.acc = 0;
    const d = today(), day = S.profile.days[d] || { ms: 0, q: 0 };
    day.ms = (day.ms || 0) + add; S.profile.days[d] = day;
    await save.update("profile", { days: { [d]: day } });
  },
  todayMs() { this.tick(); return ((S.profile.days[today()] || {}).ms || 0) + this.acc; },
};
["click", "keydown", "scroll", "touchstart"].forEach(ev => addEventListener(ev, () => Study.touch(), { passive: true }));
document.addEventListener("visibilitychange", () => { Study.tick(); if (document.visibilityState === "hidden") Study.flush(); });

/* ---------- data files ---------- */
async function loadData() {
  const names = ["ipa", "grammar", "reading", "listening", "vocab", "bank", "oxford"];
  if (window.__TOEIC_DATA__) { for (const n of names) S.data[n] = window.__TOEIC_DATA__[n] || null; return; }
  const res = await Promise.all(names.map(n => fetch("assets/data/" + n + ".json").then(r => r.ok ? r.json() : null).catch(() => null)));
  names.forEach((n, i) => S.data[n] = res[i]);
}

/* ---------- audio ---------- */
const SPK = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 5 6 9H3v6h3l5 4z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13"/></svg>`;
const Audio = {
  ttsOff: false, playing: null,
  browserOk: () => "speechSynthesis" in window && typeof SpeechSynthesisUtterance !== "undefined",
  engine() {
    const pref = S.profile ? S.profile.settings.voice : "auto";
    if (pref !== "browser" && S.tts && !this.ttsOff) return "claude";
    if (this.browserOk()) return "browser";
    if (S.tts && !this.ttsOff) return "claude";
    return "none";
  },
  label() { const e = this.engine(); return e === "claude" ? "เสียง Claude (เสียงสังเคราะห์ ไม่ใช่เสียงข้อสอบจริง)" : e === "browser" ? "เสียงสังเคราะห์ของเบราว์เซอร์ · สำเนียง " + ({ "en-US": "อเมริกัน", "en-GB": "อังกฤษ", "en-AU": "ออสเตรเลีย" }[S.profile.settings.accent] || "") : "อุปกรณ์นี้เล่นเสียงไม่ได้ ใช้ Transcript แทน"; },
  voicesFor(lang) { const vs = speechSynthesis.getVoices(); const n = l => l.replace("_", "-"); let m = vs.filter(v => n(v.lang) === lang); if (!m.length) m = vs.filter(v => /^en/i.test(v.lang)); return m; },
  /* lines: [{text, sp}] ; sp: "M" | "W" | "N" (narrator) */
  async play(lines, opts = {}) {
    this.stop();
    const rate = opts.rate || S.profile.settings.rate || 1;
    const eng = this.engine();
    const token = this.playing = {};
    if (eng === "claude") {
      const V = { N: "buttery", M: "rounded", W: "airy", M2: "glassy", W2: "glassy" };
      try { await S.tts.speak(lines.filter(l => l.text).slice(0, 100).map(l => ({ text: l.text.slice(0, 1900), voice: V[l.sp] || "buttery", language: "en" })), { rate: Math.min(1.5, Math.max(0.7, rate)) }); }
      catch (e) {
        if (e && e.code === "not_granted") { this.ttsOff = true; toast("ปิดเสียง Claude สำหรับหน้านี้แล้ว ใช้ Transcript แทน", 4000); refreshAudioUI(); }
        else if (e && e.code === "no_gesture") toast("กดปุ่มฟังอีกครั้ง");
        else if (e && e.code === "rate_limited") toast("เล่นเสียงบ่อยเกินไป รอสักครู่แล้วกดใหม่");
        else if (e && e.code !== "stopped") toast("เล่นเสียงไม่สำเร็จ ลองกดอีกครั้ง");
      }
      return;
    }
    if (eng === "browser") {
      const vs = this.voicesFor(S.profile.settings.accent);
      const pick = sp => vs.length ? vs[(sp === "W" ? 1 : sp === "M2" || sp === "W2" ? 2 : 0) % vs.length] : null;
      for (const l of lines) {
        if (this.playing !== token) return;
        await new Promise(res => { const u = new SpeechSynthesisUtterance(l.text); const v = pick(l.sp); if (v) { u.voice = v; u.lang = v.lang; } else u.lang = S.profile.settings.accent; u.rate = rate; u.onend = u.onerror = res; speechSynthesis.speak(u); });
        await sleep(l.pause || 350);
      }
    }
  },
  stop() { this.playing = null; try { if (S.tts && S.tts.active && S.tts.active()) S.tts.stop().catch(() => {}); } catch (e) {} try { if (this.browserOk()) speechSynthesis.cancel(); } catch (e) {} },
  say(text) { return this.play([{ text, sp: "N" }]); },
};
function refreshAudioUI() { document.documentElement.classList.toggle("no-audio", Audio.engine() === "none"); $$(".aud-label").forEach(el => el.textContent = Audio.label()); }
document.addEventListener("click", e => { const b = e.target.closest(".say, .cmp"); if (b && b.dataset.say) { e.preventDefault(); Audio.say(b.dataset.say); } });

/* ---------- router ---------- */
const MENU = [
  ["g", "ภาพรวม"], ["dashboard", "Dashboard", 1], ["test", "Daily TOEIC Test – 60 Questions", 2], ["mock", "Full Mock Exam", 3],
  ["g", "เรียน"], ["ipa", "IPA Cards", 4], ["grammar", "Grammar Lessons", 5], ["vocab", "Vocabulary Flashcards", 6], ["reading", "Reading Practice", 7], ["listening", "Listening Practice", 8],
  ["g", "ติดตามผล"], ["mistakes", "Mistake Bank", 9], ["history", "Score History", 10], ["roadmap", "Study Roadmap", 11], ["g", "ข้อมูล"], ["backup", "Backup & Restore", 12],
];
const PAGES = {};
let curRoute = null, leaveHook = null;
function renderMenu(active) {
  $("#menu").innerHTML = MENU.map(([k, l, n]) => k === "g" ? `<div class="grp">${l}</div>` : `<a href="#${k}" ${k === active ? 'aria-current="page"' : ""}><span class="no">${n}</span><span>${l}</span></a>`).join("");
}
async function route() {
  const h = (location.hash || "#dashboard").slice(1);
  const [base, ...rest] = h.split("-"); const arg = rest.join("-");
  const page = PAGES[base] ? base : "dashboard";
  if (leaveHook) { try { await leaveHook(); } catch (e) {} leaveHook = null; }
  Audio.stop(); Study.flush();
  const menuKey = { result: "history", lesson: ({ g: "grammar", r: "reading", l: "listening", i: "ipa" })[arg[0]] || "dashboard", practice: "dashboard" }[page] || page;
  renderMenu(menuKey);
  curRoute = h;
  const main = $("#main");
  try { await PAGES[page](main, arg); } catch (e) { console.error(e); main.innerHTML = `<div class="panel"><h2>หน้านี้เปิดไม่สำเร็จ</h2><p class="small muted">${esc(e && e.message || e)}</p><a class="btn" href="#dashboard">กลับ Dashboard</a></div>`; }
  refreshAudioUI();
  if (!arg || page !== curRoute.split("-")[0] || true) window.scrollTo({ top: 0 });
}
addEventListener("hashchange", route);
const go = h => { if (location.hash === "#" + h) route(); else location.hash = h; };

function head(title, sub, right = "") {
  const left = dayDiff(today(), EXAM_FROM);
  return `<div class="pagehead"><div><h1>${title}</h1>${sub ? `<p>${sub}</p>` : ""}</div><div class="row">${right}<span class="countpill">อีก <b>${Math.max(0, left)}</b> วันถึงวันสอบ</span></div></div>`;
}

/* ---------- boot ---------- */
async function boot() {
  await Promise.all([initCaps(), loadData()]);
  try { await loadAll(); } catch (e) { console.warn(e); if (S.mode === "db") { await initLocal(); await loadAll(); } else { Store = LocalStore; await loadAll(); } }
  renderSaveBox();
  if (Audio.browserOk()) { speechSynthesis.getVoices(); speechSynthesis.onvoiceschanged = () => refreshAudioUI(); }
  if (S.tts && S.tts.onState) S.tts.onState(() => {});
  route();
}
addEventListener("DOMContentLoaded", () => setTimeout(boot, 0));
