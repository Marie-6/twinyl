// Twinyl — UI interaction demo (fast cut). Records one real shopper flow with Playwright.
// Same steps as the first recording, with pauses about half as long.
// Home → Jazz → Kind of Blue → Used copies → add a graded copy → cart → checkout.
import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const url = process.argv[2] || pathToFileURL('/Users/marie/Desktop/homework/UI_UX/Twinyl — prototype/index.html').href;
const out = path.resolve('documentation', 'interaction-' + Date.now());
fs.mkdirSync(out, { recursive: true });
const viewport = { width: 1440, height: 900 };
const report = { project: url, viewport, input: 'Real controls only: mouse clicks, wheel scrolling and typing. No page code changed.', checks: [], errors: [], marks: [] };

const browser = await chromium.launch();
const context = await browser.newContext({ viewport, deviceScaleFactor: 1, recordVideo: { dir: out, size: viewport } });
const page = await context.newPage();
page.on('pageerror', e => report.errors.push(String(e)));
const t0 = Date.now();
const mark = name => report.marks.push([name, +((Date.now() - t0) / 1000).toFixed(2)]);
const K = 0.5; // pace: 1 = the first take
const wait = ms => page.waitForTimeout(Math.round(ms * K));
let shot = 0;
const still = async name => page.screenshot({ path: path.join(out, `0${++shot}-${name}.png`) });
const check = (name, pass, detail) => report.checks.push({ name, pass: !!pass, detail });

// Move the pointer visibly to an element, then click it.
// Wheel-scroll (visibly) until the element sits near y on screen.
async function into(loc, y = 420) {
  await loc.waitFor({ state: 'visible' });
  const b = await loc.boundingBox();
  const dy = b.y + b.height / 2 - y;
  if (b.y < 80 || b.y + b.height > viewport.height - 40 || Math.abs(dy) > 0 && y !== 420) await scroll(dy, Math.max(6, Math.round(Math.abs(dy) / 45)), 22);
  await wait(250);
}
async function go(loc, opts = {}) {
  await into(loc, opts.y ?? 420);
  const b = await loc.boundingBox();
  await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2, { steps: 10 });
  await wait(opts.hover ?? 350);
  await loc.click();
}
async function scroll(dy, steps = 12, pause = 40) {
  for (let i = 0; i < steps; i++) { await page.mouse.wheel(0, dy / steps); await wait(pause); }
}
const cartCount = () => page.locator('[data-cartn]').locator('visible=true').first().textContent();

try {
  await page.goto(url + '#home', { waitUntil: 'networkidle' });
  await page.mouse.move(700, 450);
  await wait(400); mark('home');
  await wait(2400);
  await still('home');
  const before = (await cartCount()).trim();
  report.cartBefore = before;

  // Browse the home page a little.
  await scroll(1100, 24, 30); await wait(700);
  await scroll(-1100, 12, 20); await wait(300);

  // Search for the album with the header search box.
  mark('results');
  const q = page.locator('form.hsearch input[type="search"]').locator('visible=true').first();
  await go(q);
  await wait(300);
  await q.pressSequentially('kind of blue', { delay: 55 });
  await wait(500);
  await q.press('Enter');
  await page.waitForFunction(() => location.hash === '#jazz');
  await wait(1600);
  const n = await page.locator('#resultsView').getByText('Kind of Blue', { exact: true }).locator('visible=true').count();
  check('Searching "kind of blue" lists the album', n > 0, `${n} matching title(s)`);

  // Open Kind of Blue.
  mark('product');
  await go(page.locator('#resultsView').getByText('Kind of Blue', { exact: true }).locator('visible=true').first(), { hover: 600 });
  await page.waitForFunction(() => location.hash.startsWith('#p-'));
  await wait(1600);
  check('Card opens the product page', true, await page.evaluate(() => location.hash));

  // Switch to used copies.
  mark('used');
  await go(page.locator('button[role="tab"][data-m="used"]'));
  await wait(1600);
  const addLabel = (await page.locator('#buyAdd .tx').textContent()).trim();
  check('Used tab switches the main offer to a used copy', /used/i.test(addLabel), addLabel);
  await still('used-offer');

  // Compare versions, open the used copies of one version.
  mark('versions');
  // Open the first version row to show its graded used copies.
  await go(page.locator('#vt .vrow[data-k="0"]'), { hover: 700, y: 300 });
  await wait(2200);
  check('Opening a version row lists its graded copies', await page.locator('#vt .vrow[data-k="0"]').evaluate(e => e.classList.contains('open')));
  await still('versions');
  const addCopy = page.locator('#vt [data-add]').first();
  if (await addCopy.isVisible()) {
    mark('add');
    await go(addCopy, { hover: 600 });
    await wait(1800);
    const after = (await cartCount()).trim();
    check('Adding a graded used copy updates the cart count', +after === +before + 1, `${before} → ${after}`);
    await still('added');
  } else {
    mark('add');
    await scroll(-1200, 16, 25); await wait(500);
    await go(page.locator('#buyAdd'), { hover: 600 });
    await wait(1800);
    const after = (await cartCount()).trim();
    check('Adding the used offer updates the cart count', +after === +before + 1, `${before} → ${after}`);
    await still('added');
  }

  // Cart.
  mark('cart');
  await go(page.locator('[data-cartn]').locator('visible=true').first());
  await page.waitForFunction(() => location.hash === '#cart');
  await wait(1800);
  const sub = (await page.locator('#cartView').innerText()).match(/\d+ records[^\n]*/)?.[0];
  check('Cart lists the added copy (4 records)', /^4 records/.test(sub || ''), sub);
  await still('cart');
  await scroll(500, 14, 30); await wait(900);
  await scroll(-500, 8, 20); await wait(300);

  // Checkout as a guest with the prototype's demo address.
  mark('checkout');
  await go(page.locator('#cartView').getByRole('button', { name: /check out/i }).first(), { hover: 600 });
  await page.waitForFunction(() => location.hash === '#checkout');
  await wait(1500);
  check('Check out opens the guest checkout', true, await page.evaluate(() => location.hash));
  const demo = page.getByText('Fill a demo address').first();
  if (await demo.isVisible()) { await go(demo); await wait(1300); }
  await scroll(700, 16, 30); await wait(1800);
  await still('checkout');
  mark('end');
  await wait(1200);
} catch (e) {
  report.errors.push(String(e));
  await page.screenshot({ path: path.join(out, 'failed.png') }).catch(() => {});
} finally {
  report.seconds = (Date.now() - t0) / 1000;
  const video = page.video();
  await context.close();
  await video.saveAs(path.join(out, 'capture.webm'));
  await browser.close();
  fs.writeFileSync(path.join(out, 'report.json'), JSON.stringify(report, null, 2));
  console.log(out);
  console.log(JSON.stringify(report, null, 1));
}
