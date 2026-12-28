// DualView True Mobile Mode config — shared by background/popup/preview/overlay.
// The phone frame sends a real mobile User-Agent (header + JS) so sites serve
// their mobile/app layout (e.g. Facebook/YouTube redirect www -> m. on their
// own when they see a mobile UA; verified with curl 2026-12-24, so DualView
// needs no redirect rules of its own and never touches security headers).
(function (global) {
  const UA = {
    ios: "Mozilla/5.0 (iPhone; CPU iPhone OS 18_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.2 Mobile/15E148 Safari/604.1",
    ipad: "Mozilla/5.0 (iPad; CPU OS 18_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.2 Mobile/15E148 Safari/604.1",
    android: "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36",
  };
  // Header edits for declarativeNetRequest (sub_frame document requests only,
  // scoped to the DualView tab — the user's main page stays desktop).
  function headersFor(kind) {
    if (kind === "android") {
      return [
        { header: "User-Agent", operation: "set", value: UA.android },
        { header: "Sec-CH-UA", operation: "set", value: '"Chromium";v="131", "Google Chrome";v="131", "Not_A Brand";v="24"' },
        { header: "Sec-CH-UA-Mobile", operation: "set", value: "?1" },
        { header: "Sec-CH-UA-Platform", operation: "set", value: '"Android"' },
        { header: "Sec-CH-UA-Model", operation: "set", value: '"Pixel 8"' },
      ];
    }
    // Safari sends no client hints — remove Chrome's so signals agree.
    return [
      { header: "User-Agent", operation: "set", value: UA[kind] || UA.ios },
      { header: "Sec-CH-UA", operation: "remove" },
      { header: "Sec-CH-UA-Mobile", operation: "remove" },
      { header: "Sec-CH-UA-Platform", operation: "remove" },
      { header: "Sec-CH-UA-Model", operation: "remove" },
    ];
  }
  function kindForDevice(d) {
    if (!d || d.type === "desktop") return null;
    if (d.brand === "Apple") return d.type === "tablet" ? "ipad" : "ios";
    if (["Samsung", "Google", "Android", "Microsoft"].includes(d.brand)) return "android";
    return d.w < 600 ? "ios" : "ipad"; // custom sizes
  }
  global.DV_MOBILE = { UA, headersFor, kindForDevice };
})(typeof self !== "undefined" ? self : this);
