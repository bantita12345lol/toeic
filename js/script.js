/* script: Progressive Web App glue: service worker, update notice, install prompt, online status */
"use strict";
(() => {
  const standalone = matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
  let reg = null, deferred = null, reloading = false, wantReload = false;
  const bar = () => document.getElementById("updbar");

  function showUpdate() {
    const b = bar(); if (!b) return;
    b.innerHTML = `<span><b>มีเวอร์ชันใหม่ของแอป</b> ข้อมูลของคุณจะไม่หาย</span><span class="row"><button class="btn sm pri" id="updGo">อัปเดตเลย</button><button class="btn sm" id="updLater">ภายหลัง</button></span>`;
    b.hidden = false;
    document.getElementById("updGo").onclick = () => {
      if (!reg || !reg.waiting) { location.reload(); return; }
      wantReload = true; document.getElementById("updGo").disabled = true; document.getElementById("updGo").textContent = "กำลังอัปเดต…";
      reg.waiting.postMessage({ type: "SKIP_WAITING" });
    };
    document.getElementById("updLater").onclick = () => { b.hidden = true; };
  }
  function watch(r) {
    if (r.waiting && navigator.serviceWorker.controller) showUpdate();
    r.addEventListener("updatefound", () => {
      const nw = r.installing; if (!nw) return;
      nw.addEventListener("statechange", () => { if (nw.state === "installed" && navigator.serviceWorker.controller) showUpdate(); });
    });
  }
  async function register() {
    if (!("serviceWorker" in navigator) || !/^https?:$/.test(location.protocol)) return;
    try {
      reg = await navigator.serviceWorker.register("./service-worker.js", { scope: "./" });
      watch(reg);
      navigator.serviceWorker.addEventListener("controllerchange", () => { if (wantReload && !reloading) { reloading = true; location.reload(); } });
      document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") reg.update().catch(() => {}); });
      setInterval(() => reg.update().catch(() => {}), 30 * 60 * 1000);
    } catch (e) { console.warn("service worker not registered", e); }
  }
  async function swVersion() {
    const c = navigator.serviceWorker && navigator.serviceWorker.controller; if (!c) return null;
    return new Promise(res => { const ch = new MessageChannel(); const t = setTimeout(() => res(null), 1500); ch.port1.onmessage = e => { clearTimeout(t); res(e.data && e.data.version); }; c.postMessage({ type: "VERSION" }, [ch.port2]); });
  }
  addEventListener("beforeinstallprompt", e => { e.preventDefault(); deferred = e; });
  addEventListener("appinstalled", () => { deferred = null; });

  function online() {
    document.documentElement.classList.toggle("offline", !navigator.onLine);
    const el = document.getElementById("netst"); if (el) { el.hidden = navigator.onLine; el.textContent = "ออฟไลน์: ใช้ข้อมูลในเครื่อง"; }
  }
  addEventListener("online", online); addEventListener("offline", online);
  addEventListener("DOMContentLoaded", () => { online(); register(); if (standalone && navigator.storage && navigator.storage.persist) navigator.storage.persisted().then(p => p || navigator.storage.persist()).catch(() => {}); });

  window.PWA = {
    standalone,
    canInstall: () => !!deferred,
    async install() { if (!deferred) return "unavailable"; deferred.prompt(); const r = await deferred.userChoice; deferred = null; return r.outcome; },
    swState() {
      if (!("serviceWorker" in navigator)) return "เบราว์เซอร์นี้ไม่รองรับ Service Worker จึงใช้ออฟไลน์ไม่ได้";
      if (!/^https?:$/.test(location.protocol)) return "เปิดจากไฟล์ในเครื่อง: Service Worker ใช้ไม่ได้ (ต้องเปิดผ่านเว็บไซต์ https)";
      if (!navigator.serviceWorker.controller) return "Service Worker กำลังติดตั้ง เปิดแอปใหม่อีกครั้งเพื่อใช้ออฟไลน์ได้";
      return "พร้อมใช้ออฟไลน์ (เก็บไฟล์แอปไว้ในเครื่องแล้ว)";
    },
    async checkUpdate() {
      if (!reg) return this.swState();
      try { await reg.update(); } catch (e) { return navigator.onLine ? "ตรวจไม่สำเร็จ ลองใหม่ภายหลัง" : "ออฟไลน์อยู่ ตรวจเวอร์ชันใหม่ไม่ได้"; }
      await new Promise(r => setTimeout(r, 1200));
      if (reg.waiting || reg.installing) { showUpdate(); return "พบเวอร์ชันใหม่ กด “อัปเดตเลย” ที่แถบด้านล่าง"; }
      const v = await swVersion();
      return "ใช้เวอร์ชันล่าสุดอยู่แล้ว" + (v ? " (ไฟล์แอปชุด " + v + ")" : "");
    },
    swVersion,
  };
})();
