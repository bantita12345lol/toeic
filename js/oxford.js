/* oxford: Oxford 3000 word list (A1–B2) with daily new words, quiz, spaced repetition,
   and the TOEIC Part 1–7 guide. Progress is kept in S.meta.srs (ids "o:<word>"), so it is
   saved, synced and backed up exactly like the other flashcards. */
"use strict";

/* ---------- menu ---------- */
(() => {
  const at = MENU.findIndex(m => m[0] === "vocab");
  MENU.splice(at + 1, 0, ["oxford", "Oxford 3000", 0]);
  const at2 = MENU.findIndex(m => m[0] === "listening");
  MENU.splice(at2 + 1, 0, ["guide", "TOEIC Part 1–7 Guide", 0]);
  let n = 1; for (const m of MENU) if (m[0] !== "g") m[2] = n++;
  if (typeof SHEETS !== "undefined" && SHEETS["@learn"]) { const l = SHEETS["@learn"][1]; l.splice(l.indexOf("vocab") + 1, 0, "oxford"); l.push("guide"); }
})();

/* ---------- data ---------- */
const OX_LV = ["A1", "A2", "B1", "B2"];
const OX_LVTH = { A1: "พื้นฐานมาก", A2: "พื้นฐาน", B1: "กลาง", B2: "กลาง–สูง" };
const OX = {
  _list: null,
  list() {
    if (this._list) return this._list;
    const d = S.data.oxford; if (!d || !d.words) return (this._list = []);
    const seen = {};
    this._list = d.words.map(([w, pos, cefr, ipa, th, ex, exth, freq, taught], i) => {
      seen[w] = (seen[w] || 0) + 1;
      const key = seen[w] > 1 ? w + "#" + seen[w] : w;
      return { i, key, id: "o:" + key, w, base: w.replace(/\s*\(.*\)/, "").split(",")[0].trim(), pos, cefr, lv: cefr.slice(0, 2), ipa, th, ex, exth, freq: freq || 0, taught: !!taught };
    });
    return this._list;
  },
  byId(id) { return this.list().find(x => x.id === id); },
  st(x) { return S.meta.srs.m[x.id]; },
  started(x) { return !!S.meta.srs.m[x.id]; },
  /* next new words: lowest level first, words used in the app's practice questions first */
  next(n, lv) {
    const L = this.list().filter(x => !this.started(x) && !x.taught && (!lv || lv === "auto" || x.lv === lv));
    const fn = x => /^(n|v|adj|adv)\./.test(x.pos) ? 0 : 1; /* nouns, verbs, adjectives, adverbs before function words (the, of, it…) */
    const rank = x => OX_LV.indexOf(x.lv) * 1e7 + fn(x) * 1e6 - Math.min(x.freq, 999) * 1e3 + x.i;
    return L.sort((a, b) => rank(a) - rank(b)).slice(0, n);
  },
  stats() {
    const r = { all: { n: 0, s: 0, m: 0 } }; OX_LV.forEach(l => r[l] = { n: 0, s: 0, m: 0 });
    let todayN = 0, due = 0;
    for (const x of this.list()) {
      const s = this.st(x); r[x.lv].n++; r.all.n++;
      if (s) { r[x.lv].s++; r.all.s++; if ((s.b || 0) >= 3) { r[x.lv].m++; r.all.m++; } if (s.f === today()) todayN++; if (s.due <= today()) due++; }
    }
    return { ...r, todayN, due };
  },
  cambridge: x => "https://dictionary.cambridge.org/dictionary/english-thai/" + encodeURIComponent(x.base.toLowerCase().replace(/[’']/g, "-").replace(/ /g, "-")),
};
/* started Oxford words join the normal flashcards (due list, Flashcards page, CSV export) */
const _allCardsBase = allCards;
allCards = function () {
  const ox = OX.list().filter(x => OX.started(x)).map(x => ({ id: x.id, deck: "oxford", type: "word", w: x.w, pos: x.pos, us: x.ipa, th: x.th, ex: x.ex, exth: x.exth, cat: "Oxford 3000", lv: "CEFR " + x.cefr }));
  return _allCardsBase().concat(ox);
};

/* ---------- small helpers ---------- */
const oxShuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const oxSay = x => `<button type="button" class="say" data-say="${esc(x.base)}" aria-label="ฟังเสียง ${esc(x.base)}">${SPK}</button>`;
const oxStatus = x => { const s = OX.st(x); if (!s) return x.taught ? `<span class="pill acc">เรียนใน Vocab Day แล้ว</span>` : `<span class="pill">ยังไม่เรียน</span>`; return (s.b || 0) >= 3 ? `<span class="pill ok">จำได้แล้ว</span>` : s.due <= today() ? `<span class="pill warn">ถึงกำหนดทบทวน</span>` : `<span class="pill acc">กำลังจำ · กล่อง ${s.b || 0}</span>`; };
function oxCard(x) {
  return `<div class="ln"><b>IPA (US)</b><span class="ipa">/${esc(x.ipa)}/</span></div>
    <div class="ln"><b>ชนิดคำ</b>${esc(x.pos)} · <span class="pill">CEFR ${esc(x.cefr)}</span> <span class="small muted">${OX_LVTH[x.lv]}</span></div>
    <div class="ln"><b>ความหมาย</b>${esc(x.th)}</div>
    ${x.ex ? `<div class="ln"><b>ตัวอย่างจากข้อสอบฝึก</b><span class="en">${esc(x.ex)}</span> <button type="button" class="say" data-say="${esc(x.ex)}" aria-label="ฟังประโยค">${SPK}</button></div><div class="ln"><b>แปล</b>${esc(x.exth)}</div>` : ""}
    ${x.freq ? `<div class="ln small muted">พบในคลังข้อสอบฝึก TOEIC ของแอป ${x.freq} ประโยค</div>` : ""}
    <div class="ln small"><a href="${OX.cambridge(x)}" target="_blank" rel="noopener">ดูประโยคตัวอย่างเพิ่มใน Cambridge Dictionary ↗</a></div>`;
}
function oxGrade(x, ok, extra = {}) {
  const s = S.meta.srs.m[x.id] || { b: 0, l: 0, f: today() };
  if (ok) { s.b = Math.max(1, Math.min(6, (s.b || 0) + (extra.first ? 0 : 1))); if (extra.first) s.b = 1; s.due = addDays(today(), SR_INT[s.b]); }
  else { s.b = 0; s.l = (s.l || 0) + 1; s.due = today(); }
  if (extra.known) { s.b = 3; s.due = addDays(today(), SR_INT[3]); s.k = 1; }
  s.f = s.f || today(); s.last = today(); S.meta.srs.m[x.id] = s;
}

/* quiz: mixed question types, distractors from the same CEFR level */
function oxQuiz(words) {
  const L = OX.list(), audio = Audio.engine() !== "none";
  const types = audio ? ["mean", "word", "listen"] : ["mean", "word"];
  return oxShuffle(words).map((x, k) => {
    const t = types[k % types.length];
    const pool = oxShuffle(L.filter(y => y.lv === x.lv && y.id !== x.id && y.th !== x.th && y.base !== x.base)).slice(0, 3);
    const opts = oxShuffle([x, ...pool]);
    return { x, t, opts, a: opts.indexOf(x) };
  });
}

/* ---------- Oxford 3000 page ---------- */
PAGES.oxford = async (main, arg) => {
  main.onclick = null;
  const L = OX.list();
  if (!L.length) { main.innerHTML = `${head("Oxford 3000")}<section class="panel"><p class="empty">โหลดรายการคำไม่สำเร็จ ลองเปิดหน้าใหม่อีกครั้ง</p></section>`; return; }
  const pref = S.profile.settings;
  let mode = "home", lvSel = pref.oxLv || "auto", nSel = +pref.oxN || 15, session = [], si = 0, quiz = [], qi = 0, qAns = [], knownN = 0;
  let fl = "all", fs = "all", fq = arg ? decodeURIComponent(arg) : "", shown = 60;

  const listRows = () => {
    const k = fq.trim().toLowerCase();
    return L.filter(x => (fl === "all" || x.lv === fl) && (fs === "all" || (fs === "new" ? !OX.started(x) : fs === "learn" ? OX.started(x) : fs === "due" ? OX.started(x) && OX.st(x).due <= today() : fs === "toeic" ? x.freq > 0 : true))
      && (!k || x.w.toLowerCase().includes(k) || x.th.includes(k)));
  };
  const drawHome = () => {
    const st = OX.stats();
    const rows = listRows();
    main.innerHTML = `${head("Oxford 3000", `คำศัพท์พื้นฐานที่ควรรู้ 3,000 คำ แบ่งระดับ CEFR A1–B2 · เรียนแล้ว ${st.all.s} คำ · จำได้แล้ว ${st.all.m} คำ · ถึงกำหนดทบทวน ${st.due} คำ`)}
    <div class="oxgrid">
    <section class="panel"><h2>เรียนคำใหม่วันนี้</h2>
      <p class="lead">ระบบเลือกคำที่ยังไม่เรียน จากระดับง่ายไปยาก และเลือกคำที่ใช้ในข้อสอบฝึก TOEIC ของแอปก่อน ไม่ซ้ำคำที่เรียนไปแล้วใน Vocabulary Day 1–2</p>
      <div class="row wrap"><label class="small">ระดับ <select id="oLv"><option value="auto" ${lvSel === "auto" ? "selected" : ""}>อัตโนมัติ (ง่าย → ยาก)</option>${OX_LV.map(l => `<option value="${l}" ${lvSel === l ? "selected" : ""}>${l} · ${OX_LVTH[l]} (เหลือ ${st[l].n - st[l].s})</option>`).join("")}</select></label>
        <label class="small">จำนวน <select id="oN">${[10, 15, 20, 30].map(n => `<option ${nSel === n ? "selected" : ""}>${n}</option>`).join("")}</select></label></div>
      <div class="row"><button class="btn pri" id="oStart">เริ่มเรียน ${nSel} คำ</button>${st.due ? `<a class="btn" href="#vocab-oxford">ทบทวนคำที่ถึงกำหนด (${st.due})</a>` : ""}${st.all.s >= 4 ? `<button class="btn" id="oQuizOld">ทดสอบคำที่เรียนแล้ว 10 ข้อ</button>` : ""}</div>
      <p class="small muted">วันนี้เรียนคำใหม่แล้ว ${st.todayN} คำ · ขั้นตอน: ดูการ์ดทีละคำ ฟังเสียง → ทำแบบทดสอบ → คำเข้าระบบทบทวน Spaced Repetition (1 → 3 → 7 → 14 → 30 วัน)</p></section>
    <section class="panel"><h2>ความคืบหน้าตามระดับ</h2>
      ${OX_LV.map(l => `<div style="margin:8px 0"><div class="row between small"><span><b>${l}</b> · ${OX_LVTH[l]}</span><span>เรียนแล้ว ${st[l].s} / ${st[l].n} · จำได้ ${st[l].m}</span></div><div class="bar" role="img" aria-label="${l} เรียนแล้ว ${st[l].s} จาก ${st[l].n}"><i style="width:${(st[l].s / st[l].n * 100).toFixed(1)}%"></i></div></div>`).join("")}
      <p class="small muted">“จำได้แล้ว” = ตอบถูกต่อเนื่องจนถึงกล่อง 3 ขึ้นไป (ทบทวนห่าง 7 วันขึ้นไป)</p></section>
    </div>
    <section class="panel"><h2>รายการคำทั้งหมด</h2>
      <div class="chips">${[["all", "ทุกระดับ"], ...OX_LV.map(l => [l, l])].map(([k, l]) => `<button class="chip" data-fl="${k}" aria-pressed="${fl === k}">${l}</button>`).join("")}</div>
      <div class="chips" style="margin-top:6px">${[["all", "ทั้งหมด"], ["new", "ยังไม่เรียน"], ["learn", "เรียนแล้ว"], ["due", "ถึงกำหนดทบทวน"], ["toeic", "พบในข้อสอบฝึก"]].map(([k, l]) => `<button class="chip" data-fs="${k}" aria-pressed="${fs === k}">${l}</button>`).join("")}</div>
      <div class="row"><input type="search" id="oq" placeholder="ค้นหาคำ หรือความหมายภาษาไทย" value="${esc(fq)}" aria-label="ค้นหาคำใน Oxford 3000"><span class="small muted">${rows.length} คำ</span></div>
      <div class="tblwrap"><table class="t oxt"><thead><tr><th>คำ</th><th>IPA (US)</th><th>ชนิดคำ</th><th>ความหมาย</th><th>ระดับ</th><th>สถานะ</th></tr></thead><tbody>
      ${rows.slice(0, shown).map(x => `<tr><td class="en"><b>${esc(x.w)}</b> ${oxSay(x)}${x.ex ? `<div class="small muted">${esc(x.ex)}</div>` : ""}</td><td><span class="ipa">/${esc(x.ipa)}/</span></td><td class="small">${esc(x.pos)}</td><td>${esc(x.th)}</td><td class="small">${esc(x.cefr)}</td><td>${oxStatus(x)}${!OX.started(x) ? ` <button class="btn sm" data-oadd="${esc(x.id)}">+ ทบทวน</button>` : ""}</td></tr>`).join("")}
      </tbody></table></div>
      ${rows.length > shown ? `<div class="row"><button class="btn" id="oMore">แสดงเพิ่มอีก 120 คำ (เหลือ ${rows.length - shown})</button></div>` : ""}
      <p class="small muted">ที่มา: รายการคำ Oxford 3000 และคำแปลไทยสั้น ๆ จากไฟล์ที่คุณส่งมา · IPA สำเนียงอเมริกันจาก CMU Pronouncing Dictionary · ประโยคตัวอย่างมาจากคลังข้อสอบฝึกที่เขียนขึ้นเองในแอปนี้ (ยังไม่ครบทุกคำ คำที่ไม่มีตัวอย่าง กดลิงก์ Cambridge ในการ์ดได้)</p></section>`;
    $("#oLv").onchange = e => { lvSel = e.target.value; saveProfile({ settings: { oxLv: lvSel } }); drawHome(); };
    $("#oN").onchange = e => { nSel = +e.target.value; saveProfile({ settings: { oxN: nSel } }); drawHome(); };
    $("#oStart").onclick = () => { session = OX.next(nSel, lvSel); if (!session.length) return toast("เรียนครบทุกคำในระดับนี้แล้ว เลือกระดับอื่น"); si = 0; knownN = 0; mode = "learn"; draw(); };
    $("#oQuizOld") && ($("#oQuizOld").onclick = () => { const pool = oxShuffle(L.filter(x => OX.started(x))).sort((a, b) => ((OX.st(b).l || 0) - (OX.st(a).l || 0))).slice(0, 10); startQuiz(pool, "review"); });
    $("#oq").oninput = e => { fq = e.target.value; shown = 60; clearTimeout(drawHome.t); drawHome.t = setTimeout(() => { drawHome(); const f = $("#oq"); f.focus(); f.setSelectionRange(fq.length, fq.length); }, 300); };
    $("#oMore") && ($("#oMore").onclick = () => { shown += 120; drawHome(); });
    main.onclick = async e => {
      const a = e.target.closest("[data-fl]"); if (a) { fl = a.dataset.fl; shown = 60; drawHome(); return; }
      const b = e.target.closest("[data-fs]"); if (b) { fs = b.dataset.fs; shown = 60; drawHome(); return; }
      const c = e.target.closest("[data-oadd]"); if (c) { const x = OX.byId(c.dataset.oadd); oxGrade(x, false); S.meta.srs.m[x.id].l = 0; await saveMeta("srs"); toast(`เพิ่ม “${x.base}” เข้าการ์ดทบทวนแล้ว`); drawHome(); }
    };
  };

  const drawLearn = () => {
    const x = session[si];
    main.onclick = null;
    main.innerHTML = `${head("Oxford 3000 · เรียนคำใหม่", `การ์ดที่ ${si + 1} / ${session.length} · กดฟังเสียงแล้วพูดตาม 2–3 ครั้ง`)}
    <section class="panel"><div class="bar"><i style="width:${((si + 1) / session.length * 100).toFixed(1)}%"></i></div></section>
    <div class="flash"><div class="fc" style="cursor:default"><div class="back">
      <div class="w">${esc(x.w)} ${oxSay(x)}</div>${oxCard(x)}</div></div></div>
    <div class="row between"><div class="row"><button class="btn" id="lPrev" ${si ? "" : "disabled"}>‹ ก่อนหน้า</button><button class="btn" id="lKnown" title="คำที่รู้อยู่แล้ว ไม่ต้องทดสอบ ระบบจะเอามาทบทวนอีกใน 7 วัน">รู้อยู่แล้ว ข้ามได้</button></div>
      <button class="btn pri" id="lNext">${si < session.length - 1 ? "คำถัดไป ›" : "ไปทำแบบทดสอบ ›"}</button></div>
    <p class="small muted">เคล็ดลับ: ดูชนิดคำ (n. v. adj. adv.) ทุกครั้ง เพราะ TOEIC Part 5 ถามชนิดคำบ่อยมาก</p>`;
    if (Audio.engine() !== "none") Audio.say(x.base);
    $("#lPrev").onclick = () => { si--; drawLearn(); };
    $("#lNext").onclick = () => { if (si < session.length - 1) { si++; drawLearn(); } else startQuiz(session, "new"); };
    $("#lKnown").onclick = () => { oxGrade(x, true, { known: true }); knownN++; session.splice(si, 1); saveMeta("srs"); toast(`“${x.base}” ทำเครื่องหมายว่ารู้แล้ว`);
      if (!session.length) { mode = "home"; draw(); return; } if (si >= session.length) startQuiz(session, "new"); else drawLearn(); };
  };

  let quizKind = "new";
  const startQuiz = (words, kind) => { if (!words.length) { mode = "home"; return draw(); } quizKind = kind; quiz = oxQuiz(words); qi = 0; qAns = []; mode = "quiz"; draw(); };
  const drawQuiz = () => {
    const q = quiz[qi], x = q.x;
    const prompt = q.t === "mean" ? `<div class="w" style="font-size:1.6rem">${esc(x.w)} ${oxSay(x)}</div><p class="small muted">${esc(x.pos)} · คำนี้แปลว่าอะไร</p>`
      : q.t === "word" ? `<div style="font-size:1.25rem;font-weight:600">${esc(x.th)}</div><p class="small muted">${esc(x.pos)} · ตรงกับคำภาษาอังกฤษคำไหน</p>`
      : `<button type="button" class="btn pri say" data-say="${esc(x.base)}">${SPK} ฟังคำ</button><p class="small muted">ฟังแล้วเลือกคำที่ได้ยิน (กดฟังซ้ำได้)</p>`;
    const optText = o => q.t === "mean" ? esc(o.th) : esc(o.w);
    main.onclick = null;
    main.innerHTML = `${head("Oxford 3000 · แบบทดสอบ", `ข้อ ${qi + 1} / ${quiz.length} · ${quizKind === "new" ? "คำที่เพิ่งเรียน" : "ทบทวนคำที่เรียนแล้ว"}`)}
    <section class="panel"><div class="bar"><i style="width:${(qi / quiz.length * 100).toFixed(1)}%"></i></div>
      <div style="margin:14px 0">${prompt}</div>
      <div class="topts" style="margin-left:0">${q.opts.map((o, i) => `<button class="opt" data-oa="${i}"><b>${LET[i]}</b><span>${optText(o)}</span></button>`).join("")}</div>
      <div id="ofb"></div></section>`;
    if (q.t === "listen") Audio.say(x.base);
    main.querySelectorAll("[data-oa]").forEach(b => b.onclick = () => {
      const i = +b.dataset.oa, ok = i === q.a; qAns[qi] = { i, ok };
      main.querySelectorAll("[data-oa]").forEach((y, j) => { y.disabled = true; if (j === q.a) y.classList.add("right"); else if (j === i) y.classList.add("wrong"); });
      const wrong = q.opts[i];
      $("#ofb").innerHTML = `<div class="xp">${ok ? `<div class="res-ok">ถูกต้อง</div>` : `<div class="res-bad">ยังไม่ถูก</div>`}
        <div class="small"><b class="en">${esc(x.w)}</b> <span class="ipa">/${esc(x.ipa)}/</span> ${esc(x.pos)} = ${esc(x.th)}</div>
        ${!ok ? `<div class="small muted">ที่คุณเลือก: <span class="en">${esc(wrong.w)}</span> = ${esc(wrong.th)}</div>` : ""}
        ${x.ex ? `<div class="small"><span class="en">${esc(x.ex)}</span><br>${esc(x.exth)}</div>` : ""}
        <div class="row"><button class="btn pri" id="oNext">${qi < quiz.length - 1 ? "ข้อถัดไป ›" : "ดูผล"}</button></div></div>`;
      $("#oNext").onclick = () => { if (qi < quiz.length - 1) { qi++; drawQuiz(); } else finish(); };
      $("#oNext").focus();
    });
  };
  const finish = async () => {
    const res = quiz.map((q, k) => ({ x: q.x, ok: !!(qAns[k] && qAns[k].ok) }));
    for (const r of res) oxGrade(r.x, r.ok, { first: quizKind === "new" && !OX.started(r.x) });
    await saveMeta("srs");
    const c = res.filter(r => r.ok).length, wrong = res.filter(r => !r.ok);
    mode = "done";
    main.innerHTML = `${head("Oxford 3000 · ผลแบบทดสอบ", `${c} / ${res.length} ข้อ (${Math.round(c / res.length * 100)}%)${knownN ? ` · ข้ามคำที่รู้แล้ว ${knownN} คำ` : ""}`)}
    <section class="panel"><h2>${c === res.length ? "เยี่ยมมาก ถูกทุกข้อ" : c / res.length >= 0.8 ? "ดีมาก เหลืออีกนิดเดียว" : "ไม่เป็นไร คำที่ผิดจะกลับมาให้ทบทวนวันนี้"}</h2>
      <p class="lead">คำที่ตอบถูกจะกลับมาทบทวนพรุ่งนี้ คำที่ตอบผิดอยู่ในการ์ด “ถึงกำหนดทบทวน” ของวันนี้</p>
      ${wrong.length ? `<div class="tblwrap"><table class="t"><thead><tr><th>คำที่ต้องทบทวน</th><th>IPA</th><th>ความหมาย</th></tr></thead><tbody>${wrong.map(r => `<tr><td class="en"><b>${esc(r.x.w)}</b> ${oxSay(r.x)}</td><td><span class="ipa">/${esc(r.x.ipa)}/</span></td><td>${esc(r.x.th)}</td></tr>`).join("")}</tbody></table></div>` : ""}
      <div class="row">${wrong.length ? `<button class="btn pri" id="oRe">ทำข้อที่ผิดอีกครั้ง</button>` : ""}<a class="btn" href="#vocab-oxford">เปิด Flashcards Oxford</a><button class="btn" id="oHome">กลับหน้า Oxford 3000</button></div></section>`;
    $("#oRe") && ($("#oRe").onclick = () => startQuiz(wrong.map(r => r.x), "review"));
    $("#oHome").onclick = () => { mode = "home"; draw(); };
  };
  const draw = () => { window.scrollTo({ top: 0 }); if (mode === "learn") drawLearn(); else if (mode === "quiz") drawQuiz(); else drawHome(); };
  leaveHook = async () => { if (mode === "learn" || mode === "quiz") { /* nothing half-saved: progress is written when the quiz ends */ } };
  draw();
};

/* ---------- TOEIC Part 1–7 guide (written for this app) ---------- */
const GUIDE = [
  { p: 1, n: 6, sec: "L", what: "ดูรูป 1 รูป ฟังประโยคบรรยาย 4 ตัวเลือก (ไม่มีพิมพ์ในข้อสอบ) เลือกประโยคที่ตรงกับรูปที่สุด",
    catch: "ใคร/อะไร · กำลังทำอะไร · อยู่ตรงไหน · สภาพของสิ่งของ",
    steps: ["ก่อนเสียงเริ่ม กวาดตาดูรูป: คนหรือของเด่นที่สุดคืออะไร กำลังทำอะไร อยู่ตำแหน่งไหน", "ฟังประธานคู่กับกริยาก่อนรายละเอียด เช่น She's holding… / Some boxes are stacked…", "ตอบจากสิ่งที่เห็นในรูปเท่านั้น ถ้าประโยคเดาความรู้สึก เหตุการณ์ก่อนหน้า หรือสิ่งที่อยู่นอกรูป ตัดทิ้งทันที"],
    traps: ["พูดถึงของที่อยู่ในรูปจริง แต่การกระทำผิด (มีแก้วกาแฟ แต่เธอไม่ได้ดื่ม)", "is being + V3 (กำลังถูกทำอยู่) กับ has been + V3 (ทำเสร็จแล้ว) สลับกัน", "คำเสียงคล้ายกับของในรูป เช่น copy / coffee, walk / work"],
    ex: "รูปสมมติ: พนักงานกำลังเรียงแฟ้มบนชั้น → “He's arranging files on a shelf.” ถูก ส่วน “He's going to a meeting.” เป็นการเดาอนาคต ไม่ได้เห็นในรูป",
    pace: "ตัดสินใจให้จบก่อนข้อถัดไปเริ่ม อย่าย้อนคิดข้อเก่า", link: "#listening", grammar: "Present Continuous, Passive (is being / has been)" },
  { p: 2, n: 25, sec: "L", what: "ฟังคำถามหรือประโยค 1 ประโยค แล้วฟังคำตอบ 3 ตัวเลือก (ไม่มีพิมพ์) เลือกคำตอบที่เหมาะที่สุด",
    catch: "คำแรกของคำถาม (Who / Where / When / Why / How / Yes-No / ประโยคบอกเล่า) และเจตนาของผู้พูด",
    steps: ["จับคำแรกให้ได้ เพราะบอกว่าคำตอบต้องเป็นอะไร: Where → สถานที่, When → เวลา, Who → คน", "ก่อนฟังตัวเลือก คาดไว้ในใจว่าคำตอบควรเป็นแบบไหน", "เลือกจากความหมาย ไม่ใช่เพราะได้ยินคำเดิมซ้ำ คำตอบอ้อม ๆ เช่น “I'll check with Tom.” มักถูก"],
    traps: ["ตัวเลือกพูดคำเดียวกับคำถาม (echo) แต่ไม่ได้ตอบสิ่งที่ถาม", "คำถาม WH แต่ตัวเลือกขึ้นต้น Yes / No", "คำเสียงคล้าย เช่น meeting / met, copy / coffee, contract / contact"],
    ex: "“When will the report be ready?” → “By Friday afternoon.” ถูก ส่วน “It's a sales report.” พูดคำว่า report ซ้ำแต่ไม่ได้ตอบเรื่องเวลา",
    pace: "ถ้าพลาดคำแรก ใช้ชนิดของคำตอบช่วยตัด แล้วรีบโฟกัสข้อถัดไป", link: "#listening", grammar: "Question words, Yes/No questions, Tag questions" },
  { p: 3, n: 39, sec: "L", what: "ฟังบทสนทนา 13 ชุด ชุดละ 3 คำถาม (บางชุดมีตาราง/กราฟประกอบ) คำถามและตัวเลือกพิมพ์ในข้อสอบ",
    catch: "ผู้พูดเป็นใคร · คุยเรื่องอะไร · ปัญหาคืออะไร · เปลี่ยนแผนไหม · จะทำอะไรต่อ",
    steps: ["ใช้เวลาว่างก่อนเสียงเริ่มอ่านคำถาม 3 ข้อ ขีดคำสำคัญว่าต้องฟังหา คน เวลา ปัญหา หรือ next step", "ฟังภาพรวม: ใครคุยกับใคร ที่ไหน เรื่องอะไร แล้วจับคำตอบตามลำดับคำถาม (ข้อ 1 มักอยู่ต้น ข้อ 3 มักอยู่ท้าย)", "ถ้ามีกราฟิก จับคู่คำที่ได้ยินกับหัวตาราง เวลา หรือรายการในภาพ"],
    traps: ["เลือกข้อมูลของผู้พูดผิดคน (คำถามถามผู้หญิง แต่ไปจำที่ผู้ชายพูด)", "จำแผนแรก แต่พลาดคำเปลี่ยนแผน เช่น actually, instead, has been moved to", "ตัวเลือกใช้คำที่ได้ยินตรง ๆ แต่คำถามถามจุดประสงค์ ซึ่งมักเป็น paraphrase"],
    ex: "บทสนทนาเริ่มว่า “ส่งของวันศุกร์” แล้วมีคนพูดว่า “Actually, it's been moved to Monday.” → คำตอบคือวันจันทร์ (แผนสุดท้าย)",
    pace: "ตอบชุดเดิมให้จบ แล้วใช้เวลาที่เหลืออ่านคำถามชุดถัดไปทันที", link: "#listening", grammar: "Future (will / be going to), Modals (can / could / should)" },
  { p: 4, n: 30, sec: "L", what: "ฟังคนพูดคนเดียว 10 ชุด ชุดละ 3 คำถาม เช่น ข้อความเสียงโทรศัพท์ ประกาศ รายงาน แนะนำวิทยากร",
    catch: "ประเภทข้อความ · ผู้ฟังคือใคร · จุดประสงค์ · ลำดับเรื่อง · สิ่งที่ผู้พูดขอให้ทำ",
    steps: ["อ่านคำถามล่วงหน้า แล้วเดาว่าจะต้องฟังหาอะไร (สถานที่ เหตุผล เวลา หรือสิ่งที่ต้องทำต่อ)", "ประโยคแรกสำคัญมาก บอกว่าเป็นข้อความประเภทไหนและพูดกับใคร เช่น “Attention, passengers…”", "ตามคำบอกลำดับ เช่น first, also, finally, before you leave แล้วตอบจากเนื้อหาที่ได้ยินจริง"],
    traps: ["สับสนผู้พูดกับผู้ฟัง (Who is the speaker? กับ Who are the listeners?)", "วันหรือสถานที่ที่ถูกพูดถึง แต่ไม่ใช่คำตอบสุดท้าย", "พลาดคำขอในช่วงท้าย (Please… / Make sure to…) เพราะยังคิดข้อก่อนหน้าอยู่"],
    ex: "ข้อความเสียง: ร้านแจ้งว่าวันนี้ปิดเร็ว และขอให้ลูกค้ามารับของพรุ่งนี้ → เหตุผลที่โทร = แจ้งปิดเร็ว · สิ่งที่ผู้ฟังต้องทำ = มารับของพรุ่งนี้",
    pace: "ใช้คำถามที่อ่านไว้เป็น checklist ระหว่างฟัง ไม่ต้องจดประโยคยาว", link: "#listening", grammar: "Imperatives (Please…), Passive, Future" },
  { p: 5, n: 30, sec: "R", what: "เติมคำหรือวลีลงในช่องว่างของประโยคเดี่ยว 4 ตัวเลือก",
    catch: "ชนิดคำ · โครงสร้างประโยค · tense และ active/passive · ประธาน-กริยาสอดคล้อง · คำศัพท์และ collocation",
    steps: ["ดูตัวเลือกก่อน ถ้าเป็นคำรากเดียวกัน (succeed / success / successful / successfully) แปลว่าถามชนิดคำ ดูคำหน้าและหลังช่องว่าง", "ถ้าตัวเลือกเป็นกริยาหลายรูป เช็กประธาน (เอกพจน์/พหูพจน์) คำบอกเวลา และ active/passive", "ถ้า grammar ผ่านหลายข้อ ค่อยใช้ความหมายและคำที่มักใช้คู่กันตัดสิน แล้วอ่านประโยคเต็มอีกรอบ"],
    traps: ["คำใน word family เดียวกัน ความหมายใกล้กันแต่หน้าที่ต่างกัน", "เห็นคำบอกเวลาแล้วเลือก tense ทันที โดยไม่เช็กประธานหรือ passive", "คำแปลถูก แต่ไม่ใช้คู่กับคำนามหรือ preposition นั้น (make a decision ไม่ใช่ do a decision)"],
    ex: "“The ___ of the new system took two weeks.” → หลัง The และหน้า of ต้องเป็นคำนาม → installation (ไม่ใช่ install / installed)",
    pace: "แผนเริ่มต้น ประมาณ 10 นาที สำหรับ 30 ข้อ (เฉลี่ย 20 วินาทีต่อข้อ) ข้อไหนเกินเวลาให้เลือกที่ดีที่สุดแล้วไปต่อ", link: "#grammar", grammar: "Parts of Speech, Word Formation, S-V Agreement, Tenses, Prepositions" },
  { p: 6, n: 16, sec: "R", what: "ข้อความ 4 ชิ้น (อีเมล จดหมาย ประกาศ) ชิ้นละ 4 ช่อง เติมคำ วลี หรือทั้งประโยค",
    catch: "ไวยากรณ์รอบช่องว่าง · คำสรรพนามอ้างถึงอะไร · คำเชื่อม · ลำดับเหตุผล · น้ำเสียงของเอกสาร",
    steps: ["แยกก่อนว่าช่องนี้เติมคำ หรือเติมประโยค เพราะต้องอ่านกว้างไม่เท่ากัน", "เติมคำ: ดูประโยครอบช่องว่าง · เติมประโยค: อ่านประโยคก่อนและหลังอย่างน้อยอย่างละ 1 ประโยค", "เติมครบแล้วอ่านทั้งย่อหน้าอีกรอบ เช็ก pronoun tense และเหตุผลว่าต่อกันลื่น"],
    traps: ["grammar ถูก แต่ทำให้เรื่องขาดตอนหรือน้ำเสียงไม่เข้ากับเอกสาร", "pronoun ดูเหมือนถูก แต่ไม่มีคำนามให้อ้างถึงชัดเจน", "คำเชื่อมบอกความสัมพันธ์ผิด เช่น However (แต่) ในที่ที่ต้องเป็น Therefore (ดังนั้น)"],
    ex: "อีเมลขอบคุณลูกค้าแล้วอธิบายวิธีขอคืนเงิน → ประโยคที่แทรกต้องเชื่อมจากคำขอบคุณไปยังขั้นตอนคืนเงิน ไม่ใช่แค่มีคำศัพท์หัวข้อเดียวกัน",
    pace: "แผนเริ่มต้น ประมาณ 8 นาที สำหรับ 16 ข้อ เพื่อเก็บเวลาไว้ให้ Part 7", link: "#reading", grammar: "Conjunctions & Transitions, Pronouns, Tenses" },
  { p: 7, n: 54, sec: "R", what: "อ่านเอกสารเดี่ยว 10 ชิ้น (29 ข้อ) และชุดเอกสารคู่/สามชิ้น 5 ชุด (25 ข้อ) แล้วตอบคำถาม",
    catch: "จุดประสงค์ · รายละเอียด · การพูดแบบเปลี่ยนคำ (paraphrase) · การอนุมาน · ความหมายคำตามบริบท · เชื่อมข้อมูลข้ามเอกสาร",
    steps: ["ดูประเภทเอกสาร ผู้ส่ง ผู้รับ และหัวเรื่องก่อน เพื่อรู้ว่าข้อมูลสำคัญน่าจะอยู่ตรงไหน", "อ่านคำถาม แล้วหาหลักฐานในข้อความ ทำข้อรายละเอียดก่อน ข้ออนุมานทำทีหลัง โดยยึดสิ่งที่ข้อความบอกจริง", "ชุดเอกสารหลายชิ้น: จดสิ่งที่เชื่อมกัน เช่น ชื่อสินค้า วันที่ เลขที่ใบสั่งซื้อ"],
    traps: ["ตัวเลือกฟังดูสมเหตุผลในชีวิตจริง แต่ไม่มีหลักฐานในข้อความ", "keyword ตรง แต่เป็นคนละวันที่ คนละสินค้า หรือคนละเอกสาร", "ตอบจากเอกสารแรก โดยไม่ดูว่าเอกสารถัดไปแก้ไขหรือเพิ่มข้อมูล"],
    ex: "ชุดอีเมลร้องเรียน + ใบแจ้งส่งของ → ใช้เลขที่คำสั่งซื้อจับคู่สองเอกสาร ก่อนสรุปว่าสินค้าชิ้นไหนถูกเปลี่ยน",
    pace: "แผนเริ่มต้น ประมาณ 55–57 นาที ตั้งจุดเช็กเวลาไว้ เพื่อไม่ให้ชุดเอกสารหลายชิ้นท้าย ๆ ถูกทิ้งว่าง", link: "#reading", grammar: "Relative Clauses, Paraphrase vocabulary" },
];
PAGES.guide = async main => {
  main.onclick = null;
  const L = GUIDE.filter(g => g.sec === "L"), R = GUIDE.filter(g => g.sec === "R");
  const part = g => `<details class="fold k-${g.sec}" ${g.p === 1 ? "open" : ""}><summary><span class="pill ${g.sec}">P${g.p}</span><span class="sumq"><b>Part ${g.p} · ${PARTS[g.p].name}</b> · ${PARTS[g.p].th} · ${g.n} ข้อ</span></summary><div class="in">
    <p><b>รูปแบบ:</b> ${g.what}</p><p><b>สิ่งที่ต้องจับ:</b> ${g.catch}</p>
    <div class="kicker">วิธีคิดทีละขั้น</div><ol>${g.steps.map(s => `<li>${s}</li>`).join("")}</ol>
    <div class="kicker">กับดักที่เจอบ่อย</div><ul>${g.traps.map(s => `<li>${s}</li>`).join("")}</ul>
    <div class="note-box small"><b>ตัวอย่างฝึกคิด:</b> ${g.ex}</div>
    <p class="small"><b>จังหวะเวลา:</b> ${g.pace}</p><p class="small"><b>Grammar ที่ควรทบทวน:</b> ${g.grammar}</p>
    <div class="row"><button class="btn sm pri" data-prac="${g.p}">ฝึก Part ${g.p} ตอนนี้</button><a class="btn sm" href="${g.link}">บทเรียนที่เกี่ยวข้อง</a></div></div></details>`;
  main.innerHTML = `${head("TOEIC Part 1–7 Guide", "สรุปโครงสร้างข้อสอบ วิธีคิด กับดัก และแผนเวลา · 200 ข้อ · 2 ชั่วโมง (Listening ~45 นาที · Reading 75 นาที)")}
    <section class="panel"><h2>แผนที่ข้อสอบ</h2><div class="tblwrap"><table class="t"><thead><tr><th>Part</th><th>รูปแบบ</th><th>จำนวน</th><th>สิ่งที่ต้องจับ</th></tr></thead><tbody>
      ${GUIDE.map(g => `<tr><td><span class="pill ${g.sec}">P${g.p}</span></td><td>${PARTS[g.p].name}<div class="small muted">${PARTS[g.p].th}</div></td><td class="n">${g.n}</td><td class="small">${g.catch}</td></tr>`).join("")}
      </tbody></table></div><p class="small muted">Listening 100 ข้อ (Part 1–4) · Reading 100 ข้อ (Part 5–7) · โครงสร้างตามข้อมูลที่ ETS เผยแพร่ ส่วนวิธีคิดและตัวอย่างเขียนขึ้นใหม่สำหรับแอปนี้ ไม่ใช่ข้อสอบจริง</p></section>
    <section class="panel"><h2>Listening · Part 1–4</h2><div style="display:grid;gap:8px">${L.map(part).join("")}</div></section>
    <section class="panel"><h2>Reading · Part 5–7</h2><div style="display:grid;gap:8px">${R.map(part).join("")}</div></section>
    <section class="panel"><h2>แผนเวลา Reading (สำหรับเริ่มซ้อม)</h2><div class="tblwrap"><table class="t"><thead><tr><th>Part</th><th>เวลาเริ่มต้น</th><th>เหตุผล</th></tr></thead><tbody>
      <tr><td>Part 5</td><td>10 นาที</td><td>ตัดสินจากโครงสร้างรอบช่องว่าง ไม่ต้องแปลทั้งประโยค</td></tr><tr><td>Part 6</td><td>8 นาที</td><td>แยกข้อที่ดูแค่รอบช่องว่าง กับข้อที่ต้องอ่านทั้งย่อหน้า</td></tr><tr><td>Part 7</td><td>57 นาที</td><td>เก็บเวลาส่วนใหญ่ไว้หาหลักฐาน และชุดเอกสารหลายชิ้น</td></tr></tbody></table></div>
      <p class="small muted">เป็นจุดเริ่มต้นเท่านั้น ไม่ใช่เวลาที่ ETS กำหนด ซ้อมแล้วปรับตามเวลาจริงของคุณใน <a href="#mock">Full Mock Exam</a></p></section>
    <section class="panel"><h2>Checklist ก่อนทำ Full Test</h2><ul>
      <li>Listening: อ่านคำถามล่วงหน้าเท่าที่ทัน พลาดข้อไหนให้ปล่อยแล้วโฟกัสข้อถัดไปทันที</li>
      <li>Part 1–2: ตัดตัวเลือกจากความหมายของทั้งประโยค ไม่ไล่ตามคำเสียงคล้าย</li>
      <li>Part 3–4: จับผู้พูด จุดประสงค์ การเปลี่ยนแผน และสิ่งที่จะทำต่อ</li>
      <li>Part 5: เช็กชนิดคำและโครงสร้างก่อน แล้วค่อยดูคำศัพท์</li>
      <li>Part 6: แยกข้อที่ดูรอบช่องว่าง กับข้อที่ต้องอ่านความต่อเนื่อง</li>
      <li>Part 7: ทุกคำตอบต้องชี้กลับไปที่หลักฐานในข้อความได้</li>
      <li>ซ้อม Reading เต็ม 75 นาทีอย่างน้อย 1 ครั้งก่อนสอบจริง แล้วปรับแผนเวลาจากผลของตัวเอง</li>
      <li>หลังซ้อมทุกชุด บันทึกสาเหตุที่ผิดใน <a href="#mistakes">Mistake Bank</a> (ฟังคำถามไม่ครบ อ่านหลักฐานผิดจุด เลือกคำที่ grammar ถูกแต่ความหมายไม่เข้า)</li></ul></section>`;
  bindPractice(main);
};
