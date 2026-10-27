// Responsive audit. Usage (from any folder where `playwright` resolves):
//   BASE=http://localhost:3000 node responsive-audit.cjs
// Optional env: WIDTHS=320,360,390,414,768,1024,1280,1440,1920  OUT=./audit-out
//   CUSTOMER=email:password  ADMIN=email:password  ROUTES=/,/shop (override the list)
// Prints one line per route and writes audit.json plus screenshots into OUT.
//
// This checkout does not carry playwright as a dependency (by design: no new
// runtime deps). If `playwright` is not resolvable, the script falls back to a
// playwright-core install elsewhere on the machine and to the system Chrome.
const fs = require('fs');
function loadPlaywright() {
  try { return require('playwright'); } catch {}
  const candidates = [
    process.env.PLAYWRIGHT_PATH,
    '/tmp/opencode/audit-tools/node_modules/playwright-core'
  ].filter(Boolean);
  for (const p of candidates) {
    try { return require(p); } catch {}
  }
  throw new Error('No playwright / playwright-core found. Set PLAYWRIGHT_PATH.');
}
const { chromium } = loadPlaywright();
const BASE = process.env.BASE || 'http://localhost:3000';
const OUT = process.env.OUT || './audit-out';
const WIDTHS = (process.env.WIDTHS || '320,360,390,414,768,1024,1280,1440,1920').split(',').map(Number);
const PUBLIC = (process.env.ROUTES || '/,/shop,/shop/MB002,/collections,/communities,/communities/kajiado,/impact,/circle,/journal,/passports,/become-artisan,/cart,/checkout,/login,/register,/privacy,/story/MB001,/story/MB001/artisan,/story/MB001/culture,/story/MB001/impact,/story/MB001/rewards,/story/MB001/map,/story/MB001/share,/story/MB001/passport,/story/MB001/certificate').split(',');
const CUSTOMER_ROUTES = ['/account', '/account/orders', '/account/settings', '/account/wishlist'];
const ADMIN_ROUTES = ['/admin', '/admin/bracelets', '/admin/bracelets/new', '/admin/designs', '/admin/orders', '/admin/inventory', '/admin/stories', '/admin/impact', '/admin/settings'];

function measure() {
  const vw = window.innerWidth;
  const vis = (e) => { const r = e.getBoundingClientRect(); const s = getComputedStyle(e); return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && s.display !== 'none' && s.opacity !== '0'; };
  const clipped = (e) => { for (let p = e.parentElement; p && p !== document.body; p = p.parentElement) { const s = getComputedStyle(p); if (/(auto|scroll|hidden|clip)/.test(s.overflowX) && p.getBoundingClientRect().width <= vw + 1) return true; } return false; };
  const sel = (e) => (e.tagName.toLowerCase() + (e.id ? '#' + e.id : '') + (typeof e.className === 'string' && e.className ? '.' + e.className.trim().split(/\s+/).slice(0, 3).join('.') : '')).slice(0, 90);
  const off = [];
  document.querySelectorAll('body *').forEach((e) => { if (!vis(e)) return; const r = e.getBoundingClientRect(); if ((r.right > vw + 1 || r.left < -1) && !clipped(e) && getComputedStyle(e).position !== 'fixed') off.push([sel(e), Math.round(r.left), Math.round(r.right)]); });
  const small = [];
  document.querySelectorAll('a[href],button,input:not([type=hidden]),select,textarea,[role=button],summary').forEach((e) => {
    if (!vis(e)) return;
    // A skip link is 1×1 until focused; it is not a touch target.
    if (e.classList.contains("sr-only-focusable")) return;
    // A checkbox's real target is the whole label that wraps it.
    const t = (e.matches('input[type="checkbox"],input[type="radio"]') && e.closest("label")) || e;
    const r = t.getBoundingClientRect();
    if (r.height < 44 || r.width < 44) small.push([sel(e), Math.round(r.width), Math.round(r.height), (e.textContent || "").trim().slice(0, 24)]);
  });
  let tiny = 0; const tinySamples = [];
  document.querySelectorAll('body *').forEach((e) => { if (!vis(e)) return; if (![...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim().length > 1)) return; const fs = parseFloat(getComputedStyle(e).fontSize); if (fs < 12) { tiny++; if (tinySamples.length < 3) tinySamples.push([sel(e), fs, e.textContent.trim().slice(0, 24)]); } });
  const smallInputs = [...document.querySelectorAll('input:not([type=hidden]):not([type=checkbox]):not([type=radio]),select,textarea')].filter((e) => vis(e) && parseFloat(getComputedStyle(e).fontSize) < 16).length;
  return { vw, overflow: document.documentElement.scrollWidth - vw, off: off.slice(0, 5), offCount: off.length, small: small.slice(0, 4), smallCount: small.length, tiny, tinySamples, smallInputs, height: document.documentElement.scrollHeight, viewportMeta: !!document.querySelector('meta[name=viewport]') };
}

async function login(ctx, cred) {
  const [email, pw] = cred.split(':');
  const p = await ctx.newPage();
  await p.goto(BASE + '/login', { waitUntil: 'load', timeout: 90000 });
  await p.fill('input[name=email]', email); await p.fill('input[name=password]', pw);
  await Promise.all([p.waitForNavigation({ timeout: 90000 }).catch(() => {}), p.click('button[type=submit]')]);
  await p.close();
}

async function run(routes, ctx, label, out) {
  for (const path of routes) {
    const rec = { path, label, widths: {} };
    for (const w of WIDTHS) {
      const page = await ctx.newPage();
      await page.setViewportSize({ width: w, height: 800 });
      try {
        const resp = await page.goto(BASE + path, { waitUntil: 'load', timeout: 90000 });
        await page.waitForTimeout(900);
        await page.addStyleTag({ content: 'article,section{opacity:1!important}' }).catch(() => {});
        const m = await page.evaluate(measure); m.status = resp && resp.status();
        rec.widths[w] = m;
        if ([390, 768, 1440].includes(w)) await page.screenshot({ path: `${OUT}/${label}${path.replace(/\W+/g, '_')}-${w}.png`, fullPage: true });
      } catch (e) { rec.widths[w] = { error: String(e).slice(0, 80) }; }
      await page.close();
    }
    out.push(rec);
    const g = (w) => (rec.widths[w] && rec.widths[w].overflow) ?? '?';
    const r = rec.widths[390] || {};
    console.log(path.padEnd(32), 'overflow px 320/390/768:', [320, 390, 768].map(g).join('/'), '| offscreen@390', r.offCount, '| taps<44@390', r.smallCount, '| text<12px@390', r.tiny, '| inputs<16px@390', r.smallInputs, '| height@390', r.height);
  }
}

async function cartContext(ctx) {
  const ids = (process.env.CART_IDS || '').split(',').filter(Boolean);
  if (ids.length) {
    await ctx.addCookies([{
      name: 'ma_cart',
      value: encodeURIComponent(JSON.stringify(ids)),
      domain: new URL(BASE).hostname,
      path: '/'
    }]);
  }
  return ctx;
}

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const b = await chromium.launch({ executablePath: process.env.CHROME_PATH || '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  const out = [];
  await run(PUBLIC, await cartContext(await b.newContext()), 'pub', out);
  if (process.env.CUSTOMER) { const c = await cartContext(await b.newContext()); await login(c, process.env.CUSTOMER); await run(CUSTOMER_ROUTES, c, 'cust', out); }
  if (process.env.ADMIN) { const c = await b.newContext(); await login(c, process.env.ADMIN); await run(ADMIN_ROUTES, c, 'adm', out); }
  fs.writeFileSync(`${OUT}/audit.json`, JSON.stringify(out, null, 1));
  await b.close();
})();
