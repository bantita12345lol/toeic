/* extra (web app only): mobile tab bar, Search, Settings, Help, export by category and CSV */
"use strict";

/* ---------- menu entries ---------- */
MENU.push(["g", "แอป"], ["search", "Search", 13], ["settings", "Settings", 14], ["help", "Help / คู่มือ", 15]);

/* ---------- mobile tab bar + sheets ---------- */
const TABS = [
  ["dashboard", "หน้าหลัก", '<path d="M3 11 12 4l9 7"/><path d="M5 10v10h14V10"/>'],
  ["test", "ข้อสอบ", '<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M9 8h6M9 12h6M9 16h4"/>'],
  ["@learn", "เรียน", '<path d="M3 6c3-1.5 6-1.5 9 0v13c-3-1.5-6-1.5-9 0zM21 6c-3-1.5-6-1.5-9 0v13c3-1.5 6-1.5 9 0z"/>'],
  ["mistakes", "ทบทวน", '<path d="M4 4h16v12H8l-4 4z"/><path d="M12 7v4M12 13.5v.01"/>'],
  ["@more", "เพิ่มเติม", '<circle cx="5" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="19" cy="12" r="1.6"/>'],
];
const SHEETS = {
  "@learn": ["เรียน", ["ipa", "grammar", "vocab", "reading", "listening"]],
  "@more": ["เพิ่มเติม", ["mock", "history", "roadmap", "search", "backup", "settings", "help"]],
};
const menuLabel = k => (MENU.find(m => m[0] === k) || [k, k])[1];
function drawTabs(active) {
  const bar = $("#tabbar"); if (!bar) return;
  const inSheet = s => SHEETS[s][1].includes(active);
  bar.innerHTML = TABS.map(([k, l, ic]) => {
    const on = k[0] === "@" ? inSheet(k) : k === active;
    const svg = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ic}</svg>`;
    return k[0] === "@" ? `<button type="button" data-sheet="${k}" ${on ? 'class="on"' : ""} aria-haspopup="dialog">${svg}<span>${l}</span></button>`
      : `<a href="#${k}" ${on ? 'class="on" aria-current="page"' : ""}>${svg}<span>${l}</span></a>`;
  }).join("");
}
const _renderMenu = renderMenu;
renderMenu = function (active) { _renderMenu(active); drawTabs(active); closeSheet(); };
/* after every render: hide the tab bar while a test is open; label wide tables so they stack on phones */
function afterRender() {
  document.documentElement.classList.toggle("in-test", !!document.getElementById("tbar"));
  $$("#main table.t:not([data-lab])").forEach(t => {
    t.dataset.lab = "1"; if (t.closest(".card")) return;
    const ths = [...t.querySelectorAll("thead th")].map(th => th.textContent.trim()); if (ths.length < 5) return;
    t.classList.add("stack"); t.querySelectorAll("tbody tr").forEach(tr => [...tr.children].forEach((td, i) => td.dataset.label = ths[i] || ""));
  });
}
let _arT = 0;
new MutationObserver(() => { cancelAnimationFrame(_arT); _arT = requestAnimationFrame(afterRender); }).observe(document.getElementById("main"), { childList: true, subtree: true });
function openSheet(key) {
  const [title, items] = SHEETS[key], sh = $("#sheet");
  sh.innerHTML = `<div class="sheet-back" data-close></div><div class="sheet-card" role="dialog" aria-modal="true" aria-label="${title}"><div class="sheet-grab"></div><h3>${title}</h3><div class="sheet-grid">${items.map(k => `<a href="#${k}"><b>${menuLabel(k)}</b></a>`).join("")}</div><button class="btn" data-close>ปิด</button></div>`;
  sh.hidden = false; requestAnimationFrame(() => sh.classList.add("open"));
  const first = sh.querySelector(".sheet-grid a"); first && first.focus();
}
function closeSheet() { const sh = $("#sheet"); if (!sh || sh.hidden) return; sh.classList.remove("open"); sh.hidden = true; sh.innerHTML = ""; }
document.addEventListener("click", e => {
  const b = e.target.closest("[data-sheet]"); if (b) { openSheet(b.dataset.sheet); return; }
  if (e.target.closest("#sheet [data-close]") || e.target.closest("#sheet a")) closeSheet();
});
addEventListener("keydown", e => { if (e.key === "Escape") closeSheet(); });

/* ---------- Search ---------- */
function searchIndex() {
  const out = [];
  const add = (type, title, sub, href) => out.push({ type, title, sub: sub || "", href, key: norm(title + " " + (sub || "")) });
  MENU.filter(m => m[0] !== "g").forEach(m => add("page", m[1], "หน้าในแอป", "#" + m[0]));
  const outline = (data, prefix, label) => { if (!data || !data.OUTLINE) return; for (const st of data.OUTLINE) { const list = Object.values(st).find(Array.isArray) || []; for (const it of list) if (Array.isArray(it)) add("lesson", `${label} ${it[0]} · ${it[1]}`, [st.stage, it[2]].filter(Boolean).join(" · "), `#${prefix}-${it[0]}`); } };
  outline(S.data.ipa, "ipa", "IPA ชุด"); outline(S.data.grammar, "grammar", "Grammar ชุด"); outline(S.data.reading, "reading", "Reading Day");
  G_TOPICS.forEach(([t]) => add("lesson", t, "หัวข้อ Grammar", "#lesson-g-" + slug(t)));
  I_TOPICS.forEach(([t]) => add("lesson", t, "หัวข้อ IPA", "#lesson-i-" + slug(t)));
  R_TOPICS.forEach(t => add("lesson", t, "หัวข้อ Reading", "#lesson-r-" + slug(t)));
  L_TOPICS.forEach(t => add("lesson", t, "หัวข้อ Listening", "#lesson-l-" + slug(t)));
  allCards().filter(c => c.type === "word" && c.deck !== "oxford").forEach(c => add("word", c.w, [c.ipa, c.pos, c.th || c.mean].filter(Boolean).join(" · "), "#vocab"));
  if (typeof OX !== "undefined") OX.list().forEach(x => add("word", x.w, [x.ipa && "/" + x.ipa + "/", x.pos, x.th, "Oxford " + x.cefr].filter(Boolean).join(" · "), "#oxford-" + encodeURIComponent(x.base)));
  S.mistakes.forEach(m => { const q = m.q || {}; add("mistake", (q.s || q.q || "").slice(0, 120) || "ข้อผิด Part " + m.part, `Part ${m.part} · ${m.date} · ${(ERR[m.cause] || {}).th || m.cause || "ยังไม่ระบุสาเหตุ"}${m.status === "understood" ? " · เข้าใจแล้ว" : ""}`, "#mistakes"); });
  S.tests.forEach(t => add("test", t.title || t.id, `${t.date} · ${t.status === "submitted" && t.result ? `${t.result.c}/${t.result.n} ข้อ` : "ยังทำไม่เสร็จ"}`, t.status === "submitted" ? "#result-" + t.id : "#history"));
  return out;
}
const SEARCH_TYPES = [["all", "ทั้งหมด"], ["lesson", "บทเรียน"], ["word", "คำศัพท์"], ["mistake", "ข้อผิด"], ["test", "ข้อสอบ"], ["page", "หน้า"]];
PAGES.search = async main => {
  main.onclick = null; main.onchange = null;
  const idx = searchIndex(); let type = "all";
  main.innerHTML = `${head("Search", "ค้นหาบทเรียน คำศัพท์ ข้อผิด และข้อสอบที่เคยทำ")}
  <section class="panel"><label class="small muted" for="q">คำค้นหา (อังกฤษหรือไทย)</label>
    <input id="q" type="search" class="inp" placeholder="เช่น passive, invoice, Part 5" autocomplete="off" enterkeyhint="search">
    <div class="chips" id="qt" role="group" aria-label="กรองตามประเภท">${SEARCH_TYPES.map(([k, l]) => `<button class="chip${k === type ? " on" : ""}" data-t="${k}" aria-pressed="${k === type}">${l}</button>`).join("")}</div>
    <div id="qr" class="sres"></div></section>`;
  const q = $("#q"), qr = $("#qr");
  const draw = () => {
    const terms = norm(q.value).split(" ").filter(Boolean);
    let hits = idx.filter(x => (type === "all" || x.type === type) && terms.every(t => x.key.includes(t)));
    if (!terms.length && type === "all") { qr.innerHTML = `<p class="small muted">มีรายการให้ค้นหา ${idx.length} รายการ (บทเรียน ${idx.filter(x => x.type === "lesson").length} · คำศัพท์ ${idx.filter(x => x.type === "word").length} · ข้อผิด ${idx.filter(x => x.type === "mistake").length} · ข้อสอบ ${idx.filter(x => x.type === "test").length})</p>`; return; }
    const n = hits.length; hits = hits.slice(0, 80);
    const tl = Object.fromEntries(SEARCH_TYPES);
    qr.innerHTML = n ? `<p class="small muted">พบ ${n} รายการ${n > 80 ? " (แสดง 80 รายการแรก)" : ""}</p>` + hits.map(h => `<a class="sitem" href="${h.href}"><span class="stype">${tl[h.type]}</span><b>${esc(h.title)}</b><span class="small muted">${esc(h.sub)}</span></a>`).join("") : `<p class="small muted">ไม่พบรายการที่ตรงกับ “${esc(q.value)}”</p>`;
  };
  q.oninput = draw;
  $("#qt").onclick = e => { const b = e.target.closest("[data-t]"); if (!b) return; type = b.dataset.t; $$("#qt .chip").forEach(c => { c.classList.toggle("on", c === b); c.setAttribute("aria-pressed", c === b); }); draw(); };
  draw(); if (matchMedia("(pointer:fine)").matches) q.focus();
};

/* ---------- theme ---------- */
const Theme = {
  get() { try { return localStorage.getItem("toeic1-theme") || "light"; } catch (e) { return "light"; } },
  set(v) { try { localStorage.setItem("toeic1-theme", v); } catch (e) {} this.apply(); },
  apply() {
    const v = this.get(); if (v === "auto") document.documentElement.removeAttribute("data-theme"); else document.documentElement.setAttribute("data-theme", v);
    const dark = v === "dark" || (v === "auto" && matchMedia("(prefers-color-scheme: dark)").matches);
    const m = document.querySelector('meta[name="theme-color"]:not([media])'); if (m) m.content = dark ? "#10141A" : "#F4EFE6";
  },
};
Theme.apply();
matchMedia("(prefers-color-scheme: dark)").addEventListener && matchMedia("(prefers-color-scheme: dark)").addEventListener("change", () => Theme.apply());

/* ---------- Settings ---------- */
PAGES.settings = async main => {
  main.onclick = null; main.onchange = null;
  const st = S.profile.settings || {}, th = Theme.get();
  let est = null, persisted = null;
  try { est = navigator.storage && navigator.storage.estimate ? await navigator.storage.estimate() : null; } catch (e) {}
  try { persisted = navigator.storage && navigator.storage.persisted ? await navigator.storage.persisted() : null; } catch (e) {}
  const P = window.PWA || {};
  const voices = Audio.browserOk() ? speechSynthesis.getVoices().filter(v => /^en/i.test(v.lang)).length : 0;
  main.innerHTML = `${head("Settings", "การแสดงผล เสียง ที่เก็บข้อมูล และเวอร์ชันแอป")}
  <div class="grid">
  <section class="panel"><h2>การแสดงผล</h2>
    <div class="chips" id="thm" role="group" aria-label="ธีม">${[["light", "สว่าง (ค่าเริ่มต้น)"], ["dark", "มืด"], ["auto", "ตามเครื่อง"]].map(([k, l]) => `<button class="chip${k === th ? " on" : ""}" data-th="${k}" aria-pressed="${k === th}">${l}</button>`).join("")}</div>
  </section>
  <section class="panel"><h2>เสียง</h2>
    <p class="small">${Audio.browserOk() ? `ใช้เสียงสังเคราะห์ของเบราว์เซอร์ (พบเสียงภาษาอังกฤษ ${voices} เสียงในเครื่องนี้)` : "อุปกรณ์นี้เล่นเสียงสังเคราะห์ไม่ได้ ระบบจะแสดง Transcript แทน"} ไม่ใช่เสียงจากข้อสอบจริง</p>
    <label class="small" for="acc">สำเนียง</label>
    <select id="acc" class="inp">${[["en-US", "อเมริกัน"], ["en-GB", "อังกฤษ"], ["en-AU", "ออสเตรเลีย"]].map(([k, l]) => `<option value="${k}"${st.accent === k ? " selected" : ""}>${l}</option>`).join("")}</select>
    <label class="small" for="rate">ความเร็ว <b id="rateV">${(st.rate || .9).toFixed(2)}</b></label>
    <input id="rate" type="range" min="0.6" max="1.3" step="0.05" value="${st.rate || .9}">
    <div class="row"><button class="btn" id="tryV" ${Audio.browserOk() ? "" : "disabled"}>ลองฟัง</button></div>
  </section>
  <section class="panel"><h2>ที่เก็บข้อมูล</h2>
    <p class="small">ข้อมูลอยู่ใน <b>${Store.name}</b> ของเบราว์เซอร์นี้เท่านั้น <b>ไม่ Sync ข้ามอุปกรณ์อัตโนมัติ</b> ย้ายเครื่องด้วย Export / Import ที่หน้า <a href="#backup">Backup &amp; Restore</a></p>
    ${est ? `<p class="small">ใช้พื้นที่ประมาณ ${(est.usage / 1048576).toFixed(1)} MB จากที่เบราว์เซอร์อนุญาต ${(est.quota / 1048576 / 1024).toFixed(1)} GB</p>` : ""}
    <p class="small">การป้องกันไม่ให้เบราว์เซอร์ลบข้อมูลเอง: <b id="pst">${persisted === true ? "เปิดแล้ว" : persisted === false ? "ยังไม่เปิด" : "เบราว์เซอร์นี้ไม่รองรับ"}</b></p>
    ${persisted === false ? `<div class="row"><button class="btn" id="bPersist">ขอให้เก็บข้อมูลถาวร</button></div>` : ""}
    <p class="small muted">บน iPhone ถ้าเปิดผ่าน Safari เฉย ๆ แล้วไม่ได้ใช้นานหลายวัน Safari อาจลบข้อมูลเว็บไซต์ได้ การเพิ่มลงหน้าจอหลักช่วยลดความเสี่ยงนี้ แต่ยังควร Export สำรองเป็นประจำ</p>
  </section>
  <section class="panel"><h2>แอปและเวอร์ชัน</h2>
    <p class="small">TOEIC All-in-One <b>v${APP.version}</b> · schema ${APP.schema} · ${P.standalone ? "เปิดจากหน้าจอหลัก (แอป)" : "เปิดในเบราว์เซอร์"} · ${navigator.onLine ? "ออนไลน์" : "ออฟไลน์"}</p>
    <p class="small" id="swst">${P.swState ? P.swState() : "ไม่มี Service Worker (เปิดจากไฟล์หรือเบราว์เซอร์ไม่รองรับ) จึงใช้ออฟไลน์ไม่ได้"}</p>
    <div class="row">
      <button class="btn" id="bUpd" ${P.checkUpdate ? "" : "disabled"}>ตรวจหาเวอร์ชันใหม่</button>
      ${P.canInstall && P.canInstall() ? `<button class="btn pri" id="bInst">ติดตั้งแอป</button>` : ""}
    </div>
    ${!P.standalone ? `<p class="small muted">ติดตั้งลงหน้าจอหลัก: iPhone/iPad ใช้ Safari กดปุ่มแชร์ แล้วเลือก “เพิ่มไปยังหน้าจอโฮม” · Android Chrome กดเมนู ⋮ แล้วเลือก “ติดตั้งแอป” (ดูขั้นตอนเต็มที่ <a href="#help">Help</a>)</p>` : ""}
  </section>
  <section class="panel"><h2>AI (ไม่บังคับ)</h2>
    <p class="small">การสร้างข้อสอบใหม่ คำอธิบาย 12 ขั้นแบบละเอียด และบทเรียน AI ทำงานในเวอร์ชัน Claude Artifact เท่านั้น เพราะต้องใช้ Claude เวอร์ชันเว็บแอปนี้ไม่เรียก AI และไม่เก็บ API Key ใด ๆ</p>
    <p class="small">ใช้ร่วมกันได้: สร้างข้อสอบใน Claude → Export → Import (Merge) เข้าแอปนี้ แล้วทำข้อสอบซ้ำได้จาก Score History พร้อมคำอธิบายที่สร้างไว้แล้ว</p>
  </section>
  </div>`;
  $("#thm").onclick = e => { const b = e.target.closest("[data-th]"); if (!b) return; Theme.set(b.dataset.th); $$("#thm .chip").forEach(c => { c.classList.toggle("on", c === b); c.setAttribute("aria-pressed", c === b); }); };
  $("#acc").onchange = e => saveProfile({ settings: { accent: e.target.value } }).then(refreshAudioUI);
  $("#rate").oninput = e => { $("#rateV").textContent = (+e.target.value).toFixed(2); };
  $("#rate").onchange = e => saveProfile({ settings: { rate: +e.target.value } });
  $("#tryV").onclick = () => Audio.say("Welcome to your TOEIC practice. The meeting has been moved to Thursday afternoon.");
  $("#bPersist") && ($("#bPersist").onclick = async () => { let ok = false; try { ok = await navigator.storage.persist(); } catch (e) {} $("#pst").textContent = ok ? "เปิดแล้ว" : "เบราว์เซอร์ยังไม่อนุญาต (จะอนุญาตเองเมื่อใช้บ่อยขึ้นหรือติดตั้งแอป)"; if (ok) $("#bPersist").remove(); });
  $("#bUpd").onclick = async () => { const b = $("#bUpd"); b.disabled = true; b.textContent = "กำลังตรวจ…"; const r = await P.checkUpdate(); $("#swst").textContent = r; b.disabled = false; b.textContent = "ตรวจหาเวอร์ชันใหม่"; };
  $("#bInst") && ($("#bInst").onclick = async () => { const r = await P.install(); toast(r === "accepted" ? "ติดตั้งแล้ว" : "ยังไม่ได้ติดตั้ง"); });
};

/* ---------- Help ---------- */
PAGES.help = async main => {
  main.onclick = null; main.onchange = null;
  const sec = (t, body) => `<details class="panel help"><summary><h2>${t}</h2></summary>${body}</details>`;
  main.innerHTML = `${head("Help / คู่มือ", "วิธีใช้ ติดตั้งลงมือถือ สำรองข้อมูล และข้อจำกัด")}
  ${sec("เริ่มต้นใช้งาน", `<ol class="small"><li>เปิด <a href="#test">Daily Test</a> แล้วเลือกโหมด Practice / Timed / Mock</li><li>ส่งคำตอบ แล้วอ่านเฉลยข้อที่ผิด ข้อผิดจะเข้า <a href="#mistakes">Mistake Bank</a> เอง</li><li>ทบทวนคำศัพท์ที่ <a href="#vocab">Vocabulary</a> ทุกวัน (ระบบ Spaced Repetition)</li><li>ดูแผนพรุ่งนี้และจุดอ่อนที่ <a href="#dashboard">Dashboard</a></li></ol>`)}
  ${sec("ติดตั้งลง iPhone / iPad", `<ol class="small"><li>เปิดลิงก์แอปด้วย <b>Safari</b> (Chrome บน iPhone รุ่น iOS 16.4 ขึ้นไปก็ทำได้)</li><li>กดปุ่ม <b>แชร์</b> (สี่เหลี่ยมมีลูกศรขึ้น)</li><li>เลื่อนลงแล้วเลือก <b>เพิ่มไปยังหน้าจอโฮม</b> (Add to Home Screen) แล้วกด <b>เพิ่ม</b></li><li>เปิดจากไอคอน TOEIC บนหน้าจอโฮม แอปจะเต็มจอไม่มีแถบเบราว์เซอร์</li></ol><p class="small muted">ข้อมูลในแอปที่ติดตั้งกับข้อมูลใน Safari แยกกันบางกรณี ถ้าเคยใช้ใน Safari มาก่อน ให้ Export จาก Safari แล้ว Import ในแอป</p>`)}
  ${sec("ติดตั้งลง Android / คอมพิวเตอร์", `<p class="small"><b>Android Chrome:</b> เมนู ⋮ → ติดตั้งแอป (หรือ เพิ่มลงในหน้าจอหลัก) · <b>Chrome / Edge บนคอม:</b> กดไอคอนติดตั้งท้ายช่อง URL หรือปุ่ม “ติดตั้งแอป” ใน <a href="#settings">Settings</a></p>`)}
  ${sec("ใช้งานออฟไลน์", `<p class="small">หลังเปิดแอปออนไลน์ครั้งแรก ไฟล์แอปถูกเก็บไว้ในเครื่อง ใช้ได้โดยไม่มีเน็ต: Dashboard, ทำข้อสอบชุดที่มีอยู่และชุดสำรองในตัว, ทำซ้ำชุดเก่า, เฉลย, Mistake Bank, Flashcards, บทเรียน IPA/Grammar/Reading/Listening ในตัว, Roadmap, Backup</p><p class="small muted">ต้องใช้เน็ต: ฟอนต์ครั้งแรก (ไม่มีเน็ตจะใช้ฟอนต์ของเครื่อง) · เสียงบางเสียงของ Android ที่ดาวน์โหลดจากเน็ต</p>`)}
  ${sec("สำรองและย้ายข้อมูลข้ามเครื่อง", `<p class="small">ข้อมูลเก็บในเครื่องนี้ ไม่มี Cloud Sync อัตโนมัติ ย้ายเครื่อง: เครื่องเดิม <a href="#backup">Backup &amp; Restore</a> → Export Full Backup → ส่งไฟล์ไปเครื่องใหม่ (AirDrop, Line, Google Drive) → เครื่องใหม่ Import → Merge</p><p class="small">ระบบเตือนเมื่อไม่ได้สำรองเกิน 7 วัน ไฟล์สำรองจาก Claude Artifact และไฟล์ Standalone ใช้กับแอปนี้ได้</p>`)}
  ${sec("อัปเดตแอป", `<p class="small">เมื่อมีเวอร์ชันใหม่ แถบด้านล่างจะขึ้น “มีเวอร์ชันใหม่” กดอัปเดตได้ทันทีหรือภายหลัง ข้อมูลของคุณอยู่ในฐานข้อมูลของเบราว์เซอร์ ไม่ถูกลบตอนอัปเดต (แนะนำ Export ก่อนอัปเดตทุกครั้ง)</p>`)}
  ${sec("ข้อจำกัดที่ควรรู้", `<ul class="small"><li>เวอร์ชันนี้สร้างข้อสอบใหม่ด้วย AI ไม่ได้ ใช้ชุดที่ Import มาจาก Claude, ชุดสำรองในตัว (49 ข้อ) และทำซ้ำชุดเก่า</li><li>โจทย์ทั้งหมดเป็นโจทย์ฝึกที่สร้างขึ้นเอง ไม่ใช่ข้อสอบจริงของ ETS คะแนน TOEIC เป็นค่าประมาณ</li><li>เสียงเป็นเสียงสังเคราะห์ของเครื่อง คุณภาพต่างกันตามอุปกรณ์</li><li>ล้างข้อมูลเว็บไซต์ / ลบแอป / โหมดไม่ระบุตัวตน = ข้อมูลหาย ถ้าไม่ได้ Export</li></ul>`)}`;
  main.querySelector("details").open = true;
};

/* ---------- Backup: export by category, CSV, share; web-app notes ---------- */
const csvCell = v => { const s = v == null ? "" : String(v); return /[",\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
const toCSV = rows => "﻿" + rows.map(r => r.map(csvCell).join(",")).join("\r\n");
function saveFile(text, name, type) {
  const url = URL.createObjectURL(new Blob([text], { type })); const a = document.createElement("a");
  a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 4000);
}
const SCOPES = { tests: "ข้อสอบและผลคะแนน", mistakes: "Mistake Bank", vocab: "คำศัพท์และสถานะ Flashcards", lessons: "บทเรียน AI" };
async function scopedBackup(scope) {
  const b = await Backup.collect(), d = b.data;
  const data = { profile: {}, meta: {}, tests: [], mistakes: [], lessons: [] };
  if (scope === "tests") { data.tests = d.tests; data.meta.seen = d.meta.seen; }
  if (scope === "mistakes") data.mistakes = d.mistakes;
  if (scope === "vocab") { data.meta.cards = d.meta.cards; data.meta.srs = d.meta.srs; }
  if (scope === "lessons") data.lessons = d.lessons;
  b.data = data; b.metadata = { ...b.metadata, scope, counts: Backup.countsOf(data), checksum: hash(JSON.stringify(data)), note: "ไฟล์สำรองเฉพาะหมวด: " + SCOPES[scope] + " นำเข้าได้ด้วย Merge เท่านั้น" };
  return b;
}
function csvOf(kind) {
  if (kind === "history") return toCSV([["date", "title", "kind", "mode", "status", "questions", "correct", "percent", "listening_correct", "listening_total", "reading_correct", "reading_total", "minutes"],
    ...S.tests.map(t => { const r = t.result || {}; return [t.date, t.title, t.kind, t.mode, t.status, r.n, r.c, r.n ? Math.round(r.c / r.n * 100) : "", r.L && r.L.c, r.L && r.L.n, r.R && r.R.c, r.R && r.R.n, t.elapsed ? Math.round(t.elapsed / 60000) : ""]; })]);
  if (kind === "mistakes") return toCSV([["date", "part", "question", "your_answer", "correct_answer", "cause", "status"],
    ...S.mistakes.map(m => { const q = m.q || {}, o = q.o || [], L = i => i == null || i < 0 ? "" : "ABCD"[i] + ". " + (o[i] || ""); return [m.date, m.part, q.s || q.q || "", L(m.my), L(q.a), (ERR[m.cause] || {}).th || m.cause || "", m.status || "open"]; })]);
  if (kind === "vocab") return toCSV([["word", "ipa", "part_of_speech", "meaning_th", "deck", "box", "next_review"],
    ...allCards().filter(c => c.type === "word").map(c => { const s = S.meta.srs.m[c.id] || {}; return [c.w, c.ipa, c.pos, c.th || c.mean, c.deck, s.box, s.due]; })]);
}
const _validate = Backup.validate;
Backup.validate = obj => { const v = _validate(obj); if (v.ok && obj.metadata && obj.metadata.scope && obj.metadata.scope !== "full") v.warn.unshift(`ไฟล์นี้มีเฉพาะหมวด “${SCOPES[obj.metadata.scope] || obj.metadata.scope}” ใช้ได้เฉพาะ Merge (Replace All ถูกปิดไว้เพื่อไม่ให้ข้อมูลหมวดอื่นหาย)`); return v; };
const _replace = Backup.replace;
Backup.replace = async b => { if (b && b.metadata && b.metadata.scope && b.metadata.scope !== "full") throw { code: "scoped", message: "ไฟล์นี้มีข้อมูลบางหมวด ใช้ได้เฉพาะ Merge ข้อมูลเดิมไม่ถูกแตะต้อง" }; return _replace(b); };

const _backupPage = PAGES.backup;
PAGES.backup = async (main, arg) => {
  await _backupPage(main, arg);
  /* the Standalone note does not apply to the web app */
  const sa = [...main.querySelectorAll("section.panel")].find(s => /Standalone/.test((s.querySelector("h2") || {}).textContent || ""));
  if (sa) sa.innerHTML = `<h2>ข้อมูลของแอปนี้</h2><p class="small">เก็บใน ${Store.name} ของเบราว์เซอร์และอุปกรณ์นี้ ไม่ Sync ข้ามอุปกรณ์อัตโนมัติ ไฟล์สำรองจาก Claude Artifact และไฟล์ Standalone นำเข้าที่นี่ได้ และไฟล์จากที่นี่นำกลับไปใช้ใน Claude ได้</p>`;
  const share = !!(navigator.canShare && window.File && (() => { try { return navigator.canShare({ files: [new File(["{}"], "t.json", { type: "application/json" })] }); } catch (e) { return false; } })());
  main.insertAdjacentHTML("beforeend", `<section class="panel"><h2>Export เฉพาะหมวด / CSV</h2>
    <p class="small">JSON เฉพาะหมวดใช้ย้ายบางส่วน (นำเข้าด้วย Merge) · CSV เปิดด้วย Excel, Numbers หรือ Google Sheets เพื่อดูหรือวิเคราะห์เอง (CSV นำเข้ากลับไม่ได้ ใช้ JSON สำหรับกู้คืน)</p>
    <div class="row wrap">${Object.entries(SCOPES).map(([k, l]) => `<button class="btn sm" data-scope="${k}">JSON: ${l}</button>`).join("")}</div>
    <div class="row wrap"><button class="btn sm" data-csv="history">CSV: ประวัติคะแนน (${S.tests.length})</button><button class="btn sm" data-csv="mistakes">CSV: ข้อผิด (${S.mistakes.length})</button><button class="btn sm" data-csv="vocab">CSV: คำศัพท์</button></div>
    ${share ? `<div class="row"><button class="btn" id="bShare">แชร์ไฟล์สำรองทั้งหมด (ไป Files, Drive, LINE)</button></div>` : ""}
    <div id="xmsg" class="small"></div></section>`);
  const msg = t => { $("#xmsg").innerHTML = t; };
  main.querySelectorAll("[data-scope]").forEach(b => b.onclick = async () => { const s = b.dataset.scope, x = await scopedBackup(s), name = `TOEIC_AllInOne_${s}_${today()}.json`; saveFile(JSON.stringify(x, null, 1), name, "application/json"); msg(`เริ่มดาวน์โหลด ${name} แล้ว (ไฟล์นี้ไม่นับเป็นการสำรองเต็ม)`); });
  main.querySelectorAll("[data-csv]").forEach(b => b.onclick = () => { const k = b.dataset.csv, name = `TOEIC_AllInOne_${k}_${today()}.csv`; saveFile(csvOf(k), name, "text/csv;charset=utf-8"); msg(`เริ่มดาวน์โหลด ${name} แล้ว`); });
  $("#bShare") && ($("#bShare").onclick = async () => {
    const b = await Backup.collect(), name = Backup.fileName(), f = new File([JSON.stringify(b, null, 1)], name, { type: "application/json" });
    try { await navigator.share({ files: [f], title: name }); S.profile.lastBackup = Date.now(); S.profile.lastBackupCounts = b.metadata.counts; await save.update("profile", { lastBackup: S.profile.lastBackup, lastBackupCounts: b.metadata.counts }); msg(`ส่ง ${name} แล้ว`); }
    catch (e) { msg(e && e.name === "AbortError" ? "ยกเลิกการแชร์ ยังไม่ได้สำรอง" : "แชร์ไม่สำเร็จ ใช้ Export Full Backup แทน"); }
  });
};
