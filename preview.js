const $ = (id) => document.getElementById(id);
const stage = $("stage");
let currentUrl = "";
let syncOn = false;
let mobileMode = true;
let favourites = [];
const cards = []; // {device, landscape, el, iframe, screen}

function normalizeUrl(v) {
  v = (v || "").trim();
  if (!v) return "";
  if (/^(https?|file):\/\//i.test(v)) return v;
  if (/^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?(\/|$)/.test(v)) return "http://" + v;
  return "https://" + v;
}
function notice(text) {
  const n = $("notice");
  if (!text) { n.hidden = true; return; }
  n.textContent = text; n.hidden = false;
}
function scaleFor(d, landscape) {
  const h = landscape ? d.w : d.h, w = landscape ? d.h : d.w;
  const z = $("zoom").value;
  if (z !== "fit") return parseFloat(z);
  const availH = window.innerHeight - 265;
  return Math.max(0.18, Math.min(1, availH / h, (window.innerWidth * 0.92) / Math.max(w, 1) > 1 ? 1 : (window.innerWidth * 0.92) / w));
}
function layoutCard(c) {
  const d = c.device;
  const w = c.landscape ? d.h : d.w, h = c.landscape ? d.w : d.h;
  const s = scaleFor(d, c.landscape);
  c.iframe.style.width = w + "px"; c.iframe.style.height = h + "px";
  c.iframe.style.transform = `scale(${s})`;
  c.screen.style.width = Math.round(w * s) + "px";
  c.screen.style.height = Math.round(h * s) + "px";
  c.dims.textContent = `${w}×${h} · DPR ${d.dpr} · ${Math.round(s * 100)}%`;
  c.notch.style.display = d.type === "phone" && !c.landscape ? "block" : "none";
}
function addDevice(device, landscape = false) {
  const el = document.createElement("section");
  el.className = "device";
  el.innerHTML = `
    <div class="dhead">
      <span class="name"></span><span class="dims"></span><span class="sp"></span>
      <button class="favbtn" title="Favourite">☆</button>
      <button class="rot" title="Rotate">⟳</button>
      <button class="rel" title="Reload">↻</button>
      <button class="shot" title="Screenshot this device (PNG)">📷</button>
      <button class="win" title="Open in a real device-sized window">⧉</button>
      <button class="del" title="Remove device">✕</button>
    </div>
    <div class="framebox ${device.type}"><div class="screen">
      <div class="notch"></div><iframe title="preview"></iframe>
      <div class="blocked"><div><b>This site blocks embedding</b><br>
      (X-Frame-Options / CSP). DualView does not strip security headers.<br>
      <button>Open in device-sized window</button></div></div>
    </div></div>`;
  el.querySelector(".name").textContent = device.name;
  el.querySelector(".name").title = device.name;
  const c = {
    device, landscape, el,
    iframe: el.querySelector("iframe"), screen: el.querySelector(".screen"),
    dims: el.querySelector(".dims"), notch: el.querySelector(".notch"),
    blocked: el.querySelector(".blocked"),
  };
  const favBtn = el.querySelector(".favbtn");
  const paintFav = () => {
    const on = favourites.includes(device.id);
    favBtn.textContent = on ? "★" : "☆";
    favBtn.classList.toggle("fav", on);
  };
  paintFav();
  favBtn.onclick = async () => {
    favourites = favourites.includes(device.id)
      ? favourites.filter((x) => x !== device.id) : [...favourites, device.id];
    await chrome.storage.local.set({ favourites });
    paintFav();
  };
  el.querySelector(".rot").onclick = () => { c.landscape = !c.landscape; layoutCard(c); };
  el.querySelector(".rel").onclick = () => loadCard(c);
  el.querySelector(".del").onclick = () => {
    cards.splice(cards.indexOf(c), 1); el.remove();
  };
  const openWin = () => {
    const w = c.landscape ? device.h : device.w, h = c.landscape ? device.w : device.h;
    chrome.runtime.sendMessage({ type: "dv-open-window", url: currentUrl, width: w + 16, height: h + 90 });
  };
  el.querySelector(".win").onclick = openWin;
  c.blocked.querySelector("button").onclick = openWin;
  el.querySelector(".shot").onclick = () => screenshot(c);
  c.iframe.addEventListener("load", () => { if (syncOn) injectSync(); });
  cards.push(c);
  stage.appendChild(el);
  layoutCard(c);
  loadCard(c);
  chrome.runtime.sendMessage({ type: "dv-recent", deviceId: device.id }).catch(() => {});
  return c;
}
function loadCard(c) {
  c.blocked.classList.remove("show");
  if (currentUrl) c.iframe.src = currentUrl;
}
function loadAll(url) {
  currentUrl = normalizeUrl(url);
  if (!currentUrl) { notice("Paste a website URL above, then press Preview."); return; }
  notice("");
  $("url").value = currentUrl;
  history.replaceState(null, "", "?url=" + encodeURIComponent(currentUrl));
  if (!cards.length) preset("trio");
  cards.forEach(loadCard);
}
function preset(name) {
  cards.slice().forEach((c) => c.el.remove());
  cards.length = 0;
  const sets = {
    trio: ["iphone-16", "ipad-air", "laptop-1280"],
    phones: ["iphone-16-pro-max", "iphone-se", "galaxy-s24-ultra", "pixel-9-pro"],
    all: ["iphone-16", "galaxy-s24", "ipad-pro-11", "desktop-1440"],
  };
  (sets[name] || sets.trio).forEach((id) => addDevice(DV_deviceById(id)));
}

// Screenshot: capture visible tab (asks for optional site access), crop to device.
async function screenshot(c) {
  try {
    const granted = await chrome.permissions.request({ origins: ["*://*/*"] });
    if (!granted) { notice("Screenshot needs site access permission — it is only used to capture this tab."); return; }
    c.el.scrollIntoView({ behavior: "instant", inline: "center", block: "center" });
    await new Promise((r) => setTimeout(r, 450));
    const dataUrl = await chrome.tabs.captureVisibleTab(null, { format: "png" });
    const img = new Image();
    await new Promise((res, rej) => { img.onload = res; img.onerror = rej; img.src = dataUrl; });
    const r = c.screen.getBoundingClientRect();
    const k = img.width / window.innerWidth;
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(r.width * k); canvas.height = Math.round(r.height * k);
    canvas.getContext("2d").drawImage(img, r.left * k, r.top * k, r.width * k, r.height * k,
      0, 0, canvas.width, canvas.height);
    const a = document.createElement("a");
    a.href = canvas.toDataURL("image/png");
    a.download = `dualview-${c.device.id}-${c.landscape ? c.device.h : c.device.w}x${c.landscape ? c.device.w : c.device.h}.png`;
    a.click();
    notice("");
  } catch (e) {
    notice("Screenshot failed: " + (e.message || e) + " — make sure the device is fully visible, then try again.");
  }
}

// Synced scrolling across frames (best effort; needs optional site access to
// inject the helper into cross-origin frames — requested only on toggle).
async function injectSync() {
  try { await chrome.runtime.sendMessage({ type: "dv-inject-sync" }); } catch (e) {}
}
window.addEventListener("message", (e) => {
  if (!syncOn || !e.data || e.data.dv !== "scroll-report") return;
  cards.forEach((c) => {
    if (c.iframe.contentWindow && c.iframe.contentWindow !== e.source) {
      c.iframe.contentWindow.postMessage({ dv: "scroll", ratio: e.data.ratio }, "*");
    }
  });
});
// True Mobile Mode: frames get a real phone identity (see background.js).
async function mobileSession() {
  const first = cards.find((c) => c.device.type !== "desktop");
  const kind = first ? DV_MOBILE.kindForDevice(first.device) : "ios";
  try {
    return await chrome.runtime.sendMessage({
      type: "dv-mobile-session", kind, enabled: mobileMode,
      deviceId: first && first.device.id,
    });
  } catch (e) { return null; }
}
function paintMobileBtn() { $("mobileBtn").classList.toggle("on", mobileMode); }
$("mobileBtn").onclick = async () => {
  mobileMode = !mobileMode;
  paintMobileBtn();
  const { settings = {} } = await chrome.storage.local.get(["settings"]);
  await chrome.storage.local.set({ settings: { ...settings, mobileMode } });
  if (mobileMode) {
    const granted = await chrome.permissions.request({ origins: ["*://*/*"] }).catch(() => false);
    if (!granted) notice("True mobile mode needs site access (one Allow) — frames stay width-only until then. Nothing is collected.");
    else notice("");
  }
  await mobileSession();
  cards.forEach(loadCard); // reload frames with new identity
};
$("syncBtn").onclick = async () => {
  if (!syncOn) {
    const granted = await chrome.permissions.request({ origins: ["*://*/*"] });
    if (!granted) { notice("Sync scroll needs site access to talk to the frames. Nothing is collected or sent anywhere."); return; }
  }
  syncOn = !syncOn;
  $("syncBtn").classList.toggle("on", syncOn);
  if (syncOn) { notice(""); injectSync(); }
};

// Blocked-frame detection forwarded by background.
chrome.runtime.onMessage.addListener((msg) => {
  if (msg && msg.type === "dv-frame-blocked") {
    cards.forEach((c) => { if (c.iframe.src === msg.url) c.blocked.classList.add("show"); });
  }
});

// Add-device menu
function renderDeviceList(filter = "") {
  const list = $("deviceList");
  list.innerHTML = "";
  DV_DEVICES.filter((d) => (d.name + d.brand + d.type).toLowerCase().includes(filter.toLowerCase()))
    .forEach((d) => {
      const b = document.createElement("button");
      b.className = "devrow";
      b.innerHTML = `<span>${favourites.includes(d.id) ? "★ " : ""}${d.name}</span><small>${d.w}×${d.h} · ${d.type}</small>`;
      b.onclick = () => { addDevice(d); $("addMenu").hidden = true; };
      list.appendChild(b);
    });
}
$("addBtn").onclick = () => { $("addMenu").hidden = !$("addMenu").hidden; renderDeviceList($("deviceSearch").value); };
$("deviceSearch").addEventListener("input", (e) => renderDeviceList(e.target.value));
document.addEventListener("click", (e) => {
  if (!e.target.closest(".addwrap")) $("addMenu").hidden = true;
});
$("addCustom").onclick = () => {
  const w = parseInt($("cw").value, 10), h = parseInt($("ch").value, 10);
  if (!w || !h) { notice("Enter a custom width and height first."); return; }
  addDevice({ id: `custom-${w}x${h}`, name: `Custom ${w}×${h}`, w, h, dpr: 1, type: w < 600 ? "phone" : w < 1100 ? "tablet" : "desktop", brand: "Custom" });
  $("addMenu").hidden = true;
};
document.querySelectorAll("[data-preset]").forEach((b) => b.onclick = () => preset(b.dataset.preset));
$("zoom").addEventListener("change", () => cards.forEach(layoutCard));
$("rotateAll").onclick = () => cards.forEach((c) => { c.landscape = !c.landscape; layoutCard(c); });
$("reloadAll").onclick = () => cards.forEach(loadCard);
$("backdropBtn").onclick = () => document.body.classList.toggle("light");
$("urlForm").addEventListener("submit", (e) => { e.preventDefault(); loadAll($("url").value); });
window.addEventListener("resize", () => { if ($("zoom").value === "fit") cards.forEach(layoutCard); });

(async function init() {
  const store = await chrome.storage.local.get(["favourites", "settings"]);
  favourites = store.favourites || [];
  mobileMode = !store.settings || store.settings.mobileMode !== false;
  paintMobileBtn();
  const url = new URLSearchParams(location.search).get("url") || "";
  preset("trio");
  await mobileSession(); // identity before frames load the URL
  if (url) loadAll(url);
  else notice("Paste a website URL above — or open DualView from any page with the toolbar icon. Tip: localhost works too (e.g. localhost:3000).");
})();
