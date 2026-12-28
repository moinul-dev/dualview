# DualView — Mobile & Desktop Preview (Chrome extension)

See any website on **mobile and desktop at the same time**. One click drops a
realistic phone frame on top of the page you are viewing — both layouts live,
no shrinking windows, no DevTools. Plus a full multi-device preview page
(phone + tablet + desktop side by side). 100% local: no login, no tracking,
no ads, free.

## Try it now (Load unpacked — 1 minute)

1. Open Chrome and go to `chrome://extensions`
2. Turn on **Developer mode** (top-right switch)
3. Click **Load unpacked** and choose this `dualview-extension` folder
4. Pin the **DualView** icon (puzzle-piece menu → pin)
5. Open any website → click the DualView icon → **Phone overlay on this page**

Shortcuts: `Alt+Shift+D` toggle overlay · `Alt+Shift+V` full preview.
Right-click any page/link for DualView menu entries.

## Features

**Phone overlay (like the video)**
- **True Mobile Mode (default ON)** — the phone frame is a real phone to the
  site, not just narrow: mobile User-Agent header + JS identity (touch,
  screen, DPR, coarse pointer), so Facebook/YouTube/Instagram load their
  mobile/app layout inside the frame (Reels full-screen) while your desktop
  page stays desktop. Toggle with the 📱 toolbar button. Needs one Allow for
  optional site access; without it, width-only mode still works.
- Realistic phone frame overlaid on the current page, same URL at mobile width, live
- Drag anywhere (grip/logo), resize (corner or −/+), minimise, close
- 19 phone/tablet presets in the switcher, rotate portrait/landscape, reload
- Sync scrolling with the desktop page (best effort — see limits)
- Frame styles: notch / punch-hole / minimal

**Full multi-device preview**
- Paste any URL (localhost works), presets: Responsive trio / Phones / Phone+tablet+desktop
- Add/remove devices, search the library, custom width×height
- Zoom (fit/50/75/100%), rotate all, reload all, synced scrolling toggle
- Dark/light backdrop, per-device screenshot (PNG download), favourites ★
- Per-device: rotate, reload, screenshot, open in device-sized window, remove

**Device library** — 24 presets with CSS-pixel sizes + DPR: iPhone 16 Pro Max/Pro/16/14/SE,
Galaxy S24 Ultra/S24/Z Fold, Pixel 9 Pro/8/7a, generic Android, iPad Pro/Air/mini,
Galaxy Tab, Surface Pro, laptop/desktop up to QHD. Favourites + recents saved locally.

**Popup + options** — current tab, quick device chips, overlay/preview/window actions,
default device, frame style, sync default. Keyboard shortcuts + context menu.

## Honest limits

- **Sites that block embedding** (X-Frame-Options / CSP `frame-ancestors` — e.g. Google,
  Facebook, banks) cannot load inside a frame. DualView detects this and shows a clear
  message with a one-click fallback: **open in a real device-sized popup window**, where
  the site loads normally. We deliberately do **not** strip security headers
  (some extensions do via declarativeNetRequest — that weakens site security and risks
  Web Store rejection; the window fallback is the safe route).
- **Sync scrolling** needs a small helper inside the frame. Same-origin and permitted
  frames sync; cross-origin frames sync after you approve the optional site-access
  prompt (only asked when you turn sync/screenshot on). Click/input sync is not mirrored.
- **Screenshot** captures the visible tab and crops the device — the device must be
  fully on screen; it asks for optional site access only when you click 📷.
- True Mobile Mode simulates a phone's **identity** (UA, touch, screen, DPR),
  not a real phone OS/browser engine, GPU or network. Some sites use extra
  signals (API calls from the frame still carry the desktop UA; only the frame
  document itself is mobile) and app-only layouts cannot be fully replicated.
  In the multi-device preview one identity applies per tab, so a desktop-size
  frame there also receives the mobile UA header (its wide layout usually
  still wins). Always do a final check on a real device.
- `chrome://`, Web Store and other internal pages cannot be overlaid (Chrome rule).
  `file://` pages need "Allow access to file URLs" in the extension details.

## Permissions (minimal, justified)

| Permission | Why |
|---|---|
| `activeTab` + `scripting` | Inject the phone overlay only on the tab you click on |
| `storage` | Settings, favourites, recents (local only) |
| `contextMenus` | Right-click DualView entries |
| `webNavigation` | Detect embedding-blocked frames to show the fallback message |
| `declarativeNetRequest` | Rewrite the User-Agent of phone-frame document requests only (True Mobile Mode); security headers are never touched |
| optional site access (`*://*/*`) | Only requested when you enable True Mobile Mode, sync scroll or screenshot; never on install |

No host permissions by default. No data collected, nothing leaves your browser.

## Competitor matrix (studied 2026-12-24)

Top responsive-preview extensions: **Responsive Viewer** (free, side-by-side, synced
scroll/click), **Mobile Simulator / Phone Simulator** (realistic frames, many devices,
screenshot/video, freemium), **Window Resizer / Viewport Resizer** (resize real window /
viewport presets). The video's product (Mobile View) does the one-click phone overlay.

| Feature | Responsive Viewer | Mobile Simulator | Window Resizer | DualView |
|---|---|---|---|---|
| Phone frame overlay on current page | – | ✅ | – | ✅ |
| Multi-device side by side | ✅ | some | – | ✅ |
| Synced scrolling | ✅ | – | – | ✅ (best effort) |
| Device presets + custom size | ✅ | ✅ (80+, freemium) | ✅ | ✅ 24 + custom, free |
| Rotate / zoom / reload all | ✅ | ✅ | – | ✅ |
| Screenshot device view | – | ✅ | – | ✅ PNG |
| Works on embedding-blocked sites | – | varies | ✅ (real window) | ✅ device-sized window fallback |
| Favourites / recents | – | ✅ | ✅ | ✅ |
| Keyboard shortcut + context menu | some | some | ✅ | ✅ |
| No login / no tracking / free | ✅ | freemium | ✅ | ✅ fully free |
| Touch gestures / mobile UA / throttling | – | ✅ | – | ✅ mobile UA + touch identity; no throttling |
| Video recording | – | ✅ (pro) | – | ❌ |

## Files

`manifest.json` (MV3) · `background.js` · `overlay.js` · `popup.*` · `preview.*` ·
`options.*` · `devices.js` · `icons/` · `screenshots/` · `promo/` ·
`dualview-extension.zip` (Web Store upload package, manifest at zip root)

Publishing: see `CHROME-WEB-STORE.md`. Privacy: see `PRIVACY.md`.
