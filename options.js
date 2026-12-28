const $ = (id) => document.getElementById(id);
(async () => {
  DV_DEVICES.forEach((d) => {
    const o = document.createElement("option");
    o.value = d.id; o.textContent = `${d.name} · ${d.w}×${d.h}`;
    $("defaultDevice").appendChild(o);
  });
  const { settings = {} } = await chrome.storage.local.get(["settings"]);
  $("defaultDevice").value = settings.defaultDevice || "iphone-16";
  $("frameStyle").value = settings.frameStyle || "notch";
  $("sync").checked = settings.sync !== false;
  $("mobileMode").checked = settings.mobileMode !== false;
  refreshMobileStatus();
})();
$("save").onclick = async () => {
  await chrome.storage.local.set({ settings: {
    defaultDevice: $("defaultDevice").value,
    frameStyle: $("frameStyle").value,
    sync: $("sync").checked,
    mobileMode: $("mobileMode").checked,
  }});
  $("msg").textContent = "Saved ✓";
};
$("clear").onclick = async () => {
  await chrome.storage.local.remove(["favourites", "recent"]);
  $("msg").textContent = "Favourites and recents cleared ✓";
};

async function refreshMobileStatus() {
  const granted = await chrome.permissions.contains({ origins: ["*://*/*"] }).catch(() => false);
  $("mobileStatus").textContent = granted
    ? "True mobile mode is ready: phone frames load the mobile/app layout (e.g. Facebook Reels full-screen), your desktop page stays desktop."
    : "Not allowed yet: without site access the phone frame is only narrow and sites like Facebook keep their desktop layout. Click Enable and Allow once.";
  $("enableMobile").hidden = granted;
}
$("enableMobile").onclick = async () => {
  await chrome.permissions.request({ origins: ["*://*/*"] }).catch(() => false);
  refreshMobileStatus();
};
