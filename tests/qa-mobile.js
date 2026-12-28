// QA: True Mobile Mode — server UA header, JS identity, top frame untouched,
// toggle off restores desktop. Run: NODE_PATH=/tmp/dv-qa/node_modules node tests/qa-mobile.js
const { chromium } = require('playwright-core');
const http = require('http');
const fs = require('fs');
const EXT = process.env.HOME + '/workspace/dualview-extension';
const PROFILE = '/tmp/dv-mobile-profile';
const results = [];
const check = (name, ok, extra = '') => { results.push([name, !!ok]); console.log(ok ? 'PASS' : 'FAIL', name, extra); };

const seen = []; // {url, ua, secMobile, secPlatform}
const server = http.createServer((req, res) => {
  seen.push({ url: req.url, ua: req.headers['user-agent'] || '',
    secMobile: req.headers['sec-ch-ua-mobile'] || '', secPlatform: req.headers['sec-ch-ua-platform'] || '' });
  res.setHeader('content-type', 'text/html');
  if (req.url === '/demo') {
    return res.end(`<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1">
    <style>body{font-family:system-ui;margin:0;background:#0f172a;color:#fff}header{padding:28px;background:linear-gradient(135deg,#f59e0b,#ec4899)}
    h1{font-size:44px;margin:0}.grid{display:grid;grid-template-columns:repeat(3,1fr);gap:16px;padding:24px}
    .card{background:#1e293b;border-radius:16px;padding:22px;min-height:140px}.mode{font-weight:800;color:#fbbf24}
    @media(max-width:600px){.grid{grid-template-columns:1fr}h1{font-size:30px}.mode:after{content:" — MOBILE layout"}}
    @media(min-width:601px){.mode:after{content:" — DESKTOP layout"}}</style></head>
    <body><header><h1>Demo Store</h1><p class="mode">Responsive test page</p></header>
    <div class="grid">${'<div class="card"><h3>Product</h3><p>Resize me and watch the layout change.</p></div>'.repeat(6)}</div>
    ${'<p style="padding:0 24px">Scroll content line.</p>'.repeat(30)}</body></html>`);
  }
  res.end(`<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1">
  <style>body{font-family:system-ui;background:#111827;color:#fff;padding:20px}b{color:#fbbf24}</style></head>
  <body><h2>Echo page</h2><div id="out"></div><script>
  document.getElementById('out').innerHTML =
   '<p>UA: <b id="ua">'+navigator.userAgent+'</b></p>'+
   '<p>platform: <b id="platform">'+navigator.platform+'</b> touchPoints: <b id="mtp">'+navigator.maxTouchPoints+'</b>'+
   ' ontouchstart: <b id="ots">'+('ontouchstart' in window)+'</b></p>'+
   '<p>screen: <b id="screen">'+screen.width+'x'+screen.height+'</b> dpr: <b id="dpr">'+devicePixelRatio+'</b>'+
   ' coarse: <b id="coarse">'+matchMedia('(pointer: coarse)').matches+'</b></p>';
  </script></body></html>`);
});

async function launch() {
  return chromium.launchPersistentContext(PROFILE, {
    executablePath: process.env.HOME + '/.cache/ms-playwright/chromium-1260/chrome-linux64/chrome',
    headless: true,
    args: [`--disable-extensions-except=${EXT}`, `--load-extension=${EXT}`, '--no-sandbox'],
    viewport: { width: 1440, height: 900 },
  });
}

(async () => {
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const local = `http://127.0.0.1:${server.address().port}/echo`;
  fs.rmSync(PROFILE, { recursive: true, force: true });

  // First launch: learn extension id, then grant optional host permission in prefs.
  let ctx = await launch();
  let sw = ctx.serviceWorkers()[0] || await ctx.waitForEvent('serviceworker', { timeout: 10000 });
  const extId = new URL(sw.url()).host;
  await ctx.close();
  const prefPath = PROFILE + '/Default/Preferences';
  const prefs = JSON.parse(fs.readFileSync(prefPath, 'utf8'));
  const ext = prefs.extensions.settings[extId];
  for (const key of ['active_permissions', 'granted_permissions']) {
    ext[key] = ext[key] || {};
    ext[key].explicit_host = ['*://*/*', 'file:///*'];
    ext[key].scriptable_host = ['*://*/*', 'file:///*'];
  }
  fs.writeFileSync(prefPath, JSON.stringify(prefs));

  ctx = await launch();
  sw = ctx.serviceWorkers()[0] || await ctx.waitForEvent('serviceworker', { timeout: 10000 });
  const granted = await sw.evaluate(() => chrome.permissions.contains({ origins: ['*://*/*'] }));
  check('host permission granted in test profile', granted);

  const page = await ctx.newPage();
  const errors = [];
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto(local);
  const topUA = await page.evaluate(() => navigator.userAgent);
  check('top page desktop UA before overlay', !/iPhone|Android/.test(topUA), topUA.slice(0, 60));

  // Inject overlay exactly as background does (mobile identity applied first).
  seen.length = 0;
  const sender = await ctx.newPage();
  await sender.goto(`chrome-extension://${extId}/options.html`);
  await page.bringToFront();
  await sender.evaluate(() => chrome.runtime.sendMessage(
    { type: 'dv-toggle-overlay', deviceId: 'iphone-16-pro-max' }));
  await page.waitForTimeout(4000);
  const frameReq = seen.filter(r => r.url === '/echo').pop();
  check('server sees iPhone UA for phone frame', frameReq && /iPhone/.test(frameReq.ua), frameReq && frameReq.ua.slice(0, 70));
  check('no desktop client-hints on iPhone frame', frameReq && frameReq.secMobile === '' && frameReq.secPlatform === '',
    JSON.stringify(frameReq));

  const frames = page.frames().filter(f => f !== page.mainFrame());
  const inners = [];
  for (const f of frames) { try { inners.push(await f.evaluate(() => ({ iw: innerWidth, sw: screen.width }))); } catch (e) {} }
  console.log('frames inner/screen', JSON.stringify(inners));
  const inner = frames.length ? await frames[frames.length - 1].evaluate(() => ({
    ua: navigator.userAgent, platform: navigator.platform, mtp: navigator.maxTouchPoints,
    ots: 'ontouchstart' in window, sw: screen.width, dpr: devicePixelRatio,
    coarse: matchMedia('(pointer: coarse)').matches,
  })) : null;
  check('JS inside frame sees iPhone', inner && /iPhone/.test(inner.ua) && inner.platform === 'iPhone', JSON.stringify(inner));
  check('JS touch/screen/dpr/coarse', inner && inner.mtp === 5 && inner.ots && inner.sw === 440 && inner.dpr === 3 && inner.coarse,
    JSON.stringify(inner));
  const topAfter = await page.evaluate(() => navigator.userAgent);
  check('top page still desktop UA', topAfter === topUA);
  await page.screenshot({ path: EXT + '/screenshots/overlay-mobile-mode.png' });

  // Switch to Android device -> Android UA after reload.
  seen.length = 0;
  await page.evaluate(() => {
    const r = document.getElementById('dualview-overlay-host').shadowRoot;
    const sel = r.getElementById('device'); sel.value = 'galaxy-s24-ultra';
    sel.dispatchEvent(new Event('change'));
  });
  await page.waitForTimeout(2500);
  const androidReq = seen.filter(r => r.url === '/echo').pop();
  check('server sees Android UA after device switch', androidReq && /Android/.test(androidReq.ua), androidReq && androidReq.ua.slice(0, 70));
  check('Android client hints mobile ?1', androidReq && androidReq.secMobile === '?1', JSON.stringify(androidReq));

  // Toggle Mobile Mode OFF -> desktop UA returns.
  seen.length = 0;
  await page.evaluate(() => document.getElementById('dualview-overlay-host').shadowRoot.getElementById('mobile').click());
  await page.waitForTimeout(2500);
  const offReq = seen.filter(r => r.url === '/echo').pop();
  check('toggle OFF restores desktop UA', offReq && !/iPhone|Android/.test(offReq.ua), offReq && offReq.ua.slice(0, 70));

  // Toggle back ON.
  seen.length = 0;
  await page.evaluate(() => document.getElementById('dualview-overlay-host').shadowRoot.getElementById('mobile').click());
  await page.waitForTimeout(2500);
  const onReq = seen.filter(r => r.url === '/echo').pop();
  check('toggle ON restores mobile UA', onReq && /Android/.test(onReq.ua), onReq && onReq.ua.slice(0, 70));

  // Preview page frames also mobile.
  seen.length = 0;
  const prev = await ctx.newPage();
  await prev.setViewportSize({ width: 1600, height: 950 });
  await prev.goto(`chrome-extension://${extId}/preview.html?url=${encodeURIComponent(local)}`);
  await prev.waitForTimeout(3000);
  const prevReqs = seen.filter(r => r.url === '/echo');
  check('preview frames send mobile UA', prevReqs.length >= 3 && prevReqs.every(r => /iPhone|Android|iPad/.test(r.ua)),
    prevReqs.map(r => r.ua.slice(13, 30)).join(' | '));
  check('preview mobile button on', await prev.evaluate(() => document.getElementById('mobileBtn').classList.contains('on')));
  await prev.screenshot({ path: EXT + '/screenshots/preview-mobile-mode.png' });

  // Store hero screenshot: granted state (no banner), demo responsive page.
  const demo = await ctx.newPage();
  await demo.setViewportSize({ width: 1440, height: 900 });
  await demo.goto(local.replace('/echo', '/demo'));
  await page.bringToFront().catch(() => {});
  await demo.bringToFront();
  await sender.evaluate(() => chrome.runtime.sendMessage(
    { type: 'dv-toggle-overlay', deviceId: 'iphone-16' }));
  await demo.waitForTimeout(2500);
  await demo.screenshot({ path: EXT + '/screenshots/overlay-desktop.png' });

  const realErrors = errors.filter(e => !/favicon/.test(e));
  check('no console errors', realErrors.length === 0, realErrors.slice(0, 3).join(' | '));

  await ctx.close(); server.close();
  const failed = results.filter(r => !r[1]);
  console.log(`\n${results.length - failed.length}/${results.length} mobile-mode checks passed`);
  process.exit(failed.length ? 1 : 0);
})().catch(e => { console.error('TEST CRASH', e); process.exit(2); });
