# Chrome Web Store pack — DualView

**Before publishing:** Chrome Web Store developer registration is a **one-time $5**
fee paid to Google (only when Moinul decides to publish — building/testing is free).
Upload `dualview-extension.zip`. Category: **Developer Tools**. Language: English.

## Title (≤75 chars)
DualView — Mobile & Desktop Preview

## Short description (≤132 chars)
Preview any website on mobile and desktop together. True mobile mode, phone overlay, multi-device view. No login, no tracking.

## Full description (ready to paste)
See your website on mobile and desktop at the same time — without shrinking windows or opening DevTools.

One click drops a realistic phone frame right on top of the page you are viewing. The desktop layout stays visible around it while the mobile layout runs live inside the phone. Drag it anywhere, switch devices, rotate it, resize it.

Need every breakpoint at once? Open the full preview: phone, tablet and desktop side by side, with synced scrolling, zoom, rotate-all and per-device screenshots.

FEATURES
• True Mobile Mode: the phone frame loads the real mobile/app layout (Facebook, YouTube, Instagram Reels full-screen), not a squeezed desktop page — your desktop stays desktop
• One-click phone overlay on any page (Alt+Shift+D)
• Full multi-device preview page (Alt+Shift+V) — paste any URL, localhost works
• 24 device presets: iPhone, Galaxy, Pixel, iPad, tablets, laptop, desktop + custom sizes
• Synced scrolling between views
• Rotate, zoom (fit/50/75/100%), reload all, dark/light backdrop
• Screenshot any device view as PNG
• Favourites and recent devices
• Right-click menu entries
• Sites that block embedding open in a real device-sized window instead

PRIVATE BY DESIGN
No login. No account. No tracking. No analytics. No ads. Everything runs locally in your browser, and DualView asks for site access only if you turn on True Mobile Mode, sync scrolling or take a screenshot.

Free forever. Built for developers, designers, QA testers and anyone who checks how a site looks on a phone.

## Privacy answers (Web Store form)
- Single purpose: "Preview websites at mobile/tablet/desktop viewport sizes."
- Data collection: **None.** No personal data, no browsing history, no analytics.
- Remote code: **None.** All code is in the package.
- Privacy policy URL: https://cubesolve-01p.pages.dev/dualview-privacy (live, verified 200 on 2026-12-24)

## Permission justifications (ready to paste)
- `activeTab` + `scripting`: inject the phone-frame overlay into the current tab only when the user clicks the extension.
- `storage`: save settings, favourite and recent devices locally.
- `contextMenus`: right-click shortcuts to open the overlay/preview.
- `webNavigation`: detect when a site blocks embedding (X-Frame-Options/CSP) so DualView can show a helpful fallback message.
- `declarativeNetRequest`: rewrite the User-Agent (and client hints) of preview-frame document requests only, scoped to the DualView tab, so sites serve their mobile layout inside the phone frame. Security headers (X-Frame-Options/CSP) are never modified.
- Optional host access (`*://*/*`): requested only when the user enables True Mobile Mode (so the frame identity script can run in preview frames), synced scrolling or captures a screenshot. Never requested on install, never used for data collection.

## Screenshots to upload (store-ready 1280×800 copies are in publish-pack/screenshots/, originals in screenshots/)
1. `overlay-desktop.png` — phone overlay on a desktop page (hero shot)
2. `overlay-cubesolve.png` — overlay on a real site
3. `preview-trio.png` — phone + tablet + desktop side by side
4. `preview-cubesolve.png` — multi-device preview of a real site
5. `popup.png` — popup UI (crop/pad to store size if needed)
Promo tiles: `promo/promo-small-440x280.png`, `promo/promo-marquee-1400x560.png`.
Store icon: `icons/icon-128.png`.

## Review notes for Google (paste in "Notes for reviewers")
DualView previews the current page at device viewport sizes. Click the toolbar icon on any website and choose "Phone overlay on this page", or "Full multi-device preview". No account or test credentials needed. Optional host permission is requested only for True Mobile Mode / synced scrolling / screenshot features. Sites that block embedding show a fallback to open a device-sized window; no security headers are modified — only the User-Agent of frame document requests is set to a mobile one, in the DualView tab only.
