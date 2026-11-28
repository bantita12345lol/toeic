/* cards: renders the original IPA / Grammar / Reading card sets inside the main system */
"use strict";
const Cards = (() => {
  const fmtI = s => String(s ?? "")
    .replace(/\{([^}]+)\}/g, (_, t) => `<span class="ipa">/${t}/</span>`)
    .replace(/«([^»]+)»/g, (_, t) => `<span class="ipa">${t}</span>`)
    .replace(/\[([^\]|]+)(?:\|(\w+))?\]/g, (_, t, c) => `<mark${c ? ` class="c-${c}"` : ""}>${t}</mark>`);
  const fmtG = s => String(s ?? "").replace(/\[([^\]|]+)(?:\|(\w+))?\]/g, (_, t, c) => `<mark${c ? ` class="c-${c}"` : ""}>${t}</mark>`);
  const fmtR = s => String(s ?? "").replace(/\[([^\]]+)\]/g, "<mark>$1</mark>");
  const blanks = s => String(s).replace(/\{(\d)\}/g, '<span class="blank">($1) _____</span>');
  const W = w => { const b = w.replace(/\s*\(.*\)$/, ""); return `<span class="wd"><a href="https://dictionary.cambridge.org/dictionary/english/${encodeURIComponent(b.toLowerCase())}" target="_blank" rel="noopener">${w}</a><button type="button" class="say" data-say="${esc(b)}" aria-label="ฟังเสียง ${esc(b)}">${SPK}</button></span>`; };
  const mins = s => `${Math.floor(s / 60)}:${pad2(s % 60)}`;

  function engine(kind, setsObj) {
    const f = kind === "ipa" ? fmtI : kind === "grammar" ? fmtG : fmtR;
    const think = th => th ? `<div class="think"><b>ลองคิด</b><span>${f(th[0])}</span><b>เฉลย</b><details><summary>แตะเพื่อดู</summary>${f(th[1])}</details></div>` : "";
    const formula = fm => fm ? `<div class="formula">${fm.map(x => `<span class="p">${f(x)}</span>`).join('<span class="plus">+</span>')}</div>` : "";
    const hd = c => `${c.part ? `<span class="partchip">Part ${c.part}</span>` : ""}<h2 class="title">${f(c.title)}</h2>${c.sub ? `<p class="sub">${f(c.sub)}</p>` : ""}`;
    const docHTML = doc => `<div class="doc"><div class="dk">${doc.kind}</div>
      ${doc.head ? `<div class="dh">${doc.head.map(([k, v]) => `<b>${k}:</b><span>${v}</span>`).join("")}</div>` : ""}
      <div class="db">${doc.title ? `<p class="dt">${doc.title}</p>` : ""}${doc.body.map(p => `<p>${blanks(p)}</p>`).join("")}</div></div>
      ${doc.th ? `<details class="trans"><summary>คำแปลบทความ (เปิดหลังทำเสร็จ)</summary>${doc.th.map(p => `<p>${p}</p>`).join("")}</details>` : ""}`;
    const quizArr = (c, sk, ci) => c.qs.map((x, qi) => {
      const [q, o] = Array.isArray(x) ? x : [x.q, x.o];
      return `<div class="q k-base" data-q="${qi}"><div class="qtext"><span class="num">${qi + 1}</span><div class="en">${kind === "reading" ? blanks(String(q).replace("___", "_____")) : f(String(q).replace("___", "_____"))}${!Array.isArray(x) && x.qth ? `<span class="qth">${x.qth}</span>` : ""}</div></div>
      <div class="opts${!Array.isArray(x) && x.wide ? " wide" : ""}">${o.map((t, oi) => `<button type="button" class="opt" data-k="${sk}" data-c="${ci}" data-q="${qi}" data-o="${oi}"><b>${LET[oi]}</b>${f(t)}</button>`).join("")}</div>
      <div class="feedback" hidden></div></div>`; }).join("");
    const R = {
      cover: c => `${hd(c)}<div class="grid2">${c.items.map(([k, n, t, e]) => `<div class="cov k-${k}"><span class="n">${n}</span><span class="t">${t}</span><span class="e">${f(e)}</span></div>`).join("")}</div>${think(c.think)}`,
      concept: c => `<div><div class="kicker">${c.kicker}</div><h2 class="big">${f(c.big)}</h2></div>${formula(c.formula)}
        <div class="def"><strong>${c.def}</strong><span>${c.defSub || ""}</span></div>
        ${c.ex.map(([lab, en, th, note]) => `<div class="ex"><div class="lab">${lab}</div><div class="body"><div class="en">${f(en)}</div><div class="th">${f(th)}</div>${note ? `<div class="note">${f(note)}</div>` : ""}</div></div>`).join("")}
        ${think(c.think)}${c.tip ? `<div class="tip">${f(c.tip)}</div>` : ""}`,
      tokens: c => `${hd(c)}<div class="tokens">${c.rows.map(r => `<div class="trow">${r.map(([w, l, k]) => `<div class="tok k-${k}"><span class="w${kind === "ipa" ? " ipa" : ""}">${w}</span><span class="l">${l}</span></div>`).join("")}</div>`).join("")}</div>
        <p class="quote">${kind === "ipa" ? W("office") + " " : ""}${c.th}</p><div class="tip k-base">${c.note}</div>`,
      suffix: c => `${hd(c)}<div class="sfx">${c.groups.map(([k, n, items]) => `<div class="sg k-${k}"><div class="n">${n}</div><div class="items">${items.map(([s, w]) => `<span><b>${s}</b> ${w}</span>`).join("")}</div></div>`).join("")}</div><div class="tip k-adj">${c.warn}</div>`,
      list: c => `${hd(c)}<div class="list">${c.items.map(([k, h, en, note], i) => `<div class="li k-${k}"><span class="num">${i + 1}</span><div><div class="h">${f(h)}</div><div class="en">${f(en)}</div><div class="note">${f(note)}</div></div></div>`).join("")}</div>${think(c.think)}`,
      compare: c => `${hd(c)}<div class="k-base">${c.pairs.map(([ok, bad, why]) => `<div class="pair"><div class="okline"><span>${f(ok)}</span></div><div class="badline"><s>${bad}</s></div><div class="note">${f(why)}</div></div>`).join("")}</div>`,
      family: c => `${hd(c)}<div class="list">${c.rows.map(([k, w, pos, en, th]) => `<div class="li k-${k}"><span class="num" style="font-size:.875rem">${({ verb: "v", noun: "n", adj: "adj", adv: "adv" })[k]}</span><div><div class="h"><em>${w}</em> · ${pos}</div><div class="en">${f(en)}</div><div class="note">${th}</div></div></div>`).join("")}</div><div class="tip k-base">${c.more}</div>`,
      table: c => `${hd(c)}<div class="tblwrap"><table class="t"><thead><tr>${c.head.map(h => `<th>${h}</th>`).join("")}</tr></thead><tbody>${c.rows.map(r => `<tr>${r.map((x, i) => `<td${i === 2 && kind !== "ipa" ? ' class="en-cell"' : ""}>${f(x)}</td>`).join("")}</tr>`).join("")}</tbody></table></div>
        ${(c.extra || []).map(([lab, en, th, note]) => `<div class="ex"><div class="lab">${lab}</div><div class="body"><div class="en">${f(en)}</div><div class="th">${th}</div>${note ? `<div class="note">${f(note)}</div>` : ""}</div></div>`).join("")}
        ${(c.tips || []).map(([h, t]) => `<div class="tip"><b>${h}:</b> ${t}</div>`).join("")}`,
      chart: c => `${hd(c)}${c.groups.map(([lab, k, items]) => `<div class="cg k-${k}"><div class="n">${lab}</div><div class="tiles">${items.map(([s, w, th, flag]) => `<div class="tile${flag ? " new" : ""}"><span class="sym ipa">${s}</span><span class="tw">${w}</span><span class="tt">${th}</span></div>`).join("")}</div></div>`).join("")}<div class="legend"><i></i><span>${c.note}</span></div>`,
      sound: c => `${hd(c)}<div class="duo">${c.pair.map(([s, th, how], i) => `<div class="snd k-${i ? "alt" : "vow"}"><span class="sym ipa">${s}</span><b>${th}</b><span>${how}</span></div>`).join("")}</div>
        <div class="words">${c.words.map(([w, ip, th, side]) => `<div class="wrow k-${side ? "alt" : "vow"}">${W(w)}<span class="ipa">/${ip}/</span><span class="mean">${th}</span></div>`).join("")}</div>
        ${c.pit ? `<div class="tip k-alt">${f(c.pit)}</div>` : ""}${think(c.think)}`,
      stress: c => `${hd(c)}${c.groups.map(([pat, label, rows]) => `<div class="sgrp k-${c.gk || "vow"}"><div class="pat"><i>${[...pat].map(x => x === "1" ? "<b></b>" : "<s></s>").join("")}</i><span>${label}</span></div>
        ${rows.map(([syl, i, ip, th]) => { const parts = syl.split("·"), word = parts.join(""); return `<div class="srow"><span class="syl">${parts.map((p, j) => `<span class="sy${j === i ? " st" : ""}">${p}</span>`).join('<span class="dot">·</span>')}<button type="button" class="say" data-say="${word}" aria-label="ฟังเสียง ${word}">${SPK}</button></span><span class="ipa">/${ip}/</span><span class="mean">${th}</span></div>`; }).join("")}</div>`).join("")}
        ${c.tip ? `<div class="tip">${f(c.tip)}</div>` : ""}`,
      drill: c => { const cols = c.cols || [c.a, c.b]; return `${hd(c)}<div class="two${cols.length > 2 ? " three" : ""}">${cols.map((x, i) => `<div class="col k-${["vow", "alt", "dip"][i]}"><div class="sh"><span class="ipa sym">${x[0]}</span><span>${x[1]}</span></div>${x[2].map(([w, ip]) => `<div class="dw">${W(w)}<span class="ipa">/${ip}/</span></div>`).join("")}</div>`).join("")}</div>
        <p class="legend2">${cols.map((x, i) => `<mark class="c-${"abc"[i]}">${["สีฟ้า", "สีส้ม", "สีม่วง"][i]}</mark> = ${f("«" + x[0] + "»")}`).join(" · ")}</p>
        <div class="sents">${c.sents.map(([lab, en, th]) => { const plain = en.replace(/\[([^\]|]+)\|\w+\]/g, "$1"); return `<div class="sent"><span class="lab">${lab}</span><div class="en">${f(en)}<button type="button" class="say" data-say="${esc(plain)}" aria-label="ฟังประโยค">${SPK}</button></div><div class="th">${th}</div></div>`; }).join("")}</div>
        ${c.tip ? `<div class="tip">${f(c.tip)}</div>` : ""}`; },
      sstress: c => `${hd(c)}<div class="sents">${c.rows.map(([lab, en, th, note]) => { const plain = en.replace(/\[([^\]|]+)\|\w+\]/g, "$1").replace(/[{}]/g, ""); return `<div class="sent"><span class="lab">${lab}</span><div class="en ss">${f(en.replace(/\{([^}]+)\}/g, "⟨$1⟩")).replace(/⟨([^⟩]+)⟩/g, '<span class="w2">$1</span>')}<button type="button" class="say" data-say="${esc(plain)}" aria-label="ฟังประโยค">${SPK}</button></div><div class="th">${th}</div>${note ? `<div class="note">${f(note)}</div>` : ""}</div>`; }).join("")}</div>
        ${c.tip ? `<div class="tip">${f(c.tip)}</div>` : ""}`,
      vocab: c => `${hd(c)}<div class="k-vow">${c.rows.map(([w, ip, th, fx]) => `<div class="vrow"><div class="top">${W(w)}<span class="ipa">/${ip}/</span><span class="mean">${th}</span></div><div class="fx">${f(fx)}</div></div>`).join("")}</div>${c.tip ? `<div class="tip">${f(c.tip)}</div>` : ""}`,
      pairs: c => `${hd(c)}<div class="k-vow">${c.rows.map(([w1, i1, t1, w2, i2, t2]) => { const b = w => w.replace(/\s*\(.*\)$/, ""); return `<div class="mp"><div>${W(w1)}<span class="ipa">/${i1}/</span><span class="m">${t1}</span></div><button type="button" class="cmp" data-say="${esc(b(w1))}. ${esc(b(w2))}." aria-label="ฟังเทียบ">${SPK}ฟังเทียบ</button><div class="k-alt">${W(w2)}<span class="ipa">/${i2}/</span><span class="m">${t2}</span></div></div>`; }).join("")}</div><div class="tip">${f(c.tip)}</div>`,
      sources: c => `${hd(c)}<div class="src">${c.links.map(([n, d, u]) => `<a class="row" href="${u}" target="_blank" rel="noopener"><b>${n}</b><span>${d}</span></a>`).join("")}</div>
        <div class="tip">${f(c.tts)}</div><div class="think" style="grid-template-columns:1fr"><b>ฝึกวันละ 10 นาที</b><ol class="steps">${c.steps.map(s => `<li>${s}</li>`).join("")}</ol></div>`,
      para: c => `${hd(c)}<div>${c.rows.map(([a, b, th]) => `<div class="para"><div class="from"><small>บทความ</small><div>${a}</div></div><div class="to"><small>ตัวเลือก</small><div>${f(b)}</div></div><div class="note">${th}</div></div>`).join("")}</div>${think(c.think)}`,
      quiz: (c, sk, ci) => `${hd(c)}${c.doc ? docHTML(c.doc) : ""}
        ${c.target ? `<div class="row" style="justify-content:center"><span class="small muted">จับเวลา</span><span class="clock" id="clk-${sk}-${ci}">0:00</span><button type="button" class="btn sm" data-timer="${ci}">เริ่ม</button><span class="small muted">เป้าหมาย ${mins(c.target)}</span></div>` : ""}
        ${quizArr(c, sk, ci)}<p class="score" data-score="${ci}">ทำแล้ว 0 / ${c.qs.length} ข้อ</p><p class="score">เหตุผลของทุกตัวเลือกอยู่ในการ์ดเฉลยถัดไป ↓</p>`,
      answers: (c, sk, ci, set) => {
        const qz = []; for (let i = ci - 1; i >= 0 && set.cards[i].t !== "answers"; i--) if (set.cards[i].t === "quiz") qz.unshift(i);
        const TYPES = (S.data.reading || {}).TYPES || {};
        let n = 0;
        const rows = qz.flatMap(i => set.cards[i].qs.map(x => {
          n++;
          if (Array.isArray(x)) { const [q, o, a, th, why] = x; const word = kind === "ipa" ? String(th).split(" = ")[0] : ""; return `<div class="ans k-base"><span class="num">${n}</span><div><div class="a"><span>${LET[a]} · ${f(o[a])}</span> ${word ? W(word) : ""}</div><div>${f(why)}</div><div class="note">${kind === "ipa" ? th : "แปลว่า " + th}</div></div></div>`; }
          return `<div class="ans k-base"><span class="num">${n}</span><div><div class="a"><span>${LET[x.a]} · ${x.o[x.a]}</span>${x.type ? `<span class="qtype">${TYPES[x.type] || x.type}</span>` : ""}</div><div>${x.why[x.a]}</div><div class="note">แปลว่า ${x.th}</div>
            <div class="wrongs">${x.o.map((o, oi) => oi === x.a ? "" : `<div><span><i>${LET[oi]} ${o}</i> · ${x.why[oi]}</span></div>`).join("")}</div></div></div>`;
        }));
        return `<h2 class="title">เฉลย <em>พร้อมเหตุผล</em></h2><p class="sub">ดูทั้งเหตุผลของข้อถูก และเหตุผลที่ข้ออื่นผิด</p>${rows.join("")}`;
      },
      results: (c, sk, ci, set) => `<h2 class="title">สรุปผล <em>${set.title || ""}</em></h2><p class="sub">อัปเดตเมื่อคุณตอบคำถามในการ์ดก่อนหน้า</p><div class="note-box" data-results="1">ยังไม่ได้ตอบ</div>
        ${c.words ? `<h3 class="sec-h">คำศัพท์ที่เจอในบทนี้</h3><div class="wchips k-base">${c.words.map(w => `<span><b>${w}</b>${((S.data.reading || {}).VOCAB || {})[w] || ""}</span>`).join("")}</div>` : ""}
        <div class="tip">ผลของบทเรียนนี้เป็นการฝึก ไม่ถูกนับรวมคะแนนข้อสอบรายวัน ทำข้อสอบประจำวันเพื่อเก็บสถิติใน Dashboard</div>`,
    };
    return { R, f };
  }

  /* render a set into container; key is "ipa-3" etc */
  function renderSet(el, kind, set, key) {
    const { R } = engine(kind);
    const st = { picks: {} };
    el.innerHTML = `<div class="deckv">${set.cards.map((c, ci) => {
      const k = c.k || (c.part ? "p" + c.part : "base");
      const body = R[c.t] ? R[c.t](c, key, ci, set) : `<p class="note">การ์ดชนิด ${esc(c.t)} ยังแสดงไม่ได้</p>`;
      return `<section class="card k-${k}" data-ci="${ci}"><div class="cardhead"><span><b>${esc(set.title || "")}</b></span><span class="pageno">${ci + 1} / ${set.cards.length}</span></div>${body}</section>`;
    }).join("")}</div>`;
    const timers = {};
    el.onclick = e => {
      const tb = e.target.closest("[data-timer]");
      if (tb) { const ci = +tb.dataset.timer, t = timers[ci] = timers[ci] || { s: 0, id: null }, clk = $(`#clk-${key}-${ci}`), target = set.cards[ci].target;
        if (t.id) { clearInterval(t.id); t.id = null; tb.textContent = "เริ่มต่อ"; } else { t.id = setInterval(() => { t.s++; clk.textContent = mins(t.s); clk.classList.toggle("low", t.s > target); }, 1000); tb.textContent = "หยุด"; }
        return; }
      const b = e.target.closest(".opt[data-o]"); if (!b) return;
      const ci = +b.dataset.c, qi = +b.dataset.q, oi = +b.dataset.o, card = set.cards[ci], x = card.qs[qi];
      const a = Array.isArray(x) ? x[2] : x.a;
      const box = b.closest(".q"); if (box.dataset.done) return; box.dataset.done = "1";
      $$(".opt", box).forEach((o, j) => { o.disabled = true; if (j === a) o.classList.add("right"); else if (j === oi) o.classList.add("wrong"); });
      const fb = $(".feedback", box); fb.hidden = false;
      fb.innerHTML = oi === a ? `<span class="res-ok">ถูกต้อง</span>` : `<span class="res-bad">ยังไม่ถูก</span> คำตอบคือ ${LET[a]} · ดูเหตุผลในการ์ดเฉลย`;
      (st.picks[ci] = st.picks[ci] || {})[qi] = oi === a;
      const done = Object.keys(st.picks[ci]).length, right = Object.values(st.picks[ci]).filter(Boolean).length;
      const sc = el.querySelector(`.card[data-ci="${ci}"] [data-score="${ci}"]`); if (sc) sc.textContent = `ทำแล้ว ${done} / ${card.qs.length} ข้อ · ถูก ${right} ข้อ`;
      const res = el.querySelector("[data-results]");
      if (res) { const parts = {}; Object.entries(st.picks).forEach(([c, m]) => { const p = set.cards[c].part || "-"; const o = parts[p] = parts[p] || { r: 0, n: 0 }; Object.values(m).forEach(v => { o.n++; if (v) o.r++; }); });
        res.innerHTML = Object.entries(parts).map(([p, o]) => `<div>${p === "-" ? "รวม" : "Part " + p}: <b>${o.r} / ${o.n}</b> ข้อ</div>`).join(""); }
      Study.touch();
    };
    return () => Object.values(timers).forEach(t => t.id && clearInterval(t.id));
  }
  return { renderSet, engine, W, fmtI };
})();
