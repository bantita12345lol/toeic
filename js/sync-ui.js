/* sync-ui: account and sync panel in Settings, sync line under the save status */
"use strict";
const _rsb = renderSaveBox;
renderSaveBox = function () {
  _rsb();
  const s = Sync.session();
  if (Sync.config() && s && s.user) {
    $("#savedot").className = "dotst on";
    $("#savetxt").innerHTML = `<b>บันทึกในเครื่องนี้ และซิงก์อัตโนมัติ</b> กับบัญชี ${esc(s.user.email || "")} เปิดเครื่องไหนก็เห็นข้อมูลเดียวกันหลังซิงก์`;
    $("#savebox").classList.remove("show");
  }
  Sync.draw();
};

function syncPanel() {
  const c = Sync.config(), s = Sync.session(), last = Sync.last();
  if (!c) return `<section class="panel" id="syncp"><h2>ซิงก์ข้อมูลทุกเครื่อง (Supabase)</h2>
    <p class="small">ยังไม่ได้ตั้งค่า ต้องสร้างโปรเจกต์ Supabase ของคุณเองก่อน (ฟรี) ดูขั้นตอนใน <a href="https://github.com/bantita12345lol/toeic/blob/main/docs/Supabase_Setup.md" target="_blank" rel="noopener">คู่มือ Supabase</a> แล้วใส่ค่าที่นี่ หรือในไฟล์ js/config.js</p>
    <label class="small" for="sbUrl">Project URL</label><input id="sbUrl" class="inp" type="url" placeholder="https://xxxx.supabase.co" autocomplete="off">
    <label class="small" for="sbKey">Publishable key (หรือ anon public key)</label><input id="sbKey" class="inp" type="text" placeholder="eyJ…" autocomplete="off" spellcheck="false">
    <p class="small muted">ใส่เฉพาะ Publishable / anon key ห้ามใส่ secret หรือ service_role key</p>
    <div class="row"><button class="btn pri" id="sbSave">บันทึกการตั้งค่า</button></div><div id="sbMsg" class="small"></div></section>`;
  if (Sync.recovery()) return `<section class="panel" id="syncp"><h2>ตั้งรหัสผ่านใหม่</h2>
    <label class="small" for="npw">รหัสผ่านใหม่ (อย่างน้อย 8 ตัว)</label><input id="npw" class="inp" type="password" autocomplete="new-password">
    <div class="row"><button class="btn pri" id="npwGo">บันทึกรหัสผ่านใหม่</button></div><div id="sbMsg" class="small"></div></section>`;
  if (!s) return `<section class="panel" id="syncp"><h2>ซิงก์ข้อมูลทุกเครื่อง</h2>
    <p class="small">เข้าสู่ระบบด้วยอีเมลเดียวกันในทุกเครื่อง ข้อมูลจะตรงกันอัตโนมัติ ข้อมูลที่มีอยู่ในเครื่องนี้จะถูกรวมเข้าบัญชี (ไม่ลบของเดิม)</p>
    <label class="small" for="em">อีเมล</label><input id="em" class="inp" type="email" autocomplete="email" inputmode="email">
    <label class="small" for="pw">รหัสผ่าน (อย่างน้อย 8 ตัว)</label><input id="pw" class="inp" type="password" autocomplete="current-password">
    <div class="row wrap"><button class="btn pri" id="sIn">เข้าสู่ระบบ</button><button class="btn" id="sUp">สมัครบัญชีใหม่</button><button class="btn sm" id="sFg">ลืมรหัสผ่าน</button></div>
    <div id="sbMsg" class="small"></div>
    ${c.fromFile ? "" : `<p class="small muted">Supabase: ${esc(c.url)} · <button class="btn sm" id="sbReset">เปลี่ยนการตั้งค่า</button></p>`}</section>`;
  const t = last ? new Date(last) : null;
  return `<section class="panel" id="syncp"><h2>ซิงก์ข้อมูลทุกเครื่อง</h2>
    <p class="small">เข้าสู่ระบบเป็น <b>${esc((s.user && s.user.email) || "")}</b></p>
    <p class="small">สถานะ: <b id="spState"></b><br>ซิงก์ล่าสุด: ${t ? `${thDate(ymd(t))} ${pad2(t.getHours())}:${pad2(t.getMinutes())} น.` : "ยังไม่เคย"} · รอส่ง ${Sync.pending()} รายการ</p>
    <div class="row wrap"><button class="btn pri" id="sNow">ซิงก์ตอนนี้</button><button class="btn" id="sOut">ออกจากระบบ</button></div>
    <p class="small muted">ซิงก์เองเมื่อมีการบันทึก เมื่อกลับมาเปิดแอป และทุก 1 นาที ถ้าออฟไลน์ ระบบเก็บคิวไว้และส่งเมื่อกลับมาออนไลน์ · ถ้าแก้ข้อมูลเดียวกันในสองเครื่อง ระบบใช้การแก้ล่าสุด (เวลาเรียน คำศัพท์ และโจทย์ที่เคยทำ จะรวมกัน) · <b>Clear Data จะลบในทุกเครื่องที่ซิงก์</b> · ออกจากระบบแล้วข้อมูลยังอยู่ในเครื่องนี้</p>
    <div id="sbMsg" class="small"></div></section>`;
}
const _settings = PAGES.settings;
PAGES.settings = async (main, arg) => {
  await _settings(main, arg);
  const grid = main.querySelector(".grid"); grid.insertAdjacentHTML("afterbegin", syncPanel());
  const msg = (t, bad) => { $("#sbMsg").innerHTML = `<div class="note-box ${bad ? "bad" : ""} small">${t}</div>`; };
  const busy = (b, on, txt) => { if (!b) return; b.disabled = on; if (txt) b.textContent = txt; };
  const val = id => ($("#" + id) || {}).value || "";
  const draw = () => { const el = $("#spState"); if (el) el.textContent = ($("#syncst") || {}).textContent || "-"; };
  Sync.onChange(draw); draw();
  $("#sbSave") && ($("#sbSave").onclick = () => {
    const u = val("sbUrl").trim(), k = val("sbKey").trim();
    if (!/^https:\/\/[a-z0-9-]+\.supabase\.(co|in)\/?$/i.test(u) && !/^http:\/\/(127\.0\.0\.1|localhost)(:\d+)?\/?$/.test(u)) return msg("Project URL ไม่ถูกต้อง ต้องเป็นแบบ https://xxxx.supabase.co", true);
    if (k.length < 30) return msg("key สั้นเกินไป คัดลอกให้ครบ", true);
    if (/^sb_secret_/.test(k)) return msg("นี่คือ secret key ห้ามใช้ในแอป ใช้ Publishable key หรือ anon public key แทน", true);
    try { const role = JSON.parse(atob(k.split(".")[1].replace(/-/g, "+").replace(/_/g, "/"))).role; if (role === "service_role") return msg("นี่คือ service_role key ห้ามใช้ในแอป ใช้ anon public key แทน", true); } catch (e) {}
    Sync.saveConfig(u.replace(/\/$/, ""), k); toast("บันทึกการตั้งค่าแล้ว กำลังเปิดแอปใหม่"); setTimeout(() => location.reload(), 600);
  });
  $("#sbReset") && ($("#sbReset").onclick = async () => { if (await ask("ล้างการตั้งค่า Supabase?", "ข้อมูลในเครื่องไม่ถูกลบ")) { Sync.saveConfig(null); location.reload(); } });
  const auth = async (fn, btn, label) => {
    const em = val("em").trim(), pw = val("pw");
    if (!/^\S+@\S+\.\S+$/.test(em)) return msg("กรอกอีเมลให้ถูกต้อง", true);
    if (pw.length < 8) return msg("รหัสผ่านต้องยาวอย่างน้อย 8 ตัว", true);
    busy(btn, true, "กำลัง" + label + "…");
    try {
      const r = await fn(em, pw);
      if (r === "confirm_email") { msg(`ส่งอีเมลยืนยันไปที่ ${esc(em)} แล้ว เปิดลิงก์ในอีเมล แล้วกลับมากด “เข้าสู่ระบบ”`); busy(btn, false, label); return; }
      await reloadState(); toast("เข้าสู่ระบบแล้ว"); route();
    } catch (e) { msg(esc(e.message || e.code || "ไม่สำเร็จ") + (/confirm/i.test(e.message || "") ? " (ยังไม่ได้กดยืนยันในอีเมล)" : ""), true); busy(btn, false, label); }
  };
  $("#sIn") && ($("#sIn").onclick = () => auth(Sync.signIn, $("#sIn"), "เข้าสู่ระบบ"));
  $("#sUp") && ($("#sUp").onclick = () => auth(Sync.signUp, $("#sUp"), "สมัครบัญชีใหม่"));
  $("#sFg") && ($("#sFg").onclick = async () => { const em = val("em").trim(); if (!/^\S+@\S+\.\S+$/.test(em)) return msg("กรอกอีเมลก่อน แล้วกดลืมรหัสผ่าน", true); try { await Sync.recover(em); msg("ส่งลิงก์ตั้งรหัสผ่านใหม่ไปที่อีเมลแล้ว เปิดลิงก์บนเครื่องนี้"); } catch (e) { msg(esc(e.message || "ส่งไม่สำเร็จ"), true); } });
  $("#sNow") && ($("#sNow").onclick = async () => { busy($("#sNow"), true, "กำลังซิงก์…"); await Sync.run(); busy($("#sNow"), false, "ซิงก์ตอนนี้"); const st = Sync.state(); if (st.state === "error") msg(esc(st.msg), true); else route(); });
  $("#sOut") && ($("#sOut").onclick = async () => { if (!(await ask("ออกจากระบบ?", Sync.pending() ? `ยังมี ${Sync.pending()} รายการที่ยังไม่ได้ส่งขึ้นบัญชี ถ้าออกตอนนี้ รายการเหล่านั้นจะอยู่ในเครื่องนี้เท่านั้น` : "ข้อมูลยังอยู่ในเครื่องนี้ แต่จะไม่ซิงก์จนกว่าจะเข้าสู่ระบบอีกครั้ง", "ออกจากระบบ"))) return; await Sync.signOut(); renderSaveBox(); route(); });
  $("#npwGo") && ($("#npwGo").onclick = async () => { const p = val("npw"); if (p.length < 8) return msg("อย่างน้อย 8 ตัว", true); try { await Sync.newPassword(p); Sync.clearRecovery(); toast("ตั้งรหัสผ่านใหม่แล้ว"); route(); } catch (e) { msg(esc(e.message || "ไม่สำเร็จ"), true); } });
};
