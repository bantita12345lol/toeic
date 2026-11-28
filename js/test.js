/* test: daily 60-question test, mock exams, practice sets, timer, scoring, explanations, mistake recording */
"use strict";
const LV = [[4, 11, 3, 2], [6, 9, 3, 2], [3, 9, 4, 2], [3, 9, 2, 4], [5, 13, 2, 2]];
const RV = [
  { p5: 14, p6: 2, p7: [[4, 1], [4, 1]] },
  { p5: 16, p6: 1, p7: [[3, 1], [3, 1], [4, 1]] },
  { p5: 12, p6: 2, p7: [[2, 1], [3, 1], [5, 2]], min: 2 },
  { p5: 10, p6: 1, p7: [[3, 1], [4, 1], [4, 1], [5, 3]], min: 3 },
];
const KIND = {
  daily: { title: "Daily TOEIC Test", n: 60 },
  mock100: { title: "Half Mock Exam", n: 100, limit: 60 },
  mock200: { title: "Full Mock Exam", n: 200, limit: 120 },
  practice: { title: "ฝึกเฉพาะ Part", n: 0 },
  bank: { title: "ชุดจากคลังในตัว", n: 0 },
};
const chunk = (arr, k) => { const out = []; for (let i = 0; i < arr.length; i += k) out.push(arr.slice(i, i + k)); return out; };
function batchesFor(part, count, sets) {
  if ([1, 2, 5].includes(part)) { const k = part === 5 ? 8 : 7; const out = []; let left = count, i = 0; while (left > 0) { const n = Math.min(k, left); out.push({ key: `p${part}${String.fromCharCode(97 + i++)}`, part, n }); left -= n; } return out; }
  const per = part === 7 ? 2 : 2;
  return chunk(sets, per).map((s, i) => ({ key: `p${part}${String.fromCharCode(97 + i)}`, part, sets: s.map(x => ({ n: x[0], docs: x[1] })) }));
}
function dailyPlan(dateStr) {
  const ph = phaseOf(dateStr).n, idx = Math.max(0, dayDiff(START, dateStr));
  const pl = S.profile.plan && S.profile.plan.date <= dateStr ? S.profile.plan : null;
  const lv = LV[pl && pl.lvar != null ? pl.lvar : idx % LV.length];
  const allowed = RV.map((v, i) => [v, i]).filter(([v]) => !v.min || ph >= v.min);
  let rv = pl && pl.rvar != null && RV[pl.rvar] && (!RV[pl.rvar].min || ph >= RV[pl.rvar].min) ? RV[pl.rvar] : allowed[idx % allowed.length][0];
  const plan = [
    ...batchesFor(1, lv[0]), ...batchesFor(2, lv[1]), ...batchesFor(3, 0, Array(lv[2]).fill([3, 1])), ...batchesFor(4, 0, Array(lv[3]).fill([3, 1])),
    ...batchesFor(5, rv.p5), ...batchesFor(6, 0, Array(rv.p6).fill([4, 1])), ...batchesFor(7, 0, rv.p7),
  ];
  return plan;
}
function mockPlan(kind) {
  if (kind === "mock100") return [...batchesFor(1, 3), ...batchesFor(2, 11), ...batchesFor(3, 0, Array(7).fill([3, 1])), ...batchesFor(4, 0, Array(5).fill([3, 1])),
    ...batchesFor(5, 15), ...batchesFor(6, 0, Array(2).fill([4, 1])), ...batchesFor(7, 0, [[2, 1], [2, 1], [3, 1], [3, 1], [4, 1], [3, 1], [5, 2], [5, 3]])];
  return [...batchesFor(1, 6), ...batchesFor(2, 25), ...batchesFor(3, 0, Array(13).fill([3, 1])), ...batchesFor(4, 0, Array(10).fill([3, 1])),
    ...batchesFor(5, 30), ...batchesFor(6, 0, Array(4).fill([4, 1])), ...batchesFor(7, 0, [[2, 1], [2, 1], [2, 1], [2, 1], [3, 1], [3, 1], [3, 1], [4, 1], [4, 1], [4, 1], [5, 2], [5, 2], [5, 3], [5, 3], [5, 3]])];
}
const planCount = plan => plan.reduce((a, b) => a + (b.n || b.sets.reduce((x, y) => x + y.n, 0)), 0);
const planParts = plan => { const c = {}; for (const b of plan) c[b.part] = (c[b.part] || 0) + (b.n || b.sets.reduce((x, y) => x + y.n, 0)); return c; };

/* ---------- loading a test into memory ---------- */
const Tests = {
  async create(kind, opts = {}) {
    const d = today();
    const id = kind === "daily" ? "d" + d.replace(/-/g, "") : kind[0] + d.replace(/-/g, "") + uid8().slice(0, 4);
    const plan = opts.plan || (kind === "daily" ? dailyPlan(d) : kind.startsWith("mock") ? mockPlan(kind) : []);
    const doc = { id, kind, date: d, created: Date.now(), title: opts.title || KIND[kind].title, plan, have: {}, status: "generating", src: opts.src || "ai",
      level: clone(opts.level || S.profile.level), mode: opts.mode || (kind.startsWith("mock") ? "mock" : "practice"), limit: 0, elapsed: 0, secMs: { L: 0, R: 0 }, answers: {}, flags: {}, plays: {}, focus: opts.focus || "" };
    S.tests.push(doc);
    await save.set("profile/tests/" + id, doc);
    return doc;
  },
  async batches(doc) {
    const out = {};
    if (S.mode === "db") { const list = await Store.list("profile/tests/" + doc.id + "/qs"); for (const b of list) out[b.id] = b.units || []; }
    else { for (const b of doc.plan) { const v = await Store.get("profile/tests/" + doc.id + "/qs/" + b.key); if (v) out[b.key] = v.units || []; } }
    return out;
  },
  flatten(doc, bmap) {
    const units = [], qlist = [];
    let n = 0;
    for (const b of doc.plan) for (const u of bmap[b.key] || []) {
      const ui = units.length; u._ui = ui; units.push(u);
      u.qs.forEach((q, qi) => { n++; qlist.push({ id: q.id, ui, qi, part: u.part, n, sec: u.part <= 4 ? "L" : "R" }); q.n = n; });
    }
    return { units, qlist };
  },
  async gen(doc, onProg, signal) {
    const todo = doc.plan.filter(b => !doc.have[b.key]);
    const seen = new Set(S.meta.seen.h || []);
    let fail = null;
    const runOne = async b => {
      const lvl = b.part <= 4 ? doc.level.L : doc.level.R;
      let units = await AI.generate(b, { level: lvl, signal, focus: doc.focus });
      units = units.filter(u => !seen.has(fpUnit(u)));
      const want = b.n || b.sets.length;
      units = units.slice(0, want);
      units.forEach((u, ui) => u.qs.forEach((q, qi) => q.id = `${b.key}-${ui}-${qi}`));
      await save.set("profile/tests/" + doc.id + "/qs/" + b.key, { units });
      doc.have[b.key] = units.reduce((a, u) => a + u.qs.length, 0) || 0.5;
      await save.update("profile/tests/" + doc.id, { have: { [b.key]: doc.have[b.key] } });
      onProg && onProg();
    };
    await Promise.all(todo.map(b => runOne(b).catch(e => { fail = fail || e; console.warn("batch failed", b.key, e); })));
    if (!fail) { doc.status = "ready"; await save.update("profile/tests/" + doc.id, { status: "ready" }); }
    return fail;
  },
  /* Built-in bank: builds a test that follows the plan (60 questions for the daily test),
     taking questions the learner has not done yet first, easiest-for-their-level first.
     When a Part runs out of new questions, the ones done longest ago are reused. */
  async fromBank(doc, parts, opts = {}) {
    const bank = S.data.bank || { units: [] };
    const plan = doc.kind === "daily" || doc.kind === "practice" && !parts ? (doc.plan && doc.plan.length ? doc.plan : dailyPlan(doc.date)) : null;
    const want = plan ? planParts(plan) : null;
    const seenAt = new Map(); (S.meta.seen.h || []).forEach((h, i) => seenAt.set(h, i));
    const lv = doc.level || S.profile.level || { L: 1, R: 1 };
    const pick = +opts.diff || 0;
    const target = sec => { if (pick) return pick; const l = sec === "L" ? lv.L : lv.R; return l <= 2 ? 1 : l === 3 ? 2 : 3; };
    const groups = {};
    bank.units.forEach((u, i) => {
      if (parts && !parts.includes(u.part)) return;
      if (want && !want[u.part]) return;
      const fp = fpUnit(u), d = unitDiff(u);
      (groups[u.part] = groups[u.part] || []).push({ u, i, seen: seenAt.has(fp) ? seenAt.get(fp) : -1, gap: Math.abs(d - target(u.part <= 4 ? "L" : "R")), old: u.qs[0].x ? 0 : 1 });
    });
    const fresh = Object.values(groups).reduce((a, g) => a + g.filter(c => c.seen < 0).reduce((x, c) => x + c.u.qs.length, 0), 0);
    doc.plan = []; doc.have = {}; if (pick) doc.diff = pick;
    for (const p of Object.keys(groups).sort()) {
      const g = groups[p];
      g.sort((a, b) => (a.seen < 0) !== (b.seen < 0) ? (a.seen < 0 ? -1 : 1) : a.seen >= 0 ? a.seen - b.seen : a.gap - b.gap || a.old - b.old || a.i - b.i);
      let picked = g.map(c => c.u);
      if (want) {
        picked = fillExact(g.map(c => c.u), want[p]);
        picked.sort((a, b) => bank.units.indexOf(a) - bank.units.indexOf(b));
      }
      const key = "bank" + p, units = clone(picked);
      units.forEach((u, ui) => u.qs.forEach((q, qi) => q.id = `${key}-${ui}-${qi}`));
      doc.plan.push({ key, part: +p, n: units.reduce((a, u) => a + u.qs.length, 0) });
      await save.set("profile/tests/" + doc.id + "/qs/" + key, { units }); doc.have[key] = 1;
    }
    doc.status = "ready"; doc.src = "bank"; doc.bankFresh = fresh;
    await save.update("profile/tests/" + doc.id, { plan: doc.plan, have: doc.have, status: "ready", src: "bank", title: doc.title });
    return fresh;
  },
};
/* the built-in bank stores a compact explanation in q.x; this expands it to the same shape as an AI explanation */
function bankDetail(q) {
  const x = q.x; if (!x) return null;
  const T = ((S.data.bank || {}).topics || {})[x.tk] || {};
  return { translation: x.translation || q.qth || "", vocab: q.vocab || [], grammar: x.grammar || T.grammar || "", steps: x.steps || [], why: q.why || "",
    whyNot: q.o.map((_, i) => i === q.a ? q.why || "" : (q.not || [])[i] || ""),
    listen: q.clue ? { clue: q.clue, keyword: (q.vocab || []).map(v => v[0]).join(", ") || "-", paraphrase: q.para || "-" } : null,
    trick: x.trick || T.trick || "", mistakes: x.mistakes || T.mistakes || "", remember: x.remember || T.remember || "", keyOk: true };
}
const DIFF_TH = { 1: "ง่าย", 2: "กลาง", 3: "ยาก" };
const unitDiff = u => Math.max(...u.qs.map(q => q.diff || 1));
const diffBadge = q => q && q.diff ? `<span class="pill" style="margin-right:6px;font-size:.75rem">${DIFF_TH[Math.min(3, q.diff)]}</span>` : "";
/* takes units in priority order and returns a set whose question count is exactly n when possible */
function fillExact(list, n) {
  const greedy = []; let left = n;
  for (const u of list) { if (left <= 0) break; if (u.qs.length <= left) { greedy.push(u); left -= u.qs.length; } }
  if (left === 0 || !greedy.length) return greedy.length ? greedy : list.slice(0, 1);
  const cand = list.slice(0, 14); let best = null;
  const dfs = (i, rem, acc) => { if (best) return; if (rem === 0) { best = acc.slice(); return; } if (i >= cand.length || rem < 0) return;
    if (cand[i].qs.length <= rem) { acc.push(cand[i]); dfs(i + 1, rem - cand[i].qs.length, acc); acc.pop(); } dfs(i + 1, rem, acc); };
  dfs(0, n, []);
  return best || greedy;
}
const bankLvSelect = () => `<label class="small">ระดับ <select id="bankLv"><option value="0">ตามระดับของฉัน</option><option value="1">ง่าย</option><option value="2">กลาง</option><option value="3">ยาก</option></select></label>`;
const bankLv = () => { const e = document.getElementById("bankLv"); return e ? +e.value : 0; };
function bankStats() {
  const units = (S.data.bank || { units: [] }).units, seen = new Set(S.meta.seen.h || []);
  return { total: units.reduce((a, u) => a + u.qs.length, 0), fresh: units.reduce((a, u) => a + (seen.has(fpUnit(u)) ? 0 : u.qs.length), 0) };
}
function fpUnit(u) { const q = u.qs[0] || {}; return hash(norm((u.say || "") + (u.scene_en || "") + (u.lines ? u.lines.map(l => l.en).join(" ").slice(0, 160) : "") + (u.doc ? u.doc.body.join(" ").slice(0, 160) : "") + (u.docs ? u.docs[0].body.join(" ").slice(0, 160) : "") + q.q + "|" + (q.o || []).join("|"))); }
function stemOf(u) { const q = u.qs[0] || {}; return (u.say || u.scene_en || (u.lines && u.lines[0].en) || (u.doc && (u.doc.title || u.doc.body[0])) || (u.docs && (u.docs[0].title || u.docs[0].body[0])) || q.q || "").slice(0, 70); }

/* ---------- audio text for a listening unit ---------- */
function unitAudio(u, firstN) {
  if (u.part === 1) return [{ text: `Number ${firstN}. Look at the picture marked number ${firstN} in your test book.`, sp: "N" }, ...u.qs[0].o.map((o, i) => ({ text: `${LET[i]}. ${o}`, sp: "M", pause: 700 }))];
  if (u.part === 2) return [{ text: `Number ${firstN}.`, sp: "N" }, { text: u.say, sp: "W", pause: 700 }, ...u.qs[0].o.map((o, i) => ({ text: `${LET[i]}. ${o}`, sp: "M", pause: 700 }))];
  const last = firstN + u.qs.length - 1;
  return [{ text: `Questions ${firstN} through ${last} refer to the following ${u.part === 3 ? "conversation" : (u.kind || "talk").split("|")[0].trim()}.`, sp: "N", pause: 600 }, ...u.lines.map(l => ({ text: l.en, sp: l.sp }))];
}

/* ---------- shared renderers ---------- */
function docBlock(d, showTh) {
  return `<div class="doc"><div class="dk">${esc(d.kind)}</div>${d.head && d.head.length ? `<div class="dh">${d.head.map(([k, v]) => `<b>${esc(k)}:</b><span>${esc(v)}</span>`).join("")}</div>` : ""}
    <div class="db">${d.title ? `<p class="dt">${esc(d.title)}</p>` : ""}${d.body.map(p => `<p>${esc(p).replace(/\{(\d)\}/g, '<span class="blank">($1) _____</span>').replace(/\n/g, "<br>")}</p>`).join("")}</div></div>
    ${showTh && d.th && d.th.length ? `<details class="trans"><summary>คำแปลภาษาไทย</summary>${d.th.map(p => `<p>${esc(p)}</p>`).join("")}</details>` : ""}`;
}
function transcriptBlock(u, clueQ) {
  const SPN = { M: "M", W: "W", M2: "M2", W2: "W2", N: "N" };
  if (u.part === 1) return `<div class="list">${u.qs[0].o.map((o, i) => `<div class="tline${i === u.qs[0].a ? " clue" : ""}"><span class="sp">(${LET[i]})</span><span class="te">${esc(o)}</span><span class="tt">${esc(u.qs[0].oth[i] || "")}</span></div>`).join("")}</div>`;
  if (u.part === 2) return `<div class="list"><div class="tline"><span class="sp">Q</span><span class="te">${esc(u.say)}</span><span class="tt">${esc(u.sayth)}</span></div>${u.qs[0].o.map((o, i) => `<div class="tline${i === u.qs[0].a ? " clue" : ""}"><span class="sp">(${LET[i]})</span><span class="te">${esc(o)}</span><span class="tt">${esc(u.qs[0].oth[i] || "")}</span></div>`).join("")}</div>`;
  const clue = clueQ && clueQ.clue ? norm(clueQ.clue) : "";
  return `<div class="list">${u.lines.map(l => `<div class="tline${clue && norm(l.en).includes(clue.slice(0, 40)) ? " clue" : ""}"><span class="sp">${SPN[l.sp] || ""}</span><span class="te">${esc(l.en)}</span><span class="tt">${esc(l.th)}</span></div>`).join("")}</div>`;
}
function stimBlock(u, { reveal, audioOk, hideScene }) {
  if (u.part === 1) return `<div class="scene"><b>ภาพ (คำบรรยายแทนรูปถ่าย)</b>${esc(u.scene)}${reveal && u.scene_en ? `<span class="small muted en">${esc(u.scene_en)}</span>` : ""}</div>`;
  if (u.part === 2) return reveal || !audioOk ? "" : `<p class="small muted">Part 2 ไม่มีโจทย์ให้อ่าน ฟังคำถามแล้วเลือกคำตอบ A, B หรือ C</p>`;
  if (u.part <= 4) return u.setting && reveal ? `<p class="small muted">${esc(u.setting)}</p>` : "";
  if (u.part === 6) return docBlock(u.doc, reveal);
  if (u.part === 7) return u.docs.map(d => docBlock(d, reveal)).join("");
  return "";
}
function vocabTable(rows) {
  if (!rows || !rows.length) return "";
  return `<div class="vtab">${rows.map(r => `<span class="w">${esc(r[0])} <span class="muted small">${esc(r[1] || "")}</span></span><span class="ip">${r[2] ? "/" + esc(String(r[2]).replace(/^\/|\/$/g, "")) + "/" : ""}</span><span>${esc(r[3] || "")}${r[4] ? " · " + esc(r[4]) : ""}</span>`).join("")}</div>`;
}
function basicExplain(u, q, my) {
  return `<div class="xp">
    ${q.qth ? `<div class="small"><b>แปลโจทย์:</b> ${esc(q.qth)}</div>` : ""}
    <div>${q.o.map((o, i) => `<div class="whyrow ${i === q.a ? "ok" : (i === my ? "bad" : "")}"><span class="l">${LET[i]}</span><span><span class="en">${esc(o)}</span>${q.oth[i] ? ` <span class="muted small">(${esc(q.oth[i])})</span>` : ""}<br><span class="small">${i === q.a ? "✓ " + esc(q.why) : "✗ " + esc(q.not[i] || "")}</span></span></div>`).join("")}</div>
    ${q.clue ? `<div class="small"><b>คำใบ้ในเสียง:</b> <span class="en">${esc(q.clue)}</span>${q.para ? ` · ${esc(q.para)}` : ""}</div>` : ""}
    ${vocabTable(q.vocab)}
  </div>`;
}
function detailBlock(u, q, my, x) {
  const isL = u.part <= 4;
  const step = (n, h, sub, body) => body ? `<div class="xstep"><span class="sn">${n}</span><div class="sb"><div class="sh">${h}<small>${sub}</small></div><div>${body}</div></div></div>` : "";
  const list = a => Array.isArray(a) ? `<ol>${a.map(s => `<li>${esc(s)}</li>`).join("")}</ol>` : esc(a);
  const qfull = u.part === 2 ? `<span class="en">${esc(u.say)}</span>` : u.part === 1 ? esc(u.scene) : `<span class="en">${esc(q.q)}</span>`;
  const opts = `<div class="small en">${q.o.map((o, i) => `(${LET[i]}) ${esc(o)}`).join("<br>")}</div>`;
  const whyNot = (x.whyNot || []).map((t, i) => `<div class="whyrow ${i === q.a ? "ok" : "bad"}"><span class="l">${LET[i]}</span><span class="small">${esc(t)}</span></div>`).join("");
  const sim = x.similar && Array.isArray(x.similar.o) ? `<div class="simq" data-a="${Number(x.similar.a) || 0}"><div class="en">${esc(x.similar.q)}</div><div class="topts" style="margin-left:0">${x.similar.o.map((o, i) => `<button type="button" class="opt" data-sim="${i}"><b>${LET[i]}</b><span>${esc(o)}</span></button>`).join("")}</div><div class="small simfb" hidden>${esc(x.similar.why || "")}</div></div>` : "";
  return `<div class="xp">
    ${x.keyOk === false ? `<div class="note-box bad"><b>ข้อนี้อาจมีปัญหา:</b> ${esc(x.keyNote)} <br><button class="btn sm" data-void="${esc(q.id)}">ไม่นับข้อนี้ในคะแนน</button></div>` : ""}
    ${step(1, "Question", "โจทย์ฉบับเต็ม", qfull + opts)}
    ${step(2, "Translation", "แปลโจทย์", esc(x.translation))}
    ${step(3, "Vocabulary", "คำศัพท์สำคัญ", vocabTable(x.vocab))}
    ${step(4, isL ? "Skill" : "Grammar", isL ? "ทักษะการฟังที่ใช้" : "หลักไวยากรณ์", esc(x.grammar))}
    ${step(5, "Step-by-step", "คิดทีละขั้น", list(x.steps))}
    ${step(6, "Correct Answer", "คำตอบที่ถูก", `<b class="en">(${LET[q.a]}) ${esc(q.o[q.a])}</b>${my != null && my !== q.a ? ` <span class="small muted">คุณตอบ (${LET[my]})</span>` : ""}`)}
    ${step(7, "Why", "ทำไมข้อนี้ถูก", esc(x.why))}
    ${step(8, "Why Not", "ทำไมข้ออื่นผิด", whyNot)}
    ${isL && x.listen ? step("L", "Listening", "ฟังตรงไหน · Keyword · Paraphrase", `<div class="small"><b>คำใบ้:</b> ${esc(x.listen.clue)}<br><b>Keyword:</b> ${esc(x.listen.keyword)}<br><b>Paraphrase:</b> ${esc(x.listen.paraphrase)}</div>`) : ""}
    ${step(9, "Exam Trick", "เทคนิคทำให้เร็วขึ้น", esc(x.trick))}
    ${step(10, "Common Mistakes", "จุดที่มักพลาด", esc(x.mistakes))}
    ${step(11, "Remember", "สรุปสิ่งที่ควรจำ", esc(x.remember))}
    ${step(12, "Similar Question", "ลองทำโจทย์คล้ายกัน", sim)}
  </div>`;
}
document.addEventListener("click", e => {
  const b = e.target.closest("[data-sim]"); if (!b) return;
  const box = b.closest(".simq"), a = +box.dataset.a, i = +b.dataset.sim;
  $$(".opt", box).forEach((o, j) => { o.disabled = true; if (j === a) o.classList.add("right"); else if (j === i) o.classList.add("wrong"); });
  const fb = $(".simfb", box); fb.hidden = false; fb.innerHTML = (i === a ? '<span class="res-ok">ถูกต้อง เข้าใจแล้ว</span> ' : '<span class="res-bad">ยังไม่ถูก</span> ') + fb.innerHTML;
});

/* ---------- scoring ---------- */
function score(doc, units, qlist) {
  const r = { n: 0, c: 0, w: 0, b: 0, L: { n: 0, c: 0 }, R: { n: 0, c: 0 }, parts: {}, topics: {}, vocab: [], errs: {}, voided: 0 };
  const vset = new Set(Object.keys(doc.voided || {}));
  for (const it of qlist) {
    const q = units[it.ui].qs[it.qi];
    if (vset.has(q.id)) { r.voided++; continue; }
    const my = doc.answers[q.id]; const p = r.parts[it.part] = r.parts[it.part] || { n: 0, c: 0 };
    r.n++; p.n++; r[it.sec].n++;
    if (my == null) { r.b++; }
    else if (my === q.a) { r.c++; p.c++; r[it.sec].c++; }
    else r.w++;
    if (my !== q.a) { r.topics[q.topic] = (r.topics[q.topic] || 0) + 1; r.errs[q.err] = (r.errs[q.err] || 0) + 1; for (const v of q.vocab || []) if (!r.vocab.includes(v[0])) r.vocab.push(v[0]); }
  }
  const ps = Object.entries(r.parts).filter(([, p]) => p.n >= 2).map(([k, p]) => [k, p.c / p.n]);
  ps.sort((a, b) => b[1] - a[1]);
  r.best = ps.length ? +ps[0][0] : null; r.worst = ps.length ? +ps[ps.length - 1][0] : null;
  r.pct = pct(r.c, r.n); r.elapsed = doc.elapsed; r.secMs = doc.secMs;
  r.vocab = r.vocab.slice(0, 30);
  return r;
}
function estimate() {
  const eligible = S.tests.filter(t => t.status === "submitted" && t.result && (t.mode === "timed" || t.mode === "mock") && t.result.L.n >= 25 && t.result.R.n >= 25).slice(-3);
  if (eligible.length < 3) return { ok: false, have: eligible.length };
  const avg = k => eligible.reduce((a, t) => a + t.result[k].c / t.result[k].n, 0) / eligible.length;
  const toScaled = p => Math.min(495, Math.max(5, Math.round((5 + p * 490) / 5) * 5));
  const L = toScaled(avg("L")), R = toScaled(avg("R"));
  return { ok: true, L, R, total: L + R, lo: Math.max(10, L + R - 100), hi: Math.min(990, L + R + 100), n: eligible.length };
}
function adaptPlan(doc, r) {
  const ph = phaseOf(today()).n, notes = [], lv = clone(S.profile.level);
  const acc = k => r[k].n ? r[k].c / r[k].n : 0;
  for (const k of ["L", "R"]) {
    if (r[k].n < 10) continue;
    if (acc(k) >= 0.8 && lv[k] < 5) { lv[k]++; notes.push({ t: `${k === "L" ? "Listening" : "Reading"} ถูก ${pct(r[k].c, r[k].n)}% → เพิ่มระดับความยากเป็นระดับ ${lv[k]}`, k: "up" }); }
    else if (acc(k) < 0.45 && lv[k] > 1) { lv[k]--; notes.push({ t: `${k === "L" ? "Listening" : "Reading"} ถูก ${pct(r[k].c, r[k].n)}% → ลดระดับเป็น ${lv[k]} เพื่อปูพื้นก่อน`, k: "down" }); }
  }
  const pa = p => r.parts[p] && r.parts[p].n ? r.parts[p].c / r.parts[p].n : 1;
  const lParts = [1, 2, 3, 4].filter(p => r.parts[p] && r.parts[p].n >= 3).sort((a, b) => pa(a) - pa(b));
  const rParts = [5, 6, 7].filter(p => r.parts[p] && r.parts[p].n >= 3).sort((a, b) => pa(a) - pa(b));
  let lvar = null, rvar = null;
  if (lParts.length && pa(lParts[0]) < 0.7) { lvar = { 1: 1, 2: 4, 3: 2, 4: 3 }[lParts[0]]; notes.push({ t: `Part ${lParts[0]} อ่อนที่สุดใน Listening (${pct(r.parts[lParts[0]].c, r.parts[lParts[0]].n)}%) → พรุ่งนี้เพิ่มข้อ Part ${lParts[0]}`, link: "#listening" }); }
  if (rParts.length && pa(rParts[0]) < 0.7) { rvar = { 5: 1, 6: ph >= 2 ? 2 : 0, 7: ph >= 3 ? 3 : ph >= 2 ? 2 : 0 }[rParts[0]]; notes.push({ t: `Part ${rParts[0]} อ่อนที่สุดใน Reading (${pct(r.parts[rParts[0]].c, r.parts[rParts[0]].n)}%) → พรุ่งนี้เพิ่มข้อ Part ${rParts[0]}`, link: "#reading" }); }
  const gram = (r.errs.grammar || 0) + (r.errs.basic || 0);
  if (gram >= 4) { const top = Object.entries(r.topics).filter(([t]) => !/inference|detail|main|purpose|photo|response/i.test(t)).sort((a, b) => b[1] - a[1]).slice(0, 3).map(x => x[0]); notes.push({ t: `Grammar/พื้นฐานผิด ${gram} ข้อ → เรียน Grammar เพิ่มก่อนทำชุดใหม่${top.length ? ": " + top.join(", ") : ""}`, link: "#grammar" }); }
  if ((r.parts[2] && pa(2) < 0.6)) notes.push({ t: "Part 2 ถูกไม่ถึง 60% → ฝึก Question-Response เพิ่ม (ฟังคำแรกของคำถาม Who/When/Where)", link: "#listening" });
  const rTarget = r.R.n * 45000;
  const rBlank = Object.entries(doc.answers).length;
  if ((doc.secMs && doc.secMs.R > rTarget && r.R.n >= 10) || (r.b >= 3)) notes.push({ t: "อ่านไม่ทันหรือเว้นว่างหลายข้อ → ฝึก Skimming & Scanning และจับเวลา Part 7", link: "#lesson-r-skimming-scanning" });
  if ((r.errs.vocab || 0) >= 3) notes.push({ t: `ผิดเพราะคำศัพท์ ${r.errs.vocab} ข้อ → เพิ่มคำจากข้อที่ผิดเข้า Flashcards แล้ว ทบทวนก่อนนอน`, link: "#vocab" });
  if (!notes.length) notes.push({ t: "ผลสม่ำเสมอดี ทำชุดพรุ่งนี้ตามแผน และทบทวน Mistake Bank 10 นาที" });
  return { date: addDays(today(), 1), notes, lv, lvar, rvar, from: doc.id };
}

/* ---------- the test screen ---------- */
async function testScreen(main, doc) {
  const bmap = await Tests.batches(doc);
  const { units, qlist } = Tests.flatten(doc, bmap);
  if (!qlist.length) { main.innerHTML = `<div class="panel"><p class="empty">ยังไม่มีข้อสอบในชุดนี้</p></div>`; return; }
  let cur = Math.max(0, qlist.findIndex(x => doc.answers[x.id] == null)); if (cur < 0) cur = 0;
  let curUnit = qlist[cur].ui;
  let running = false, last = 0, tickT = null, dirty = false, saveT = null, warned = false, showOpts = false;
  const limit = doc.limit || 0;
  const audioOk = () => Audio.engine() !== "none";
  const playsMax = doc.mode === "mock" ? 1 : doc.mode === "timed" ? 2 : 99;

  const flush = async () => { clearTimeout(saveT); if (!dirty) return; dirty = false; await save.update("profile/tests/" + doc.id, { answers: doc.answers, flags: doc.flags, elapsed: Math.round(doc.elapsed), secMs: doc.secMs, plays: doc.plays, status: doc.status }); };
  const mark = () => { dirty = true; clearTimeout(saveT); saveT = setTimeout(flush, 1500); };
  const tick = () => { if (!running) return; const now = performance.now(); const d = now - last; last = now; doc.elapsed += d; const sec = units[curUnit].part <= 4 ? "L" : "R"; doc.secMs[sec] = (doc.secMs[sec] || 0) + d; drawBar(); if (limit && doc.elapsed >= limit) timeUp(); else if (limit && !warned && limit - doc.elapsed < 5 * 60000) { warned = true; toast("เหลือเวลา 5 นาที", 4000); } };
  const start = () => { if (running) return; running = true; last = performance.now(); if (doc.status !== "active") { doc.status = "active"; dirty = true; } tickT = setInterval(tick, 500); draw(); };
  const pause = async () => { if (!running) return; tick(); running = false; clearInterval(tickT); Audio.stop(); dirty = true; await flush(); draw(); };
  leaveHook = async () => { await pause(); await flush(); };

  main.innerHTML = `${head(esc(doc.title), `${thDate(doc.date, true)} · ${qlist.length} ข้อ · โหมด ${({ practice: "Practice (ไม่จำกัดเวลา)", timed: "Timed (จับเวลาจริง)", mock: "Mock Exam (จำลองสอบ)" })[doc.mode]}${doc.src === "bank" ? " · ชุดจากคลังในตัว" : ""}`)}
    <div class="testbar" id="tbar"></div><div id="tbody"></div>`;
  function counts() { const ans = qlist.filter(x => doc.answers[x.id] != null).length; return { ans, left: qlist.length - ans, flag: Object.keys(doc.flags).length }; }
  function drawBar() {
    const c = counts(), rem = limit ? limit - doc.elapsed : 0;
    const clock = $("#clk"); if (clock) { clock.textContent = limit ? fmtClock(rem) : fmtClock(doc.elapsed); clock.classList.toggle("low", !!limit && rem < 5 * 60000); }
    const el = $("#tel"); if (el) el.textContent = fmtClock(doc.elapsed);
    const sl = $("#tsec"); if (sl) sl.textContent = `L ${fmtClock(doc.secMs.L || 0)} · R ${fmtClock(doc.secMs.R || 0)}`;
    const ct = $("#tcnt"); if (ct) ct.innerHTML = `<span>ทำแล้ว <b>${c.ans}</b> / ${qlist.length}</span><span>ยังไม่ได้ทำ <b>${c.left}</b></span><span>ทำเครื่องหมายไว้ <b>${c.flag}</b></span><span class="muted">ใช้ไป <b id="tel">${fmtClock(doc.elapsed)}</b></span><span class="muted">แยกส่วน <span id="tsec">L ${fmtClock(doc.secMs.L || 0)} · R ${fmtClock(doc.secMs.R || 0)}</span></span>`;
    const b = $("#tprog"); if (b) b.style.width = pct(c.ans, qlist.length) + "%";
  }
  function draw() {
    $("#tbar").innerHTML = `<div class="row between"><div class="row"><span class="clock" id="clk"></span><span class="small muted">${limit ? "เวลาที่เหลือ" : "เวลาที่ใช้ (ไม่จำกัดเวลา)"}</span></div>
      <div class="row">${running ? `<button class="btn" id="bPause">หยุดชั่วคราว</button>` : `<button class="btn pri" id="bStart">${doc.elapsed > 0 ? "ทำต่อ" : "เริ่มทำข้อสอบ"}</button>`}<button class="btn" id="bSubmit">ส่งคำตอบ</button></div></div>
      <div class="bar"><i id="tprog"></i></div><div class="tcounts" id="tcnt"></div>
      <details><summary class="small muted" style="cursor:pointer">ตารางข้อ (แตะเพื่อไปข้อนั้น)</summary><div class="qgrid" id="qgrid" style="margin-top:8px">${qlist.map((x, i) => `<button class="qcell" data-go="${i}">${x.n}</button>`).join("")}</div></details>`;
    drawBar(); drawGrid();
    $("#bStart") && ($("#bStart").onclick = start);
    $("#bPause") && ($("#bPause").onclick = pause);
    $("#bSubmit").onclick = trySubmit;
    $("#qgrid").onclick = e => { const b = e.target.closest("[data-go]"); if (b && running) { cur = +b.dataset.go; curUnit = qlist[cur].ui; drawUnit(); } };
    drawUnit();
  }
  function drawGrid() { $$("#qgrid .qcell").forEach((c, i) => { const x = qlist[i]; c.classList.toggle("ans", doc.answers[x.id] != null); c.classList.toggle("flag", !!doc.flags[x.id]); c.classList.toggle("cur", x.ui === curUnit); }); }
  function drawUnit() {
    const box = $("#tbody");
    if (!running) { box.innerHTML = `<div class="panel"><h2>${doc.elapsed > 0 ? "หยุดชั่วคราว" : "พร้อมเริ่มแล้ว"}</h2>
      <p class="small">${doc.elapsed > 0 ? "ซ่อนข้อสอบไว้ระหว่างหยุด เพื่อให้เวลาที่บันทึกตรงกับเวลาทำจริง กด “ทำต่อ” เมื่อพร้อม" : `ชุดนี้มี Listening ${qlist.filter(x => x.sec === "L").length} ข้อ และ Reading ${qlist.filter(x => x.sec === "R").length} ข้อ ${limit ? `เวลา ${Math.round(limit / 60000)} นาที หมดเวลาแล้วระบบส่งคำตอบให้อัตโนมัติ` : "ไม่จำกัดเวลา หยุดพักได้"}`}</p>
      <div class="note-box small aud-label">${Audio.label()}</div>
      ${doc.mode !== "practice" ? `<p class="small muted">Listening ฟังได้สูงสุด ${playsMax === 1 ? "1 ครั้ง (เหมือนสอบจริง)" : playsMax + " ครั้งต่อชุด"}</p>` : ""}</div>`; return; }
    const u = units[curUnit], its = qlist.filter(x => x.ui === curUnit), first = its[0].n, isL = u.part <= 4, k = isL ? "L" : "R";
    const plays = doc.plays[curUnit] || 0;
    const lettersOnly = isL && u.part <= 2 && !(showOpts && doc.mode === "practice") && audioOk();
    box.innerHTML = `<div class="panel k-${k}">
      <div class="row between"><span class="secline">${isL ? "Listening" : "Reading"} · Part ${u.part} ${PARTS[u.part].name}</span><span class="small muted">${its.length > 1 ? `ข้อ ${first}–${first + its.length - 1}` : `ข้อ ${first}`}</span></div>
      ${isL ? `<div class="player"><button class="btn pri sm" id="bPlay" ${plays >= playsMax || !audioOk() ? "disabled" : ""}>${SPK} ${plays ? "ฟังอีกครั้ง" : "ฟัง"}</button><button class="btn sm" id="bStop">หยุดเสียง</button>
        <label class="small">ความเร็ว <select id="rate">${[0.8, 0.9, 1, 1.1, 1.25].map(r => `<option value="${r}" ${S.profile.settings.rate == r ? "selected" : ""}>${r}x</option>`).join("")}</select></label>
        <span class="lab aud-label">${Audio.label()}</span><span class="lab">ฟังแล้ว ${plays}${playsMax < 99 ? " / " + playsMax : ""} ครั้ง</span>
        ${doc.mode === "practice" && u.part <= 2 && audioOk() ? `<label class="small"><input type="checkbox" id="showOpts" ${showOpts ? "checked" : ""}> แสดงตัวเลือกเป็นตัวหนังสือ (ตัวช่วยสำหรับมือใหม่)</label>` : ""}</div>
        ${!audioOk() ? `<div class="note-box warn small"><b>อุปกรณ์นี้เล่นเสียงไม่ได้</b> จึงแสดงบทพูดให้อ่านแทน ข้อนี้จะเป็นการฝึกอ่าน ไม่ใช่การฝึกฟัง</div>${transcriptBlock(u)}` : ""}` : ""}
      <div class="stim">${stimBlock(u, { reveal: false, audioOk: audioOk() })}</div>
      <div>${its.map(x => { const q = u.qs[x.qi], my = doc.answers[q.id];
        const qtext = u.part === 1 ? "เลือกประโยคที่บรรยายภาพได้ถูกต้องที่สุด" : u.part === 2 ? "เลือกคำตอบที่เหมาะสมที่สุด" : esc(q.q).replace(/_{3,}/, "_______");
        return `<div class="tq"><div class="qline"><span class="qn">${x.n}</span><div class="qt">${diffBadge(q)}${u.part <= 2 ? `<span class="small muted" style="font-family:var(--font-body)">${qtext}</span>` : qtext}</div><button class="flagbtn" data-flag="${q.id}" aria-pressed="${!!doc.flags[q.id]}">ทำเครื่องหมาย</button></div>
          <div class="topts${lettersOnly ? " letters" : ""}">${q.o.map((o, i) => `<button type="button" class="opt" data-q="${q.id}" data-o="${i}" aria-pressed="${my === i}"><b>${LET[i]}</b>${lettersOnly ? "" : `<span>${esc(o)}</span>`}</button>`).join("")}</div></div>`; }).join("")}</div>
      <div class="tnav"><button class="btn" id="bPrev" ${curUnit === 0 ? "disabled" : ""}>‹ ก่อนหน้า</button><button class="btn pri" id="bNext">${curUnit === units.length - 1 ? "ไปหน้าส่งคำตอบ" : "ถัดไป ›"}</button></div></div>`;
    drawGrid();
    const pl = $("#bPlay");
    pl && (pl.onclick = () => { doc.plays[curUnit] = (doc.plays[curUnit] || 0) + 1; mark(); Audio.play(unitAudio(u, first)); const p = doc.plays[curUnit]; pl.disabled = p >= playsMax; pl.innerHTML = `${SPK} ฟังอีกครั้ง`; $(".player .lab:last-of-type").textContent = `ฟังแล้ว ${p}${playsMax < 99 ? " / " + playsMax : ""} ครั้ง`; });
    $("#bStop") && ($("#bStop").onclick = () => Audio.stop());
    $("#rate") && ($("#rate").onchange = e => { S.profile.settings.rate = +e.target.value; saveProfile({ settings: { rate: +e.target.value } }); });
    $("#showOpts") && ($("#showOpts").onchange = e => { showOpts = e.target.checked; drawUnit(); });
    $("#bPrev").onclick = () => { if (curUnit > 0) { Audio.stop(); curUnit--; cur = qlist.findIndex(x => x.ui === curUnit); drawUnit(); window.scrollTo({ top: 0 }); } };
    $("#bNext").onclick = () => { Audio.stop(); if (curUnit < units.length - 1) { curUnit++; cur = qlist.findIndex(x => x.ui === curUnit); drawUnit(); window.scrollTo({ top: 0 }); } else trySubmit(); };
    box.onclick = e => {
      const f = e.target.closest("[data-flag]"); if (f) { const id = f.dataset.flag; if (doc.flags[id]) delete doc.flags[id]; else doc.flags[id] = 1; f.setAttribute("aria-pressed", String(!!doc.flags[id])); mark(); drawBar(); drawGrid(); return; }
      const b = e.target.closest(".opt[data-q]"); if (!b) return;
      const id = b.dataset.q, o = +b.dataset.o;
      doc.answers[id] = o; $$(`.opt[data-q="${id}"]`, box).forEach(x => x.setAttribute("aria-pressed", String(+x.dataset.o === o)));
      mark(); drawBar(); drawGrid();
    };
  }
  async function trySubmit() {
    const c = counts();
    const ok = await ask("ส่งคำตอบ?", `ตอบแล้ว ${c.ans} จาก ${qlist.length} ข้อ${c.left ? ` · ยังไม่ได้ตอบ ${c.left} ข้อ (จะนับเป็นข้อที่ไม่ได้ตอบ)` : ""}${c.flag ? ` · ทำเครื่องหมายไว้ ${c.flag} ข้อ` : ""}`, "ส่งคำตอบและตรวจคะแนน", "กลับไปทำต่อ");
    if (ok) submit();
  }
  let submitting = false;
  async function timeUp() { if (submitting) return; running = false; clearInterval(tickT); doc.elapsed = limit; Audio.stop(); modal(`<h3>หมดเวลา</h3><p class="small">ระบบส่งคำตอบให้อัตโนมัติแล้ว ข้อที่ยังไม่ได้ทำนับเป็นข้อที่ไม่ได้ตอบ</p><div class="row" style="justify-content:flex-end"><button class="btn pri" data-x>ดูผล</button></div>`, (m, close) => m.querySelector("[data-x]").onclick = close); submit(); }
  async function submit() {
    if (submitting) return; submitting = true;
    if (running) { tick(); running = false; clearInterval(tickT); }
    Audio.stop();
    $("#tbody").innerHTML = `<div class="panel"><p class="empty"><span class="spin"></span> กำลังตรวจคะแนนและบันทึกผล…</p></div>`;
    await finalize(doc, units, qlist);
    leaveHook = null;
    go("result-" + doc.id);
  }
  draw();
}

async function finalize(doc, units, qlist) {
  const r = score(doc, units, qlist);
  const prev = S.tests.filter(t => t.status === "submitted" && t.kind === doc.kind && t.id !== doc.id && t.result).slice(-1)[0];
  doc.status = "submitted"; doc.result = r; doc.submittedAt = Date.now(); doc.prevId = prev ? prev.id : null;
  await save.update("profile/tests/" + doc.id, { status: "submitted", result: r, submittedAt: doc.submittedAt, answers: doc.answers, elapsed: Math.round(doc.elapsed), secMs: doc.secMs, prevId: doc.prevId });
  /* mistakes */
  const newCards = [];
  for (const it of qlist) {
    const u = units[it.ui], q = u.qs[it.qi], my = doc.answers[q.id];
    if (my === q.a) continue;
    const id = doc.id + "_" + q.id;
    const stim = clone(u); stim.qs = [q]; delete stim._ui;
    const cause = my == null ? (u.part <= 4 ? "speed" : "time") : q.err;
    const m = { id, testId: doc.id, date: doc.date, num: it.n, part: u.part, unit: stim, q, my: my == null ? null : my, cause, status: "new", detail: null, retries: [], created: Date.now() + it.n, kind: doc.kind };
    S.mistakes.unshift(m);
    await save.set("profile/mistakes/" + id, m);
    for (const v of q.vocab || []) if (v[0] && !newCards.some(c => norm(c.w) === norm(v[0])) && !(S.meta.cards.list || []).some(c => norm(c.w) === norm(v[0])) && !(S.data.vocab || []).some(c => norm(c.w) === norm(v[0])))
      newCards.push({ w: v[0], pos: v[1] || "", ipa: String(v[2] || "").replace(/^\/|\/$/g, ""), tr: v[3] || "", th: v[4] || "", ex: u.part === 5 ? q.q.replace(/_{3,}/, q.o[q.a]) : "", exth: u.part === 5 ? q.qth : "", cat: "จากข้อที่ผิด", src: "mistake", from: doc.id });
  }
  if (newCards.length) { S.meta.cards.list = (S.meta.cards.list || []).concat(newCards).slice(-800); await saveMeta("cards"); }
  /* seen */
  const fps = units.map(fpUnit), stems = units.map(stemOf);
  S.meta.seen.h = (S.meta.seen.h || []).concat(fps).slice(-6000);
  S.meta.seen.stems = (S.meta.seen.stems || []).concat(stems).slice(-150);
  await saveMeta("seen");
  /* profile */
  const d = today(), day = S.profile.days[d] || { ms: 0, q: 0 };
  day.q = (day.q || 0) + (r.c + r.w); day.tests = (day.tests || []).concat(doc.id);
  S.profile.days[d] = day;
  const fields = { days: { [d]: day }, totalQ: (S.profile.totalQ || 0) + r.c + r.w };
  if (doc.kind === "daily" || doc.kind.startsWith("mock")) { const plan = adaptPlan(doc, r); fields.plan = plan; fields.level = plan.lv; }
  await saveProfile(fields);
  await Study.flush();
}
