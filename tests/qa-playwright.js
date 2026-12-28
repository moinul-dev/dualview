const { chromium } = require('playwright-core');
const http = require('http');
const fs = require('fs');
const EXT = process.env.HOME + '/workspace/dualview-extension';
const SHOTS = EXT + '/screenshots';
const results = [];
const check = (name, ok, extra='') => { results.push([name, !!ok, extra]); console.log((ok?'PASS':'FAIL'), name, extra); };

const page_html = `<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1">
<style>body{font-family:system-ui;margin:0;background:#0f172a;color:#fff}header{padding:28px;background:linear-gradient(135deg,#f59e0b,#ec4899)}
h1{font-size:44px;margin:0}.grid{display:grid;grid-template-columns:repeat(3,1fr);gap:16px;padding:24px}
.card{background:#1e293b;border-radius:16px;padding:22px;min-height:140px}.mode{font-weight:800;color:#fbbf24}
@media(max-width:600px){.grid{grid-template-columns:1fr}h1{font-size:30px}.mode:after{content:" — MOBILE layout"}}
@media(min-width:601px){.mode:after{content:" — DESKTOP layout"}}</style></head>
<body><header><h1>Demo Store</h1><p class="mode">Responsive test page</p></header>
<div class="grid">${'<div class="card"><h3>Product</h3><p>Resize me and watch the layout change.</p></div>'.repeat(6)}</div>
${'<p style="padding:0 24px">Scroll content line.</p>'.repeat(30)}</body></html>`;

(async () => {
  const server = http.createServer((req,res)=>{res.setHeader('content-type','text/html');res.end(page_html);});
  await new Promise(r=>server.listen(0,'127.0.0.1',r));
  const port = server.address().port;
  const local = `http://127.0.0.1:${port}/`;
  const cubeServer = http.createServer((req,res)=>{
    const path = require('path'), fsx = require('fs');
    let f = path.join(process.env.HOME,'workspace/cube-solver-app', req.url==='/'?'index.html':req.url.split('?')[0]);
    fsx.readFile(f,(e,d)=>{ if(e){res.statusCode=404;res.end('nf');}
      else { res.setHeader('content-type', f.endsWith('.js')?'text/javascript':f.endsWith('.css')?'text/css':f.endsWith('.png')?'image/png':'text/html'); res.end(d);} });
  });
  await new Promise(r=>cubeServer.listen(0,'127.0.0.1',r));
  const cubeLocal = `http://127.0.0.1:${cubeServer.address().port}/`;
  const ctx = await chromium.launchPersistentContext('/tmp/dv-test/profile', {
    executablePath: process.env.HOME + '/.cache/ms-playwright/chromium-1260/chrome-linux64/chrome',
    headless: true,
    proxy: (() => { try { const u = new URL(process.env.https_proxy);
      return { server: `${u.protocol}//${u.host}`, username: decodeURIComponent(u.username),
               password: decodeURIComponent(u.password), bypass: '127.0.0.1,localhost' };
    } catch { return undefined; } })(),
    args: [`--disable-extensions-except=${EXT}`, `--load-extension=${EXT}`, '--no-sandbox'],
    viewport: { width: 1440, height: 900 },
  });
  const errors = [];
  ctx.on('page', p => p.on('console', m => { if (m.type()==='error') errors.push(m.text()); }));
  let sw = ctx.serviceWorkers()[0];
  if (!sw) sw = await ctx.waitForEvent('serviceworker', { timeout: 10000 });
  const extId = new URL(sw.url()).host;
  check('extension loaded, service worker running', !!extId, extId);

  // --- Overlay on local responsive page (inject files as background would) ---
  const page = await ctx.newPage();
  page.on('console', m => { if (m.type()==='error') errors.push('overlay: '+m.text()); });
  await page.goto(local);
  await page.addScriptTag({ path: EXT + '/devices.js' });
  await page.addScriptTag({ path: EXT + '/overlay.js' });
  await page.waitForTimeout(1200);
  const overlayInfo = await page.evaluate(() => {
    const host = document.getElementById('dualview-overlay-host');
    if (!host) return null;
    const r = host.shadowRoot;
    const f = r.getElementById('frame');
    return { w: f.style.width, h: f.style.height, size: r.getElementById('size').textContent,
             devices: r.getElementById('device').options.length };
  });
  check('overlay phone frame injected', overlayInfo && overlayInfo.w === '393px', JSON.stringify(overlayInfo));
  await page.screenshot({ path: SHOTS + '/overlay-desktop.png' });

  // device switch -> width changes
  await page.evaluate(() => {
    const r = document.getElementById('dualview-overlay-host').shadowRoot;
    const sel = r.getElementById('device'); sel.value = 'iphone-se';
    sel.dispatchEvent(new Event('change'));
  });
  await page.waitForTimeout(300);
  let w = await page.evaluate(() => document.getElementById('dualview-overlay-host').shadowRoot.getElementById('frame').style.width);
  check('overlay device switch changes width to 375', w === '375px', w);
  // rotate
  await page.evaluate(() => document.getElementById('dualview-overlay-host').shadowRoot.getElementById('rotate').click());
  await page.waitForTimeout(300);
  w = await page.evaluate(() => document.getElementById('dualview-overlay-host').shadowRoot.getElementById('frame').style.width);
  check('overlay rotate -> landscape width 667', w === '667px', w);
  await page.evaluate(() => document.getElementById('dualview-overlay-host').shadowRoot.getElementById('rotate').click());
  // drag toolbar
  const box = await page.evaluate(() => {
    const r = document.getElementById('dualview-overlay-host').getBoundingClientRect();
    return { x: r.x, y: r.y };
  });
  const grip = await page.evaluate(() => {
    const r = document.getElementById('dualview-overlay-host').shadowRoot.getElementById('grip').getBoundingClientRect();
    return { x: r.x + r.width/2, y: r.y + r.height/2 };
  });
  await page.mouse.move(grip.x, grip.y); await page.mouse.down();
  await page.mouse.move(box.x - 220, box.y + 90, { steps: 8 }); await page.mouse.up();
  const box2 = await page.evaluate(() => {
    const r = document.getElementById('dualview-overlay-host').getBoundingClientRect();
    return { x: r.x, y: r.y };
  });
  check('overlay drag moves phone', Math.abs(box2.x - box.x) > 100, JSON.stringify({box, box2}));
  await page.screenshot({ path: SHOTS + '/overlay-dragged.png' });
  // close
  await page.evaluate(() => document.getElementById('dualview-overlay-host').shadowRoot.getElementById('close').click());
  check('overlay close removes frame', await page.evaluate(() => !document.getElementById('dualview-overlay-host')));

  // --- Overlay on live CubeSolve ---
  await page.goto(cubeLocal, { waitUntil: 'domcontentloaded', timeout: 30000 });
  await page.addScriptTag({ path: EXT + '/devices.js' });
  await page.addScriptTag({ path: EXT + '/overlay.js' });
  await page.waitForTimeout(2500);
  check('overlay on CubeSolve site (local copy; live URL proxy-blocked in headless)', await page.evaluate(() => !!document.getElementById('dualview-overlay-host')));
  await page.screenshot({ path: SHOTS + '/overlay-cubesolve.png' });

  // --- Popup ---
  const pop = await ctx.newPage();
  pop.on('console', m => { if (m.type()==='error') errors.push('popup: '+m.text()); });
  await pop.setViewportSize({ width: 372, height: 640 });
  await pop.goto(`chrome-extension://${extId}/popup.html`);
  await pop.waitForTimeout(700);
  check('popup renders chips + buttons', await pop.evaluate(() =>
    document.querySelectorAll('.chip').length >= 4 && !!document.getElementById('overlay')));
  await pop.screenshot({ path: SHOTS + '/popup.png' });

  // --- Preview page, local URL, trio ---
  const prev = await ctx.newPage();
  prev.on('console', m => { if (m.type()==='error') errors.push('preview: '+m.text()); });
  await prev.setViewportSize({ width: 1600, height: 950 });
  await prev.goto(`chrome-extension://${extId}/preview.html?url=${encodeURIComponent(local)}`);
  await prev.waitForTimeout(1800);
  check('preview trio = 3 devices', await prev.evaluate(() => document.querySelectorAll('.device').length) === 3);
  const frameWidths = await prev.evaluate(() =>
    [...document.querySelectorAll('.device iframe')].map(f => f.style.width));
  check('preview frame widths 393/820/1280', JSON.stringify(frameWidths) === JSON.stringify(['393px','820px','1280px']), frameWidths.join(','));
  await prev.screenshot({ path: SHOTS + '/preview-trio.png' });

  // add device via menu + search
  await prev.click('#addBtn');
  await prev.fill('#deviceSearch', 'pixel');
  await prev.waitForTimeout(300);
  await prev.evaluate(() => document.querySelector('#deviceList .devrow').click());
  await prev.waitForTimeout(600);
  check('preview add device (Pixel) -> 4', await prev.evaluate(() => document.querySelectorAll('.device').length) === 4);
  // rotate all
  await prev.click('#rotateAll'); await prev.waitForTimeout(400);
  const rw = await prev.evaluate(() => document.querySelector('.device iframe').style.width);
  check('preview rotate all -> first frame landscape', rw === '852px', rw);
  await prev.click('#rotateAll');
  // custom device
  await prev.click('#addBtn');
  await prev.fill('#cw', '500'); await prev.fill('#ch', '900');
  await prev.click('#addCustom'); await prev.waitForTimeout(500);
  check('preview custom device -> 5', await prev.evaluate(() => document.querySelectorAll('.device').length) === 5);
  await prev.screenshot({ path: SHOTS + '/preview-multi.png' });

  // preview with CubeSolve live
  await prev.goto(`chrome-extension://${extId}/preview.html?url=${encodeURIComponent(cubeLocal)}`);
  await prev.waitForTimeout(3500);
  await prev.screenshot({ path: SHOTS + '/preview-cubesolve.png' });
  check('preview loads cubesolve in frames', await prev.evaluate(() =>
    [...document.querySelectorAll('.device iframe')].every(f => f.src.startsWith('http://127.0.0.1'))));

  // options page
  const opt = await ctx.newPage();
  await opt.goto(`chrome-extension://${extId}/options.html`);
  await opt.waitForTimeout(500);
  check('options page renders', await opt.evaluate(() => document.getElementById('defaultDevice').options.length > 20));

  const realErrors = errors.filter(e => !/favicon|ERR_BLOCKED_BY_CLIENT/.test(e));
  check('no console errors', realErrors.length === 0, realErrors.slice(0,4).join(' | '));

  await ctx.close(); server.close(); cubeServer.close();
  const failed = results.filter(r => !r[1]);
  console.log(`\n${results.length - failed.length}/${results.length} checks passed`);
  process.exit(failed.length ? 1 : 0);
})().catch(e => { console.error('TEST CRASH', e); process.exit(2); });
