/* sync: optional sign-in and automatic sync through the learner's own Supabase project.
   Local-first: every write goes to IndexedDB first (works offline), then a queue (outbox) sends it to Supabase.
   Only the public anon key is used; Row Level Security on the table keeps each account's rows private. */
"use strict";
const Sync = (() => {
  const LS = { cfg: "toeic1-sync-config", sess: "toeic1-sync-session", out: "toeic1-sync-outbox", cur: "toeic1-sync-cursor", last: "toeic1-sync-last", uid: "toeic1-sync-linked" };
  const rd = k => { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } };
  const wr = (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
  const MERGE = new Set(["profile", "profile/meta/seen", "profile/meta/srs", "profile/meta/cards"]);
  const st = { state: "off", msg: "", busy: false, timer: 0, base: null, onChange: null };
  let outbox = rd(LS.out) || {};

  function config() {
    const c = window.TOEIC_SYNC || {}, u = rd(LS.cfg) || {};
    const url = String(c.url || u.url || "").trim().replace(/\/+$/, ""), key = String(c.anonKey || u.anonKey || "").trim();
    return url && key && /^https:\/\//.test(url) || /^http:\/\/(127\.0\.0\.1|localhost)/.test(url) && key ? { url, key, fromFile: !!(c.url && c.anonKey) } : null;
  }
  const session = () => rd(LS.sess);
  const enabled = () => !!(config() && session());

  /* ---------- HTTP ---------- */
  async function http(path, { method = "GET", body, auth = true, headers = {} } = {}) {
    const c = config(); if (!c) throw { code: "no_config", message: "ยังไม่ได้ตั้งค่า Supabase" };
    const h = { apikey: c.key, "Content-Type": "application/json", ...headers };
    if (auth) { const s = await fresh(); h.Authorization = "Bearer " + s.access_token; }
    let res;
    try { res = await fetch(c.url + path, { method, headers: h, body: body == null ? undefined : JSON.stringify(body) }); }
    catch (e) { throw { code: "offline", message: "เชื่อมต่อ Supabase ไม่ได้ (ออฟไลน์หรือเครือข่ายขัดข้อง)" }; }
    const text = await res.text(); let data = null; try { data = text ? JSON.parse(text) : null; } catch (e) { data = text; }
    if (!res.ok) throw { code: res.status === 401 ? "unauthorized" : "http_" + res.status, status: res.status, message: (data && (data.msg || data.message || data.error_description || data.error)) || "HTTP " + res.status };
    return data;
  }
  const keep = d => { const s = { access_token: d.access_token, refresh_token: d.refresh_token, expires_at: Date.now() + (d.expires_in || 3600) * 1000, user: d.user && { id: d.user.id, email: d.user.email } }; wr(LS.sess, s); return s; };
  let refreshing = null;
  async function fresh() {
    const s = session(); if (!s) throw { code: "signed_out", message: "ยังไม่ได้เข้าสู่ระบบ" };
    if (s.expires_at - Date.now() > 60000) return s;
    refreshing = refreshing || (async () => {
      try { return keep(await http("/auth/v1/token?grant_type=refresh_token", { method: "POST", body: { refresh_token: s.refresh_token }, auth: false })); }
      catch (e) { if (e.status === 400 || e.status === 401) { wr(LS.sess, null); set("signed_out", "หมดเวลาเข้าสู่ระบบ กรุณาเข้าสู่ระบบใหม่"); } throw e; }
      finally { setTimeout(() => refreshing = null, 0); }
    })();
    return refreshing;
  }

  /* ---------- status ---------- */
  function set(state, msg = "") { st.state = state; st.msg = msg; draw(); }
  function draw() {
    const el = document.getElementById("syncst"); if (!el) return;
    const n = Object.keys(outbox).length, last = rd(LS.last), s = session();
    const t = last ? new Date(last) : null, when = t ? `${pad2(t.getHours())}:${pad2(t.getMinutes())}` : "";
    const txt = !config() ? "" : !s ? "ซิงก์: ยังไม่ได้เข้าสู่ระบบ" :
      st.state === "syncing" ? "กำลังซิงก์…" :
      st.state === "error" ? "ซิงก์ไม่สำเร็จ · " + st.msg :
      !navigator.onLine || st.state === "offline" ? `ออฟไลน์ · รอส่ง ${n} รายการ` :
      n ? `รอซิงก์ ${n} รายการ` : `Synced${when ? " · Last synced " + when : ""}`;
    el.hidden = !txt; el.textContent = txt; el.className = "syncst " + (!s ? "" : st.state === "error" ? "fail" : n || st.state === "syncing" ? "ing" : "ok");
    if (st.onChange) st.onChange();
  }

  /* ---------- store wrapper: write locally, queue for upload ---------- */
  function mark(p, ts = Date.now()) { if (!session() || p.startsWith("__")) return; outbox[p] = ts; wr(LS.out, outbox); draw(); schedule(1500); }
  function wrap(base) {
    st.base = base;
    return {
      name: base.name, get: p => base.get(p), list: c => base.list(c), keys: () => base.keys(),
      async set(p, o) { await base.set(p, o); mark(p); },
      async update(p, o) { await base.update(p, o); mark(p); },
      async del(p) { await base.del(p); mark(p); },
    };
  }

  /* ---------- merging docs that both devices change all the time ---------- */
  function mergeDoc(p, a, b, aTs, bTs) {
    if (!a) return b; if (!b) return a;
    const [old, nw] = aTs > bTs ? [b, a] : [a, b];
    if (p === "profile") {
      const r = { ...old, ...nw }, days = { ...(old.days || {}) };
      for (const [k, v] of Object.entries(nw.days || {})) { const x = days[k] || {}; days[k] = { ...x, ...v, ms: Math.max(x.ms || 0, v.ms || 0), q: Math.max(x.q || 0, v.q || 0), tests: [...new Set([...(x.tests || []), ...(v.tests || [])])] }; }
      r.days = days; r.lessonsDone = { ...(old.lessonsDone || {}), ...(nw.lessonsDone || {}) };
      if (typeof mergeReflect === "function") r.reflect = mergeReflect(old.reflect, nw.reflect);
      r.cur = { ...(old.cur || {}), ...(nw.cur || {}) };
      r.totalQ = Math.max(old.totalQ || 0, nw.totalQ || 0); r.created = [old.created, nw.created].filter(Boolean).sort()[0];
      r.lastBackup = Math.max(old.lastBackup || 0, nw.lastBackup || 0) || undefined;
      return r;
    }
    if (p === "profile/meta/seen") return { h: [...new Set([...(old.h || []), ...(nw.h || [])])].slice(-6000), stems: [...new Set([...(old.stems || []), ...(nw.stems || [])])].slice(-150) };
    if (p === "profile/meta/srs") { const m = { ...(old.m || {}) }; for (const [k, v] of Object.entries(nw.m || {})) { const x = m[k]; if (!x || (v.last || "") >= (x.last || "")) m[k] = v; } return { ...old, ...nw, m }; }
    if (p === "profile/meta/cards") { const seen = new Set(), list = []; for (const c of [...(nw.list || []), ...(old.list || [])]) { const k = norm(c && c.w || ""); if (k && !seen.has(k)) { seen.add(k); list.push(c); } } return { ...old, ...nw, list }; }
    return nw;
  }
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

  /* ---------- pull / push ---------- */
  async function pull() {
    const base = st.base; let cursor = rd(LS.cur) || 0, changed = 0;
    for (let guard = 0; guard < 200; guard++) {
      const from = Math.max(0, cursor - 20); /* small overlap: a write committed late is not skipped */
      const rows = await http(`/rest/v1/kv?select=path,doc,deleted,client_ts,seq&seq=gt.${from}&order=seq.asc&limit=200`);
      if (!rows.length) break;
      for (const r of rows) {
        const p = r.path; if (!p || p.startsWith("__")) continue;
        const local = await base.get(p), pend = outbox[p];
        if (MERGE.has(p) && !r.deleted) {
          const m = mergeDoc(p, local, r.doc, pend || 0, r.client_ts || 0);
          if (!same(m, local)) { await base.set(p, m); changed++; }
          if (!same(m, r.doc)) { if (!pend) { outbox[p] = Date.now(); } } else delete outbox[p];
          continue;
        }
        if (pend && pend > (r.client_ts || 0)) continue; /* local edit is newer: it will be sent */
        if (r.deleted) { if (local) { await base.del(p); changed++; } }
        else if (!same(local, r.doc)) { await base.set(p, r.doc); changed++; }
        if (pend) delete outbox[p];
      }
      cursor = Math.max(cursor, ...rows.map(r => +r.seq || 0)); wr(LS.cur, cursor); wr(LS.out, outbox);
      if (rows.length < 200) break;
    }
    return changed;
  }
  async function push() {
    const base = st.base, paths = Object.keys(outbox); let sent = 0;
    while (paths.length) {
      const batch = [], ts = {}; let size = 0;
      while (paths.length && batch.length < 40 && size < 600000) {
        const p = paths.shift(), doc = await base.get(p), j = doc ? JSON.stringify(doc) : "";
        batch.push({ path: p, doc: doc || null, deleted: !doc, client_ts: outbox[p] }); ts[p] = outbox[p]; size += j.length;
      }
      await http("/rest/v1/rpc/push_docs", { method: "POST", body: { docs: batch } });
      for (const [p, t] of Object.entries(ts)) if (outbox[p] === t) delete outbox[p];
      wr(LS.out, outbox); sent += batch.length; draw();
    }
    return sent;
  }
  async function run(reason) {
    if (!enabled() || st.busy || !st.base) return;
    if (!navigator.onLine) { set("offline"); return; }
    st.busy = true; set("syncing");
    try {
      const changed = await pull(); await push();
      wr(LS.last, Date.now()); set("ok");
      if (changed && typeof onRemote === "function") await onRemote(changed);
    } catch (e) { console.warn("sync", e); set(e.code === "offline" ? "offline" : e.code === "signed_out" ? "signed_out" : "error", e.message || e.code || "error"); }
    finally { st.busy = false; draw(); }
  }
  function schedule(ms) { clearTimeout(st.timer); st.timer = setTimeout(() => run("timer"), ms); }

  /* refresh the screen after data came from another device (never in the middle of a test) */
  let deferred = 0;
  async function onRemote(n) {
    if (document.getElementById("tbar")) { deferred += n; return; }
    await reloadState(); renderSaveBox();
    if (/^(dashboard|history|mistakes|vocab|roadmap|curriculum|settings|backup|search)?$/.test((location.hash || "").slice(1).split("-")[0])) route();
    toast("ดึงข้อมูลจากเครื่องอื่นแล้ว (" + n + " รายการ)");
  }
  addEventListener("hashchange", () => { if (deferred && !document.getElementById("tbar")) { const n = deferred; deferred = 0; setTimeout(() => onRemote(n), 300); } });

  /* ---------- account ---------- */
  async function signIn(email, password) {
    const d = await http("/auth/v1/token?grant_type=password", { method: "POST", body: { email, password }, auth: false });
    return link(keep(d));
  }
  async function signUp(email, password) {
    const redirect = encodeURIComponent(location.origin + location.pathname);
    const d = await http("/auth/v1/signup?redirect_to=" + redirect, { method: "POST", body: { email, password }, auth: false });
    if (d && d.access_token) { await link(keep(d)); return "signed_in"; }
    return "confirm_email";
  }
  async function link(s) {
    const prev = rd(LS.uid);
    if (prev !== s.user.id) {
      /* new account on this device: everything already here is offered to that account (merge by id, newer edit wins) */
      wr(LS.cur, 0); outbox = {};
      const keys = (await st.base.keys()).filter(k => typeof k === "string" && !k.startsWith("__") && (k === "profile" || k.startsWith("profile/")));
      for (const k of keys) outbox[k] = MERGE.has(k) ? 1 : 0;
      wr(LS.out, outbox); wr(LS.uid, s.user.id);
    }
    set("ok"); await run("login"); return s;
  }
  async function signOut() {
    try { await http("/auth/v1/logout", { method: "POST" }); } catch (e) {}
    wr(LS.sess, null); set("signed_out"); draw();
  }
  async function newPassword(pw) { const d = await http("/auth/v1/user", { method: "PUT", body: { password: pw } }); return d; }
  async function recover(email) { return http("/auth/v1/recover?redirect_to=" + encodeURIComponent(location.origin + location.pathname), { method: "POST", body: { email }, auth: false }); }

  /* tokens arriving in the address bar from the confirmation / reset-password e-mail */
  let recovery = false;
  (function fromLink() {
    const h = location.hash || ""; if (!/access_token=/.test(h)) return;
    const q = new URLSearchParams(h.slice(1));
    if (q.get("access_token") && q.get("refresh_token")) {
      keep({ access_token: q.get("access_token"), refresh_token: q.get("refresh_token"), expires_in: +q.get("expires_in") || 3600, user: null });
      recovery = q.get("type") === "recovery";
      history.replaceState(null, "", location.pathname + (recovery ? "#settings" : "#dashboard"));
    }
  })();
  async function whoami() { const s = session(); if (!s || (s.user && s.user.id)) return; try { const u = await http("/auth/v1/user"); const n = session(); n.user = { id: u.id, email: u.email }; wr(LS.sess, n); } catch (e) {} }

  /* ---------- start ---------- */
  async function start() {
    if (!config()) return;
    await whoami();
    const s = session();
    if (s && s.user && rd(LS.uid) !== s.user.id) await link(s); else draw();
    addEventListener("online", () => schedule(500)); addEventListener("offline", () => set("offline"));
    document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") schedule(300); else if (Object.keys(outbox).length) run("hide"); });
    setInterval(() => { if (document.visibilityState === "visible") run("poll"); }, 60000);
    schedule(800);
  }
  return {
    config, session, enabled, wrap, start, run: () => run("manual"), signIn, signUp, signOut, newPassword, recover, mergeDoc,
    pending: () => Object.keys(outbox).length, last: () => rd(LS.last), state: () => st, recovery: () => recovery, clearRecovery: () => { recovery = false; },
    saveConfig(url, anonKey) { wr(LS.cfg, url ? { url, anonKey } : null); },
    onChange(fn) { st.onChange = fn; }, draw,
  };
})();

/* wrap whichever local store boot chose (IndexedDB, or localStorage as fallback) */
const _syncInitLocal = initLocal;
initLocal = async function () { await _syncInitLocal(); if (Sync.config()) Store = Sync.wrap(Store); };
addEventListener("DOMContentLoaded", () => setTimeout(() => { const wait = setInterval(() => { if (S.profile) { clearInterval(wait); Sync.start(); } }, 200); }, 0));
