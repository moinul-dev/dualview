// DualView background service worker — no tracking, no network calls.
importScripts("devices.js", "mobile-config.js");
const PREVIEW = "preview.html";

/* ---------- True Mobile Mode ----------
   Phone frames must look like a real phone to the site, not just be narrow:
   1) declarativeNetRequest session rule per DualView tab rewrites the
      User-Agent (+ client hints) of sub_frame document requests only, so
      the user's main page stays desktop while the phone frame gets the
      mobile/app layout (Facebook/YouTube then redirect www -> m. themselves).
   2) A MAIN-world document_start script (mobile-main-*.js) makes JS inside
      frames see a phone (navigator, touch, screen, DPR, coarse pointer).
   Both need the optional all-sites access, requested from a user
   gesture (popup / preview / options). Without it DualView still works in
   width-only mode. Nothing is collected or sent anywhere. */
const mobileSessions = new Map(); // tabId -> kind ("ios" | "android" | "ipad")
let registeredKind = null;

async function getSettings() {
  const { settings = {} } = await chrome.storage.local.get(["settings"]);
  return settings;
}
async function hasSiteAccess() {
  try { return await chrome.permissions.contains({ origins: ["*://*/*"] }); }
  catch (e) { return false; }
}
function ruleIdForTab(tabId) { return 100000 + tabId; }

async function syncMainScript() {
  const settings = await getSettings();
  const kinds = [...mobileSessions.values()];
  const want = settings.mobileMode !== false && kinds.length && await hasSiteAccess()
    ? kinds[kinds.length - 1] : null;
  if (want === registeredKind) return;
  try {
    const existing = await chrome.scripting.getRegisteredContentScripts({ ids: ["dv-mobile-main"] });
    if (existing.length) await chrome.scripting.unregisterContentScripts({ ids: ["dv-mobile-main"] });
  } catch (e) {}
  registeredKind = null;
  if (!want) return;
  try {
    await chrome.scripting.registerContentScripts([{
      id: "dv-mobile-main",
      matches: ["<all_urls>"],
      allFrames: true,
      runAt: "document_start",
      world: "MAIN",
      persistAcrossSessions: false,
      js: ["mobile-main-core.js", `mobile-main-${want}.js`],
    }]);
    registeredKind = want;
  } catch (e) { /* no site access yet — width-only mode */ }
}

// Apply (or remove) mobile identity for one tab. Returns {active, granted}.
async function applyMobile(tabId, kind, enabled) {
  const settings = await getSettings();
  const on = enabled !== false && settings.mobileMode !== false && !!kind;
  const granted = await hasSiteAccess();
  if (on && granted) mobileSessions.set(tabId, kind);
  else mobileSessions.delete(tabId);
  try {
    await chrome.declarativeNetRequest.updateSessionRules({
      removeRuleIds: [ruleIdForTab(tabId)],
      addRules: on && granted ? [{
        id: ruleIdForTab(tabId),
        priority: 1,
        action: { type: "modifyHeaders", requestHeaders: DV_MOBILE.headersFor(kind) },
        condition: { tabIds: [tabId], resourceTypes: ["sub_frame"] },
      }] : [],
    });
  } catch (e) { /* DNR unavailable — JS identity may still apply */ }
  await syncMainScript();
  return { active: on && granted, granted, mobileMode: settings.mobileMode !== false };
}
async function mobileKindForSettings(deviceId) {
  const settings = await getSettings();
  const device = DV_deviceById(deviceId || settings.defaultDevice || "iphone-16");
  return DV_MOBILE.kindForDevice(device) || "ios";
}
chrome.tabs.onRemoved.addListener((tabId) => {
  if (mobileSessions.delete(tabId)) syncMainScript();
});
chrome.permissions.onRemoved.addListener(() => syncMainScript());

async function injectOverlay(tabId) {
  await chrome.scripting.executeScript({
    target: { tabId }, files: ["devices.js", "mobile-config.js", "overlay.js"],
  });
}
async function toggleOverlay(tab, deviceId) {
  if (!tab || !tab.id || !/^https?:|^file:/.test(tab.url || "")) return;
  // Mobile identity first, so the frame's very first request is already mobile.
  await applyMobile(tab.id, await mobileKindForSettings(deviceId), true);
  try { await injectOverlay(tab.id); } catch (e) { /* chrome:// etc — nothing to do */ }
}
async function openPreview(url) {
  const target = chrome.runtime.getURL(PREVIEW) + (url ? "?url=" + encodeURIComponent(url) : "");
  await chrome.tabs.create({ url: target });
}
async function openDeviceWindow(url, width, height) {
  await chrome.windows.create({
    url, type: "popup",
    width: Math.round(Math.min(Math.max(width || 409, 320), 1600)),
    height: Math.round(Math.min(Math.max(height || 942, 480), 1400)),
  });
}

// Sync helper injected into sub-frames (best effort: same-origin / permitted frames).
function dvSyncHelper() {
  if (window.__dvSyncHelper) return;
  window.__dvSyncHelper = true;
  let applying = false;
  addEventListener("scroll", () => {
    if (applying) return;
    const max = document.documentElement.scrollHeight - innerHeight;
    parent.postMessage({ dv: "scroll-report", ratio: max > 0 ? scrollY / max : 0 }, "*");
  }, { passive: true });
  addEventListener("message", (e) => {
    if (!e.data || e.data.dv !== "scroll") return;
    const max = document.documentElement.scrollHeight - innerHeight;
    applying = true;
    scrollTo(0, e.data.ratio * max);
    setTimeout(() => (applying = false), 60);
  });
}

chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.create({
    id: "dv-overlay", title: "DualView: phone overlay on this page", contexts: ["page"],
  });
  chrome.contextMenus.create({
    id: "dv-preview", title: "DualView: open multi-device preview", contexts: ["page", "link"],
  });
  chrome.contextMenus.create({
    id: "dv-window", title: "DualView: open in phone-sized window", contexts: ["page", "link"],
  });
});
chrome.contextMenus.onClicked.addListener(async (info, tab) => {
  const url = info.linkUrl || (tab && tab.url);
  if (info.menuItemId === "dv-overlay") toggleOverlay(tab);
  if (info.menuItemId === "dv-preview") openPreview(url);
  if (info.menuItemId === "dv-window" && url) openDeviceWindow(url, 409, 942);
});
chrome.commands.onCommand.addListener(async (command) => {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (command === "toggle-overlay") toggleOverlay(tab);
  if (command === "open-preview") openPreview(tab && tab.url);
});

// Detect embedding-blocked frames (X-Frame-Options / CSP) and tell the page.
chrome.webNavigation.onErrorOccurred.addListener((d) => {
  if (d.frameId === 0) return;
  if (/ERR_BLOCKED_BY_RESPONSE|ERR_BLOCKED_BY_CSP/.test(d.error || "")) {
    chrome.tabs.sendMessage(d.tabId, { type: "dv-frame-blocked", url: d.url }).catch(() => {});
  }
});

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  (async () => {
    if (msg.type === "dv-mobile-session") {
      // Overlay/preview reports its device + toggle; sender tab is the session.
      const tabId = sender.tab && sender.tab.id;
      if (!tabId) { sendResponse({ ok: false }); return; }
      const kind = msg.kind || await mobileKindForSettings(msg.deviceId);
      sendResponse({ ok: true, ...(await applyMobile(tabId, kind, msg.enabled !== false)) });
    } else if (msg.type === "dv-mobile-status") {
      const settings = await getSettings();
      sendResponse({ ok: true, mobileMode: settings.mobileMode !== false, granted: await hasSiteAccess() });
    } else if (msg.type === "dv-open-options") {
      await chrome.runtime.openOptionsPage(); sendResponse({ ok: true });
    } else if (msg.type === "dv-toggle-overlay") {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      await toggleOverlay(tab, msg.deviceId);
      if (msg.deviceId && tab) {
        setTimeout(() => chrome.tabs.sendMessage(tab.id, { type: "dv-set-device", deviceId: msg.deviceId }).catch(() => {}), 250);
      }
      sendResponse({ ok: true });
    } else if (msg.type === "dv-open-preview") {
      await openPreview(msg.url); sendResponse({ ok: true });
    } else if (msg.type === "dv-open-window") {
      await openDeviceWindow(msg.url, msg.width, msg.height); sendResponse({ ok: true });
    } else if (msg.type === "dv-inject-sync") {
      const tabId = sender.tab && sender.tab.id;
      if (tabId) {
        try {
          await chrome.scripting.executeScript({
            target: { tabId, allFrames: true }, func: dvSyncHelper,
          });
        } catch (e) { /* cross-origin frames may refuse — sync is best effort */ }
      }
      sendResponse({ ok: true });
    } else if (msg.type === "dv-recent") {
      const { recent = [] } = await chrome.storage.local.get(["recent"]);
      const next = [msg.deviceId, ...recent.filter((x) => x !== msg.deviceId)].slice(0, 6);
      await chrome.storage.local.set({ recent: next });
      sendResponse({ ok: true });
    }
  })();
  return true;
});

