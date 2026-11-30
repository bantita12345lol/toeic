/* pages: dashboard, tests, results, lessons, flashcards, mistakes, history, roadmap */
"use strict";
const GEN = {};
const subs = [];
const SR_INT = [0, 1, 3, 7, 14, 30, 60];
const testById = id => S.tests.find(t => t.id === id);
const submitted = () => S.tests.filter(t => t.status === "submitted" && t.result);

/* ---------- topic catalogue (spec sections 5.1–5.5) ---------- */
const slug = s => norm(s).replace(/ /g, "-").slice(0, 48);
const G_TOPICS = [
  ["Parts of Speech", 1], ["Word Forms", 2], ["Sentence Structure", 3], ["Subject / Verb / Object / Complement", 3], ["Be / Do / Have", 4], ["Subject-Verb Agreement", 5],
  ["Nouns", 6], ["Articles", 6], ["Pronouns", 7], ["Verbs", 4], ["12 Tenses", 8], ["Prepositions", 13], ["Modal Verbs", 14], ["Adjectives", 15], ["Adverbs", 15], ["Comparisons", 15],
  ["Determiners", 16], ["Active Voice / Passive Voice", 17], ["Gerunds / Infinitives", 18], ["Conjunctions", 19], ["Conjunctions and Connectors", 19], ["Relative Clauses", 20],
  ["Conditional Sentences", 21], ["Participles", 22], ["Reduced Clauses", 22], ["Reported Speech", 23], ["Question Forms", 0], ["Parallel Structure", 0], ["Error Identification", 0],
];
const I_TOPICS = [["English Alphabet", 0], ["Vowels and Consonants", 1], ["Short Vowels / Long Vowels", 2], ["Consonant Sounds", 5], ["Phonics", 0], ["IPA Symbols", 1], ["Word Stress", 11], ["Syllables", 0], ["Sentence Stress", 11], ["Intonation", 0], ["Silent Letters", 17], ["Weak Forms and Linking", 12], ["UK vs US Pronunciation", 13], ["การออกเสียงคำศัพท์ TOEIC", 15]];
const R_TOPICS = ["Sentence Completion", "Text Completion", "Single Passage", "Double Passage", "Triple Passage", "Email", "Notice", "Advertisement", "Article", "Memo", "Schedule", "Form", "Business Letter", "Reading for Main Idea", "Finding Specific Information", "Keywords", "Synonyms and Paraphrasing", "Skimming and Scanning", "Inference Questions", "Reading Time Management"];
const L_TOPICS = ["Part 1 Photographs", "Part 2 Question-Response", "Part 3 Conversations", "Part 4 Talks", "Listening for Keywords", "Listening for Main Idea", "Listening for Details", "Listening for Purpose", "Listening for Inference", "Paraphrasing in Listening", "Common Distractors", "British, American and Australian Accents", "Numbers, Dates, Prices and Times"];
const LESSON_AREA = { g: "Grammar", i: "Pronunciation / IPA", r: "TOEIC Reading", l: "TOEIC Listening" };
function topicTitle(area, sl) {
  const pool = area === "g" ? G_TOPICS.map(x => x[0]) : area === "i" ? I_TOPICS.map(x => x[0]) : area === "r" ? R_TOPICS : L_TOPICS;
  const hit = pool.find(t => slug(t) === sl); if (hit) return hit;
  if (S.lessons["lesson-" + area + "-" + sl]) return S.lessons["lesson-" + area + "-" + sl].title;
  return (S.pendingTopics || {})[area + "-" + sl] || null;
}
function topicLink(topic, part) {
  const t = String(topic || "").toLowerCase(), G = S.data.grammar ? S.data.grammar.SETS : {};
  const rules = [[/part of speech|parts of speech/, 1], [/word form|suffix|adjective vs|adverb before|noun form/, 2], [/sentence structure|svo|complement/, 3], [/agreement/, 5], [/article|countable|a\/an/, 6], [/pronoun/, 7],
    [/present continuous/, 8], [/past (simple|continuous)/, 9], [/present perfect/, 10], [/future/, 11], [/perfect/, 12], [/preposition/, 13], [/modal/, 14], [/compar|superlative/, 15], [/quantifier|determiner/, 16], [/passive/, 17], [/gerund|infinitive/, 18], [/conjunction|connector|transition/, 19], [/relative/, 20], [/conditional/, 21], [/participle/, 22], [/reported|noun clause/, 23], [/tense|present simple/, 4]];
  for (const [re, n] of rules) if (re.test(t)) return G[n] ? { href: "#grammar-" + n, label: "Grammar ชุด " + n } : { href: "#lesson-g-" + slug(G_TOPICS.find(x => x[1] === n)?.[0] || topic), label: "บทเรียน AI: " + (G_TOPICS.find(x => x[1] === n)?.[0] || topic) };
  const area = part && part <= 4 ? "l" : "r", s = "x" + hash(t).slice(0, 6);
  (S.pendingTopics = S.pendingTopics || {})[area + "-" + s] = topic;
  return { href: `#lesson-${area}-${s}`, label: "บทเรียน AI: " + topic };
}

/* ---------- small widgets ---------- */
function lineChart(series, labels, h = 180) {
  const W = Math.max(300, Math.min(640, (typeof innerWidth === "number" ? innerWidth : 640) - 72)), H = W < 500 ? Math.max(h, 200) : h, pl = 46, pr = 12, pt = 12, pb = 30, n = labels.length;
  if (!n) return `<p class="empty">ยังไม่มีผลสอบ ทำข้อสอบชุดแรกแล้วกราฟจะขึ้นที่นี่</p>`;
  const x = i => pl + (n === 1 ? (W - pl - pr) / 2 : i * (W - pl - pr) / (n - 1)), y = v => pt + (100 - v) * (H - pt - pb) / 100;
  const grid = [0, 25, 50, 75, 100].map(v => `<line x1="${pl}" x2="${W - pr}" y1="${y(v)}" y2="${y(v)}" stroke="var(--rule)" stroke-width="1"/><text x="${pl - 6}" y="${y(v) + 4}" text-anchor="end">${v}%</text>`).join("");
  const step = Math.max(1, Math.ceil(n / (W < 500 ? 4 : 8)));
  const xl = labels.map((l, i) => i % step === 0 || i === n - 1 ? `<text x="${x(i)}" y="${H - 6}" text-anchor="middle">${esc(l)}</text>` : "").join("");
  const lines = series.map(s => { const pts = s.v.map((v, i) => v == null ? null : [x(i), y(v)]).filter(Boolean); if (!pts.length) return ""; const last = pts[pts.length - 1];
    return `<polyline fill="none" stroke="${s.c}" stroke-width="${s.w || 2}" stroke-linejoin="round" stroke-linecap="round" points="${pts.map(p => p.join(",")).join(" ")}"/>${pts.map(p => `<circle cx="${p[0]}" cy="${p[1]}" r="3.5" fill="${s.c}"/>`).join("")}<circle cx="${last[0]}" cy="${last[1]}" r="5.5" fill="${s.c}"/>`; }).join("");
  return `<div class="chart"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="กราฟเปอร์เซ็นต์ถูก">${grid}${xl}${lines}</svg></div><div class="legend-row">${series.map(s => `<span><i style="--k:${s.c}"></i>${s.name}</span>`).join("")}</div>`;
}
const statTile = (lab, val, sub = "") => `<div class="stat"><span class="lab">${lab}</span><span class="num-big">${val}</span>${sub ? `<span class="small muted">${sub}</span>` : ""}</div>`;
function streak() {
  const days = Object.entries(S.profile.days).filter(([, d]) => (d.q || 0) > 0 || (d.ms || 0) > 5 * 60000).map(([k]) => k).sort();
  const set = new Set(days); let s = 0, d = today(); if (!set.has(d)) d = addDays(d, -1);
  while (set.has(d)) { s++; d = addDays(d, -1); }
  return { streak: s, total: days.length };
}
const dueCards = () => allCards().filter(c => { const st = S.meta.srs.m[c.id]; return !st || st.due <= today(); });
function allCards() {
  const v = (S.data.vocab || []).map(w => ({ id: "v:" + w.w, deck: "day" + w.day, type: "word", ...w }));
  const extra = (S.meta.cards.list || []).map(w => ({ id: "c:" + norm(w.w), deck: w.src === "mistake" ? "mistake" : "ai", type: "word", ...w }));
  const ipa = [];
  const s1 = S.data.ipa && S.data.ipa.SETS[1];
  if (s1) for (const c of s1.cards) if (c.t === "chart") for (const [lab, , items] of c.groups) for (const [sym, w, th] of items) ipa.push({ id: "i:" + sym, deck: "ipa", type: "ipa", sym, w, th, grp: lab });
  return [...v, ...extra, ...ipa];
}

/* ---------- Dashboard ---------- */
PAGES.dashboard = async main => {
  const d = today(), td = testById("d" + d.replace(/-/g, "")), tr = td && td.status === "submitted" ? td.result : null;
  const answeredToday = td ? Object.keys(td.answers || {}).length : 0;
  const st = streak(), ph = phaseOf(d), est = estimate();
  const subs = submitted().filter(t => t.kind === "daily" || t.kind.startsWith("mock")).slice(-30);
  const prev = subs.filter(t => t.id !== (td && td.id)).slice(-1)[0];
  const openM = S.mistakes.filter(m => m.status !== "understood");
  const cnt = (arr, f) => { const c = {}; arr.forEach(x => { const k = f(x); if (k != null) c[k] = (c[k] || 0) + 1; }); return Object.entries(c).sort((a, b) => b[1] - a[1]); };
  const gTop = cnt(openM.filter(m => m.part >= 5 && (m.q.err === "grammar" || m.q.skill === "grammar")), m => m.q.topic).slice(0, 5);
  const lPart = cnt(openM.filter(m => m.part <= 4), m => m.part).slice(0, 1)[0], rPart = cnt(openM.filter(m => m.part >= 5), m => m.part).slice(0, 1)[0];
  const causes = cnt(openM, m => m.cause).slice(0, 3);
  const weakWords = Object.entries(S.meta.srs.m).filter(([, s]) => s.l > 0).sort((a, b) => b[1].l - a[1].l).slice(0, 8).map(([k]) => k.split(":").slice(1).join(":"));
  const plan = S.profile.plan;
  const rm = roadmapDay(d);
  main.innerHTML = `${head("Dashboard", `วันนี้ ${TH_D[parseYmd(d).getDay()]} ${thDate(d, true)} · ระยะที่ ${ph.n} ${ph.name} (${ph.th})`)}
  <div class="grid">
    <section class="panel"><h2>ความคืบหน้าวันนี้</h2>
      <div class="stats">${statTile("ทำข้อสอบแล้ว", `${td ? (td.status === "submitted" ? tr.c + tr.w : answeredToday) : 0}<span class="small muted"> / 60</span>`, "เป้าหมายวันละ 60 ข้อ")}${statTile("คะแนนวันนี้", tr ? `${tr.c}<span class="small muted"> / ${tr.n}</span>` : "–", tr ? `ถูก ${tr.pct}% · คะแนนฝึก` : "ยังไม่ได้ส่งคำตอบ")}${statTile("เวลาเรียนวันนี้", fmtMin(Study.todayMs()), "นับเมื่อเปิดหน้านี้และใช้งานอยู่")}</div>
      <div class="bar"><i style="width:${Math.min(100, pct(td ? (td.status === "submitted" ? tr.c + tr.w : answeredToday) : 0, 60))}%"></i></div>
      <div class="row"><a class="btn pri" href="#test">${!td ? "สร้างข้อสอบวันนี้" : td.status === "submitted" ? "ดูผลข้อสอบวันนี้" : td.status === "generating" ? "ดูการสร้างข้อสอบ" : "ทำข้อสอบวันนี้ต่อ"}</a><a class="btn" href="#vocab">ทบทวนการ์ด (${dueCards().length} ใบถึงกำหนด)</a><a class="btn" href="#oxford">Oxford 3000</a><a class="btn" href="#mistakes">Mistake Bank (${openM.length})</a></div>
    </section>
    <section class="panel"><h2>นับถอยหลังวันสอบ</h2>
      <div class="stats">${statTile("วันก่อนสอบ", Math.max(0, dayDiff(d, EXAM_FROM)), "ถึง 26 มี.ค. 2570")}${statTile("Study Streak", st.streak, "วันติดต่อกัน")}${statTile("วันเรียนสะสม", st.total, "วัน")}${statTile("ทำข้อสอบทั้งหมด", S.profile.totalQ || 0, "ข้อ")}</div>
      <div class="small"><b>แผนวันนี้:</b> ${rm.items.map(i => i.href ? `<a href="${i.href}">${esc(i.t)}</a>` : esc(i.t)).join(" · ")} <a href="#roadmap">ดูตารางทั้งหมด</a></div>
    </section>
  </div>
  ${plan && plan.notes ? `<section class="panel"><h2>แผนที่ปรับจากผลล่าสุด</h2><p class="lead">ระบบวิเคราะห์จากข้อสอบที่ส่งล่าสุด แล้วใช้กับชุดถัดไปโดยอัตโนมัติ</p>
    <div class="list">${plan.notes.map(n => `<div class="small">• ${esc(n.t)} ${n.link ? `<a href="${n.link}">ไปเรียน</a>` : ""}</div>`).join("")}</div>
    <div class="small muted">ระดับความยากตอนนี้: Listening ${S.profile.level.L} / 5 · Reading ${S.profile.level.R} / 5</div></section>` : ""}
  <section class="panel"><div class="row between"><h2>Score Tracking</h2><span class="small muted">เปอร์เซ็นต์ถูกของข้อสอบรายวันและ Mock</span></div>
    ${lineChart([{ name: "Listening", c: "var(--s-l)", v: subs.map(t => t.result.L.n ? pct(t.result.L.c, t.result.L.n) : null) }, { name: "Reading", c: "var(--s-r)", v: subs.map(t => t.result.R.n ? pct(t.result.R.c, t.result.R.n) : null) }, { name: "รวม", c: "var(--accent)", w: 3, v: subs.map(t => t.result.pct) }], subs.map(t => thDate(t.date)))}
    ${tr && prev ? `<p class="small">เทียบกับครั้งก่อน (${thDate(prev.date)}): รวม ${diffTxt(tr.pct - prev.result.pct)} · Listening ${diffTxt(pct(tr.L.c, tr.L.n) - pct(prev.result.L.c, prev.result.L.n))} · Reading ${diffTxt(pct(tr.R.c, tr.R.n) - pct(prev.result.R.c, prev.result.R.n))}</p>` : ""}
  </section>
  <div class="grid">
    <section class="panel"><h2>คะแนน TOEIC โดยประมาณ</h2>${estBlock(est)}</section>
    <section class="panel"><h2>Weakness Analysis</h2><p class="lead">จากข้อที่ยังไม่ได้ทำเครื่องหมายว่า “เข้าใจแล้ว”</p>
      <div class="small"><b>Grammar ที่อ่อน:</b> ${gTop.length ? gTop.map(([t, n]) => { const l = topicLink(t, 5); return `<a href="${l.href}">${esc(t)}</a> (${n})`; }).join(", ") : "ยังไม่มีข้อมูล"}</div>
      <div class="small"><b>คำศัพท์ที่ยังไม่แม่น:</b> ${weakWords.length ? weakWords.map(esc).join(", ") : "ยังไม่มีข้อมูล"}</div>
      <div class="small"><b>Listening Part ที่ผิดบ่อย:</b> ${lPart ? `Part ${lPart[0]} ${PARTS[lPart[0]].name} (${lPart[1]} ข้อ)` : "ยังไม่มีข้อมูล"}</div>
      <div class="small"><b>Reading Part ที่ผิดบ่อย:</b> ${rPart ? `Part ${rPart[0]} ${PARTS[rPart[0]].name} (${rPart[1]} ข้อ)` : "ยังไม่มีข้อมูล"}</div>
      <div class="small"><b>สาเหตุที่พบมากที่สุด:</b> ${causes.length ? causes.map(([c, n]) => `${ERR[c]} (${n})`).join(", ") : "ยังไม่มีข้อมูล"}</div>
    </section>
  </div>`;
};
const diffTxt = v => v > 0 ? `<span class="res-ok">+${v}%</span>` : v < 0 ? `<span class="res-bad">${v}%</span>` : "เท่าเดิม";
function estBlock(est) {
  const method = `<details class="small"><summary class="muted" style="cursor:pointer">วิธีคำนวณและข้อจำกัด</summary><p>ใช้ค่าเฉลี่ยเปอร์เซ็นต์ถูกของข้อสอบแบบ <b>Timed หรือ Mock</b> 3 ครั้งล่าสุด (แต่ละส่วนอย่างน้อย 25 ข้อ) แปลงเป็นช่วง 5–495 ต่อส่วนแบบเส้นตรง แล้วบวก/ลบ 100 คะแนนเพราะความคลาดเคลื่อนสูง</p><p>ข้อจำกัด: ข้อสอบในระบบนี้แต่งขึ้นเพื่อฝึก ไม่ได้ผ่านการปรับเทียบ (equating) แบบข้อสอบจริงของ ETS ความยากต่างจากข้อสอบจริง และเสียงเป็นเสียงสังเคราะห์ ตัวเลขนี้ใช้ดูแนวโน้มเท่านั้น ไม่ใช่คะแนน TOEIC อย่างเป็นทางการ</p></details>`;
  if (!est.ok) return `<p class="small">ยังประมาณไม่ได้ ต้องมีผลข้อสอบแบบ <b>Timed</b> หรือ <b>Mock</b> อย่างน้อย 3 ครั้ง (ตอนนี้มี ${est.have} ครั้ง) คะแนนจากโหมด Practice ไม่นำมาคิด</p><p class="small muted">คะแนนที่เห็นในแต่ละชุดคือ “คะแนนฝึก” (ถูกกี่ข้อจากกี่ข้อ) ไม่ใช่คะแนน TOEIC</p>${method}`;
  return `<div class="stats">${statTile("ช่วงประมาณ", `${est.lo}–${est.hi}`, "จาก 990 · ไม่ใช่คะแนนจริง")}${statTile("Listening ราว", est.L, "จาก 495")}${statTile("Reading ราว", est.R, "จาก 495")}</div><div class="small">เป้าหมาย 850+ · ${est.total >= 850 ? "แนวโน้มถึงเป้าแล้ว รักษาความสม่ำเสมอ" : `ยังห่างจากเป้าราว ${850 - est.total} คะแนน`}</div>${method}`;
}

/* ---------- Daily test ---------- */
async function testIntro(main, doc, kind) {
  const plan = doc ? doc.plan : kind === "daily" ? dailyPlan(today()) : mockPlan(kind);
  const pc = planParts(plan), total = planCount(plan);
  const g = doc && GEN[doc.id];
  const lastTest = submitted().slice(-1)[0];
  const pendingPrev = lastTest ? S.mistakes.filter(m => m.testId === lastTest.id && m.status === "new" && !m.detail && !(m.q && m.q.x)).length : 0;
  const prog = doc ? doc.plan.map(b => `<div class="row small"><span class="pill ${b.part <= 4 ? "L" : "R"}">Part ${b.part}</span><span>${b.n ? b.n + " ข้อ" : b.sets.length + " ชุด (" + b.sets.reduce((a, x) => a + x.n, 0) + " ข้อ)"}</span><span>${doc.have[b.key] ? `<span class="res-ok">พร้อม</span>` : g ? `<span class="spin"></span> กำลังสร้าง` : `<span class="muted">ยังไม่ได้สร้าง</span>`}</span></div>`).join("") : "";
  const ready = doc ? doc.plan.filter(b => doc.have[b.key]).length : 0;
  const isMock = kind.startsWith("mock");
  main.innerHTML = `${head(isMock ? KIND[kind].title : "Daily TOEIC Test – 60 Questions", isMock ? `${total} ข้อ · ${KIND[kind].limit} นาที · จำลองสอบเต็มรูปแบบ` : `ชุดของวันที่ ${thDate(today(), true)} · Listening 30 + Reading 30`)}
  ${pendingPrev && !doc ? `<div class="note-box warn small"><b>ก่อนทำชุดใหม่:</b> ข้อที่ผิดจากชุดล่าสุดยังไม่ได้ดูเฉลยละเอียด ${pendingPrev} ข้อ ทำข้อสอบเยอะโดยไม่รู้ว่าผิดเพราะอะไรจะไม่ช่วยให้คะแนนขึ้น <a href="#result-${lastTest.id}">ดูเฉลยชุดล่าสุด</a></div>` : ""}
  <section class="panel"><h2>${doc ? (doc.status === "generating" ? "กำลังสร้างข้อสอบ" : "ข้อสอบพร้อมแล้ว") : "ชุดของวันนี้"}</h2>
    <div class="chips">${Object.entries(pc).map(([p, n]) => `<span class="pill ${p <= 4 ? "L" : "R"}">Part ${p} · ${n} ข้อ</span>`).join("")}</div>
    <p class="small">ระดับความยาก: Listening ${(doc ? doc.level : S.profile.level).L} / 5 · Reading ${(doc ? doc.level : S.profile.level).R} / 5 ${S.profile.plan && !isMock ? "· สัดส่วน Part ปรับตามจุดอ่อนจากชุดล่าสุด" : "· สลับสัดส่วน Part ทุกวัน"}</p>
    ${doc ? `<div class="bar"><i style="width:${pct(ready, doc.plan.length)}%"></i></div><div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:6px">${prog}</div>` : ""}
    <div id="genmsg"></div>
    <div class="row" id="introBtns"></div>
    <details class="small"><summary class="muted" style="cursor:pointer">ระบบสร้างข้อสอบใหม่ทุกวันอย่างไร</summary>
      <p>ข้อสอบแต่ละชุดสร้างใหม่โดย Claude ตอนที่คุณกดปุ่ม ตามระดับ จุดอ่อน และคำศัพท์ที่เรียนแล้ว ระบบตรวจรูปแบบทุกข้อ (4 ตัวเลือก ยกเว้น Part 2 ที่มี 3 ตัวเลือกเหมือนข้อสอบจริง, คำตอบเดียว) และจำข้อที่เคยทำเพื่อไม่ให้ซ้ำ การสร้างใช้เวลาประมาณ ${isMock ? (kind === "mock200" ? "10–20" : "5–10") : "2–5"} นาที และใช้โควตาการใช้งาน Claude ของบัญชีคุณ</p>
      <p>ข้อสอบเป็นโจทย์ที่แต่งขึ้นเพื่อฝึก ไม่ใช่ข้อสอบจริงของ ETS Part 1 ไม่มีรูปถ่ายจริง ใช้คำบรรยายภาพแทน เสียงเป็นเสียงสังเคราะห์</p></details>
  </section>`;
  const btns = $("#introBtns"), msg = $("#genmsg");
  const canAI = AI.available();
  if (!doc) {
    if (canAI) btns.innerHTML = `<button class="btn pri" id="bGen">สร้างข้อสอบ ${total} ข้อ</button>`;
    else msg.innerHTML = `<div class="note-box warn small"><b>สร้างข้อสอบใหม่ไม่ได้ในตอนนี้</b> ${AI.off ? AI.errText({ code: AI.off }) : (window.__TOEIC_STANDALONE__ ? "เว็บแอปนี้ทำงานแยกจาก Claude จึงสร้างข้อสอบใหม่ด้วย AI ไม่ได้ สร้างชุดใหม่ใน Claude แล้ว Export มา Import (Merge) ที่ Backup &amp; Restore จากนั้นทำซ้ำได้ที่ Score History" : "หน้านี้ยังเชื่อมกับ Claude ไม่ได้ (เช่น เปิดนอกแอป Claude หรือยังไม่ได้เข้าสู่ระบบ)")} ใช้ชุดจากคลังข้อสอบในตัวได้ ระบบจัดให้วันละ 60 ข้อ (Listening 30 + Reading 30) โดยเลือกข้อที่ยังไม่เคยทำก่อน และมีเฉลยละเอียดทุกข้อ</div>`;
    if (!isMock) { const bk = bankStats(); btns.insertAdjacentHTML("beforeend", `${bankLvSelect()}<button class="btn ${canAI ? "" : "pri"}" id="bBank">ทำชุด ${total} ข้อจากคลังในตัว</button><span class="small muted">คลังมี ${bk.total} ข้อ · ยังไม่เคยทำ ${bk.fresh} ข้อ</span>`); }
    $("#bGen") && ($("#bGen").onclick = async () => { const nd = await Tests.create(kind, { mode: isMock ? "mock" : "practice" }); startGen(nd, main, kind); });
    $("#bBank") && ($("#bBank").onclick = async () => { const nd = await Tests.create(kind === "daily" ? "daily" : kind, { src: "bank", title: "Daily Test · ชุดจากคลังในตัว" }); await Tests.fromBank(nd, null, { diff: bankLv() }); route(); });
    return;
  }
  if (doc.status === "generating") {
    if (!g) {
      btns.innerHTML = `${canAI ? `<button class="btn pri" id="bResume">สร้างส่วนที่เหลือต่อ</button>` : ""}${ready ? `<button class="btn" id="bUse">เริ่มทำเฉพาะส่วนที่พร้อม (${doc.plan.filter(b => doc.have[b.key]).reduce((a, b) => a + (typeof doc.have[b.key] === "number" ? Math.floor(doc.have[b.key]) : 0), 0)} ข้อ)</button>` : ""}${!isMock ? `<button class="btn" id="bBank2">ใช้ชุดสำรองแทน</button>` : ""}`;
      if (doc.lastErr) msg.innerHTML = `<div class="note-box bad small">${esc(doc.lastErr)}</div>`;
      $("#bResume") && ($("#bResume").onclick = () => startGen(doc, main, kind));
      $("#bUse") && ($("#bUse").onclick = async () => { doc.plan = doc.plan.filter(b => doc.have[b.key]); doc.status = "ready"; await save.update("profile/tests/" + doc.id, { plan: doc.plan, status: "ready" }); route(); });
      $("#bBank2") && ($("#bBank2").onclick = async () => { doc.title = "Daily Test · ชุดจากคลังในตัว"; await Tests.fromBank(doc, null, { diff: bankLv() }); route(); });
    } else btns.innerHTML = `<button class="btn" id="bStopGen">หยุดสร้าง</button>`, $("#bStopGen").onclick = () => g.ctl.abort();
    return;
  }
}
async function startGen(doc, main, kind) {
  if (GEN[doc.id]) return;
  const ctl = new AbortController(); GEN[doc.id] = { ctl };
  const here = curRoute;
  const redraw = () => { if (curRoute === here) testIntro(main, doc, kind); };
  redraw();
  const err = await Tests.gen(doc, redraw, ctl.signal);
  delete GEN[doc.id];
  if (err) { doc.lastErr = err.code === "cancelled" ? "หยุดสร้างแล้ว กดสร้างต่อได้เมื่อพร้อม" : AI.errText(err); }
  else toast("ข้อสอบพร้อมแล้ว");
  if (curRoute === here) route();
}
async function chooseMode(main, doc) {
  const isMock = doc.mode === "mock";
  if (isMock || doc.elapsed > 0 || doc.status === "active" || doc.modeChosen) return testScreen(main, doc);
  const n = planCount(doc.plan);
  main.innerHTML = `${head(esc(doc.title), `${n} ข้อ พร้อมทำแล้ว`)}
  <section class="panel"><h2>เลือกโหมด</h2>
    <div class="grid">
      <button class="setrow" data-m="practice" style="grid-template-columns:1fr;border:1px solid var(--rule);border-radius:12px;padding:12px"><div class="nm"><b>Practice Mode</b><span>ไม่จำกัดเวลา หยุดพักได้ Part 1–2 เปิดตัวเลือกเป็นตัวหนังสือได้ ฟังซ้ำได้ไม่จำกัด เหมาะกับช่วงปูพื้นฐาน</span></div></button>
      <button class="setrow" data-m="timed" style="grid-template-columns:1fr;border:1px solid var(--rule);border-radius:12px;padding:12px"><div class="nm"><b>Timed Mode</b><span>จับเวลาจริง ${Math.round(n * 40 / 60)} นาที (Listening ราว 27 วินาที/ข้อ, Reading 45 วินาที/ข้อ) ฟังได้ 2 ครั้งต่อชุด หมดเวลาส่งอัตโนมัติ ผลนี้ใช้ประมาณคะแนน TOEIC</span></div></button>
    </div>
    <p class="small muted">แผนแนะนำ: ${phaseOf(today()).n === 1 ? "ช่วง Foundation ใช้ Practice เป็นหลัก" : "ตั้งแต่ระยะที่ 2 ใช้ Timed เป็นหลัก"}</p>
  </section>`;
  main.onclick = async e => { const b = e.target.closest("[data-m]"); if (!b) return; main.onclick = null; doc.mode = b.dataset.m; doc.limit = doc.mode === "timed" ? Math.round(n * 40 / 60) * 60000 : 0; doc.modeChosen = true; await save.update("profile/tests/" + doc.id, { mode: doc.mode, limit: doc.limit, modeChosen: true }); testScreen(main, doc); };
}
PAGES.test = async main => {
  main.onclick = null;
  const doc = testById("d" + today().replace(/-/g, ""));
  if (!doc || doc.status === "generating") return testIntro(main, doc, "daily");
  if (doc.status === "submitted") {
    const r = doc.result;
    main.innerHTML = `${head("Daily TOEIC Test – 60 Questions", "ชุดของวันนี้ส่งแล้ว")}
      <section class="panel"><h2>ผลวันนี้: ${r.c} / ${r.n} ข้อ (${r.pct}%)</h2><div class="row"><a class="btn pri" href="#result-${doc.id}">ดูผลและเฉลยละเอียด</a><a class="btn" href="#mistakes">ทบทวน Mistake Bank</a>${AI.available() ? `<button class="btn" id="bMore">ทำชุดฝึกเพิ่มอีก 60 ข้อ</button>` : ""}${bankStats().fresh ? `${bankLvSelect()}<button class="btn" id="bMoreBank">ทำชุดฝึกเพิ่มจากคลังในตัว (ยังไม่เคยทำ ${bankStats().fresh} ข้อ)</button>` : ""}</div>
      <p class="small muted">ข้อสอบรายวันมี 1 ชุดต่อวัน ชุดฝึกเพิ่มถูกเก็บใน Score History แยกเป็น “ฝึกเพิ่ม”</p></section>`;
    $("#bMore") && ($("#bMore").onclick = async () => { const nd = await Tests.create("practice", { plan: dailyPlan(today()).map(b => ({ ...b })), title: "ชุดฝึกเพิ่ม 60 ข้อ" }); go("practice-" + nd.id); });
    $("#bMoreBank") && ($("#bMoreBank").onclick = async () => { const nd = await Tests.create("practice", { plan: dailyPlan(today()).map(b => ({ ...b })), title: "ชุดฝึกเพิ่มจากคลังในตัว", src: "bank" }); await Tests.fromBank(nd, null, { diff: bankLv() }); go("practice-" + nd.id); });
    return;
  }
  return chooseMode(main, doc);
};
PAGES.practice = async (main, id) => {
  main.onclick = null;
  const doc = testById(id);
  if (!doc) { main.innerHTML = `<div class="panel"><p class="empty">ไม่พบชุดฝึกนี้</p></div>`; return; }
  if (doc.status === "submitted") return go("result-" + id);
  if (doc.status === "generating") { if (!GEN[doc.id] && AI.available() && !Object.keys(doc.have).length) return startGen(doc, main, "practice"); return testIntro(main, doc, "practice"); }
  return chooseMode(main, doc);
};
PAGES.mock = async (main, arg) => {
  main.onclick = null;
  const active = S.tests.filter(t => t.kind.startsWith("mock") && t.status !== "submitted").slice(-1)[0];
  if (arg && testById(arg)) { const t = testById(arg); if (t.status === "generating") return testIntro(main, t, t.kind); if (t.status === "submitted") return go("result-" + t.id); if (!t.limit) { t.limit = KIND[t.kind].limit * 60000; await save.update("profile/tests/" + t.id, { limit: t.limit }); } return testScreen(main, t); }
  const past = submitted().filter(t => t.kind.startsWith("mock"));
  main.innerHTML = `${head("Full Mock Exam", "จำลองสอบเต็มรูปแบบ จับเวลาจริง ฟังได้ครั้งเดียว ไม่มีตัวช่วย")}
  ${active ? `<section class="panel"><h2>Mock ที่ยังทำไม่เสร็จ</h2><p class="small">${esc(active.title)} · ${thDate(active.date)} · ${active.status === "generating" ? "กำลังสร้าง/สร้างไม่ครบ" : "พร้อมทำ"}</p><a class="btn pri" href="#mock-${active.id}">${active.status === "generating" ? "ดูการสร้าง" : "ทำต่อ"}</a></section>` : ""}
  <div class="grid">
    <section class="panel"><h2>Half Mock · 100 ข้อ · 60 นาที</h2><p class="small">Listening 50 (Part 1: 3, Part 2: 11, Part 3: 7 ชุด, Part 4: 5 ชุด) + Reading 50 (Part 5: 15, Part 6: 2 บท, Part 7: 8 ชุดรวม double/triple) แผนแนะนำ: ทุกวันอาทิตย์ในระยะที่ 3</p><button class="btn pri" data-k="mock100" ${AI.available() && !active ? "" : "disabled"}>สร้าง Half Mock</button></section>
    <section class="panel"><h2>Full Mock · 200 ข้อ · 120 นาที</h2><p class="small">สัดส่วนเท่าข้อสอบจริง: Part 1: 6, Part 2: 25, Part 3: 39, Part 4: 30, Part 5: 30, Part 6: 16, Part 7: 54 แผนแนะนำ: สัปดาห์ละ 1–2 ครั้งในระยะที่ 4 สร้างล่วงหน้าได้ (ใช้เวลา 10–20 นาที)</p><button class="btn pri" data-k="mock200" ${AI.available() && !active ? "" : "disabled"}>สร้าง Full Mock</button></section>
  </div>
  ${!AI.available() ? `<div class="note-box warn small">สร้าง Mock ได้เฉพาะเมื่อหน้านี้เชื่อมกับ Claude ได้ (เปิดในแอป Claude และอนุญาตให้ใช้ Claude) คลังในตัวมีข้อไม่พอสำหรับ Mock</div>` : ""}
  ${active ? `<p class="small muted">ทำ Mock ที่ค้างอยู่ให้เสร็จก่อนจึงสร้างชุดใหม่ได้</p>` : ""}
  <section class="panel"><h2>ผล Mock ที่ผ่านมา</h2>${past.length ? historyTable(past) : `<p class="empty">ยังไม่มีผล Mock</p>`}</section>`;
  main.onclick = async e => { const rt = e.target.closest("[data-retake]"); if (rt) return retake(rt.dataset.retake); const b = e.target.closest("[data-k]"); if (!b || b.disabled) return; main.onclick = null; const nd = await Tests.create(b.dataset.k, { mode: "mock" }); nd.limit = KIND[nd.kind].limit * 60000; await save.update("profile/tests/" + nd.id, { limit: nd.limit }); location.hash = "mock-" + nd.id; startGen(nd, main, nd.kind); };
};

/* ---------- Results ---------- */
PAGES.result = async (main, id) => {
  main.onclick = null;
  const doc = testById(id);
  if (!doc || !doc.result) { main.innerHTML = `<div class="panel"><p class="empty">ไม่พบผลสอบนี้</p></div>`; return; }
  main.innerHTML = `<div class="panel"><p class="empty"><span class="spin"></span> กำลังโหลดผล…</p></div>`;
  const { units, qlist } = Tests.flatten(doc, await Tests.batches(doc));
  const r = doc.result, prev = doc.prevId && testById(doc.prevId);
  const topWrong = Object.entries(r.topics).sort((a, b) => b[1] - a[1]).slice(0, 6);
  const gramWrong = topWrong.filter(([t]) => topicLink(t, 5).href.startsWith("#grammar") || /grammar|tense|form|agreement|preposition|pronoun|conjunction/i.test(t));
  const mm = id2 => S.mistakes.find(m => m.id === doc.id + "_" + id2);
  const wrongCount = qlist.filter(x => { const q = units[x.ui].qs[x.qi]; return doc.answers[q.id] !== q.a; }).length;
  const needDetail = () => qlist.filter(x => { const q = units[x.ui].qs[x.qi]; const m = mm(q.id); return m && !m.detail && !q.x; });
  let filter = wrongCount ? "wrong" : "all";
  main.innerHTML = `${head("ผลสอบ · " + esc(doc.title), `${thDate(doc.date, true)} · โหมด ${doc.mode} · ${doc.src === "bank" ? "คลังในตัว" : "สร้างโดย Claude"}`, `<a class="btn" href="#history">Score History</a>`)}
  <section class="panel"><h2>คะแนนฝึก ${r.c} / ${r.n} ข้อ (${r.pct}%)</h2><p class="lead">นี่คือคะแนนฝึก ไม่ใช่คะแนน TOEIC 10–990 ${doc.mode === "practice" ? "(โหมด Practice ไม่นำไปประมาณคะแนน TOEIC)" : ""}</p>
    <div class="stats">${statTile("Listening", `${r.L.c}/${r.L.n}`, pct(r.L.c, r.L.n) + "%")}${statTile("Reading", `${r.R.c}/${r.R.n}`, pct(r.R.c, r.R.n) + "%")}${statTile("ถูก", r.c)}${statTile("ผิด", r.w)}${statTile("ไม่ได้ตอบ", r.b)}${statTile("เวลาที่ใช้", fmtClock(r.elapsed), `L ${fmtClock(r.secMs.L || 0)} · R ${fmtClock(r.secMs.R || 0)}`)}</div>
    ${r.voided ? `<p class="small muted">ไม่นับ ${r.voided} ข้อที่โจทย์มีปัญหา</p>` : ""}
    <div class="tblwrap"><table class="t"><thead><tr><th>Part</th><th>ถูก</th><th>ทั้งหมด</th><th>%</th></tr></thead><tbody>${Object.entries(r.parts).map(([p, o]) => `<tr><td>Part ${p} ${PARTS[p].name}${+p === r.best ? ' <span class="pill ok">ดีที่สุด</span>' : ""}${+p === r.worst && r.best !== r.worst ? ' <span class="pill bad">อ่อนที่สุด</span>' : ""}</td><td class="n">${o.c}</td><td class="n">${o.n}</td><td class="n">${pct(o.c, o.n)}%</td></tr>`).join("")}</tbody></table></div>
    ${prev && prev.result ? `<p class="small">เทียบกับครั้งก่อน (${thDate(prev.date)}): รวม ${diffTxt(r.pct - prev.result.pct)} · Listening ${diffTxt(pct(r.L.c, r.L.n) - pct(prev.result.L.c, prev.result.L.n))} · Reading ${diffTxt(pct(r.R.c, r.R.n) - pct(prev.result.R.c, prev.result.R.n))}</p>` : `<p class="small muted">ยังไม่มีผลครั้งก่อนให้เปรียบเทียบ</p>`}
  </section>
  <div class="grid">
    <section class="panel"><h2>หัวข้อที่ยังไม่เข้าใจ</h2>${topWrong.length ? topWrong.map(([t, n]) => { const l = topicLink(t, 5); return `<div class="small">• ${esc(t)} (${n} ข้อ) <a href="${l.href}">${esc(l.label)}</a></div>`; }).join("") : `<p class="small">ไม่มีข้อผิด</p>`}${gramWrong.length ? "" : ""}</section>
    <section class="panel"><h2>คำศัพท์ที่ยังจำไม่ได้</h2>${r.vocab.length ? `<div class="wchips">${r.vocab.map(w => `<span><b>${esc(w)}</b></span>`).join("")}</div><p class="small muted">เพิ่มเข้า Flashcards หมวด “จากข้อที่ผิด” แล้ว</p><a class="btn sm" href="#vocab">ทบทวนการ์ด</a>` : `<p class="small">ไม่มี</p>`}</section>
  </div>
  ${S.profile.plan && S.profile.plan.from === doc.id ? `<section class="panel"><h2>แผนพรุ่งนี้ที่ปรับแล้ว</h2>${S.profile.plan.notes.map(n => `<div class="small">• ${esc(n.t)} ${n.link ? `<a href="${n.link}">ไปเรียน</a>` : ""}</div>`).join("")}</section>` : ""}
  <section class="panel"><div class="row between"><h2>เฉลยทีละข้อ</h2><div class="chips" id="rfil">${[["wrong", "ผิดและไม่ได้ตอบ"], ["all", "ทั้งหมด"], ["right", "ข้อที่ถูก"]].map(([k, l]) => `<button class="chip" data-f="${k}" aria-pressed="${k === filter}">${l}</button>`).join("")}</div></div>
    <div id="bulk"></div><div id="qrows" style="display:grid;gap:8px"></div></section>`;
  const drawBulk = () => { const nd = needDetail(); $("#bulk").innerHTML = nd.length && AI.available() ? `<div class="row"><button class="btn pri" id="bAll">สร้างเฉลยละเอียด 12 ขั้นให้ข้อที่ผิดทั้งหมด (${nd.length} ข้อ)</button><span class="small muted">ใช้โควตา Claude ของคุณ ข้อละประมาณ 20–60 วินาที</span></div>` : nd.length && nd.some(x => !units[x.ui].qs[x.qi].x) ? `<div class="note-box warn small">เฉลยละเอียด 12 ขั้นสร้างโดย Claude ตอนนี้หน้านี้เชื่อมกับ Claude ไม่ได้ จึงแสดงเฉลยพื้นฐาน (แปล ตัวเลือกถูก/ผิดพร้อมเหตุผล คำศัพท์) ไปก่อน</div>` : ""; };
  const rowHTML = x => {
    const u = units[x.ui], q = u.qs[x.qi], my = doc.answers[q.id], ok = my === q.a, m = mm(q.id);
    const status = (doc.voided || {})[q.id] ? '<span class="pill">ไม่นับ</span>' : ok ? '<span class="pill ok">ถูก</span>' : my == null ? '<span class="pill warn">ไม่ได้ตอบ</span>' : '<span class="pill bad">ผิด</span>';
    const sumq = u.part === 1 ? "Photo: " + (u.scene_en || u.scene) : u.part === 2 ? u.say : q.q;
    return `<details class="fold k-${u.part <= 4 ? "L" : "R"}" data-q="${q.id}"><summary><span class="qn" style="width:2.1rem;height:2.1rem;border-radius:50%;border:1.5px solid var(--k);color:var(--k);display:grid;place-items:center;font-family:var(--font-en);font-weight:600;font-size:.875rem">${x.n}</span><span class="sumq">Part ${u.part} · ${diffBadge(q)}${esc(sumq)}</span>${status}</summary><div class="in"></div></details>`;
  };
  const fill = (det) => {
    const id2 = det.dataset.q, x = qlist.find(y => units[y.ui].qs[y.qi].id === id2), u = units[x.ui], q = u.qs[x.qi], my = doc.answers[q.id], m = mm(q.id);
    const isL = u.part <= 4, tl = topicLink(q.topic, u.part);
    det.querySelector(".in").innerHTML = `
      ${isL ? `<div class="player"><button class="btn sm" data-replay="${x.ui}">${SPK} ฟังอีกครั้ง</button><span class="lab aud-label">${Audio.label()}</span></div><div><b class="small">Transcript และคำแปล</b>${transcriptBlock(u, q)}</div>` : ""}
      <div class="stim">${stimBlock(u, { reveal: true, audioOk: true })}</div>
      ${u.part >= 3 ? `<div class="en"><b>${x.n}.</b> ${esc(q.q)}</div>` : ""}
      <div class="small">คำตอบของคุณ: <b>${my == null ? "ไม่ได้ตอบ" : LET[my] + " · " + esc(q.o[my])}</b> · คำตอบที่ถูก: <b class="res-ok">${LET[q.a]} · ${esc(q.o[q.a])}</b></div>
      ${basicExplain(u, q, my)}
      <div class="small">หัวข้อ: ${esc(q.topic)} · <a href="${tl.href}">${esc(tl.label)}</a>${isL ? ` · <a href="#ipa-20">IPA: เสียงที่มักฟังสับสน</a>` : ""}</div>
      ${m ? `<div class="row small"><label>สาเหตุที่ตอบผิด <select data-cause="${m.id}">${Object.entries(ERR).map(([k, v]) => `<option value="${k}" ${m.cause === k ? "selected" : ""}>${v}</option>`).join("")}</select></label><a href="#mistakes">อยู่ใน Mistake Bank แล้ว</a></div>` : ""}
      <div data-det="${q.id}">${m && m.detail ? detailBlock(u, q, my, m.detail) : q.x ? detailBlock(u, q, my, bankDetail(q)) : AI.available() ? `<button class="btn sm" data-mkdet="${q.id}">สร้างเฉลยละเอียด 12 ขั้น</button>` : ""}</div>`;
  };
  const drawRows = () => {
    const rows = qlist.filter(x => { const q = units[x.ui].qs[x.qi], my = doc.answers[q.id]; return filter === "all" || (filter === "wrong" ? my !== q.a : my === q.a); });
    $("#qrows").innerHTML = rows.length ? rows.map(rowHTML).join("") : `<p class="empty">ไม่มีข้อในหมวดนี้</p>`;
    $$("#qrows details").forEach(d => d.addEventListener("toggle", () => { if (d.open && !d.dataset.filled) { d.dataset.filled = 1; fill(d); } }));
  };
  const mkDetail = async qid => {
    const x = qlist.find(y => units[y.ui].qs[y.qi].id === qid), u = units[x.ui], q = u.qs[x.qi], my = doc.answers[q.id], box = $(`[data-det="${qid}"]`);
    if (box) box.innerHTML = `<p class="small"><span class="spin"></span> Claude กำลังเขียนเฉลยละเอียด…</p>`;
    try {
      const det = await AI.explain(u, q, my);
      const m = mm(qid);
      if (m) { m.detail = det; if (det.cause && ERR[det.cause] && m.cause === q.err) m.cause = det.cause; await save.update("profile/mistakes/" + m.id, { detail: det, cause: m.cause }); }
      const b2 = $(`[data-det="${qid}"]`); if (b2) b2.innerHTML = detailBlock(u, q, my, det);
    } catch (e) { const b2 = $(`[data-det="${qid}"]`); if (b2) b2.innerHTML = `<div class="note-box bad small">${esc(AI.errText(e))}</div>${AI.available() ? `<button class="btn sm" data-mkdet="${qid}">ลองใหม่</button>` : ""}`; throw e; }
  };
  main.onclick = async e => {
    const f = e.target.closest("[data-f]"); if (f) { filter = f.dataset.f; $$("#rfil .chip").forEach(c => c.setAttribute("aria-pressed", String(c === f))); drawRows(); return; }
    const rp = e.target.closest("[data-replay]"); if (rp) { const u = units[+rp.dataset.replay]; Audio.play(unitAudio(u, qlist.find(y => y.ui === u._ui).n)); return; }
    const mk = e.target.closest("[data-mkdet]"); if (mk) { mkDetail(mk.dataset.mkdet).catch(() => {}); return; }
    const vd = e.target.closest("[data-void]"); if (vd) { doc.voided = doc.voided || {}; doc.voided[vd.dataset.void] = 1; doc.result = score(doc, units, qlist); await save.update("profile/tests/" + doc.id, { voided: doc.voided, result: doc.result }); toast("ไม่นับข้อนี้แล้ว คะแนนคำนวณใหม่"); route(); return; }
    if (e.target.id === "bAll") { e.target.disabled = true; const nd = needDetail(); $("#bulk").innerHTML = `<p class="small"><span class="spin"></span> กำลังสร้างเฉลยละเอียด <span id="bcnt">0</span> / ${nd.length} ข้อ (เปิดดูข้อที่เสร็จแล้วได้เลย)</p>`; let done = 0;
      await Promise.all(nd.map(x => { const q = units[x.ui].qs[x.qi]; return (async () => { const det = $(`details[data-q="${q.id}"]`); if (det && !det.open) { det.open = true; } await mkDetail(q.id).catch(() => {}); done++; const c = $("#bcnt"); if (c) c.textContent = done; })(); }));
      drawBulk(); }
  };
  main.onchange = async e => { const s = e.target.closest("[data-cause]"); if (!s) return; const m = S.mistakes.find(x => x.id === s.dataset.cause); if (m) { m.cause = s.value; await save.update("profile/mistakes/" + m.id, { cause: m.cause }); toast("บันทึกสาเหตุแล้ว"); } };
  drawBulk(); drawRows();
};

/* ---------- lessons: IPA / Grammar / Reading cards ---------- */
function outlineHTML(kind, outline, ready, prefix, listKey = "sets") {
  return outline.map(g => `<div class="stage">${esc(g.stage)}</div>${g[listKey].map(([n, t, s]) => { const ok = ready(n), done = S.profile.lessonsDone[prefix + "-" + n];
    return ok ? `<a class="setrow" href="#${prefix}-${n}"><span class="no">${n}</span><span class="nm"><b>${esc(t)}</b><span>${esc(s)}</span></span>${done ? '<span class="pill ok">เรียนแล้ว</span>' : '<span class="pill acc">พร้อมเรียน</span>'}</a>`
      : `<div class="setrow"><span class="no">${n}</span><span class="nm"><b>${esc(t)}</b><span>${esc(s)}</span></span><span class="pill">ยังไม่ได้สร้าง</span></div>`; }).join("")}`).join("");
}
function lessonPage(main, kind, prefix, n, set, outline, listKey) {
  const all = outline.flatMap(g => g[listKey]).map(x => x[0]).filter(k => (kind === "reading" ? S.data.reading.DAYS : S.data[kind].SETS)[k]);
  const i = all.indexOf(+n), prev = all[i - 1], next = all[i + 1];
  const key = prefix + "-" + n, done = S.profile.lessonsDone[key];
  const title = { ipa: "IPA Cards", grammar: "Grammar Lessons", reading: "Reading Practice" }[kind];
  const xlink = kind === "grammar" ? `<a href="#reading">ใช้กับ Reading Part 5–6</a>` : kind === "ipa" ? `<a href="#listening">ใช้กับ Listening</a>` : `<a href="#grammar">ทบทวน Grammar ที่ใช้ในบทนี้</a>`;
  main.innerHTML = `${head(`${title} · ${kind === "reading" ? "Day" : "ชุด"} ${n}`, esc(set.title || ""), `<a class="btn" href="#${prefix}">สารบัญ</a>`)}
    <div class="row"><button class="btn ${done ? "" : "pri"}" id="bDone">${done ? "เรียนแล้ว ✓ (" + thDate(done) + ")" : "ทำเครื่องหมายว่าเรียนแล้ว"}</button>${prev ? `<a class="btn" href="#${prefix}-${prev}">‹ ชุด ${prev}</a>` : ""}${next ? `<a class="btn" href="#${prefix}-${next}">ชุด ${next} ›</a>` : ""}<span class="small">${xlink}</span></div>
    <div id="deck"></div>`;
  const stop = Cards.renderSet($("#deck"), kind, set, key);
  leaveHook = async () => stop && stop();
  $("#bDone").onclick = async () => { const v = done ? null : today(); S.profile.lessonsDone[key] = v; await save.update("profile", { lessonsDone: { [key]: v } }); route(); };
}
function topicList(area, topics, readyFn) {
  return topics.map(t => { const name = Array.isArray(t) ? t[0] : t, n = Array.isArray(t) ? t[1] : 0; const rdy = n && readyFn && readyFn(n);
    const k = "lesson-" + area + "-" + slug(name), have = S.lessons[k];
    return `<a class="setrow" href="${rdy ? "#" + { g: "grammar", i: "ipa" }[area] + "-" + n : "#" + k}"><span class="no">${rdy ? n : "AI"}</span><span class="nm"><b>${esc(name)}</b><span>${rdy ? "การ์ดบทเรียนชุด " + n : have ? "บทเรียนที่สร้างไว้แล้ว" : "สร้างบทเรียนด้วย Claude ตามหัวข้อนี้"}</span></span>${rdy ? '<span class="pill acc">การ์ด</span>' : have ? '<span class="pill ok">มีแล้ว</span>' : '<span class="pill">กดเพื่อสร้าง</span>'}</a>`; }).join("");
}
PAGES.ipa = async (main, n) => {
  main.onclick = null; const D = S.data.ipa;
  if (!D) { main.innerHTML = `<div class="panel"><p class="empty">โหลดข้อมูล IPA ไม่สำเร็จ</p></div>`; return; }
  if (n && D.SETS[n]) return lessonPage(main, "ipa", "ipa", n, D.SETS[n], D.OUTLINE, "sets");
  main.innerHTML = `${head("IPA Cards", "การออกเสียงและ IPA จาก IPA Cards เดิม " + Object.keys(D.SETS).length + " ชุด กดลำโพงเพื่อฟัง (เสียงสังเคราะห์)")}
    <div class="grid"><section class="panel"><h2>สารบัญ IPA Cards</h2>${outlineHTML("ipa", D.OUTLINE, k => !!D.SETS[k], "ipa")}</section>
    <section class="panel"><h2>หัวข้อการออกเสียงตามแผน</h2><p class="lead">หัวข้อที่มีการ์ดแล้วเปิดการ์ดได้ทันที หัวข้อที่ยังไม่มี สร้างบทเรียนด้วย Claude ได้</p>${topicList("i", I_TOPICS, k => !!D.SETS[k])}
    <div class="note-box small">IPA ↔ Listening: ชุด 11 (Word Stress), 20–21 (คำเสียงคล้ายที่เป็นกับดัก TOEIC) ช่วยเรื่อง Part 1–2 โดยตรง</div></section></div>`;
};
PAGES.grammar = async (main, n) => {
  main.onclick = null; const D = S.data.grammar;
  if (!D) { main.innerHTML = `<div class="panel"><p class="empty">โหลดข้อมูล Grammar ไม่สำเร็จ</p></div>`; return; }
  if (n && D.SETS[n]) return lessonPage(main, "grammar", "grammar", n, D.SETS[n], D.OUTLINE, "sets");
  main.innerHTML = `${head("Grammar Lessons", "เรียงจากง่ายไปยาก ห้ามข้ามพื้นฐาน · มีการ์ดแล้ว " + Object.keys(D.SETS).length + " จาก 24 ชุด")}
    <div class="grid"><section class="panel"><h2>Grammar Cards 24 ชุด</h2>${outlineHTML("grammar", D.OUTLINE, k => !!D.SETS[k], "grammar")}</section>
    <section class="panel"><h2>หัวข้อ Grammar สำหรับ TOEIC</h2><p class="lead">หัวข้อที่การ์ดยังไม่เสร็จ สร้างบทเรียน 12 ส่วนด้วย Claude ได้ (อธิบายพื้นฐาน โครงสร้าง ตัวอย่างพร้อมคำอ่าน วิเคราะห์ทีละคำ ถูก/ผิด เทคนิคจำ จุดหลอก แบบฝึกหัด)</p>${topicList("g", G_TOPICS, k => !!D.SETS[k])}</section></div>`;
};
PAGES.reading = async (main, n) => {
  main.onclick = null; const D = S.data.reading;
  if (n && D && D.DAYS[n]) return lessonPage(main, "reading", "reading", n, D.DAYS[n], D.OUTLINE, "days");
  main.innerHTML = `${head("Reading Practice", "Part 5–7 · บทเรียนจาก Reading TOEIC เดิม + ฝึกเฉพาะ Part")}
    ${practiceBox("R")}
    <div class="grid"><section class="panel"><h2>Reading TOEIC รายวัน</h2>${D ? outlineHTML("reading", D.OUTLINE, k => !!D.DAYS[k], "reading", "days") : ""}</section>
    <section class="panel"><h2>ทักษะการอ่าน</h2><p class="lead">Skimming, Scanning, Main Idea, Paraphrasing และประเภทเอกสาร สร้างบทเรียนด้วย Claude</p>${topicList("r", R_TOPICS)}
    <div class="note-box small">Grammar ↔ Reading: Part 5–6 ใช้ Grammar ชุด 1–5 มากที่สุด ถ้าผิดเรื่องชนิดคำ ให้กลับไป <a href="#grammar-2">Grammar ชุด 2</a></div></section></div>`;
  bindPractice(main);
};
function practiceBox(sec) {
  const parts = sec === "L" ? [1, 2, 3, 4] : [5, 6, 7];
  return `<section class="panel"><h2>ฝึกเฉพาะ Part</h2><p class="lead">สร้างชุดฝึกสั้นตามระดับของคุณ (ไม่นับเป็นข้อสอบรายวัน แต่ข้อที่ผิดเข้า Mistake Bank)</p>
    <div class="row">${parts.map(p => `<button class="btn" data-prac="${p}">Part ${p} · ${PARTS[p].name}</button>`).join("")}</div>
    ${AI.available() ? "" : `<div class="row">${bankLvSelect()}<span class="small muted">ใช้ข้อจากคลังข้อสอบในตัว โดยเลือกข้อที่ยังไม่เคยทำก่อน</span></div>`}</section>`;
}
function bindPractice(main) {
  main.onclick = async e => { const b = e.target.closest("[data-prac]"); if (!b) return; const p = +b.dataset.prac;
    const plan = [1, 2, 5].includes(p) ? batchesFor(p, 10) : batchesFor(p, 0, Array(p === 6 ? 2 : 3).fill(p === 6 ? [4, 1] : p === 7 ? [3, 1] : [3, 1]));
    if (!AI.available()) { const nd = await Tests.create("practice", { plan, title: `ฝึก Part ${p} ${PARTS[p].name} (คลังในตัว)`, src: "bank" }); await Tests.fromBank(nd, null, { diff: bankLv() }); return go("practice-" + nd.id); }
    const nd = await Tests.create("practice", { plan, title: `ฝึก Part ${p} ${PARTS[p].name}` }); go("practice-" + nd.id); };
}
PAGES.listening = async (main, arg) => {
  main.onclick = null; const items = (S.data.listening || {}).ITEMS || [];
  const st = S.profile.settings;
  main.innerHTML = `${head("Listening Practice", "Part 1–4 · ฝึกฟังก่อนเห็น Transcript แล้วค่อยดูคำแปล คำศัพท์ การเชื่อมเสียง และ Shadowing")}
  <section class="panel"><h2>เสียงที่ใช้</h2>
    <div class="row"><label class="small">เครื่องเสียง <select id="vEng">${S.tts ? `<option value="auto" ${st.voice !== "browser" ? "selected" : ""}>เสียง Claude</option>` : ""}${Audio.browserOk() ? `<option value="browser" ${st.voice === "browser" || !S.tts ? "selected" : ""}>เสียงของเบราว์เซอร์ (เลือกสำเนียงได้)</option>` : ""}</select></label>
    <label class="small">สำเนียง (เฉพาะเสียงเบราว์เซอร์) <select id="vAcc">${[["en-US", "อเมริกัน"], ["en-GB", "อังกฤษ"], ["en-AU", "ออสเตรเลีย"]].map(([v, l]) => `<option value="${v}" ${st.accent === v ? "selected" : ""}>${l}</option>`).join("")}</select></label>
    <label class="small">ความเร็ว <select id="vRate">${[0.8, 0.9, 1, 1.1, 1.25].map(r => `<option value="${r}" ${st.rate == r ? "selected" : ""}>${r}x</option>`).join("")}</select></label><button class="btn sm" id="vTest">${SPK} ทดลองฟัง</button></div>
    <p class="small muted aud-label">${Audio.label()}</p><p class="small muted">ทั้งหมดเป็นเสียงสังเคราะห์ ไม่ใช่เสียงข้อสอบจริง สำเนียงที่เลือกได้ขึ้นกับเสียงที่เครื่องของคุณมี ถ้าเครื่องไม่มีสำเนียงนั้นจะใช้เสียงภาษาอังกฤษที่มีแทน ฝึกกับเสียงคนจริงเพิ่มได้ที่ <a href="https://www.ets.org/toeic/test-takers/about/listening-reading/sample-questions.html" target="_blank" rel="noopener">ตัวอย่างข้อสอบของ ETS</a></p></section>
  ${practiceBox("L")}
  <section class="panel"><h2>Listening Day 1 (บทเรียนเดิม · ${items.length} ข้อ)</h2><div id="ld1"></div></section>
  <section class="panel"><h2>ทักษะการฟัง</h2><p class="lead">สร้างบทเรียนด้วย Claude</p>${topicList("l", L_TOPICS)}<div class="note-box small">IPA ↔ Listening: ถ้าฟังคำผิดเพราะเสียงคล้าย ไป <a href="#ipa-20">IPA ชุด 20</a> และ <a href="#ipa-21">21</a> · ถ้าจับคำเน้นไม่ได้ ไป <a href="#ipa-11">ชุด 11</a></div></section>`;
  $("#vEng") && ($("#vEng").onchange = e => { st.voice = e.target.value; saveProfile({ settings: { voice: st.voice } }); refreshAudioUI(); });
  $("#vAcc").onchange = e => { st.accent = e.target.value; saveProfile({ settings: { accent: st.accent } }); refreshAudioUI(); };
  $("#vRate").onchange = e => { st.rate = +e.target.value; saveProfile({ settings: { rate: st.rate } }); };
  $("#vTest").onclick = () => Audio.play([{ text: "Good morning. The meeting has been moved to three thirty this afternoon.", sp: "W" }]);
  bindPractice(main);
  /* Listening Day 1 player (ported) */
  const box = $("#ld1"); let i = 0; const picks = Array(items.length).fill(null);
  const audio = (it, n) => it.part === 1 ? [{ text: `Number ${n}.`, sp: "N" }, ...it.opts.map((o, j) => ({ text: `${LET[j]}. ${o.t}`, sp: "M", pause: 700 }))] : [{ text: `Number ${n}.`, sp: "N" }, { text: it.q, sp: "W", pause: 700 }, ...it.opts.map((o, j) => ({ text: `${LET[j]}. ${o.t}`, sp: "M", pause: 700 }))];
  const draw = () => {
    const it = items[i]; if (!it) { box.innerHTML = ""; return; } const p = picks[i], ans = p !== null;
    const right = picks.filter((x, j) => x === items[j].ans).length, done = picks.filter(x => x !== null).length;
    box.innerHTML = `<div class="row between small"><span class="pill L">Part ${it.part} · ข้อ ${i + 1} / ${items.length}</span><span class="muted">ทำแล้ว ${done} · ถูก ${right}</span></div>
      ${it.part === 1 ? `<div class="scene"><b>ภาพ (คำบรรยายแทนรูปถ่าย)</b>${esc(it.scene)}</div>` : ""}
      <div class="player"><button class="btn pri sm" id="ldPlay">${SPK} ฟัง</button><span class="lab aud-label">${Audio.label()}</span></div>
      <div class="topts letters" style="margin-left:0">${it.opts.map((o, j) => `<button class="opt ${ans ? (j === it.ans ? "right" : j === p ? "wrong" : "") : ""}" data-ld="${j}" ${ans ? "disabled" : ""}><b>${LET[j]}</b></button>`).join("")}</div>
      ${ans ? `<div class="xp"><div class="small">${p === it.ans ? '<span class="res-ok">ถูกต้อง</span>' : `<span class="res-bad">ยังไม่ถูก</span> คำตอบคือ ${LET[it.ans]}`}</div>
        <div><b class="small">Transcript และคำแปล</b>${it.part === 2 ? `<div class="tline"><span class="sp">Q</span><span class="te">${esc(it.q)}</span><span class="tt">${esc(it.qth)}</span></div>` : ""}${it.opts.map((o, j) => `<div class="tline${j === it.ans ? " clue" : ""}"><span class="sp">(${LET[j]})</span><span class="te">${esc(o.t)}</span><span class="tt">${esc(o.th)} · ${esc(o.why)}${o.trap ? ` <span class="pill bad">${esc(o.trap)}</span>` : ""}</span></div>`).join("")}</div>
        ${vocabTable((it.vocab || []).map(v => [v[0], "", v[1], "", v[2]]))}
        ${(it.link || []).length ? `<div class="small"><b>การเชื่อมเสียง:</b>${it.link.map(l => `<div><span class="en">${esc(l[0])}</span> → ${esc(l[1])} <span class="muted">(${esc(l[2])})</span></div>`).join("")}</div>` : ""}
        <div class="note-box small"><b>เทคนิค:</b> ${esc(it.tip)}</div>
        <div class="row"><button class="btn sm" id="ldShadow">${SPK} Shadowing: ฟังแล้วพูดตาม 3 รอบ</button><span class="en small">${esc(it.shadow)}</span></div></div>` : ""}
      <div class="tnav"><button class="btn" id="ldPrev" ${i ? "" : "disabled"}>‹ ก่อนหน้า</button><button class="btn" id="ldNext" ${i < items.length - 1 ? "" : "disabled"}>ถัดไป ›</button></div>`;
    $("#ldPlay").onclick = () => Audio.play(audio(it, i + 1));
    $("#ldShadow") && ($("#ldShadow").onclick = () => Audio.play([{ text: it.shadow, sp: "W", pause: 2500 }, { text: it.shadow, sp: "W", pause: 2500 }, { text: it.shadow, sp: "W" }], { rate: Math.min(1, st.rate) }));
    $("#ldPrev").onclick = () => { i--; Audio.stop(); draw(); }; $("#ldNext").onclick = () => { i++; Audio.stop(); draw(); };
    box.querySelectorAll("[data-ld]").forEach(b => b.onclick = () => { picks[i] = +b.dataset.ld; draw(); });
  };
  draw();
};

/* ---------- AI lesson page ---------- */
PAGES.lesson = async (main, arg) => {
  main.onclick = null;
  const area = arg[0], sl = arg.slice(2), key = "lesson-" + arg, title = topicTitle(area, sl);
  const back = { g: "#grammar", i: "#ipa", r: "#reading", l: "#listening" }[area] || "#dashboard";
  const have = S.lessons[key];
  if (!title && !have) { main.innerHTML = `<div class="panel"><p class="empty">ไม่พบหัวข้อนี้ กลับไปเลือกหัวข้อจากหน้ารายการ</p><a class="btn" href="${back}">กลับ</a></div>`; return; }
  const render = L => {
    const ex = L.exercises || [];
    main.innerHTML = `${head(esc(L.title || title), `บทเรียน ${LESSON_AREA[area]} ที่ Claude สร้างให้ ${have ? "· สร้างเมื่อ " + thDate(have.created ? ymd(new Date(have.created)) : today()) : ""}`, `<a class="btn" href="${back}">กลับ</a>`)}
    <div class="deckv">
    <section class="card k-base"><div class="kicker">1 · อธิบายจากพื้นฐาน</div><p>${esc(L.intro)}</p><div class="kicker">2 · ใช้ทำอะไร</div><p>${esc(L.use)}</p></section>
    <section class="card k-verb"><div class="kicker">3 · โครงสร้าง</div>${L.formula && L.formula.length ? `<div class="formula">${L.formula.map(x => `<span class="p">${esc(x)}</span>`).join('<span class="plus">+</span>')}</div>` : ""}
      <div class="kicker">4 · หน้าที่ของแต่ละตำแหน่ง</div><div class="list">${(L.roles || []).map(([a, b], i) => `<div class="li"><span class="num">${i + 1}</span><div><div class="h">${esc(a)}</div><div class="note">${esc(b)}</div></div></div>`).join("")}</div></section>
    <section class="card k-noun"><div class="kicker">5–8 · ตัวอย่าง คำอ่าน คำแปล และวิเคราะห์ทีละคำ</div>${(L.examples || []).map(x => `<div class="ex"><div class="lab">ตัวอย่าง<button type="button" class="say" data-say="${esc(x.en)}" aria-label="ฟัง">${SPK}</button></div><div class="body"><div class="en">${esc(x.en)}</div><div class="note">อ่านว่า ${esc(x.read)}</div><div class="th">${esc(x.th)}</div>${(x.breakdown || []).length ? `<div class="vtab small" style="grid-template-columns:auto 1fr">${x.breakdown.map(([w, r]) => `<span class="w">${esc(w)}</span><span>${esc(r)}</span>`).join("")}</div>` : ""}</div></div>`).join("")}</section>
    <section class="card k-adj"><div class="kicker">9 · ถูก vs ผิด</div>${(L.compare || []).map(([ok, bad, why]) => `<div class="pair"><div class="okline"><span>${esc(ok)}</span></div><div class="badline"><s>${esc(bad)}</s></div><div class="note">${esc(why)}</div></div>`).join("")}</section>
    <section class="card k-adv"><div class="kicker">10 · เทคนิคจำ</div><p>${esc(L.memory)}</p><div class="kicker">11 · จุดหลอกในข้อสอบ TOEIC</div><ul>${(L.traps || []).map(t => `<li>${esc(t)}</li>`).join("")}</ul></section>
    <section class="card k-base" id="lex"><div class="kicker">12 · แบบฝึกหัดพร้อมเฉลยละเอียด</div>${ex.map((x, qi) => `<div class="q" data-q="${qi}"><div class="qtext"><span class="num">${qi + 1}</span><div class="en">${esc(x.q)}</div></div><div class="opts wide">${(x.o || []).map((o, oi) => `<button type="button" class="opt" data-lq="${qi}" data-lo="${oi}"><b>${LET[oi]}</b>${esc(o)}</button>`).join("")}</div><div class="feedback" hidden></div></div>`).join("")}</section>
    </div>
    <div class="row">${AI.available() ? `<button class="btn" id="bRegen">สร้างบทเรียนนี้ใหม่</button>` : ""}<span class="small muted">เนื้อหาสร้างโดย Claude ถ้าเจอจุดที่ไม่ชัดหรือผิด แจ้งในแชทให้ครูตรวจได้</span></div>`;
    $("#lex").onclick = e => { const b = e.target.closest("[data-lq]"); if (!b) return; const x = ex[+b.dataset.lq], oi = +b.dataset.lo, box = b.closest(".q"); if (box.dataset.done) return; box.dataset.done = 1;
      $$(".opt", box).forEach((o, j) => { o.disabled = true; if (j === +x.a) o.classList.add("right"); else if (j === oi) o.classList.add("wrong"); });
      const fb = $(".feedback", box); fb.hidden = false; fb.innerHTML = `${oi === +x.a ? '<span class="res-ok">ถูกต้อง</span>' : `<span class="res-bad">ยังไม่ถูก</span> คำตอบคือ ${LET[x.a]}`}<div>${esc(x.why)}</div>${(x.not || []).map((t, j) => t && j !== +x.a ? `<div class="small muted">✗ ${LET[j]}: ${esc(t)}</div>` : "").join("")}`; };
    $("#bRegen") && ($("#bRegen").onclick = () => make());
  };
  const make = async () => {
    main.innerHTML = `${head(esc(title), "กำลังสร้างบทเรียน")}<div class="panel"><p class="small"><span class="spin"></span> Claude กำลังเขียนบทเรียน “${esc(title)}” (ประมาณ 20–60 วินาที)</p></div>`;
    try { const L = await AI.lesson(title, LESSON_AREA[area]); const doc = { id: key, title: L.title || title, data: L, created: Date.now() }; S.lessons[key] = doc; await save.set("profile/lessons/" + key, doc); render(L); }
    catch (e) { main.innerHTML = `${head(esc(title), "")}<div class="panel"><div class="note-box bad small">${esc(AI.errText(e))}</div><div class="row">${AI.available() ? `<button class="btn pri" id="bTry">ลองใหม่</button>` : ""}<a class="btn" href="${back}">กลับ</a></div></div>`; $("#bTry") && ($("#bTry").onclick = make); }
  };
  if (have) return render(have.data);
  main.innerHTML = `${head(esc(title), LESSON_AREA[area])}<section class="panel"><h2>ยังไม่มีบทเรียนหัวข้อนี้</h2>
    <p class="small">กดสร้างแล้ว Claude จะเขียนบทเรียน 12 ส่วนตามที่คุณกำหนด: อธิบายจากพื้นฐาน · ใช้ทำอะไร · โครงสร้าง · หน้าที่แต่ละตำแหน่ง · ตัวอย่าง · คำอ่านไทย · คำแปล · วิเคราะห์ทีละคำ · ถูก/ผิด · เทคนิคจำ · จุดหลอก TOEIC · แบบฝึกหัดพร้อมเฉลย บทเรียนจะถูกบันทึกไว้เปิดซ้ำได้</p>
    ${AI.available() ? `<button class="btn pri" id="bMake">สร้างบทเรียน</button>` : `<div class="note-box warn small">ตอนนี้หน้านี้เชื่อมกับ Claude ไม่ได้ ขอบทเรียนหัวข้อนี้ในแชทกับครูแทนได้</div>`}</section>`;
  $("#bMake") && ($("#bMake").onclick = make);
};

/* ---------- Flashcards ---------- */
PAGES.vocab = async (main, arg) => {
  main.onclick = null;
  let deck = "due", q = "", shuffle = false, flipped = false, idx = 0, session = [];
  const DECKS = [["due", "ถึงกำหนดทบทวน"], ["all", "ทั้งหมด"], ["day1", "Vocab Day 1"], ["day2", "Vocab Day 2"], ["mistake", "จากข้อที่ผิด"], ["oxford", "Oxford 3000"], ["ai", "เพิ่มด้วย AI"], ["ipa", "สัญลักษณ์ IPA"], ["weak", "ยังจำไม่ได้"]];
  if (arg && DECKS.some(d => d[0] === arg)) deck = arg;
  const CATS = ["Basic Vocabulary", "TOEIC A1–A2", "TOEIC B1–B2", "Business", "Office", "Meeting", "Email", "Travel", "Customer Service", "Recruitment", "Finance", "Marketing", "Human Resources", "Production", "Logistics", "Purchasing"];
  const filterCards = () => {
    let c = allCards();
    if (deck === "due") c = c.filter(x => { const s = S.meta.srs.m[x.id]; return !s || s.due <= today(); });
    else if (deck === "weak") c = c.filter(x => (S.meta.srs.m[x.id] || {}).l > 0);
    else if (deck !== "all") c = c.filter(x => x.deck === deck);
    if (q) { const k = q.toLowerCase(); c = c.filter(x => [x.w, x.th, x.sym, x.cat].some(v => String(v || "").toLowerCase().includes(k))); }
    c.sort((a, b) => ((S.meta.srs.m[a.id] || {}).due || "") < ((S.meta.srs.m[b.id] || {}).due || "") ? -1 : 1);
    if (shuffle) for (let i = c.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [c[i], c[j]] = [c[j], c[i]]; }
    return c;
  };
  const back = c => c.type === "ipa" ? `<div class="back"><div class="w"><span class="ipa">${esc(c.sym)}</span> · ${esc(c.w)} <button type="button" class="say" data-say="${esc(c.w)}">${SPK}</button></div><div class="ln"><b>เสียงไทยใกล้เคียง</b>${esc(c.th)}</div><div class="ln"><b>กลุ่ม</b>${esc(c.grp)}</div><a class="small" href="#ipa-1">เปิด IPA Cards ชุด 1</a></div>`
    : `<div class="back"><div class="w">${esc(c.w)} <button type="button" class="say" data-say="${esc(c.w.replace(/\s*\(.*\)/, ""))}">${SPK}</button> <span class="small muted">${esc(c.pos)}</span></div>
      ${!c.ipa && c.us ? `<div class="ln"><b>IPA (US)</b><span class="ipa">/${esc(c.us)}/</span></div>` : ""}${c.ipa ? `<div class="ln"><b>IPA</b><span class="ipa">/${esc(c.ipa)}/</span>${c.us ? ` <span class="small muted">US /${esc(c.us)}/</span>` : ""}</div>` : ""}${c.tr ? `<div class="ln"><b>คำอ่าน</b>${esc(c.tr)}</div>` : ""}
      <div class="ln"><b>ความหมาย</b>${esc(c.th)}</div>${c.syn ? `<div class="ln"><b>Synonyms</b>${esc(c.syn)}</div>` : ""}${c.ant ? `<div class="ln"><b>Antonyms</b>${esc(c.ant)}</div>` : ""}${c.col ? `<div class="ln"><b>Collocations</b>${esc(c.col)}</div>` : ""}
      ${c.ex ? `<div class="ln"><b>ตัวอย่าง</b><span class="en">${esc(c.ex)}</span></div><div class="ln"><b>แปล</b>${esc(c.exth)}</div>` : ""}<div class="ln"><b>หมวด</b>${esc(c.cat || "")}${c.lv ? " · " + esc(c.lv) : ""}</div></div>`;
  const front = c => c.type === "ipa" ? `<div class="front"><div class="sym">${esc(c.sym)}</div><p class="small muted">เสียงนี้อ่านอย่างไร ยกตัวอย่างคำได้ไหม</p></div>` : `<div class="front"><div class="w">${esc(c.w)}</div><p class="small muted">${esc(c.pos || "")} · นึกความหมาย คำอ่าน และประโยคตัวอย่าง</p></div>`;
  const draw = () => {
    session = filterCards(); if (idx >= session.length) idx = 0;
    const c = session[idx], st = c ? S.meta.srs.m[c.id] || { b: 0 } : null;
    main.innerHTML = `${head("Vocabulary Flashcards", `${allCards().length} ใบ · ถึงกำหนดวันนี้ ${dueCards().length} ใบ · ทบทวนแบบ Spaced Repetition (จำไม่ได้กลับมาเร็ว จำได้ค่อย ๆ ห่างออก 1 → 3 → 7 → 14 → 30 วัน)`)}
    <section class="panel"><div class="chips scroll" id="decks">${DECKS.map(([k, l]) => `<button class="chip" data-deck="${k}" aria-pressed="${k === deck}">${l}</button>`).join("")}</div>
      <div class="row"><input type="search" id="fq" placeholder="ค้นหาคำศัพท์ / ความหมาย" value="${esc(q)}" aria-label="ค้นหาคำศัพท์"><label class="small"><input type="checkbox" id="fsh" ${shuffle ? "checked" : ""}> สุ่มการ์ด</label><span class="small muted">${session.length ? `ใบที่ ${idx + 1} / ${session.length}` : ""}</span></div></section>
    ${c ? `<div class="flash"><div class="fc" id="fc" tabindex="0" role="button" aria-label="พลิกการ์ด">${flipped ? back(c) : front(c)}</div></div>
      <div class="row between"><div class="row"><button class="btn" id="bFlip">พลิกการ์ด</button><button class="btn danger" id="bNo">ยังจำไม่ได้</button><button class="btn pri" id="bYes">จำได้</button></div><div class="row small muted"><span class="boxes">${[1, 2, 3, 4, 5].map(i => `<i class="${(st.b || 0) >= i ? "on" : ""}"></i>`).join("")}</span>${st.due ? `ทบทวนครั้งถัดไป ${thDate(st.due)}` : "ใบใหม่"}</div></div>`
      : `<section class="panel"><p class="empty">${deck === "due" ? "ไม่มีการ์ดถึงกำหนดวันนี้ เลือกหมวดอื่นเพื่อทบทวนเพิ่มได้" : "ไม่มีการ์ดในหมวดนี้"}</p></section>`}
    <section class="panel"><h2>เพิ่มคำศัพท์ TOEIC ตามหมวด</h2><p class="lead">คำจาก Vocabulary Day 1–2 อยู่ในระบบแล้ว คำจากข้อที่ผิดถูกเพิ่มอัตโนมัติ เพิ่มคำใหม่ตามหมวดด้วย Claude ได้ (ไม่ซ้ำคำที่มี)</p>
      <div class="row"><select id="aCat">${CATS.map(c2 => `<option>${c2}</option>`).join("")}</select><select id="aLv"><option>Basic</option><option selected>A2-B1</option><option>B1-B2</option><option>B2+</option></select><button class="btn" id="bAdd" ${AI.available() ? "" : "disabled"}>เพิ่ม 10 คำ</button></div>
      ${AI.available() ? "" : `<p class="small muted">ต้องเชื่อมกับ Claude ได้จึงจะเพิ่มคำด้วย AI ได้</p>`}<div id="addmsg"></div></section>
    <section class="panel"><h2>รายการคำ (${session.length})</h2><div class="tblwrap"><table class="t"><thead><tr><th>คำ</th><th>IPA</th><th>ความหมาย</th><th>หมวด</th><th>สถานะ</th></tr></thead><tbody>${session.slice(0, 200).map(x => { const s2 = S.meta.srs.m[x.id]; return `<tr><td class="en">${esc(x.w || x.sym)}</td><td><span class="ipa">${esc(x.type === "ipa" ? x.sym : x.ipa ? "/" + x.ipa + "/" : x.us ? "/" + x.us + "/" : "")}</span></td><td>${esc(x.th)}</td><td class="small">${esc(x.cat || x.grp || "")}</td><td class="small">${s2 ? `กล่อง ${s2.b} · ${thDate(s2.due)}` : "ใหม่"}</td></tr>`; }).join("")}</tbody></table></div></section>`;
    $("#decks").onclick = e => { const b = e.target.closest("[data-deck]"); if (b) { deck = b.dataset.deck; idx = 0; flipped = false; draw(); } };
    $("#fq").oninput = e => { q = e.target.value; idx = 0; flipped = false; clearTimeout(draw.t); draw.t = setTimeout(() => { draw(); const f = $("#fq"); f.focus(); f.setSelectionRange(q.length, q.length); }, 300); };
    $("#fsh").onchange = e => { shuffle = e.target.checked; idx = 0; flipped = false; draw(); };
    const flip = () => { flipped = !flipped; draw(); };
    if (c) { $("#fc").onclick = e => { if (!e.target.closest(".say, a")) flip(); }; $("#fc").onkeydown = e => { if (e.key === " " || e.key === "Enter") { e.preventDefault(); flip(); } }; $("#bFlip").onclick = flip;
      $("#bYes").onclick = () => grade(c, true); $("#bNo").onclick = () => grade(c, false); }
    $("#bAdd").onclick = async () => { const b = $("#bAdd"); b.disabled = true; $("#addmsg").innerHTML = `<p class="small"><span class="spin"></span> Claude กำลังเลือกคำ…</p>`;
      try { const w = await AI.words($("#aCat").value, $("#aLv").value, 10); const have = new Set(allCards().map(x => norm(x.w))); const add = w.filter(x => !have.has(norm(x.w))); S.meta.cards.list = (S.meta.cards.list || []).concat(add); await saveMeta("cards"); deck = "ai"; idx = 0; toast(`เพิ่ม ${add.length} คำแล้ว`); draw(); }
      catch (e) { $("#addmsg").innerHTML = `<div class="note-box bad small">${esc(AI.errText(e))}</div>`; b.disabled = false; } };
  };
  let srsT = null;
  const grade = (c, ok) => {
    const s = S.meta.srs.m[c.id] || { b: 0, l: 0 };
    if (ok) { s.b = Math.min(6, (s.b || 0) + 1); s.due = addDays(today(), SR_INT[s.b]); } else { s.b = 0; s.l = (s.l || 0) + 1; s.due = today(); }
    s.last = today(); S.meta.srs.m[c.id] = s;
    clearTimeout(srsT); srsT = setTimeout(() => saveMeta("srs"), 1200);
    flipped = false; if (ok || deck !== "due") idx++; else { idx++; }
    draw();
  };
  leaveHook = async () => { if (srsT) { clearTimeout(srsT); await saveMeta("srs"); } };
  draw();
};

/* ---------- Mistake Bank ---------- */
PAGES.mistakes = async main => {
  main.onclick = null;
  let fs = "open", fp = "all", fc = "all", view = "list", pq = [], pi = 0;
  const list = () => S.mistakes.filter(m => (fs === "all" || (fs === "open" ? m.status !== "understood" : m.status === "understood")) && (fp === "all" || String(m.part) === fp) && (fc === "all" || m.cause === fc));
  const causeCounts = () => { const c = {}; S.mistakes.filter(m => m.status !== "understood").forEach(m => c[m.cause] = (c[m.cause] || 0) + 1); return c; };
  const card = m => { const u = m.unit, q = m.q; const tl = topicLink(q.topic, m.part); const ok = m.retries.filter(r => r.ok).length;
    return `<details class="fold k-${m.part <= 4 ? "L" : "R"}" data-m="${m.id}"><summary><span class="pill ${m.part <= 4 ? "L" : "R"}">P${m.part}</span><span class="sumq">${esc(m.part === 1 ? (u.scene_en || u.scene) : m.part === 2 ? u.say : q.q)}</span>${m.status === "understood" ? '<span class="pill ok">เข้าใจแล้ว</span>' : ok ? '<span class="pill acc">ทำซ้ำถูกแล้ว</span>' : `<span class="pill bad">${esc(ERR[m.cause] || "")}</span>`}</summary><div class="in">
      <div class="small muted">วันที่ ${thDate(m.date, true)} · ข้อ ${m.num} · Part ${m.part} ${PARTS[m.part].name} · ทำซ้ำ ${m.retries.length} ครั้ง (ถูก ${ok})</div>
      ${m.part <= 4 ? `<div class="player"><button class="btn sm" data-mplay="${m.id}">${SPK} ฟัง</button></div><div><b class="small">Transcript และคำแปล</b>${transcriptBlock(u, q)}</div>` : ""}
      <div class="stim">${stimBlock(u, { reveal: true, audioOk: true })}</div>${m.part >= 3 ? `<div class="en">${esc(q.q)}</div>` : ""}
      <div class="small">คำตอบของคุณ: <b>${m.my == null ? "ไม่ได้ตอบ" : LET[m.my] + " · " + esc(q.o[m.my])}</b> · คำตอบที่ถูก: <b class="res-ok">${LET[q.a]} · ${esc(q.o[q.a])}</b></div>
      ${basicExplain(u, q, m.my)}
      <div class="row small"><label>สาเหตุที่ตอบผิด <select data-cause="${m.id}">${Object.entries(ERR).map(([k, v]) => `<option value="${k}" ${m.cause === k ? "selected" : ""}>${v}</option>`).join("")}</select></label><span>หัวข้อที่ต้องทบทวน: <a href="${tl.href}">${esc(q.topic)}</a></span></div>
      <div data-mdet="${m.id}">${m.detail ? detailBlock(u, q, m.my, m.detail) : q.x ? detailBlock(u, q, m.my, bankDetail(q)) : AI.available() ? `<button class="btn sm" data-mkd="${m.id}">สร้างเฉลยละเอียด 12 ขั้น</button>` : ""}</div>
      <div data-simbox="${m.id}"></div>
      <div class="row"><button class="btn sm" data-retry="${m.id}">Practice ข้อนี้อีกครั้ง</button>${AI.available() ? `<button class="btn sm" data-similar="${m.id}">Repeat Similar Questions</button>` : ""}<button class="btn sm ${m.status === "understood" ? "" : "pri"}" data-under="${m.id}">${m.status === "understood" ? "ย้ายกลับไปยังไม่เข้าใจ" : "Mark as Understood"}</button></div>
    </div></details>`; };
  const draw = () => {
    const cc = causeCounts(), L = list(), open = S.mistakes.filter(m => m.status !== "understood").length;
    main.innerHTML = `${head("Mistake Bank", `ข้อที่ตอบผิดถูกบันทึกอัตโนมัติ · ยังไม่เข้าใจ ${open} ข้อ · เข้าใจแล้ว ${S.mistakes.length - open} ข้อ`)}
    <section class="panel"><div class="row"><button class="btn ${view === "list" ? "pri" : ""}" data-view="list">Review Mistakes</button><button class="btn ${view === "practice" ? "pri" : ""}" data-view="practice" ${open ? "" : "disabled"}>Practice Wrong Questions (${open})</button></div>
      <div class="chips">${Object.entries(ERR).map(([k, v], i) => `<button class="chip" data-fc="${k}" aria-pressed="${fc === k}">${i + 1}. ${v} (${cc[k] || 0})</button>`).join("")}<button class="chip" data-fc="all" aria-pressed="${fc === "all"}">ทุกสาเหตุ</button></div>
      <div class="row"><select id="fs"><option value="open" ${fs === "open" ? "selected" : ""}>ยังไม่เข้าใจ</option><option value="done" ${fs === "done" ? "selected" : ""}>เข้าใจแล้ว</option><option value="all" ${fs === "all" ? "selected" : ""}>ทั้งหมด</option></select><select id="fp"><option value="all">ทุก Part</option>${[1, 2, 3, 4, 5, 6, 7].map(p => `<option value="${p}" ${fp === String(p) ? "selected" : ""}>Part ${p}</option>`).join("")}</select></div></section>
    <div id="mview"></div>`;
    if (view === "practice") return drawPractice();
    $("#mview").innerHTML = L.length ? `<div style="display:grid;gap:8px">${L.slice(0, 150).map(card).join("")}</div>` : `<section class="panel"><p class="empty">${S.mistakes.length ? "ไม่มีข้อในตัวกรองนี้" : "ยังไม่มีข้อที่ผิด ทำข้อสอบรายวันแล้วข้อที่ผิดจะมาอยู่ที่นี่พร้อมเฉลย"}</p></section>`;
  };
  const drawPractice = () => {
    if (!pq.length) { pq = S.mistakes.filter(m => m.status !== "understood"); pi = 0; }
    const m = pq[pi], box = $("#mview");
    if (!m) { box.innerHTML = `<section class="panel"><p class="empty">ทำครบทุกข้อแล้ว</p></section>`; return; }
    const u = m.unit, q = m.q;
    box.innerHTML = `<section class="panel k-${m.part <= 4 ? "L" : "R"}"><div class="row between"><span class="secline">Practice Wrong Questions · ${pi + 1} / ${pq.length} · Part ${m.part}</span><span class="small muted">ผิดครั้งแรก ${thDate(m.date)}</span></div>
      ${m.part <= 4 ? `<div class="player"><button class="btn pri sm" data-mplay="${m.id}">${SPK} ฟัง</button><span class="lab aud-label">${Audio.label()}</span></div>${Audio.engine() === "none" ? transcriptBlock(u) : ""}` : ""}
      <div class="stim">${stimBlock(u, { reveal: false, audioOk: Audio.engine() !== "none" })}</div>
      ${m.part >= 3 ? `<div class="en">${esc(q.q)}</div>` : ""}
      <div class="topts${m.part <= 2 && Audio.engine() !== "none" ? " letters" : ""}" style="margin-left:0">${q.o.map((o, i) => `<button class="opt" data-pa="${i}"><b>${LET[i]}</b>${m.part <= 2 && Audio.engine() !== "none" ? "" : `<span>${esc(o)}</span>`}</button>`).join("")}</div><div id="pfb"></div>
      <div class="tnav"><button class="btn" id="pPrev" ${pi ? "" : "disabled"}>‹ ก่อนหน้า</button><button class="btn" id="pNext">${pi < pq.length - 1 ? "ข้อถัดไป ›" : "จบรอบ"}</button></div></section>`;
    $("#pPrev").onclick = () => { pi--; drawPractice(); }; $("#pNext").onclick = () => { if (pi < pq.length - 1) { pi++; drawPractice(); } else { pq = []; view = "list"; draw(); } };
    box.querySelectorAll("[data-pa]").forEach(b => b.onclick = async () => {
      const i = +b.dataset.pa, ok = i === q.a; box.querySelectorAll("[data-pa]").forEach((x, j) => { x.disabled = true; if (j === q.a) x.classList.add("right"); else if (j === i) x.classList.add("wrong"); });
      m.retries.push({ d: today(), ok }); await save.update("profile/mistakes/" + m.id, { retries: m.retries, status: m.status === "new" ? "review" : m.status }); if (m.status === "new") m.status = "review";
      $("#pfb").innerHTML = `<div class="xp">${ok ? `<div class="res-ok">ถูกต้อง ทำซ้ำได้ถูกแล้ว</div><div class="row"><button class="btn pri sm" data-under="${m.id}">Mark as Understood</button><span class="small muted">หรือเก็บไว้ทำซ้ำอีกรอบ</span></div>` : `<div class="res-bad">ยังไม่ถูก ข้อนี้จะกลับมาอีกจนกว่าจะทำได้ถูก</div>`}${m.part <= 4 ? transcriptBlock(u, q) : ""}${basicExplain(u, q, i)}${m.detail ? `<details class="trans"><summary>เฉลยละเอียด 12 ขั้น</summary>${detailBlock(u, q, i, m.detail)}</details>` : ""}</div>`;
      if (!ok) pq.push(m);
    });
  };
  main.onclick = async e => {
    const v = e.target.closest("[data-view]"); if (v) { view = v.dataset.view; pq = []; draw(); return; }
    const c = e.target.closest("[data-fc]"); if (c) { fc = c.dataset.fc; draw(); return; }
    const pl = e.target.closest("[data-mplay]"); if (pl) { const m = S.mistakes.find(x => x.id === pl.dataset.mplay); Audio.play(unitAudio(m.unit, m.num)); return; }
    const un = e.target.closest("[data-under]"); if (un) { const m = S.mistakes.find(x => x.id === un.dataset.under); m.status = m.status === "understood" ? "review" : "understood"; await save.update("profile/mistakes/" + m.id, { status: m.status }); toast(m.status === "understood" ? "ทำเครื่องหมายว่าเข้าใจแล้ว" : "ย้ายกลับไปยังไม่เข้าใจ"); if (view === "practice") { pq = pq.filter(x => x.status !== "understood"); if (pi >= pq.length) pi = 0; pq.length ? drawPractice() : (view = "list", draw()); } else draw(); return; }
    const rt = e.target.closest("[data-retry]"); if (rt) { const m = S.mistakes.find(x => x.id === rt.dataset.retry); view = "practice"; pq = [m]; pi = 0; draw(); return; }
    const mk = e.target.closest("[data-mkd]"); if (mk) { const m = S.mistakes.find(x => x.id === mk.dataset.mkd), box = $(`[data-mdet="${m.id}"]`); box.innerHTML = `<p class="small"><span class="spin"></span> Claude กำลังเขียนเฉลยละเอียด…</p>`;
      try { const d = await AI.explain(m.unit, m.q, m.my); m.detail = d; await save.update("profile/mistakes/" + m.id, { detail: d }); box.innerHTML = detailBlock(m.unit, m.q, m.my, d); } catch (er) { box.innerHTML = `<div class="note-box bad small">${esc(AI.errText(er))}</div>`; } return; }
    const sm = e.target.closest("[data-similar]"); if (sm) { const m = S.mistakes.find(x => x.id === sm.dataset.similar), box = $(`[data-simbox="${m.id}"]`); sm.disabled = true; box.innerHTML = `<p class="small"><span class="spin"></span> Claude กำลังสร้างโจทย์คล้ายกัน 3 ข้อ…</p>`;
      try {
        const spec = [1, 2, 5].includes(m.part) ? { part: m.part, n: 3 } : { part: m.part, sets: [{ n: m.part === 6 ? 4 : 3, docs: 1 }] };
        const units = await AI.generate(spec, { level: m.part <= 4 ? S.profile.level.L : S.profile.level.R, focus: `Test exactly the same point as this missed item: "${m.q.topic}". Missed item: ${m.part === 2 ? m.unit.say : m.part === 1 ? m.unit.scene_en : m.q.q}` });
        box.innerHTML = `<div class="note-box small"><b>โจทย์คล้ายกัน</b> (ทำแล้วดูเฉลยได้ทันที)</div>` + units.map((u, ui) => `<div class="panel" style="gap:8px">${u.part <= 4 ? `<div class="player"><button class="btn sm" data-splay="${ui}">${SPK} ฟัง</button></div>` : ""}<div class="stim">${stimBlock(u, { reveal: false, audioOk: Audio.engine() !== "none" })}</div>${u.qs.map((q, qi) => `<div class="tq" data-s="${ui}-${qi}">${u.part >= 3 ? `<div class="en">${esc(q.q)}</div>` : u.part === 5 ? `<div class="en">${esc(q.q)}</div>` : ""}<div class="topts${u.part <= 2 && Audio.engine() !== "none" ? " letters" : ""}" style="margin-left:0">${q.o.map((o, i) => `<button class="opt" data-so="${i}"><b>${LET[i]}</b>${u.part <= 2 && Audio.engine() !== "none" ? "" : `<span>${esc(o)}</span>`}</button>`).join("")}</div><div class="sfb"></div></div>`).join("")}</div>`).join("");
        box.onclick = ev => {
          const sp = ev.target.closest("[data-splay]"); if (sp) { const u = units[+sp.dataset.splay]; Audio.play(unitAudio(u, 1)); return; }
          const b = ev.target.closest("[data-so]"); if (!b) return; const [ui, qi] = b.closest("[data-s]").dataset.s.split("-").map(Number), u = units[ui], q = u.qs[qi], i = +b.dataset.so, wrap = b.closest("[data-s]");
          wrap.querySelectorAll("[data-so]").forEach((x, j) => { x.disabled = true; if (j === q.a) x.classList.add("right"); else if (j === i) x.classList.add("wrong"); });
          wrap.querySelector(".sfb").innerHTML = (u.part <= 4 ? transcriptBlock(u, q) : "") + basicExplain(u, q, i);
        };
      } catch (er) { box.innerHTML = `<div class="note-box bad small">${esc(AI.errText(er))}</div>`; sm.disabled = false; } return; }
  };
  main.onchange = async e => {
    if (e.target.id === "fs") { fs = e.target.value; draw(); return; } if (e.target.id === "fp") { fp = e.target.value; draw(); return; }
    const s = e.target.closest("[data-cause]"); if (s) { const m = S.mistakes.find(x => x.id === s.dataset.cause); m.cause = s.value; await save.update("profile/mistakes/" + m.id, { cause: m.cause }); toast("บันทึกสาเหตุแล้ว"); }
  };
  draw();
};

/* ---------- Score History ---------- */
function historyTable(list) {
  return `<div class="tblwrap"><table class="t"><thead><tr><th>วันที่</th><th>ชุด</th><th>โหมด</th><th>Listening</th><th>Reading</th><th>รวม</th><th>%</th><th>เวลา</th><th></th></tr></thead><tbody>${list.slice().reverse().map(t => { const r = t.result;
    return `<tr><td class="dte">${thDate(t.date, true)}</td><td>${esc(t.title)}</td><td class="small">${t.mode}</td><td class="n">${r.L.c}/${r.L.n}</td><td class="n">${r.R.c}/${r.R.n}</td><td class="n">${r.c}/${r.n}</td><td class="n">${r.pct}%</td><td class="n">${fmtClock(r.elapsed)}</td><td style="white-space:nowrap"><a class="btn sm" href="#result-${t.id}">ดูผล</a> <button class="btn sm" data-retake="${t.id}">ทำอีกครั้ง</button> <button class="btn sm danger" data-del="${t.id}">ลบ</button></td></tr>`; }).join("")}</tbody></table></div>`;
}
PAGES.history = async main => {
  main.onclick = null;
  const list = submitted();
  const daily = list.filter(t => t.kind === "daily");
  main.innerHTML = `${head("Score History", `ส่งแล้ว ${list.length} ชุด · คะแนนทั้งหมดเป็นคะแนนฝึก (ถูกกี่ข้อ) ไม่ใช่คะแนน TOEIC`)}
    <section class="panel"><h2>พัฒนาการรายวัน</h2>${lineChart([{ name: "Listening", c: "var(--s-l)", v: daily.map(t => t.result.L.n ? pct(t.result.L.c, t.result.L.n) : null) }, { name: "Reading", c: "var(--s-r)", v: daily.map(t => t.result.R.n ? pct(t.result.R.c, t.result.R.n) : null) }, { name: "รวม", c: "var(--accent)", w: 3, v: daily.map(t => t.result.pct) }], daily.map(t => thDate(t.date)))}</section>
    <section class="panel"><h2>คะแนน TOEIC โดยประมาณ</h2>${estBlock(estimate())}</section>
    <section class="panel"><h2>ทุกชุดที่ทำ</h2>${list.length ? historyTable(list) : `<p class="empty">ยังไม่มีผลสอบ</p>`}<p class="small muted">ลบชุดเก่าได้ถ้าที่เก็บข้อมูลใกล้เต็ม ข้อที่ผิดใน Mistake Bank ยังอยู่</p></section>`;
  main.onclick = async e => { const rt = e.target.closest("[data-retake]"); if (rt) return retake(rt.dataset.retake);
    const b = e.target.closest("[data-del]"); if (!b) return; const t = testById(b.dataset.del);
    if (!(await ask("ลบผลสอบนี้?", `${esc(t.title)} · ${thDate(t.date, true)} จะหายจาก Score History และกราฟ ลบแล้วกู้คืนไม่ได้`, "ลบ"))) return;
    for (const p of t.plan) await save.del("profile/tests/" + t.id + "/qs/" + p.key);
    await save.del("profile/tests/" + t.id); S.tests = S.tests.filter(x => x.id !== t.id); toast("ลบแล้ว"); route(); };
};

async function retake(id) {
  const t = testById(id); if (!t) return;
  const bmap = await Tests.batches(t);
  const nd = await Tests.create("practice", { plan: clone(t.plan.filter(b => bmap[b.key])), title: "ทำซ้ำ: " + t.title + " (" + thDate(t.date) + ")", src: t.src, level: t.level });
  for (const b of nd.plan) { await save.set("profile/tests/" + nd.id + "/qs/" + b.key, { units: bmap[b.key] }); nd.have[b.key] = 1; }
  nd.status = "ready"; await save.update("profile/tests/" + nd.id, { have: nd.have, status: "ready" });
  go("practice-" + nd.id);
}

/* ---------- Study Roadmap ---------- */
function roadmapDay(d) {
  const ph = phaseOf(d), idx = dayDiff(START, d), dow = parseYmd(d).getDay();
  const G = S.data.grammar ? S.data.grammar.OUTLINE.flatMap(g => g.sets) : [], I = S.data.ipa ? S.data.ipa.OUTLINE.flatMap(g => g.sets) : [], Rd = S.data.reading ? S.data.reading.OUTLINE.flatMap(g => g.days) : [];
  const items = [], LTOP = ["Part 1 Photographs", "Part 2 Question-Response", "Numbers, Dates, Prices and Times", "Listening for Keywords", "Part 3 Conversations", "Listening for Details", "Part 4 Talks", "Listening for Purpose", "Paraphrasing in Listening", "Common Distractors", "Listening for Inference", "British, American and Australian Accents"];
  const gLink = s => s && (S.data.grammar.SETS[s[0]] ? "#grammar-" + s[0] : "#grammar"), iLink = s => s && (S.data.ipa.SETS[s[0]] ? "#ipa-" + s[0] : "#ipa");
  let test = "ข้อสอบรายวัน 60 ข้อ · Practice", review = "Flashcards ที่ถึงกำหนด + Mistake Bank 10 นาที";
  if (ph.n === 5) { items.push({ t: d === EXAM_FROM ? "ช่วงวันสอบ: พักผ่อน ทบทวนเบา ๆ เตรียมบัตรประชาชนและไปถึงสนามสอบก่อนเวลา" : "ช่วงวันสอบเป้าหมาย: ทบทวน Mistake Bank เบา ๆ ไม่ทำข้อสอบหนัก" }); return { d, ph, items, test: "ไม่มี (วันสอบ)", review: "ทบทวนเบา ๆ" }; }
  if (ph.n === 1) {
    const g = G[Math.min(G.length - 1, Math.floor(idx * 12 / 34))], ip = I[Math.min(I.length - 1, Math.floor(idx * I.length / 30))], rd = Rd[Math.min(Rd.length - 1, Math.floor(idx / 2.4))];
    if (g) items.push({ t: `Grammar ชุด ${g[0]} ${g[1]}`, href: gLink(g) });
    if (ip && idx < 32) items.push({ t: `IPA ชุด ${ip[0]} ${ip[1]}`, href: iLink(ip) });
    if (rd) items.push({ t: `Reading Day ${rd[0]} ${rd[1]}`, href: S.data.reading.DAYS[rd[0]] ? "#reading-" + rd[0] : "#reading" });
    items.push({ t: "Listening: " + LTOP[idx % 4], href: "#listening" });
    items.push({ t: `ศัพท์ใหม่ 15 คำ (Vocabulary Day ${idx + 1})`, href: "#vocab" });
  } else if (ph.n === 2) {
    const j = dayDiff("2027-01-01", d), g = G[Math.min(G.length - 1, 12 + Math.floor(j * 12 / 31))];
    if (g) items.push({ t: `Grammar ชุด ${g[0]} ${g[1]}`, href: gLink(g) });
    items.push({ t: "Listening: " + LTOP[(j + 4) % LTOP.length], href: "#listening" });
    items.push({ t: "Reading: " + R_TOPICS[(j + 13) % R_TOPICS.length], href: "#reading" });
    items.push({ t: `ศัพท์ใหม่ 15 คำ (Vocabulary Day ${idx + 1})`, href: "#vocab" });
    test = dow === 0 || dow === 3 ? "ข้อสอบรายวัน 60 ข้อ · Practice (วิเคราะห์ละเอียด)" : "ข้อสอบรายวัน 60 ข้อ · Timed";
  } else if (ph.n === 3) {
    const j = dayDiff("2027-02-01", d);
    items.push({ t: "ทบทวน Grammar จุดอ่อนจาก Mistake Bank", href: "#mistakes" });
    items.push({ t: j % 2 ? "ฝึก Part 7 double/triple จับเวลา" : "ฝึก Part 3–4 อ่านคำถามก่อนฟัง", href: j % 2 ? "#reading" : "#listening" });
    items.push({ t: `ศัพท์ใหม่ 15 คำ (Vocabulary Day ${idx + 1})`, href: "#vocab" });
    test = dow === 0 ? "Half Mock 100 ข้อ · 60 นาที (แทนข้อสอบรายวัน)" : "ข้อสอบรายวัน 60 ข้อ · Timed";
  } else {
    const j = dayDiff("2027-03-01", d);
    items.push({ t: "วิเคราะห์จุดอ่อนจาก Mock ล่าสุด แล้วทบทวน Mistake Bank", href: "#mistakes" });
    items.push({ t: j % 2 ? "ฝึกบริหารเวลา Part 5 ไม่เกิน 20 วินาที/ข้อ" : "ทบทวน Grammar ที่ผิดซ้ำ", href: j % 2 ? "#reading" : "#grammar" });
    if (j < 14) items.push({ t: "ทบทวนคำศัพท์เก่า (ลดคำใหม่)", href: "#vocab" }); else items.push({ t: "ไม่เรียนเนื้อหาใหม่ ทบทวนเท่านั้น" });
    test = dow === 6 || dow === 3 ? "Full Mock 200 ข้อ · 120 นาที" : d >= "2027-03-23" ? "ข้อสอบรายวัน 30–60 ข้อ · Timed (ลดภาระก่อนสอบ)" : "ข้อสอบรายวัน 60 ข้อ · Timed";
    if (d === "2027-03-25") { test = "ไม่ทำข้อสอบ"; items.splice(0, items.length, { t: "พักผ่อน ทบทวน Remember ของข้อที่ผิดบ่อย นอนเร็ว" }); }
  }
  if (dow === 0 && ph.n <= 2) review = "ทบทวนประจำสัปดาห์: Mistake Bank ทั้งสัปดาห์ + Flashcards + สรุปจุดอ่อน";
  return { d, ph, items, test, review };
}
PAGES.roadmap = async main => {
  main.onclick = null;
  const months = [["2026-11", "พ.ย. 2569"], ["2026-12", "ธ.ค. 2569"], ["2027-01", "ม.ค. 2570"], ["2027-02", "ก.พ. 2570"], ["2027-03", "มี.ค. 2570"]];
  let m = today().slice(0, 7); if (!months.some(x => x[0] === m)) m = months[0][0];
  const goals = { 1: ["ปูพื้นฐาน Grammar", "ฝึกออกเสียง IPA", "เพิ่ม Vocabulary", "ฝึก Listening จากระดับง่าย", "ฝึก Reading จากประโยคสั้น ๆ"], 2: ["เรียน Grammar ที่ออกสอบ TOEIC", "ฝึก Listening Part 1–4", "ฝึก Reading Part 5–7", "เพิ่มความเร็วในการอ่านและฟัง", "เริ่มทำข้อสอบแบบจับเวลา"], 3: ["ทำข้อสอบวันละ 60 ข้อ", "ฝึกข้อสอบแบบจับเวลา", "วิเคราะห์ข้อผิดพลาด", "ทบทวน Grammar และ Vocabulary", "ทำ Mock Exam เต็มรูปแบบเป็นระยะ"], 4: ["ทำ Mock Exam เต็มรูปแบบ", "วิเคราะห์จุดอ่อน", "ทบทวน Mistake Bank", "ฝึกบริหารเวลา", "ลดการเรียนเนื้อหาใหม่ที่ไม่จำเป็น", "เตรียมความพร้อมก่อนสอบ"], 5: ["ช่วงวันสอบเป้าหมาย"] };
  const draw = () => {
    const days = []; for (let d = START; d <= EXAM_TO; d = addDays(d, 1)) if (d.startsWith(m)) days.push(roadmapDay(d));
    const td = today();
    main.innerHTML = `${head("Study Roadmap", "28 พ.ย. 2569 – 28 มี.ค. 2570 · ข้อสอบวันละ 60 ข้อ + บทเรียน + ทบทวน", `<a class="btn" href="#curriculum">Master Curriculum 0–900+</a>`)}
    <section class="panel"><h2>4 ระยะจนถึงวันสอบ</h2><div class="grid">${PHASES.map(p => `<div class="phase ph${p.n}"><h3>Phase ${p.n < 5 ? p.n + ": " : ""}${p.name}</h3><div class="small muted">${thDate(p.from, true)} – ${thDate(p.to, true)}${td >= p.from && td <= p.to ? ' · <b class="res-ok">ตอนนี้</b>' : ""}</div><ul class="small" style="margin:0;padding-left:1.1rem">${goals[p.n].map(g => `<li>${g}</li>`).join("")}</ul></div>`).join("")}</div>
      <p class="small muted">ตารางนี้เป็นแผนตั้งต้น ระบบปรับสัดส่วน Part และระดับความยากของข้อสอบรายวันจากผลจริงทุกครั้งที่ส่งคำตอบ (ดู “แผนที่ปรับจากผลล่าสุด” ใน Dashboard)</p></section>
    <section class="panel"><div class="row between"><h2>ตารางรายวัน</h2><div class="chips">${months.map(([k, l]) => `<button class="chip" data-mo="${k}" aria-pressed="${k === m}">${l}</button>`).join("")}</div></div>
      <div class="tblwrap"><table class="t"><thead><tr><th>วัน</th><th>เรียน</th><th>ข้อสอบ</th><th>ทบทวน</th><th>สถานะ</th></tr></thead><tbody>${days.map(r => { const t = testById("d" + r.d.replace(/-/g, "")); const st = t && t.status === "submitted" ? `<span class="pill ok">${t.result.c}/${t.result.n}</span>` : t ? '<span class="pill warn">ค้างอยู่</span>' : r.d < td ? '<span class="pill">ไม่ได้ทำ</span>' : "";
        return `<tr class="${r.d === td ? "today" : r.d < td ? "past" : ""}"><td class="dte">${TH_D[parseYmd(r.d).getDay()]} ${thDate(r.d)}<br><span class="pill" style="border-color:var(--rule)">P${r.ph.n}</span></td><td class="small">${r.items.map(i => i.href ? `<a href="${i.href}">${esc(i.t)}</a>` : esc(i.t)).join("<br>")}</td><td class="small">${esc(r.test)}</td><td class="small">${esc(r.review)}</td><td>${st}</td></tr>`; }).join("")}</tbody></table></div></section>`;
    const tr = $("tr.today"); if (tr) tr.scrollIntoView({ block: "center" });
  };
  main.onclick = e => { const b = e.target.closest("[data-mo]"); if (b) { m = b.dataset.mo; draw(); } };
  draw();
};
