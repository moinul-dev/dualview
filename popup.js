const $ = (id) => document.getElementById(id);
let tabUrl = "", selected = "iphone-16";

async function init() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  tabUrl = (tab && tab.url) || "";
  $("url").textContent = tabUrl || "No page";
  $("url").title = tabUrl;
  const usable = /^https?:|^file:/.test(tabUrl);
  if (!usable) {
    $("overlay").disabled = true;
    $("overlay").textContent = "Open a website first, then use DualView";
  }
  const { settings = {}, recent = [], favourites = [] } =
    await chrome.storage.local.get(["settings", "recent", "favourites"]);
  selected = settings.defaultDevice || "iphone-16";
  $("sync").checked = settings.sync !== false;
  $("mobileMode").checked = settings.mobileMode !== false;
  refreshMobileButton();
  $("frameStyle").value = settings.frameStyle || "notch";

  const sel = $("defaultDevice");
  DV_DEVICES.forEach((d) => {
    const o = document.createElement("option");
    o.value = d.id; o.textContent = `${d.name} · ${d.w}×${d.h}`;
    sel.appendChild(o);
  });
  sel.value = selected;

  const quickIds = [...new Set([...favourites, ...recent,
    "iphone-16", "galaxy-s24-ultra", "pixel-9-pro", "iphone-se", "ipad-air"])].slice(0, 8);
  const chips = $("chips");
  quickIds.forEach((id) => {
    const d = DV_deviceById(id);
    const b = document.createElement("button");
    b.className = "chip" + (id === selected ? " on" : "");
    b.textContent = `${d.name.replace(/ \/.*/, "")} ${d.w}`;
    b.title = `${d.name} · ${d.w}×${d.h} · DPR ${d.dpr}`;
    b.onclick = () => {
      selected = id;
      chips.querySelectorAll(".chip").forEach((c) => c.classList.remove("on"));
      b.classList.add("on");
      save();
    };
    chips.appendChild(b);
  });
}
async function save() {
  await chrome.storage.local.set({
    settings: {
      defaultDevice: $("defaultDevice").value === selected ? selected : selected,
      sync: $("sync").checked, frameStyle: $("frameStyle").value,
      mobileMode: $("mobileMode").checked,
    },
  });
}
$("defaultDevice").addEventListener("change", (e) => { selected = e.target.value; save(); });
$("sync").addEventListener("change", save);
$("mobileMode").addEventListener("change", () => { save(); refreshMobileButton(); });
async function refreshMobileButton() {
  const granted = await chrome.permissions.contains({ origins: ["*://*/*"] }).catch(() => false);
  $("enableMobile").hidden = !($("mobileMode").checked && !granted);
}
async function ensureMobilePermission() {
  // User-gesture permission request: only when Mobile Mode is on.
  if (!$("mobileMode").checked) return;
  const granted = await chrome.permissions.contains({ origins: ["*://*/*"] }).catch(() => false);
  if (!granted) await chrome.permissions.request({ origins: ["*://*/*"] }).catch(() => false);
  refreshMobileButton();
}
$("enableMobile").onclick = ensureMobilePermission;
$("frameStyle").addEventListener("change", save);
$("overlay").onclick = async () => {
  await ensureMobilePermission();
  await save();
  await chrome.runtime.sendMessage({ type: "dv-toggle-overlay", deviceId: selected });
  window.close();
};
$("preview").onclick = async () => {
  await ensureMobilePermission();
  await save();
  await chrome.runtime.sendMessage({ type: "dv-open-preview", url: tabUrl });
  window.close();
};
$("window").onclick = async () => {
  const d = DV_deviceById(selected);
  await chrome.runtime.sendMessage({ type: "dv-open-window", url: tabUrl, width: d.w + 16, height: d.h + 90 });
  window.close();
};
init();
