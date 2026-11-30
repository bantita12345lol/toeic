/* backup: export / import (merge, replace), validation, integrity check, recovery, clear data, Backup & Restore Center */
"use strict";
const APP = { name: "TOEIC All-in-One", version: "1.8.0", schema: 1 };
const Backup = (() => {
  const isArr = Array.isArray, isObj = o => o && typeof o === "object" && !isArr(o);
  const fileName = () => `TOEIC_AllInOne_Backup_${today()}.json`;

  async function collect() {
    const [profile, seen, srs, cards, tests, mistakes, lessons] = await Promise.all([Store.get("profile"), Store.get("profile/meta/seen"), Store.get("profile/meta/srs"), Store.get("profile/meta/cards"), Store.list("profile/tests"), Store.list("profile/mistakes"), Store.list("profile/lessons")]);
    for (const t of tests) { t.questions = {}; for (const b of t.plan || []) { const v = await Store.get("profile/tests/" + t.id + "/qs/" + b.key); if (v) t.questions[b.key] = { units: v.units || [] }; } }
    const data = { profile: profile || {}, meta: { seen: seen || { h: [], stems: [] }, srs: srs || { m: {} }, cards: cards || { list: [] } }, tests, mistakes, lessons };
    const counts = countsOf(data);
    return { app: APP.name, appVersion: APP.version, schemaVersion: APP.schema, backupDate: new Date().toISOString(), settings: (profile && profile.settings) || {}, data,
      metadata: { source: Store.name, counts, checksum: hash(JSON.stringify(data)), note: "ไฟล์สำรองของ TOEIC All-in-One นำเข้าได้ที่หน้า Backup & Restore ทั้งใน Claude, ไฟล์ Standalone และเว็บแอป" } };
  }
  function countsOf(d) {
    const tests = d.tests || [];
    return { tests: tests.length, submittedTests: tests.filter(t => t.status === "submitted").length, questions: tests.reduce((a, t) => a + Object.values(t.questions || {}).reduce((x, b) => x + (b.units || []).reduce((y, u) => y + (u.qs || []).length, 0), 0), 0),
      mistakes: (d.mistakes || []).length, lessons: (d.lessons || []).length, cards: ((d.meta && d.meta.cards && d.meta.cards.list) || []).length, srs: Object.keys((d.meta && d.meta.srs && d.meta.srs.m) || {}).length, studyDays: Object.keys((d.profile && d.profile.days) || {}).length };
  }
  async function deliver(text, name) {
    if (S.downloads) { await S.downloads.save({ filename: name, data: text }); return "saved"; }
    if (!window.claude) { const url = URL.createObjectURL(new Blob([text], { type: "application/json" })); const a = document.createElement("a"); a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 4000); return "link"; }
    return "copy";
  }
  async function exportNow(statusEl) {
    statusEl && (statusEl.innerHTML = `<span class="spin"></span> กำลังรวบรวมข้อมูล…`);
    const b = await collect(), text = JSON.stringify(b, null, 1), name = fileName();
    let how;
    try { how = await deliver(text, name); }
    catch (e) { statusEl && (statusEl.innerHTML = `<div class="note-box bad small">ยังไม่ได้บันทึกไฟล์ (${esc(e && e.code || "ยกเลิก")}) ลองกดใหม่ หรือคัดลอกข้อความด้านล่างไปบันทึกเป็นไฟล์ .json เอง</div>${copyBox(text)}`); return false; }
    if (how === "copy") { statusEl && (statusEl.innerHTML = `<div class="note-box warn small">หน้านี้ดาวน์โหลดไฟล์เองไม่ได้ คัดลอกข้อความทั้งหมดด้านล่าง แล้วบันทึกเป็นไฟล์ชื่อ <b>${name}</b></div>${copyBox(text)}`); return false; }
    S.profile.lastBackup = Date.now(); S.profile.lastBackupCounts = b.metadata.counts;
    await save.update("profile", { lastBackup: S.profile.lastBackup, lastBackupCounts: b.metadata.counts });
    statusEl && (statusEl.innerHTML = `<div class="note-box small"><b>${how === "saved" ? "บันทึกไฟล์แล้ว" : "เริ่มดาวน์โหลดแล้ว"}:</b> ${name} (${Math.round(text.length / 1024)} KB · ข้อสอบ ${b.metadata.counts.tests} ชุด · ข้อผิด ${b.metadata.counts.mistakes} ข้อ) ${how === "link" ? "ตรวจในโฟลเดอร์ดาวน์โหลดว่าไฟล์มาครบ" : ""}</div>`);
    return true;
  }
  const copyBox = text => `<textarea class="copybox" readonly rows="6" style="width:100%;font-family:monospace;font-size:.875rem;border:1px solid var(--rule);border-radius:10px;padding:8px;background:var(--ground);color:var(--ink)">${esc(text.length > 2e6 ? text.slice(0, 2e6) + "\n… (ยาวเกินแสดง ใช้การดาวน์โหลดแทน)" : text)}</textarea><button class="btn sm" data-copyall>คัดลอกทั้งหมด</button>`;
  document.addEventListener("click", e => { const b = e.target.closest("[data-copyall]"); if (!b) return; const t = b.previousElementSibling; navigator.clipboard && navigator.clipboard.writeText(t.value).then(() => toast("คัดลอกแล้ว"), () => { t.focus(); t.select(); toast("กด Ctrl/⌘+C เพื่อคัดลอก"); }) || (t.focus(), t.select()); });

  /* validation */
  function validate(obj) {
    const err = [], warn = [];
    if (!isObj(obj)) return { ok: false, err: ["ไฟล์ไม่ใช่ JSON object"], warn };
    if (obj.app !== APP.name) err.push(`ไฟล์นี้ไม่ใช่ข้อมูลของ ${APP.name} (app = ${esc(obj.app || "ไม่มี")})`);
    if (typeof obj.schemaVersion !== "number") err.push("ไม่มี schemaVersion");
    else if (obj.schemaVersion > APP.schema) err.push(`ไฟล์มาจากเวอร์ชันใหม่กว่า (schema ${obj.schemaVersion}) อัปเดตระบบก่อนนำเข้า`);
    const d = obj.data;
    if (!isObj(d)) err.push("ไม่มีส่วน data");
    else {
      if (!isObj(d.profile)) err.push("data.profile ไม่ถูกต้อง");
      for (const k of ["tests", "mistakes", "lessons"]) if (!isArr(d[k])) err.push(`data.${k} ต้องเป็นรายการ`);
      if (d.meta && !isObj(d.meta)) err.push("data.meta ไม่ถูกต้อง");
      if (!err.length) {
        const ids = k => { const seen = new Set(), dup = []; d[k].forEach(x => { if (!x || typeof x.id !== "string" || !x.id) err.push(`มีรายการใน ${k} ที่ไม่มี id`); else if (seen.has(x.id)) dup.push(x.id); else seen.add(x.id); }); if (dup.length) warn.push(`${k} มี id ซ้ำ ${dup.length} รายการ จะใช้รายการแรก`); };
        ["tests", "mistakes", "lessons"].forEach(ids);
        d.tests.forEach(t => { if (!isArr(t.plan)) err.push(`ข้อสอบ ${t.id} ไม่มี plan`); else for (const b of t.plan) if (t.have && t.have[b.key] && !(t.questions && t.questions[b.key])) warn.push(`ข้อสอบ ${t.id} ไม่มีโจทย์ส่วน ${b.key}`); });
        d.mistakes.forEach(m => { if (!m.q || !isArr(m.q.o) || typeof m.q.a !== "number") err.push(`ข้อผิด ${m.id} ไม่มีโจทย์ที่สมบูรณ์`); });
        if (obj.metadata && obj.metadata.checksum && obj.metadata.checksum !== hash(JSON.stringify(d))) warn.push("checksum ไม่ตรง ไฟล์อาจถูกแก้ไขหรือเสียบางส่วน (นำเข้าได้ แต่ตรวจผลหลังนำเข้า)");
      }
    }
    return { ok: !err.length, err: [...new Set(err)].slice(0, 20), warn: [...new Set(warn)].slice(0, 20), counts: isObj(d) && !err.length ? countsOf(d) : null };
  }
  const dedupe = arr => { const s = new Set(); return arr.filter(x => !s.has(x.id) && s.add(x.id)); };
  function migrate(obj) { /* schema 1 is current; older schemas are upgraded here without dropping fields */ return obj; }

  async function planMerge(b) {
    const cur = await collect(), d = b.data, r = { tests: [0, 0, 0], mistakes: [0, 0, 0], lessons: [0, 0], cards: 0 };
    const ct = new Map(cur.data.tests.map(t => [t.id, t])), cm = new Map(cur.data.mistakes.map(m => [m.id, m])), cl = new Set(cur.data.lessons.map(l => l.id));
    for (const t of dedupe(d.tests)) { const x = ct.get(t.id); if (!x) r.tests[0]++; else if (t.status === "submitted" && x.status !== "submitted") r.tests[1]++; else r.tests[2]++; }
    for (const m of dedupe(d.mistakes)) { const x = cm.get(m.id); if (!x) r.mistakes[0]++; else if ((m.detail && !x.detail) || (m.retries || []).length > (x.retries || []).length || (m.status === "understood" && x.status !== "understood")) r.mistakes[1]++; else r.mistakes[2]++; }
    for (const l of dedupe(d.lessons)) cl.has(l.id) ? r.lessons[1]++ : r.lessons[0]++;
    const have = new Set((cur.data.meta.cards.list || []).map(c => norm(c.w)));
    r.cards = ((d.meta && d.meta.cards && d.meta.cards.list) || []).filter(c => c && c.w && !have.has(norm(c.w))).length;
    return { cur, r };
  }
  async function raw(fn) { SaveState.pending++; drawSaveState(); try { const v = await withRetry(fn); SaveState.failed = null; SaveState.last = Date.now(); return v; } catch (e) { SaveState.failed = e && (e.code || e.name) || "error"; throw e; } finally { SaveState.pending--; drawSaveState(); } }
  async function writeTest(t) { const { questions = {}, ...doc } = t; for (const [k, v] of Object.entries(questions)) await raw(() => Store.set("profile/tests/" + t.id + "/qs/" + k, { units: v.units || [] })); await raw(() => Store.set("profile/tests/" + t.id, doc)); }
  async function keepRecovery(snapshot) { try { if (!IdbStore.db) await IdbStore.open(); await IdbStore.tx("readwrite", st => st.put({ at: Date.now(), snapshot }, "__recovery__")); return true; } catch (e) { return false; } }
  async function getRecovery() { try { if (!IdbStore.db) await IdbStore.open(); return await IdbStore.tx("readonly", st => st.get("__recovery__")) || null; } catch (e) { return null; } }

  async function merge(b) {
    b = migrate(b); const { cur } = await planMerge(b), d = b.data;
    await keepRecovery(cur);
    const ct = new Map(cur.data.tests.map(t => [t.id, t])), cm = new Map(cur.data.mistakes.map(m => [m.id, m])), cl = new Set(cur.data.lessons.map(l => l.id));
    for (const t of dedupe(d.tests)) { const x = ct.get(t.id); if (!x || (t.status === "submitted" && x.status !== "submitted")) await writeTest(t); }
    for (const m of dedupe(d.mistakes)) { const x = cm.get(m.id);
      if (!x) await raw(() => Store.set("profile/mistakes/" + m.id, m));
      else { const n = clone(x); let ch = false; if (m.detail && !x.detail) { n.detail = m.detail; ch = true; } if ((m.retries || []).length > (x.retries || []).length) { n.retries = m.retries; ch = true; } if (m.status === "understood" && x.status !== "understood") { n.status = "understood"; ch = true; } if (ch) await raw(() => Store.set("profile/mistakes/" + m.id, n)); } }
    for (const l of dedupe(d.lessons)) if (!cl.has(l.id)) await raw(() => Store.set("profile/lessons/" + l.id, l));
    /* profile */
    const p = clone(cur.data.profile && Object.keys(cur.data.profile).length ? cur.data.profile : d.profile), bp = d.profile;
    p.days = p.days || {}; for (const [k, v] of Object.entries(bp.days || {})) { const a = p.days[k] || {}; p.days[k] = { ...a, ...v, ms: Math.max(a.ms || 0, v.ms || 0), q: Math.max(a.q || 0, v.q || 0), tests: [...new Set([...(a.tests || []), ...(v.tests || [])])] }; }
    p.lessonsDone = { ...(bp.lessonsDone || {}), ...Object.fromEntries(Object.entries(p.lessonsDone || {}).filter(([, v]) => v)) };
    if (typeof mergeReflect === "function") p.reflect = mergeReflect(bp.reflect, p.reflect);
    p.cur = { ...(bp.cur || {}), ...(p.cur || {}) };
    p.totalQ = Math.max(p.totalQ || 0, bp.totalQ || 0); p.created = [p.created, bp.created].filter(Boolean).sort()[0]; p.plan = p.plan || bp.plan; p.settings = { ...(bp.settings || {}), ...(p.settings || {}) };
    await raw(() => Store.set("profile", p));
    /* meta */
    const bm = d.meta || {}, cmeta = cur.data.meta;
    const seen = { h: [...new Set([...(cmeta.seen.h || []), ...((bm.seen && bm.seen.h) || [])])].slice(-6000), stems: [...new Set([...((bm.seen && bm.seen.stems) || []), ...(cmeta.seen.stems || [])])].slice(-150) };
    const srs = { m: { ...cmeta.srs.m } }; for (const [k, v] of Object.entries((bm.srs && bm.srs.m) || {})) { const a = srs.m[k]; if (!a || (v.last || "") > (a.last || "")) srs.m[k] = v; }
    const have = new Set((cmeta.cards.list || []).map(c => norm(c.w))); const cards = { list: (cmeta.cards.list || []).concat(((bm.cards && bm.cards.list) || []).filter(c => c && c.w && !have.has(norm(c.w)) && have.add(norm(c.w)))) };
    await raw(() => Store.set("profile/meta/seen", seen)); await raw(() => Store.set("profile/meta/srs", srs)); await raw(() => Store.set("profile/meta/cards", cards));
  }
  async function wipe(snapshot) {
    const d = snapshot.data;
    for (const t of d.tests) { for (const k of Object.keys(t.questions || {})) await raw(() => Store.del("profile/tests/" + t.id + "/qs/" + k)); await raw(() => Store.del("profile/tests/" + t.id)); }
    for (const m of d.mistakes) await raw(() => Store.del("profile/mistakes/" + m.id));
    for (const l of d.lessons) await raw(() => Store.del("profile/lessons/" + l.id));
    for (const k of ["profile/meta/seen", "profile/meta/srs", "profile/meta/cards", "profile"]) await raw(() => Store.del(k));
  }
  async function writeAll(b) {
    const d = b.data;
    for (const t of dedupe(d.tests)) await writeTest(t);
    for (const m of dedupe(d.mistakes)) await raw(() => Store.set("profile/mistakes/" + m.id, m));
    for (const l of dedupe(d.lessons)) await raw(() => Store.set("profile/lessons/" + l.id, l));
    const m = d.meta || {};
    await raw(() => Store.set("profile/meta/seen", m.seen || { h: [], stems: [] })); await raw(() => Store.set("profile/meta/srs", m.srs || { m: {} })); await raw(() => Store.set("profile/meta/cards", m.cards || { list: [] }));
    await raw(() => Store.set("profile", d.profile));
  }
  async function replace(b) {
    b = migrate(b);
    const cur = await collect();
    const kept = await keepRecovery(cur);
    try { await wipe(cur); await writeAll(b); }
    catch (e) {
      console.warn("replace failed, rolling back", e);
      try { await wipe(b); await writeAll(cur); } catch (e2) { throw { code: "rollback_failed", message: "นำเข้าไม่สำเร็จและย้อนกลับไม่ครบ" + (kept ? " ใช้ปุ่ม “กู้คืนสถานะก่อนนำเข้าล่าสุด” เพื่อกู้ข้อมูลเดิม" : "") }; }
      throw { code: "import_failed", message: "นำเข้าไม่สำเร็จ ข้อมูลเดิมถูกย้อนกลับแล้ว (" + (e && (e.code || e.name) || "error") + ")" };
    }
  }
  async function integrity() {
    const d = (await collect()).data, out = [];
    const add = (s, t) => out.push([s, t]);
    add(d.profile && d.profile.v ? "ok" : "bad", d.profile && d.profile.v ? "โปรไฟล์และการตั้งค่า: พบ" : "ไม่พบโปรไฟล์");
    const ids = new Set(); let dup = 0; d.tests.forEach(t => ids.has(t.id) ? dup++ : ids.add(t.id));
    add(dup ? "bad" : "ok", `ข้อสอบ ${d.tests.length} ชุด · id ซ้ำ ${dup}`);
    let missing = 0, qs = 0; d.tests.forEach(t => (t.plan || []).forEach(b => { if (t.have && t.have[b.key]) { if (!t.questions[b.key]) missing++; else qs += t.questions[b.key].units.reduce((a, u) => a + u.qs.length, 0); } }));
    add(missing ? "warn" : "ok", `โจทย์ในข้อสอบ ${qs} ข้อ · ส่วนที่หายไป ${missing}`);
    const badSub = d.tests.filter(t => t.status === "submitted" && !t.result).length; add(badSub ? "warn" : "ok", `ข้อสอบที่ส่งแล้วแต่ไม่มีผลคะแนน ${badSub}`);
    const orphan = d.mistakes.filter(m => !ids.has(m.testId)).length, badM = d.mistakes.filter(m => !m.q || !Array.isArray(m.q.o)).length;
    add(badM ? "bad" : "ok", `ข้อผิดใน Mistake Bank ${d.mistakes.length} ข้อ · ข้อมูลไม่สมบูรณ์ ${badM}`);
    add(orphan ? "warn" : "ok", `ข้อผิดที่ชุดข้อสอบต้นทางถูกลบไปแล้ว ${orphan} (ยังใช้ทบทวนได้ตามปกติ)`);
    const cardIds = new Set(allCards().map(c => c.id)), strayS = Object.keys(d.meta.srs.m || {}).filter(k => !cardIds.has(k)).length;
    add(strayS ? "warn" : "ok", `สถานะ Flashcards ${Object.keys(d.meta.srs.m || {}).length} ใบ · ไม่พบการ์ดคู่กัน ${strayS}`);
    const cw = new Set(); let dupC = 0; (d.meta.cards.list || []).forEach(c => cw.has(norm(c.w)) ? dupC++ : cw.add(norm(c.w))); add(dupC ? "warn" : "ok", `คำศัพท์ที่เพิ่มเอง ${(d.meta.cards.list || []).length} คำ · ซ้ำ ${dupC}`);
    add("ok", `บทเรียน AI ${d.lessons.length} บท`);
    return out;
  }
  async function clearAll() { const cur = await collect(); await keepRecovery(cur); await wipe(cur); }
  return { collect, exportNow, validate, planMerge, merge, replace, integrity, clearAll, getRecovery, countsOf, fileName };
})();

async function reloadState() { S.tests = []; S.mistakes = []; S.lessons = {}; await loadAll(); }
function backupDue() {
  const has = S.tests.length || S.mistakes.length || Object.keys(S.profile.days || {}).length;
  if (!has) return null;
  const last = S.profile.lastBackup, age = last ? Math.floor((Date.now() - last) / 864e5) : null;
  const pending = S.tests.filter(t => !last || (t.submittedAt || t.created) > last).length + S.mistakes.filter(m => !last || m.created > last).length + Object.values(S.lessons).filter(l => !last || l.created > last).length;
  return { last, age, pending, due: !last || age >= 7 };
}

/* Dashboard reminder */
const _dash = PAGES.dashboard;
PAGES.dashboard = async (main, arg) => {
  await _dash(main, arg);
  const b = backupDue();
  if (b && b.due) main.querySelector(".pagehead").insertAdjacentHTML("afterend", `<div class="note-box warn small"><b>${b.last ? `ไม่ได้สำรองข้อมูลมา ${b.age} วัน` : "ยังไม่เคยสำรองข้อมูล"}</b> · มีรายการใหม่ที่ยังไม่ได้สำรอง ${b.pending} รายการ <a class="btn sm" href="#backup">ไปที่ Backup &amp; Restore</a></div>`);
};

/* Backup & Restore Center */
PAGES.backup = async main => {
  main.onclick = null; main.onchange = null;
  const b = backupDue() || { pending: 0 }, last = S.profile.lastBackup;
  const counts = Backup.countsOf({ profile: S.profile, meta: S.meta, tests: S.tests, mistakes: S.mistakes, lessons: Object.values(S.lessons) });
  const rec = await Backup.getRecovery();
  let est = null; try { est = navigator.storage && navigator.storage.estimate ? await navigator.storage.estimate() : null; } catch (e) {}
  main.innerHTML = `${head("Backup & Restore", "สำรองข้อมูลเป็นไฟล์ JSON เก็บไว้เอง เพื่อใช้ต่อได้แม้ไม่มี Claude")}
  <section class="panel"><h2>สถานะ</h2>
    <div class="stats">${statTile("Last Backup", last ? thDate(ymd(new Date(last))) : "ยังไม่เคย", last ? `${pad2(new Date(last).getHours())}:${pad2(new Date(last).getMinutes())} น.` : "")}${statTile("Backup Status", b.due ? "ควรสำรอง" : "ปกติ", b.pending ? `รอสำรอง ${b.pending} รายการ` : "ไม่มีรายการค้าง")}${statTile("Total Records", counts.tests + counts.mistakes + counts.lessons + counts.cards, `ข้อสอบ ${counts.tests} · ข้อผิด ${counts.mistakes} · บทเรียน ${counts.lessons} · คำ ${counts.cards}`)}${statTile("Storage", S.mode === "db" ? "บัญชี Claude" : Store.name, est && est.quota ? `ใช้ ${Math.round(est.usage / 1048576)} MB จาก ${Math.round(est.quota / 1048576)} MB (เบราว์เซอร์)` : S.mode === "db" ? "ผูกกับบัญชีที่เปิด Artifact นี้" : "เก็บในเบราว์เซอร์นี้เท่านั้น")}${statTile("App Version", APP.version)}${statTile("Schema Version", APP.schema)}</div>
    <div class="small" id="sstat"></div>
  </section>
  <div class="grid">
    <section class="panel"><h2>Export Full Backup</h2><p class="small">รวมทุกอย่าง: โปรไฟล์ การตั้งค่า เวลาเรียนรายวัน ข้อสอบทุกชุดพร้อมโจทย์และคำตอบ ผลคะแนน Mistake Bank เฉลยละเอียด บทเรียน AI คำศัพท์ที่เพิ่ม และสถานะ Flashcards</p>
      <button class="btn pri" id="bExp">Export Full Backup</button><div id="expmsg"></div>
      <p class="small muted">แนะนำให้ Export ทุกสัปดาห์ แล้วเก็บไฟล์ไว้ใน Google Drive, OneDrive หรืออีเมลตัวเอง</p></section>
    <section class="panel"><h2>Import / Merge / Restore</h2>
      <div class="dropzone" id="drop"><p style="margin:0 0 8px">ลากไฟล์ .json มาวางที่นี่ หรือ</p><label class="btn"><input type="file" id="fileIn" accept=".json,application/json" hidden>เลือกไฟล์ Backup</label></div>
      <div id="impmsg"></div></section>
  </div>
  <div class="grid">
    <section class="panel"><h2>ตรวจสอบความสมบูรณ์ของข้อมูล</h2><p class="small">ตรวจ id ซ้ำ โจทย์ที่หาย ผลคะแนนที่หาย ข้อมูลที่อ้างถึงกันไม่ครบ</p><button class="btn" id="bChk">ตรวจสอบข้อมูลตอนนี้</button><div id="chk"></div></section>
    <section class="panel"><h2>กู้คืนและล้างข้อมูล</h2>
      ${rec ? `<p class="small">มีสำเนาสถานะก่อนการนำเข้าหรือล้างข้อมูลครั้งล่าสุด (${thDate(ymd(new Date(rec.at)))} ${pad2(new Date(rec.at).getHours())}:${pad2(new Date(rec.at).getMinutes())} น.) เก็บในเบราว์เซอร์นี้</p><div class="row"><button class="btn" id="bRec">กู้คืนสถานะก่อนนำเข้าล่าสุด</button><button class="btn sm" id="bRecExp">Export สำเนานี้เป็นไฟล์</button></div>` : `<p class="small muted">ยังไม่มีสำเนาสถานะก่อนนำเข้า (ระบบจะสร้างให้อัตโนมัติทุกครั้งก่อน Import หรือ Clear Data)</p>`}
      <hr style="border:0;border-top:1px dashed var(--rule);width:100%">
      <p class="small"><b class="res-bad">Clear Data</b> ลบข้อมูลทั้งหมดของคุณในระบบนี้ (${S.mode === "db" ? "ในบัญชี Claude" : "ในเบราว์เซอร์นี้"}) บทเรียนในตัวและคำศัพท์ Day 1–2 ไม่ถูกลบ</p><button class="btn danger" id="bClr">Clear Data…</button></section>
  </div>
  <section class="panel"><h2>ใช้นอก Claude (Standalone)</h2><p class="small">ไฟล์ <b>TOEIC_AllInOne_Standalone.html</b> ในโฟลเดอร์โปรเจกต์ (toeic/) เปิดด้วย Chrome, Edge, Safari หรือ Firefox ได้โดยไม่ต้องมี Claude: Import ไฟล์ Backup นี้แล้วใช้ Dashboard, บทเรียนการ์ด, Flashcards, Mistake Bank, Score History, Roadmap และทำข้อสอบชุดเดิมซ้ำได้ ส่วนที่ต้องใช้ Claude (สร้างข้อสอบใหม่ เฉลย 12 ขั้นใหม่ บทเรียน AI ใหม่) จะใช้ไม่ได้ และไม่มีการซิงก์ข้ามเครื่องอัตโนมัติ ย้ายข้อมูลด้วย Export/Import เท่านั้น</p></section>`;
  const showImp = async (obj, text) => {
    const box = $("#impmsg"), v = Backup.validate(obj);
    if (!v.ok) { box.innerHTML = `<div class="note-box bad small"><b>นำเข้าไม่ได้ ข้อมูลเดิมไม่ถูกแตะต้อง</b><ul>${v.err.map(e => `<li>${esc(e)}</li>`).join("")}</ul></div>`; return; }
    const { r } = await Backup.planMerge(obj), c = v.counts;
    box.innerHTML = `<div class="note-box small"><b>ไฟล์ถูกต้อง</b> · ${esc(obj.app)} v${esc(obj.appVersion || "?")} · schema ${obj.schemaVersion} · สำรองเมื่อ ${esc(new Date(obj.backupDate).toLocaleString("th-TH"))}<br>ในไฟล์: ข้อสอบ ${c.tests} ชุด (${c.questions} ข้อ) · ข้อผิด ${c.mistakes} · บทเรียน ${c.lessons} · คำศัพท์ ${c.cards} · สถานะการ์ด ${c.srs} · วันเรียน ${c.studyDays}
      ${v.warn.length ? `<div class="res-bad">${v.warn.map(esc).join("<br>")}</div>` : ""}</div>
      <div class="grid"><div class="panel" style="gap:8px"><h3>Merge</h3><p class="small">รวมกับข้อมูลปัจจุบัน ตรวจ id ไม่ให้ซ้ำ<br>ข้อสอบ: เพิ่ม ${r.tests[0]} · แทนที่ ${r.tests[1]} (ชุดที่ในไฟล์ส่งแล้ว) · ข้าม ${r.tests[2]} (มีแล้ว)<br>ข้อผิด: เพิ่ม ${r.mistakes[0]} · อัปเดต ${r.mistakes[1]} · ข้าม ${r.mistakes[2]}<br>บทเรียน: เพิ่ม ${r.lessons[0]} · ข้าม ${r.lessons[1]} · คำศัพท์ใหม่ ${r.cards}</p><button class="btn pri" id="bMerge">Merge Backup</button></div>
      <div class="panel" style="gap:8px"><h3>Replace All (Restore)</h3><p class="small">ลบข้อมูลปัจจุบันทั้งหมด (ข้อสอบ ${S.tests.length} ชุด · ข้อผิด ${S.mistakes.length} ข้อ) แล้วแทนด้วยข้อมูลในไฟล์ ระบบเก็บสำเนาก่อนแทนที่ไว้ให้กู้คืนได้</p><button class="btn danger" id="bRepl">Restore Backup (Replace All)</button></div></div>`;
    const run = async (fn, label) => {
      box.querySelectorAll("button").forEach(x => x.disabled = true);
      box.insertAdjacentHTML("beforeend", `<p class="small" id="runmsg"><span class="spin"></span> กำลัง${label}…</p>`);
      try { await fn(obj); await reloadState(); toast(label + "สำเร็จ"); route(); }
      catch (e) { $("#runmsg").outerHTML = `<div class="note-box bad small">${esc(e && e.message || e && e.code || "เกิดข้อผิดพลาด")}</div>`; await reloadState(); }
    };
    $("#bMerge").onclick = () => run(Backup.merge, "รวมข้อมูล");
    $("#bRepl").onclick = async () => { if (await ask("แทนที่ข้อมูลทั้งหมด?", `ข้อมูลปัจจุบัน ข้อสอบ ${S.tests.length} ชุด และข้อผิด ${S.mistakes.length} ข้อ จะถูกแทนด้วยข้อมูลในไฟล์ แนะนำให้ Export ข้อมูลปัจจุบันเก็บไว้ก่อน`, "แทนที่ทั้งหมด")) run(Backup.replace, "กู้คืนข้อมูล"); };
  };
  const readFile = f => { if (!f) return; if (f.size > 60 * 1048576) { $("#impmsg").innerHTML = `<div class="note-box bad small">ไฟล์ใหญ่เกินไป</div>`; return; }
    const rd = new FileReader(); rd.onload = () => { let obj; try { obj = JSON.parse(rd.result); } catch (e) { $("#impmsg").innerHTML = `<div class="note-box bad small"><b>ไฟล์นี้ไม่ใช่ JSON ที่ถูกต้อง</b> ข้อมูลเดิมไม่ถูกแตะต้อง (${esc(e.message)})</div>`; return; } showImp(obj); }; rd.onerror = () => $("#impmsg").innerHTML = `<div class="note-box bad small">อ่านไฟล์ไม่ได้</div>`; rd.readAsText(f); };
  $("#fileIn").onchange = e => readFile(e.target.files[0]);
  const dz = $("#drop"); dz.ondragover = e => { e.preventDefault(); dz.classList.add("over"); }; dz.ondragleave = () => dz.classList.remove("over"); dz.ondrop = e => { e.preventDefault(); dz.classList.remove("over"); readFile(e.dataTransfer.files[0]); };
  $("#bExp").onclick = async () => { $("#bExp").disabled = true; await Backup.exportNow($("#expmsg")); $("#bExp").disabled = false; };
  $("#bChk").onclick = async () => { $("#chk").innerHTML = `<span class="spin"></span>`; const r = await Backup.integrity(); $("#chk").innerHTML = `<div class="chk">${r.map(([s, t]) => `<span class="s-${s}">${s === "ok" ? "ผ่าน" : s === "warn" ? "เตือน" : "ผิดพลาด"}</span><span>${esc(t)}</span>`).join("")}</div>`; };
  $("#bRec") && ($("#bRec").onclick = async () => { if (!(await ask("กู้คืนสถานะก่อนนำเข้าล่าสุด?", "ข้อมูลปัจจุบันจะถูกแทนด้วยสำเนาที่เก็บไว้ก่อนการนำเข้า/ล้างข้อมูลครั้งล่าสุด", "กู้คืน"))) return; try { await Backup.replace(rec.snapshot); await reloadState(); toast("กู้คืนแล้ว"); route(); } catch (e) { toast(e.message || "กู้คืนไม่สำเร็จ", 5000); } });
  $("#bRecExp") && ($("#bRecExp").onclick = async () => { try { const how = await (async () => { if (S.downloads) { await S.downloads.save({ filename: "TOEIC_AllInOne_Recovery_" + today() + ".json", data: JSON.stringify(rec.snapshot) }); return 1; } if (!window.claude) { const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([JSON.stringify(rec.snapshot)], { type: "application/json" })); a.download = "TOEIC_AllInOne_Recovery_" + today() + ".json"; a.click(); return 1; } return 0; })(); if (!how) toast("หน้านี้ดาวน์โหลดไม่ได้"); } catch (e) { toast("ยังไม่ได้บันทึกไฟล์"); } });
  $("#bClr").onclick = () => modal(`<h3>ลบข้อมูลทั้งหมด?</h3><p class="small">จะลบข้อสอบ ${S.tests.length} ชุด ข้อผิด ${S.mistakes.length} ข้อ บทเรียน AI ${Object.keys(S.lessons).length} บท สถานะ Flashcards และเวลาเรียนทั้งหมด ระบบเก็บสำเนาไว้ในเบราว์เซอร์นี้หนึ่งชุดเพื่อกู้คืน แต่ควร Export ก่อน</p><label class="small">พิมพ์คำว่า <b>ลบทั้งหมด</b> เพื่อยืนยัน<input type="text" id="clrTxt" style="width:100%;margin-top:4px" autocomplete="off"></label><div class="row" style="justify-content:flex-end"><button class="btn" data-x="0">ยกเลิก</button><button class="btn danger" data-x="1" disabled id="clrGo">ลบข้อมูลทั้งหมด</button></div>`,
    (m, close) => { const t = m.querySelector("#clrTxt"), g = m.querySelector("#clrGo"); t.oninput = () => g.disabled = t.value.trim() !== "ลบทั้งหมด"; m.addEventListener("click", async e => { const x = e.target.closest("[data-x]"); if (!x) return; if (x.dataset.x === "0") return close(); if (g.disabled) return; g.disabled = true; g.textContent = "กำลังลบ…"; try { await Backup.clearAll(); close(); await reloadState(); toast("ลบข้อมูลแล้ว"); route(); } catch (er) { close(); toast("ลบไม่สำเร็จ: " + (er && (er.code || er.name)), 5000); } }); setTimeout(() => t.focus(), 50); });
};
