/* loop: Learning Loop (Learn → Recall → Apply → Reflect).
   Turns lessons into skills: after each lesson or test you close the content, write what you remember,
   explain it in your own words, use it once, and note what is still unclear. Each note comes back for a
   short recall review after 1, 3, 7, 14, 30 and 60 days.
   Notes live in S.profile.reflect (keyed by lesson), so save, sync and Backup/Restore cover them. */
"use strict";

/* ---------- menu ---------- */
(() => {
  const at = MENU.findIndex(m => m[0] === "dashboard");
  MENU.splice(at + 1, 0, ["loop", "Learning Loop · เรียนให้ติดตัว", 0]);
  let n = 1; for (const m of MENU) if (m[0] !== "g") m[2] = n++;
  if (typeof SHEETS !== "undefined" && SHEETS["@learn"]) SHEETS["@learn"][1].unshift("loop");
})();

const LOOP_INT = [1, 3, 7, 14, 30, 60];
const LOOP_STEPS = [
  ["learn", "Learn", "เรียน", "รับข้อมูลใหม่ เช่น การ์ดบทเรียน คำศัพท์ใหม่"],
  ["recall", "Recall", "ดึงความจำ", "ปิดเนื้อหาแล้วนึกออกมาเอง"],
  ["apply", "Apply", "ลงมือใช้", "ทำโจทย์ แต่งประโยค พูดจริง"],
  ["reflect", "Reflect", "ทบทวนตัวเอง", "ดูว่าผิดตรงไหน แล้วปรับ"],
];

/* prompts per lesson kind: [recall, explain, apply, apply link, apply link label] */
const LOOP_Q = {
  grammar: ["กฎหรือสูตรของบทนี้คืออะไร เขียนออกมาโดยไม่ดูการ์ด", "อธิบายให้เพื่อนที่ไม่เคยเรียน Grammar ฟังว่า ใช้เมื่อไร และต่างจากเรื่องที่คล้ายกันอย่างไร", "แต่งประโยคเกี่ยวกับงานของคุณเอง 2 ประโยคด้วยโครงสร้างนี้", "#reading", "ฝึก Part 5 ต่อ"],
  ipa: ["เสียงหรือสัญลักษณ์ที่เรียนวันนี้มีอะไรบ้าง ยกคำตัวอย่างที่จำได้", "อธิบายว่าเสียงเหล่านี้ทำปากหรือลิ้นต่างกันอย่างไร (ด้วยคำของคุณเอง)", "พูดคำตัวอย่าง 5 คำออกเสียงดัง ๆ แล้วเขียนคำที่ใช้ในงานที่มีเสียงนี้", "#listening", "ฝึกฟัง Part 1–2 ต่อ"],
  reading: ["เทคนิคหรือคำศัพท์สำคัญของบทนี้คืออะไร", "สอนเพื่อนว่าข้อสอบ Part นี้ควรอ่านอะไรก่อน และดูคำตอบจากจุดไหน", "เขียนว่าครั้งหน้าเจอโจทย์แบบนี้ คุณจะทำทีละขั้นอย่างไร แล้วลองทำชุดฝึกต่อ", "#reading", "ฝึก Part 5–7 ต่อ"],
  listening: ["ประโยคหรือคำที่ได้ยินแล้วจำได้มีอะไรบ้าง", "อธิบายการเชื่อมเสียงหรือคำที่ฟังพลาด ว่าทำไมจึงฟังไม่ออก", "Shadowing ประโยคที่ชอบ 3 รอบ แล้วเขียนประโยคนั้นลงไปจากความจำ", "#listening", "ฝึก Part 1–4 ต่อ"],
  lesson: ["ประเด็นหลักของบทเรียนนี้มีอะไรบ้าง", "อธิบายด้วยคำของคุณเองเหมือนกำลังสอนเพื่อน", "ใช้สิ่งที่เรียนแต่งประโยคหรือแก้โจทย์ 1–2 ข้อ", "#test", "ทำข้อสอบรายวัน"],
  test: ["ข้อที่ผิดสำคัญที่สุด 3 ข้อคือเรื่องอะไร (นึกเองก่อน ไม่ต้องดูเฉลย)", "อธิบายว่าทำไมคำตอบที่ถูกจึงถูก และกับดักของตัวเลือกที่คุณเลือกคืออะไร", "เขียนกฎ 1 ข้อที่จะใช้ครั้งหน้าเมื่อเจอโจทย์แบบนี้", "#mistakes", "ทำข้อผิดซ้ำใน Mistake Bank"],
  day: ["วันนี้เรียนอะไรไปบ้าง (คำศัพท์ Grammar การฟัง) เขียนโดยไม่เปิดดู", "เลือก 1 เรื่องแล้วอธิบายด้วยคำของคุณเอง", "วันนี้หรือพรุ่งนี้จะใช้สิ่งนี้ในงานหรือชีวิตจริงอย่างไร", "#vocab", "ทบทวน Flashcards"],
};
const LOOP_KIND_TH = { grammar: "Grammar", ipa: "IPA", reading: "Reading", listening: "Listening", lesson: "บทเรียน Claude", test: "ข้อสอบ", day: "บันทึกประจำวัน" };

const Loop = {
  all() { return Object.values(S.profile.reflect || {}).filter(x => x && x.id); },
  get(id) { return (S.profile.reflect || {})[id] || null; },
  due() { const d = today(); return this.all().filter(x => x.next && x.next <= d).sort((a, b) => a.next < b.next ? -1 : 1); },
  async put(x) {
    x.u = Date.now(); S.profile.reflect = S.profile.reflect || {}; S.profile.reflect[x.id] = x;
    await save.update("profile", { reflect: { [x.id]: clone(x) } });
  },
  /* today's four steps */
  status(d = today()) {
    const done = Object.values(S.profile.lessonsDone || {}).some(v => v === d);
    const ox = Object.entries(S.meta.srs.m || {}).some(([k, s]) => s && s.f === d && k.startsWith("o:"));
    const reviewed = Object.values(S.meta.srs.m || {}).some(s => s && s.last === d && s.f !== d) || this.all().some(x => (x.reviews || []).some(r => r.d === d));
    const day = S.profile.days[d] || {};
    const applied = (day.q || 0) > 0 || S.tests.some(t => t.date === d && Object.keys(t.answers || {}).length) || this.all().some(x => x.d === d && x.apply);
    const reflected = this.all().some(x => x.d === d || (x.reviews || []).some(r => r.d === d));
    return { learn: done || ox, recall: reviewed || this.all().some(x => x.d === d && x.recall), apply: applied, reflect: reflected };
  },
};

/* sync / backup: keep the newer copy of each note instead of replacing the whole map */
function mergeReflect(a, b) {
  const out = { ...(a || {}) };
  for (const [k, v] of Object.entries(b || {})) { const x = out[k]; if (!x || !v || (v.u || 0) >= (x.u || 0)) out[k] = v; }
  return out;
}

/* ---------- the after-lesson box ---------- */
function loopBox(id, kind, title, ref) {
  const x = Loop.get(id) || {}, q = LOOP_Q[kind] || LOOP_Q.lesson;
  const ta = (f, label, hint, rows = 3) => `<label class="lp-f"><span class="lp-lab">${label}</span><span class="small muted">${hint}</span><textarea data-lf="${f}" rows="${rows}" placeholder="พิมพ์ภาษาไทยหรืออังกฤษก็ได้">${esc(x[f] || "")}</textarea></label>`;
  return `<section class="panel lp-box" id="loopbox" data-lid="${esc(id)}" data-kind="${kind}" data-title="${esc(title)}" data-ref="${esc(ref || "")}">
    <div class="row between"><h2>ปิดท้ายบท · Learning Loop</h2>${x.d ? `<span class="pill ok">บันทึกแล้ว ${thDate(x.d)}${x.next ? " · ทบทวนครั้งต่อไป " + thDate(x.next) : ""}</span>` : `<span class="pill acc">ยังไม่ได้บันทึก</span>`}</div>
    <p class="lead">อ่านเข้าใจแล้วยังไม่ใช่ทักษะ ใช้เวลา 3–5 นาทีตอบ 4 ข้อนี้ แล้วระบบจะเรียกบทนี้กลับมาให้ทบทวนตามรอบ</p>
    <div class="row"><button type="button" class="btn sm" id="lpHide" aria-pressed="false">ซ่อนเนื้อหาบทเรียนก่อนตอบ</button><span class="small muted">นึกเองก่อน ถ้านึกไม่ออกค่อยเปิดดู การดึงความจำออกมาเองคือส่วนที่ทำให้จำได้นาน</span></div>
    ${ta("recall", "1 · Recall: เรียนอะไรไป", q[0])}
    ${ta("explain", "2 · Explain: อธิบายโดยไม่ดูได้ไหม", q[1])}
    ${ta("apply", "3 · Apply: วันนี้จะเอาไปใช้อย่างไร", q[2])}
    ${ta("gap", "4 · Reflect: ตรงไหนยังไม่แน่ใจ", "จุดที่ยังงง ผิดบ่อย หรืออยากถามครู (เว้นว่างได้)", 2)}
    <div class="lp-conf"><span class="lp-lab">มั่นใจแค่ไหน</span><div class="chips" role="group" aria-label="ความมั่นใจ">${[[1, "ยังงง"], [2, "พอได้"], [3, "เข้าใจ"], [4, "ใช้ได้เอง"], [5, "สอนคนอื่นได้"]].map(([v, l]) => `<button type="button" class="chip" data-conf="${v}" aria-pressed="${x.conf === v}">${l}</button>`).join("")}</div></div>
    <div class="row"><button type="button" class="btn pri" id="lpSave">บันทึกสรุปบทนี้</button><a class="btn" href="${q[3]}">${q[4]} ›</a><a class="btn" href="#loop">ดู Learning Loop</a></div>
  </section>`;
}
function bindLoopBox(root) {
  const box = $("#loopbox", root); if (!box) return;
  let conf = (Loop.get(box.dataset.lid) || {}).conf || 0;
  const hideTarget = () => $("#deck", root) || $("#ld1", root) || $(".deckv", root) || $("#lpTarget", root);
  $("#lpHide", box).onclick = e => { const t = hideTarget(), on = e.currentTarget.getAttribute("aria-pressed") !== "true"; e.currentTarget.setAttribute("aria-pressed", String(on)); e.currentTarget.textContent = on ? "แสดงเนื้อหาบทเรียนอีกครั้ง" : "ซ่อนเนื้อหาบทเรียนก่อนตอบ"; if (t) t.classList.toggle("lp-hidden", on); if (on) box.scrollIntoView({ block: "start" }); };
  if (!hideTarget()) $("#lpHide", box).parentElement.hidden = true;
  box.addEventListener("click", e => { const c = e.target.closest("[data-conf]"); if (!c) return; conf = +c.dataset.conf; $$("[data-conf]", box).forEach(b => b.setAttribute("aria-pressed", String(b === c))); });
  $("#lpSave", box).onclick = async () => {
    const v = f => ($(`[data-lf="${f}"]`, box).value || "").trim();
    const f = { recall: v("recall"), explain: v("explain"), apply: v("apply"), gap: v("gap") };
    if (!f.recall && !f.explain && !f.apply) { toast("เขียนอย่างน้อย 1 ข้อก่อน (เช่น Recall)"); return; }
    const old = Loop.get(box.dataset.lid);
    const x = { ...(old || {}), id: box.dataset.lid, kind: box.dataset.kind, title: box.dataset.title, ref: box.dataset.ref, ...f, conf, d: today() };
    if (!old || !old.next) { x.box = conf >= 4 ? 1 : 0; x.next = addDays(today(), LOOP_INT[x.box]); x.reviews = x.reviews || []; }
    await Loop.put(x);
    const t = hideTarget(); if (t) t.classList.remove("lp-hidden");
    toast(`บันทึกแล้ว ระบบจะเรียกบทนี้มาทบทวนวันที่ ${thDate(x.next)}`, 3500);
    box.outerHTML = loopBox(x.id, x.kind, x.title, x.ref); bindLoopBox(root);
  };
}
function addLoopBox(main, id, kind, title, ref) {
  main.insertAdjacentHTML("beforeend", loopBox(id, kind, title, ref));
  bindLoopBox(main);
  const row = main.querySelector(".pagehead .row");
  if (row && !$("#lpJump", main)) row.insertAdjacentHTML("afterbegin", `<a class="btn" id="lpJump" href="#loopbox">สรุปท้ายบท ↓</a>`);
  const j = $("#lpJump", main); if (j) j.onclick = e => { e.preventDefault(); $("#loopbox", main).scrollIntoView({ behavior: "smooth", block: "start" }); };
}

/* ---------- attach to lesson pages ---------- */
const _lessonPageLoop = lessonPage;
lessonPage = function (main, kind, prefix, n, set, outline, listKey) {
  _lessonPageLoop(main, kind, prefix, n, set, outline, listKey);
  const name = { ipa: "IPA ชุด", grammar: "Grammar ชุด", reading: "Reading Day" }[kind] + " " + n + (set && set.title ? " · " + set.title : "");
  addLoopBox(main, prefix + "-" + n, kind, name, "#" + prefix + "-" + n);
};
const _listenLoop = PAGES.listening;
PAGES.listening = async (main, arg) => { await _listenLoop(main, arg); addLoopBox(main, "listening-" + today(), "listening", "Listening " + thDate(today()), "#listening"); };
const _lessonLoop = PAGES.lesson;
PAGES.lesson = async (main, arg) => {
  await _lessonLoop(main, arg);
  const key = "lesson-" + arg, L = S.lessons[key];
  if (L && $(".deckv", main)) addLoopBox(main, key, "lesson", L.title || arg, "#" + key);
};
const _resultLoop = PAGES.result;
PAGES.result = async (main, id) => {
  await _resultLoop(main, id);
  const t = testById(id);
  if (t && t.result && curRoute.split("-")[0] === "result") addLoopBox(main, "test-" + id, "test", (t.title || (t.kind === "daily" ? "ข้อสอบรายวัน" : "ข้อสอบ")) + " " + thDate(t.date || today()), "#result-" + id);
};

/* ---------- recall review (spaced) ---------- */
function loopReview(id) {
  const x = Loop.get(id); if (!x) return;
  const q = LOOP_Q[x.kind] || LOOP_Q.lesson;
  modal(`<h3>ทบทวน: ${esc(x.title)}</h3>
    <p class="small">ไม่ต้องเปิดบทเรียน นึกเองก่อน: ${esc(q[0])}</p>
    <textarea id="lrTxt" rows="4" placeholder="เขียนสิ่งที่จำได้ แม้จะไม่ครบก็ตาม"></textarea>
    <div class="row"><button class="btn" id="lrShow">เปิดดูสรุปเดิมของฉัน</button>${x.ref ? `<a class="btn" href="${esc(x.ref)}" data-x="0">เปิดบทเรียน</a>` : ""}</div>
    <div id="lrOld" hidden class="lp-old small">
      ${x.recall ? `<div><b>Recall:</b> ${esc(x.recall)}</div>` : ""}${x.explain ? `<div><b>Explain:</b> ${esc(x.explain)}</div>` : ""}${x.apply ? `<div><b>Apply:</b> ${esc(x.apply)}</div>` : ""}${x.gap ? `<div><b>ยังไม่แน่ใจ:</b> ${esc(x.gap)}</div>` : ""}
      <p class="muted">เทียบกับที่เพิ่งเขียน แล้วให้คะแนนตัวเองตามจริง</p>
      <div class="row"><button class="btn" data-rv="0">ลืมไปมาก</button><button class="btn" data-rv="1">จำได้บางส่วน</button><button class="btn pri" data-rv="2">จำได้ครบ</button></div>
    </div>`, (m, close) => {
    $("#lrShow", m).onclick = e => { $("#lrOld", m).hidden = false; e.currentTarget.hidden = true; };
    m.addEventListener("click", async e => {
      if (e.target.closest("[data-x]")) { close(); return; }
      const b = e.target.closest("[data-rv]"); if (!b) return;
      const r = +b.dataset.rv, cur = x.box || 0;
      x.box = r === 2 ? Math.min(LOOP_INT.length - 1, cur + 1) : r === 1 ? cur : 0;
      x.next = addDays(today(), r === 0 ? 1 : LOOP_INT[x.box]);
      x.reviews = (x.reviews || []).concat({ d: today(), r, t: ($("#lrTxt", m).value || "").trim().slice(0, 600) }).slice(-12);
      await Loop.put(x); close();
      toast(r === 0 ? "ไม่เป็นไร การลืมแล้วนึกใหม่ทำให้จำได้นานขึ้น พรุ่งนี้จะเรียกบทนี้มาอีกครั้ง" : `ทบทวนครั้งต่อไป ${thDate(x.next)}`, 4000);
      route();
    });
  });
}

/* ---------- Learning Loop page ---------- */
PAGES.loop = async main => {
  main.onclick = null; main.onchange = null;
  const st = Loop.status(), due = Loop.due(), all = Loop.all().sort((a, b) => (b.u || 0) - (a.u || 0));
  const doneN = LOOP_STEPS.filter(s => st[s[0]]).length;
  const dayId = "day-" + today();
  const ladder = [
    ["1", "Consume", "อ่าน ฟัง ดู", "เข้าใจเมื่อมีเนื้อหาอยู่ตรงหน้า แต่ลืมเร็วที่สุด", [["#grammar", "Grammar"], ["#ipa", "IPA"], ["#oxford", "Oxford 3000"]]],
    ["2", "Recall", "ทดสอบตัวเอง", "ปิดเนื้อหาแล้วนึกออกมาเอง ยิ่งนึกยากยิ่งจำได้นาน", [["#vocab", "Flashcards"], ["#loop", "ทบทวนบทเรียนตามรอบ"]]],
    ["3", "Explain", "สอนคนอื่น", "ถ้าอธิบายด้วยคำของตัวเองไม่ได้ แปลว่ายังไม่เข้าใจจริง", [["#loop", "ช่อง Explain ท้ายบท"]]],
    ["4", "Practice", "ลงมือทำ", "ทำโจทย์จริง ผิดแล้วรู้ว่าผิดเพราะอะไร", [["#test", "ข้อสอบรายวัน 60 ข้อ"], ["#mistakes", "Mistake Bank"]]],
    ["5", "Simulate", "จำลองสถานการณ์จริง", "ฝึกในเงื่อนไขเดียวกับวันสอบหรือที่ทำงาน", [["#mock", "Full Mock Exam จับเวลา"]]],
  ];
  main.innerHTML = `${head("Learning Loop", "เปลี่ยนสิ่งที่เรียนให้เป็นทักษะที่ติดตัว: Learn → Recall → Apply → Reflect")}
  <section class="panel"><div class="row between"><h2>วงจรของวันนี้</h2><span class="pill ${doneN === 4 ? "ok" : "acc"}">ครบ ${doneN} / 4 ขั้น</span></div>
    <div class="lp-steps">${LOOP_STEPS.map(([k, en, th, d], i) => `<div class="lp-step ${st[k] ? "on" : ""}"><span class="lp-n">${st[k] ? "✓" : i + 1}</span><div><b>${en}</b> · ${th}<div class="small muted">${d}</div></div></div>`).join("")}</div>
    <div class="row"><a class="btn" href="#grammar">เรียนบทใหม่</a><a class="btn" href="#vocab">ทบทวน Flashcards</a><a class="btn" href="#test">ทำข้อสอบรายวัน</a><a class="btn pri" href="#loop" id="lpDay">${Loop.get(dayId) ? "แก้บันทึกท้ายวัน" : "เขียนบันทึกท้ายวัน"}</a></div>
  </section>
  <section class="panel"><div class="row between"><h2>ถึงรอบทบทวน</h2><span class="pill ${due.length ? "warn" : "ok"}">${due.length} บท</span></div>
    <p class="lead">บทที่เคยสรุปไว้ จะกลับมาให้นึกอีกครั้งหลัง 1, 3, 7, 14, 30 และ 60 วัน ใช้เวลาบทละ 1–2 นาที</p>
    ${due.length ? `<div class="list">${due.map(x => `<div class="setrow"><span class="no">${(x.box || 0) + 1}</span><span class="nm"><b>${esc(x.title)}</b><span>${LOOP_KIND_TH[x.kind] || ""} · กำหนด ${thDate(x.next)}</span></span><button class="btn sm pri" data-rv-open="${esc(x.id)}">ทบทวน</button></div>`).join("")}</div>`
      : `<p class="small muted">ยังไม่มีบทที่ถึงรอบ ${all.length ? "เก่งมาก ทบทวนครบแล้ว" : "เรียนบทเรียนแล้วเขียนสรุปท้ายบทก่อน ระบบจะนัดทบทวนให้เอง"}</p>`}
  </section>
  <div id="lpTarget"></div>
  <div class="grid">
    <section class="panel"><h2>ทำไมอ่านแล้วยังทำไม่ได้</h2>
      <p class="small">การอ่านซ้ำ ไฮไลต์ หรือดูคลิปสอน ทำให้ <b>รู้สึก</b> ว่าเข้าใจ เพราะเนื้อหาอยู่ตรงหน้า แต่พอปิดหนังสือ หรือเจอโจทย์ที่เปลี่ยนรูปนิดเดียว ก็นึกไม่ออก นี่คือกับดักของการ “สะสมความรู้” แทนการ “ใช้ความรู้”</p>
      <p class="small">สมองจำได้ดีขึ้นเมื่อต้อง <b>ดึงข้อมูลออกมาเอง</b> (Recall) <b>อธิบายด้วยคำของตัวเอง</b> (Explain) และ <b>ลงมือใช้จริง</b> (Apply) งานวิจัยด้านการเรียนรู้เรียกสิ่งนี้ว่า retrieval practice และ spaced repetition</p>
      <div class="note-box small">ตัวเลขแบบ “จำได้ 10% ของที่อ่าน 90% ของที่ทำ” ที่แชร์กันในภาพ ไม่ได้มาจากงานวิจัยจริง ให้ดูเป็นแนวคิด ไม่ใช่ตัวเลขแม่นยำ แต่หลักใหญ่ที่ว่า “ลงมือนึกและใช้ ดีกว่าอ่านซ้ำ” มีหลักฐานรองรับ</div>
    </section>
    <section class="panel"><h2>3 คำถามหลังเรียนทุกครั้ง</h2>
      <ol class="small lp-3q"><li><b>วันนี้ฉันเรียนอะไร</b><br><span class="muted">ปิดเนื้อหาก่อน แล้วเขียน 3 อย่างที่จำได้</span></li><li><b>ฉันอธิบายได้โดยไม่ดูไหม</b><br><span class="muted">พูดออกเสียงหรือเขียนเหมือนสอนเพื่อน ถ้าติดตรงไหน ตรงนั้นคือจุดที่ต้องกลับไปเรียน</span></li><li><b>วันนี้จะเอาไปใช้อย่างไร</b><br><span class="muted">แต่งประโยคเกี่ยวกับงาน ใช้คำใหม่ในอีเมล หรือทำโจทย์ 5 ข้อ</span></li></ol>
      <p class="small muted">ทุกบทเรียน Grammar, IPA, Reading, Listening, บทเรียนจาก Claude และหน้าผลข้อสอบ มีกล่อง “ปิดท้ายบท” ด้านล่างให้ตอบ 3 ข้อนี้</p>
    </section>
  </div>
  <section class="panel"><h2>บันได 5 ขั้น: จาก “รู้” สู่ “ทำได้”</h2><p class="lead">ขั้นยิ่งสูง ยิ่งต้องใช้แรง แต่ยิ่งติดตัวนาน ในแอปนี้แต่ละขั้นอยู่ที่นี่</p>
    <div class="lp-ladder">${ladder.map(([n, en, th, d, links]) => `<div class="lp-rung"><span class="lp-n">${n}</span><div><b>${en}</b> · ${th}<div class="small muted">${d}</div><div class="small">${links.map(([h, l]) => `<a href="${h}">${l}</a>`).join(" · ")}</div></div></div>`).join("")}</div>
    <div class="note-box small"><b>สำหรับ TOEIC และการทำงาน:</b> ขั้น Explain และ Simulate ฝึกพูดกับครูในห้อง Speaking ได้ เช่น อธิบาย Grammar ที่เพิ่งเรียนเป็นภาษาอังกฤษ หรือจำลอง Meeting ที่ใช้คำศัพท์ของวันนี้</div>
  </section>
  <section class="panel"><div class="row between"><h2>บันทึกการเรียนรู้ของฉัน</h2><span class="small muted">${all.length} บท</span></div>
    ${all.length ? `<div class="list">${all.slice(0, 60).map(x => `<details class="lp-log"><summary><b>${esc(x.title)}</b> <span class="small muted">${LOOP_KIND_TH[x.kind] || ""} · ${x.d ? thDate(x.d) : ""}${x.next ? " · ทบทวน " + thDate(x.next) : ""}${(x.reviews || []).length ? " · ทบทวนแล้ว " + x.reviews.length + " ครั้ง" : ""}</span></summary>
      <div class="small lp-old">${x.recall ? `<div><b>Recall:</b> ${esc(x.recall)}</div>` : ""}${x.explain ? `<div><b>Explain:</b> ${esc(x.explain)}</div>` : ""}${x.apply ? `<div><b>Apply:</b> ${esc(x.apply)}</div>` : ""}${x.gap ? `<div><b>ยังไม่แน่ใจ:</b> ${esc(x.gap)}</div>` : ""}
      <div class="row">${x.ref ? `<a class="btn sm" href="${esc(x.ref)}">เปิดบทเรียน</a>` : ""}<button class="btn sm" data-rv-open="${esc(x.id)}">ทบทวนตอนนี้</button></div></div></details>`).join("")}</div>`
      : `<p class="small muted">ยังไม่มีบันทึก เริ่มจากเปิดบทเรียนใดก็ได้ แล้วเลื่อนลงไปที่กล่อง “ปิดท้ายบท”</p>`}
  </section>`;
  main.onclick = e => {
    const r = e.target.closest("[data-rv-open]"); if (r) { loopReview(r.dataset.rvOpen); return; }
    if (e.target.id === "lpDay") { e.preventDefault(); if (!$("#loopbox", main)) { $("#lpTarget", main).innerHTML = loopBox(dayId, "day", "บันทึกท้ายวัน " + thDate(today()), "#loop"); bindLoopBox(main); } $("#loopbox", main).scrollIntoView({ behavior: "smooth", block: "start" }); }
  };
};

/* ---------- Dashboard card ---------- */
const _dashLoop = PAGES.dashboard;
PAGES.dashboard = async (main, arg) => {
  await _dashLoop(main, arg);
  const st = Loop.status(), due = Loop.due();
  const html = `<section class="panel lp-dash"><div class="row between"><h2>Learning Loop วันนี้</h2><a class="small" href="#loop">วิธีเรียนให้ติดตัว ›</a></div>
    <div class="lp-steps compact">${LOOP_STEPS.map(([k, en, th], i) => `<div class="lp-step ${st[k] ? "on" : ""}"><span class="lp-n">${st[k] ? "✓" : i + 1}</span><div><b>${en}</b><div class="small muted">${th}</div></div></div>`).join("")}</div>
    ${due.length ? `<div class="note-box warn small"><b>ถึงรอบทบทวน ${due.length} บท</b> · ${due.slice(0, 3).map(x => esc(x.title)).join(", ")}${due.length > 3 ? " …" : ""} <a href="#loop">ทบทวนเลย</a></div>` : ""}</section>`;
  const grid = main.querySelector(".grid");
  if (grid) grid.insertAdjacentHTML("afterend", html); else main.insertAdjacentHTML("beforeend", html);
};
