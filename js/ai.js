/* ai: question generation, detailed explanations, lessons and vocabulary through Claude (the page's `sample` capability) */
"use strict";
const AI = (() => {
  const LEVEL = {
    1: "very easy: short sentences, A2 words, present/past simple, slow and clear talk",
    2: "easy: A2-B1, common office words, simple tenses, short texts",
    3: "medium: B1, typical easier TOEIC items, longer sentences, some paraphrasing",
    4: "medium-hard: B1-B2, real TOEIC level, paraphrased answers, inference",
    5: "hard: B2-C1, the hardest TOEIC items, subtle distractors, long passages",
  };
  const available = () => !!S.sample && !AI.off;
  const ERRTXT = {
    not_granted: "ยังไม่ได้อนุญาตให้หน้านี้ใช้ Claude จึงสร้างข้อสอบใหม่ไม่ได้", sampling_disabled: "บัญชีนี้ใช้ Claude ในหน้านี้ไม่ได้",
    rate_limited: "ใช้ Claude ถี่เกินไปหรือถึงขีดจำกัดการใช้งาน รอสักครู่แล้วกดใหม่", session_expired: "ต้องเข้าสู่ระบบ Claude ใหม่",
    invalid_json: "Claude ตอบกลับมาในรูปแบบที่อ่านไม่ได้ กดลองใหม่อีกครั้ง", refused: "Claude ปฏิเสธคำขอนี้ ลองเปลี่ยนหัวข้อ",
    upstream_error: "การเชื่อมต่อกับ Claude ขัดข้องชั่วคราว กดลองใหม่", cancelled: "ยกเลิกแล้ว", prompt_too_large: "คำขอยาวเกินไป",
  };
  const errText = e => ERRTXT[e && e.code] || ("เกิดข้อผิดพลาด (" + (e && e.code || "unknown") + ")");
  function onErr(e) { if (e && ["not_granted", "sampling_disabled", "not_declared", "capability_disabled", "capability_removed"].includes(e.code)) AI.off = e.code; }

  let running = 0; const waiting = [];
  async function slot(fn) {
    if (running >= 2) await new Promise(r => waiting.push(r));
    running++;
    try { return await fn(); } finally { running--; const n = waiting.shift(); n && n(); }
  }
  async function json(prompt, opts = {}) {
    if (!available()) throw { code: AI.off || "not_available" };
    return slot(async () => {
      try { return await S.sample.json(prompt, { modelTier: opts.tier || "default", cache: false, signal: opts.signal }); }
      catch (e) { onErr(e); throw e; }
    });
  }

  function context(extra = {}) {
    const p = S.profile, vocab = (S.data.vocab || []).map(v => v.w.replace(/\s*\(.*\)/, "")).concat((S.meta.cards.list || []).map(c => c.w)).slice(-60);
    const weak = weakTopics(6);
    const stems = (S.meta.seen.stems || []).slice(-70);
    return `You are an expert TOEIC test writer and a patient English teacher for a Thai beginner.
Write ORIGINAL TOEIC-style practice items. Never copy real or published test items.
Learner: Thai adult, weak basic English, target TOEIC 850+, works at a foreign company.
Difficulty: level ${extra.level} of 5 = ${LEVEL[extra.level] || LEVEL[1]}. Study phase: ${phaseOf(today()).name}.
Use workplace situations (business, office, meetings, travel, customer service, email, announcements, HR, finance, marketing, production, logistics, purchasing, recruitment). Vary names, companies, places and numbers.
Quality rules:
- Exactly ONE option is correct. Every other option must be clearly wrong for a reason you can state.
- Solve every item yourself before you write it. The answer key, the text and the explanation must agree.
- Thai translations must be accurate and natural. Thai explanations must be simple and assume no prior knowledge.
- Options must be different from each other; do not use "All of the above".
${weak.length ? "- Give extra attention to the learner's weak points: " + weak.join("; ") + "\n" : ""}${extra.focus ? "- FOCUS: " + extra.focus + "\n" : ""}- Recycle a few of these taught words naturally when they fit: ${vocab.join(", ")}
- Do not reuse these recent items or their scenarios: ${stems.join(" | ") || "(none yet)"}
Fields for every question object:
 "o": options (English); "oth": Thai translation of each option; "a": index of the correct option (0-based);
 "why": Thai, 2-3 sentences, why the correct option is right and where the clue is;
 "not": array the same length as "o", Thai reason each option is wrong ("" for the correct one);
 "vocab": 2-4 key words as [word, part of speech, UK IPA without slashes, Thai-script approximate pronunciation, Thai meaning];
 "topic": short English tag of the exact point tested (e.g. "word form: adverb before verb", "preposition of time: by vs until", "inference: speaker's plan");
 "skill": one of grammar | vocab | detail | main | infer | purpose | insert | response | photo;
 "err": most likely cause if a learner misses it: one of vocab | grammar | reading | speed | keyword | confuse | time | basic;
 "diff": 1-5.
`;
  }
  const SPEC = {
    1: n => `Write ${n} Part 1 (Photographs) units. There is no real photo, so describe the photo in Thai in "scene" (2-3 sentences: people, actions, objects, positions) and in English in "scene_en". Each unit: {"scene":"","scene_en":"","qs":[ONE question with "q":"" and "qth":"" and exactly 4 short spoken statements in "o"]}. Use classic traps: right object but wrong action, similar-sounding words, things not in the photo, people vs no people.`,
    2: n => `Write ${n} Part 2 (Question-Response) units. Each unit: {"say":"spoken question or statement","sayth":"Thai translation","qs":[ONE question with "q":"" and "qth":"" and exactly 3 spoken responses in "o"]}. Mix WH-questions, yes/no, choice questions, statements, requests and indirect answers ("I'll check with Mr. Lee."). Traps: repeated words, similar sounds, answering the wrong WH-word.`,
    3: s => `Write ${s.length} Part 3 conversations, each with exactly 3 questions. Each unit: {"setting":"Thai one-line description","lines":[{"sp":"M" or "W" or "M2" or "W2","en":"","th":"Thai"}] (6-10 turns, 2 or 3 speakers),"qs":[3 questions, each with "q" (English question as printed in the test book), "qth" (Thai), 4 options, plus "clue" (the exact words from lines that give the answer) and "para" (Thai: how the correct option paraphrases the clue)]}. Ask about topic/purpose, details, next action, inference and the speaker's intention.`,
    4: s => `Write ${s.length} Part 4 talks, each with exactly 3 questions. Each unit: {"kind":"announcement | voicemail | advertisement | radio broadcast | tour | meeting excerpt | news report","setting":"Thai one line","lines":[{"sp":"N","en":"one or two sentences","th":"Thai"}] (5-9 lines, one speaker),"qs":[3 questions with "q","qth", 4 options, "clue", "para"]}.`,
    5: n => `Write ${n} Part 5 (Incomplete Sentences) units. Each unit: {"qs":[ONE question: "q" is one sentence with ___ for the blank, "qth" is the Thai translation of the full sentence with the answer filled in, "o" has 4 single words or short phrases]}. Mix word forms, verb tense and agreement, pronouns, prepositions, conjunctions and vocabulary/collocations.`,
    6: s => `Write ${s.length} Part 6 (Text Completion) units with 4 questions each. Each unit: {"doc":{"kind":"Email | Memo | Notice | Letter | Advertisement | Article","head":[["To",""],["From",""],["Subject",""]] or [],"title":"","body":[paragraphs; blanks marked {1} {2} {3} {4} in order],"th":[Thai translation of each paragraph with the correct answers filled in]},"qs":[4 questions with "q":"(1)" ... "(4)" and "qth":"" ; one of the four is sentence insertion where the 4 options are full sentences]}.`,
    7: s => `Write ${s.length} Part 7 (Reading Comprehension) sets with these numbers of questions: ${s.map(x => x.n + (x.docs > 1 ? ` (${x.docs === 2 ? "double" : "triple"} passage)` : " (single passage)")).join(", ")}. Each unit: {"docs":[{"kind":"Email | Notice | Advertisement | Article | Memo | Schedule | Form | Invoice | Text messages | Letter","head":[["From",""],...] or [],"title":"","body":[paragraphs],"th":[Thai translation of each paragraph]}] (1, 2 or 3 docs as listed),"qs":[questions with "q" (as printed),"qth" and 4 options]}. Mix main idea, detail, NOT true, inference, vocabulary-in-context and "where does this sentence belong". Double/triple sets must need information from more than one document for at least one question.`,
  };

  function weakTopics(n) {
    const c = {};
    for (const m of S.mistakes) if (m.status !== "understood" && m.q && m.q.topic) c[m.q.topic] = (c[m.q.topic] || 0) + 1;
    return Object.entries(c).sort((a, b) => b[1] - a[1]).slice(0, n).map(x => x[0]);
  }

  /* validate & normalise a unit list */
  function clean(units, part) {
    const want = part === 2 ? 3 : 4, out = [];
    for (const u of Array.isArray(units) ? units : []) {
      if (!u || !Array.isArray(u.qs) || !u.qs.length) continue;
      const qs = [];
      for (const q of u.qs) {
        if (!q || !Array.isArray(q.o)) continue;
        const o = q.o.map(x => String(x || "").replace(/^\(?[A-D][).]\s+/, "").trim());
        const a = Number(q.a);
        if (o.length !== want || !(a >= 0 && a < want) || new Set(o.map(norm)).size !== want || o.some(x => !x)) continue;
        qs.push({ q: String(q.q || ""), qth: String(q.qth || ""), o, oth: Array.isArray(q.oth) ? q.oth.map(String).slice(0, want) : [], a,
          why: String(q.why || ""), not: Array.isArray(q.not) ? q.not.map(String).slice(0, want) : [], vocab: Array.isArray(q.vocab) ? q.vocab.filter(Array.isArray).slice(0, 5).map(r => r.map(String)) : [],
          topic: String(q.topic || PARTS[part].name), skill: String(q.skill || ""), err: ERR[q.err] ? q.err : (part <= 4 ? "keyword" : "grammar"), diff: Number(q.diff) || 1,
          clue: q.clue ? String(q.clue) : "", para: q.para ? String(q.para) : "" });
      }
      if (!qs.length) continue;
      if ([3, 4, 6].includes(part) && qs.length < (part === 6 ? 4 : 3)) continue;
      const unit = { part, qs };
      if (part === 1) { unit.scene = String(u.scene || ""); unit.scene_en = String(u.scene_en || ""); if (!unit.scene) continue; }
      if (part === 2) { unit.say = String(u.say || ""); unit.sayth = String(u.sayth || ""); if (!unit.say) continue; }
      if (part === 3 || part === 4) { unit.lines = (u.lines || []).filter(l => l && l.en).map(l => ({ sp: ["M", "W", "M2", "W2", "N"].includes(l.sp) ? l.sp : "N", en: String(l.en), th: String(l.th || "") })); unit.setting = String(u.setting || ""); unit.kind = String(u.kind || (part === 3 ? "conversation" : "talk")); if (unit.lines.length < 3) continue; }
      const docOk = d => d && Array.isArray(d.body) && d.body.length;
      const docClean = d => ({ kind: String(d.kind || "Text"), head: Array.isArray(d.head) ? d.head.filter(Array.isArray).map(r => r.map(String)) : [], title: String(d.title || ""), body: d.body.map(String), th: Array.isArray(d.th) ? d.th.map(String) : [] });
      if (part === 6) { if (!docOk(u.doc)) continue; unit.doc = docClean(u.doc); }
      if (part === 7) { const ds = (u.docs || (u.doc ? [u.doc] : [])).filter(docOk); if (!ds.length) continue; unit.docs = ds.map(docClean); }
      out.push(unit);
    }
    return out;
  }

  /* spec: {part, n} for parts 1,2,5 ; {part, sets:[{n, docs}]} for 3,4,6,7 */
  async function generate(spec, extra) {
    const p = spec.part, body = [1, 2, 5].includes(p) ? SPEC[p](spec.n) : SPEC[p](spec.sets);
    const prompt = context(extra) + "\n" + body + '\nReply with only JSON: {"units":[ ... ]}';
    const r = await json(prompt, { signal: extra.signal });
    return clean(r && r.units, p);
  }

  async function explain(unit, q, my) {
    const data = { part: unit.part, scene: unit.scene_en, spoken: unit.say, transcript: unit.lines && unit.lines.map(l => l.sp + ": " + l.en).join("\n"), passage: unit.doc ? unit.doc.body.join("\n") : unit.docs ? unit.docs.map(d => d.kind + ":\n" + d.body.join("\n")).join("\n---\n") : undefined, question: q.q, options: q.o };
    const isL = unit.part <= 4;
    const prompt = `Explain this TOEIC practice question to a Thai beginner in very detailed Thai. Do not skip basic steps and do not assume they know grammar terms (explain any term you use, with the Thai word).
Question data (JSON): ${JSON.stringify(data)}
Answer key: ${LET[q.a]}. Learner chose: ${my == null ? "no answer" : LET[my]}.
First check the key yourself. If the key is wrong or two options could be correct, set "keyOk": false and explain why in Thai in "keyNote".
Reply with only JSON:
{"keyOk":true,"keyNote":"",
"translation":"Thai translation of the full question${isL ? " and what was said" : unit.part >= 6 ? " (and a short Thai summary of the passage)" : ""}",
"vocab":[[word, part of speech, UK IPA without slashes, Thai-script approximate pronunciation, Thai meaning]] (4-8 items),
"grammar":"the grammar rule (or, for reading/listening items, the reading or listening skill) explained from zero in Thai, with the pattern written as a formula when possible",
"steps":["step 1","step 2", ...] (3-6 short Thai steps showing how to think),
"why":"Thai: why the answer is correct",
"whyNot":[one Thai reason for each option in order; write "ข้อนี้ถูก" for the correct one],
"trick":"Thai exam technique to answer this type faster",
"mistakes":"Thai: what learners commonly get wrong here",
"remember":"Thai: one or two lines to remember",
"similar":{"q":"a NEW similar question testing the same point${isL ? " (write the spoken text inside q)" : ""}","o":[${unit.part === 2 ? "3" : "4"} options],"a":0,"why":"Thai explanation"},
${isL ? '"listen":{"clue":"Thai: where in the audio the answer is","keyword":"keywords to catch","paraphrase":"Thai: how the option paraphrases what was said"},\n' : ""}"cause":"one of vocab | grammar | reading | speed | keyword | confuse | time | basic"}`;
    const r = await json(prompt);
    if (!r || typeof r !== "object") throw { code: "invalid_json" };
    return r;
  }

  async function lesson(topic, area) {
    const prompt = `Teach this topic to a Thai beginner preparing for TOEIC: "${topic}" (area: ${area}).
Explain in Thai from the very basics; never assume prior knowledge. Use workplace English examples. Explain the reason behind each rule, not only the rule.
Reply with only JSON:
{"title":"English title","intro":"Thai explanation from the basics (4-7 sentences)","use":"Thai: what it is used for and when it appears in TOEIC",
"formula":["part","part","part"],"roles":[["slot in the formula","its job (Thai)"]],
"examples":[{"en":"","read":"Thai-script approximate pronunciation of the whole sentence","th":"Thai translation","breakdown":[["word or chunk","role and meaning (Thai)"]]}] (3-4 examples),
"compare":[["correct sentence","wrong sentence","Thai: why"]] (3 pairs),
"memory":"Thai memory trick","traps":["Thai: TOEIC trap and how to spot it"] (2-4),
"exercises":[{"q":"question (blank as ___ if needed)","o":["","","",""],"a":0,"why":"Thai: why correct","not":["Thai reason per option, '' for the correct one"]}] (6 exercises, easy to harder)}`;
    return json(prompt);
  }

  async function words(cat, lv, n) {
    const have = (S.data.vocab || []).map(v => v.w).concat((S.meta.cards.list || []).map(c => c.w));
    const prompt = `Create ${n} useful TOEIC vocabulary entries for the category "${cat}", level ${lv}, for a Thai learner. Choose words that really appear in TOEIC and office work. Do not include any of: ${have.join(", ")}.
Reply with only JSON: {"words":[{"w":"word","pos":"n. / v. / adj. / adv. / phr.","ipa":"UK IPA without slashes","tr":"Thai-script approximate pronunciation","th":"Thai meaning","syn":"1-3 synonyms","ant":"antonym or empty","col":"2-4 common collocations","ex":"example sentence at work","exth":"Thai translation","lv":"Easy | Medium | Hard"}]}`;
    const r = await json(prompt);
    return (r && Array.isArray(r.words) ? r.words : []).filter(w => w && w.w && w.th).map(w => ({ ...Object.fromEntries(Object.entries(w).map(([k, v]) => [k, String(v ?? "")])), cat, src: "ai" }));
  }

  return { available, generate, explain, lesson, words, errText, weakTopics, LEVEL };
})();
