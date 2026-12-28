// DualView True Mobile Mode — MAIN-world script, runs at document_start in
// embedded frames only (never the top page). Makes JS see a phone: mobile
// userAgent/platform, touch, phone screen size, DPR, coarse pointer.
// Registered dynamically by background.js only while Mobile Mode is on and
// the user has granted optional site access. Every override fails safe.
(function (global) {
  global.__dvMobileMain = function (cfg) {
    try {
      if (window.top === window) return; // top page stays desktop, always
      if (window.innerWidth > 1024) return; // desktop-size frames stay desktop
      if (window.__dvMobileApplied) return;
      window.__dvMobileApplied = cfg.kind;
      const def = (obj, prop, value) => {
        try { Object.defineProperty(obj, prop, { value, configurable: true, enumerable: true }); } catch (e) {}
      };
      const nav = navigator;
      def(nav, "userAgent", cfg.ua);
      def(nav, "appVersion", cfg.ua.replace(/^Mozilla\//, ""));
      def(nav, "platform", cfg.platform);
      def(nav, "vendor", cfg.vendor);
      def(nav, "maxTouchPoints", 5);
      if (cfg.kind === "android") {
        def(nav, "userAgentData", {
          brands: [
            { brand: "Chromium", version: "131" },
            { brand: "Google Chrome", version: "131" },
            { brand: "Not_A Brand", version: "24" },
          ],
          mobile: true, platform: "Android",
          getHighEntropyValues: () => Promise.resolve({
            architecture: "", bitness: "", brands: [], fullVersionList: [],
            mobile: true, model: "Pixel 8", platform: "Android",
            platformVersion: "14.0.0", uaFullVersion: "131.0.0.0",
          }),
          toJSON: () => ({ brands: [], mobile: true, platform: "Android" }),
        });
      } else {
        def(nav, "userAgentData", undefined); // Safari has no UA-CH
      }
      try {
        if (!("ontouchstart" in window)) {
          Object.defineProperty(window, "ontouchstart", { value: null, configurable: true, writable: true });
        }
      } catch (e) {}
      // Live getters: screen always matches the current frame size,
      // even after device switch / rotate without a reload.
      const defGet = (obj, prop, get) => {
        try { Object.defineProperty(obj, prop, { get, configurable: true, enumerable: true }); } catch (e) {}
      };
      defGet(screen, "width", () => window.innerWidth);
      defGet(screen, "availWidth", () => window.innerWidth);
      defGet(screen, "height", () => window.innerHeight);
      defGet(screen, "availHeight", () => window.innerHeight);
      def(window, "devicePixelRatio", cfg.dpr);
      // Pointer/hover media queries report touch, like a phone.
      const origMatch = window.matchMedia.bind(window);
      window.matchMedia = function (query) {
        const q = String(query).toLowerCase().replace(/\s+/g, "");
        let forced = null;
        if (q.includes("(pointer:coarse)") || q.includes("(any-pointer:coarse)") ||
            q.includes("(hover:none)") || q.includes("(any-hover:none)")) forced = true;
        if (q.includes("(pointer:fine)") || q.includes("(any-pointer:fine)") ||
            q.includes("(hover:hover)") || q.includes("(any-hover:hover)")) forced = false;
        const mql = origMatch(query);
        if (forced === null) return mql;
        return {
          matches: forced, media: query, onchange: null,
          addListener() {}, removeListener() {},
          addEventListener() {}, removeEventListener() {},
          dispatchEvent() { return false; },
        };
      };
    } catch (e) { /* never break the previewed page */ }
  };
})(window);
