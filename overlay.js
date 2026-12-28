// DualView overlay — injected into the active tab. Shadow DOM isolates styles.
(function () {
  if (window.__dualViewOverlay) { window.__dualViewOverlay.toggle(); return; }

  const state = {
    device: null, landscape: false, scale: 0.72, minimised: false,
    sync: true, frameStyle: "notch", url: location.href,
    mobileMode: true, mobileActive: false, mobileGranted: false,
  };

  const host = document.createElement("div");
  host.id = "dualview-overlay-host";
  host.style.cssText = "position:fixed;z-index:2147483647;top:18px;right:22px;";
  const root = host.attachShadow({ mode: "open" });
  root.innerHTML = `
  <style>
    *{box-sizing:border-box;font-family:Inter,system-ui,-apple-system,"Segoe UI",Roboto,sans-serif}
    .wrap{filter:drop-shadow(0 24px 48px rgba(2,6,23,.45))}
    .bar{display:flex;align-items:center;gap:4px;background:linear-gradient(135deg,#111827,#1e1b4b);
      color:#e5e7eb;border:1px solid rgba(255,255,255,.14);border-radius:14px;padding:6px 8px;
      margin-bottom:8px;cursor:grab;user-select:none;max-width:100%;flex-wrap:wrap;justify-content:flex-end}
    .bar:active{cursor:grabbing}
    .logo{width:22px;height:22px;border-radius:6px;background:linear-gradient(135deg,#f59e0b,#ec4899 55%,#6366f1);
      display:grid;place-items:center;font-size:12px;font-weight:800;color:#fff;flex:none}
    select{background:#1f2937;color:#f3f4f6;border:1px solid rgba(255,255,255,.16);border-radius:8px;
      padding:4px 6px;font-size:12px;max-width:138px;outline:none}
    button{background:rgba(255,255,255,.08);color:#e5e7eb;border:1px solid rgba(255,255,255,.12);
      border-radius:8px;width:28px;height:28px;font-size:14px;cursor:pointer;flex:none;line-height:1}
    button:hover{background:rgba(255,255,255,.2)}
    button.on{background:#f59e0b;color:#111827;border-color:#f59e0b;font-weight:700}
    .size{font-size:11px;color:#9ca3af;white-space:nowrap;padding:0 2px}
    .phone{background:#0b0f19;border:3px solid #374151;border-radius:44px;padding:10px;position:relative;
      box-shadow:inset 0 0 0 2px #111827}
    .phone.minimal{border-radius:18px;padding:4px}
    .screen{position:relative;overflow:hidden;border-radius:36px;background:#fff}
    .phone.minimal .screen{border-radius:14px}
    iframe{border:0;display:block;background:#fff;transform-origin:top left}
    .notch{position:absolute;top:8px;left:50%;transform:translateX(-50%);width:96px;height:22px;
      background:#0b0f19;border-radius:12px;z-index:3;pointer-events:none}
    .punch{position:absolute;top:10px;left:50%;transform:translateX(-50%);width:14px;height:14px;
      background:#0b0f19;border-radius:50%;z-index:3;pointer-events:none}
    .homebar{position:absolute;bottom:6px;left:50%;transform:translateX(-50%);width:110px;height:4px;
      border-radius:3px;background:rgba(17,24,39,.35);z-index:3;pointer-events:none}
    .banner{display:none;background:#7f1d1d;color:#fee2e2;border-radius:12px;padding:10px 12px;
      font-size:12.5px;line-height:1.45;margin-top:8px;max-width:100%}
    .banner.show{display:block}
    .banner button{width:auto;height:auto;padding:6px 10px;font-size:12px;margin-top:8px;background:#f59e0b;color:#111827;border:0;font-weight:700}
    .min .phone,.min .banner{display:none}
    .resize{position:absolute;right:-6px;bottom:-6px;width:20px;height:20px;cursor:nwse-resize;z-index:5;
      background:linear-gradient(135deg,transparent 50%,#f59e0b 50%);border-radius:0 0 12px 0}
  </style>
  <div class="wrap" id="wrap">
    <div class="bar" id="bar" title="Drag to move">
      <div class="logo" title="Drag to move">D</div>
      <div id="grip" title="Drag to move" style="cursor:grab;color:#9ca3af;font-size:15px;padding:0 1px;flex:none">⠿</div>
      <select id="device" title="Device"></select>
      <span class="size" id="size"></span>
      <button id="rotate" title="Rotate portrait / landscape">⟳</button>
      <button id="reload" title="Reload inside phone">↻</button>
      <button id="mobile" title="True mobile mode: sites see a real phone (mobile layout/app view), not desktop">📱</button>
      <button id="sync" title="Sync scrolling with desktop page">⇅</button>
      <button id="smaller" title="Smaller">−</button>
      <button id="bigger" title="Bigger">+</button>
      <button id="window" title="Open in a phone-sized window (works even if site blocks embedding)">⧉</button>
      <button id="min" title="Minimise">–</button>
      <button id="close" title="Close DualView">✕</button>
    </div>
    <div class="phone" id="phone">
      <div class="screen" id="screen">
        <div class="notch" id="notch"></div>
        <iframe id="frame" title="DualView mobile preview"></iframe>
        <div class="homebar"></div>
      </div>
      <div class="resize" id="resize" title="Drag to resize"></div>
    </div>
    <div class="banner" id="mobileBanner" style="background:#713f12;color:#fef3c7">
      <b>True mobile mode needs one Allow.</b> Without it the phone frame is
      only narrow — sites like Facebook still show their desktop layout.
      Allow site access once and the frame becomes a real phone.
      <br><button id="mobileEnable">Enable true mobile mode</button>
    </div>
    <div class="banner" id="banner">
      <b>This site blocks embedding</b> (X-Frame-Options / CSP), so it cannot load inside the phone frame.
      DualView does not strip security headers. Use a phone-sized window instead — the site loads normally there.
      <br><button id="bannerWindow">Open phone-sized window</button>
    </div>
  </div>`;
  document.documentElement.appendChild(host);

  const $ = (id) => root.getElementById(id);
  const frame = $("frame"), phone = $("phone"), screen = $("screen"), select = $("device");

  (window.DV_DEVICES || []).filter((d) => d.type !== "desktop").forEach((d) => {
    const o = document.createElement("option");
    o.value = d.id; o.textContent = d.name; select.appendChild(o);
  });

  function dims() {
    const d = state.device;
    return state.landscape ? { w: d.h, h: d.w } : { w: d.w, h: d.h };
  }
  function layout() {
    const { w, h } = dims();
    const maxH = window.innerHeight - 110;
    const fit = Math.min(state.scale, maxH / h, (window.innerWidth - 60) / w);
    const s = Math.max(0.25, fit);
    frame.style.width = w + "px"; frame.style.height = h + "px";
    frame.style.transform = `scale(${s})`;
    screen.style.width = Math.round(w * s) + "px";
    screen.style.height = Math.round(h * s) + "px";
    $("wrap").style.width = Math.round(w * s) + 26 + "px";
    $("size").textContent = `${w}×${h}`;
    $("notch").className = state.frameStyle === "punch" ? "punch" : "notch";
    $("notch").style.display = state.frameStyle === "minimal" || state.landscape ? "none" : "block";
    phone.classList.toggle("minimal", state.frameStyle === "minimal");
    $("sync").classList.toggle("on", state.sync);
    $("mobile").classList.toggle("on", state.mobileMode);
    $("mobileBanner").classList.toggle("show", state.mobileMode && !state.mobileGranted);
  }
  function load() {
    $("banner").classList.remove("show");
    frame.src = state.url;
  }
  async function mobileSession(enabled) {
    try {
      const r = await chrome.runtime.sendMessage({
        type: "dv-mobile-session", deviceId: state.device && state.device.id,
        kind: window.DV_MOBILE ? DV_MOBILE.kindForDevice(state.device) : null,
        enabled: enabled !== false && state.mobileMode,
      });
      if (r) { state.mobileActive = !!r.active; state.mobileGranted = !!r.granted; }
    } catch (e) { /* background asleep — width-only until next toggle */ }
    layout();
  }
  async function applySettings(s) {
    state.device = window.DV_deviceById(s.defaultDevice || "iphone-16");
    state.sync = s.sync !== false;
    state.frameStyle = s.frameStyle || "notch";
    state.mobileMode = s.mobileMode !== false;
    select.value = state.device.id;
    layout();
    await mobileSession(true); // identity before first frame request
    load();
  }
  if (window.chrome && chrome.storage) {
    chrome.storage.local.get(["settings"], (r) => applySettings(r.settings || {}));
  } else applySettings({});

  select.addEventListener("change", async () => {
    const oldKind = window.DV_MOBILE && DV_MOBILE.kindForDevice(state.device);
    state.device = window.DV_deviceById(select.value);
    layout();
    chrome.runtime.sendMessage({ type: "dv-recent", deviceId: select.value }).catch(() => {});
    await mobileSession(true);
    const newKind = window.DV_MOBILE && DV_MOBILE.kindForDevice(state.device);
    if (state.mobileMode) load(); // reload: new identity/screen size
  });
  $("mobile").onclick = async () => {
    state.mobileMode = !state.mobileMode;
    if (window.chrome && chrome.storage) {
      const r = await chrome.storage.local.get(["settings"]);
      await chrome.storage.local.set({ settings: { ...(r.settings || {}), mobileMode: state.mobileMode } });
    }
    await mobileSession(state.mobileMode);
    load(); // reload frame with new identity
  };
  $("mobileEnable").onclick = () =>
    chrome.runtime.sendMessage({ type: "dv-open-options" }).catch(() => {});
  $("rotate").onclick = () => { state.landscape = !state.landscape; layout(); };
  $("reload").onclick = load;
  $("sync").onclick = () => { state.sync = !state.sync; layout(); if (state.sync) requestSyncHelper(); };
  $("smaller").onclick = () => { state.scale = Math.max(0.3, state.scale - 0.08); layout(); };
  $("bigger").onclick = () => { state.scale = Math.min(1.4, state.scale + 0.08); layout(); };
  $("min").onclick = () => { state.minimised = !state.minimised; $("wrap").classList.toggle("min", state.minimised); };
  $("close").onclick = () => api.destroy();
  const openWindow = () => {
    const { w, h } = dims();
    chrome.runtime.sendMessage({ type: "dv-open-window", url: state.url, width: w + 16, height: h + 90 }).catch(() => {});
  };
  $("window").onclick = openWindow;
  $("bannerWindow").onclick = openWindow;

  // Drag by toolbar
  let drag = null;
  $("bar").addEventListener("pointerdown", (e) => {
    if (["BUTTON", "SELECT"].includes(e.target.tagName)) return;
    const r = host.getBoundingClientRect();
    drag = { dx: e.clientX - r.left, dy: e.clientY - r.top };
    host.style.right = "auto";
    e.preventDefault();
  });
  window.addEventListener("pointermove", (e) => {
    if (drag) {
      host.style.left = Math.max(0, Math.min(innerWidth - 80, e.clientX - drag.dx)) + "px";
      host.style.top = Math.max(0, Math.min(innerHeight - 50, e.clientY - drag.dy)) + "px";
    }
    if (resizing) {
      const { w } = dims();
      state.scale = Math.max(0.3, Math.min(1.4, (e.clientX - resizing.left) / w));
      layout();
    }
  });
  window.addEventListener("pointerup", () => { drag = null; resizing = null; });
  let resizing = null;
  $("resize").addEventListener("pointerdown", (e) => {
    resizing = { left: phone.getBoundingClientRect().left };
    e.preventDefault(); e.stopPropagation();
  });

  // Sync scrolling: host -> frame (helper inside frame applies + reports back)
  let syncing = false;
  window.addEventListener("scroll", () => {
    if (!state.sync || syncing) return;
    const max = document.documentElement.scrollHeight - innerHeight;
    const ratio = max > 0 ? scrollY / max : 0;
    frame.contentWindow && frame.contentWindow.postMessage({ dv: "scroll", ratio }, "*");
  }, { passive: true });
  window.addEventListener("message", (e) => {
    if (!e.data || e.data.dv !== "scroll-report" || !state.sync) return;
    const max = document.documentElement.scrollHeight - innerHeight;
    syncing = true;
    window.scrollTo(0, e.data.ratio * max);
    setTimeout(() => (syncing = false), 60);
  });
  function requestSyncHelper() {
    chrome.runtime.sendMessage({ type: "dv-inject-sync" }).catch(() => {});
  }
  frame.addEventListener("load", () => { if (state.sync) setTimeout(requestSyncHelper, 350); });

  // Blocked-frame notice from background (webNavigation)
  if (window.chrome && chrome.runtime && chrome.runtime.onMessage) {
    chrome.runtime.onMessage.addListener((msg) => {
      if (msg && msg.type === "dv-frame-blocked") $("banner").classList.add("show");
      if (msg && msg.type === "dv-set-device" && msg.deviceId) {
        state.device = window.DV_deviceById(msg.deviceId); select.value = msg.deviceId; layout(); mobileSession(true);
      }
    });
  }
  window.addEventListener("resize", layout);

  const api = {
    toggle() { host.style.display = host.style.display === "none" ? "" : "none"; },
    destroy() { mobileSession(false); host.remove(); delete window.__dualViewOverlay; },
  };
  window.__dualViewOverlay = api;
})();
