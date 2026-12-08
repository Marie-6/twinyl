// Twinyl — UI motion demo. Records the prototype's real motion with Playwright:
// hero parallax and scroll reveals, mega menu, needle buttons, sleeve → record hover with
// the tonearm cursor and scratch, save heart, product tabs, add-to-cart loader, toast and
// cart bump, and the tracklist needle-drop scrub.
import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const url = process.argv[2] || pathToFileURL('/Users/marie/Desktop/homework/UI_UX/Twinyl — prototype/index.html').href;
const out = path.resolve('documentation', 'motion-' + Date.now());
fs.mkdirSync(out, { recursive: true });
const viewport = { width: 1440, height: 900 };
const report = { project: url, viewport, input: 'Real controls only: mouse moves, hovers, clicks and wheel scrolling. No page code changed.', checks: [], errors: [], marks: [] };

const browser = await chromium.launch();
const context = await browser.newContext({ viewport, deviceScaleFactor: 1, recordVideo: { dir: out, size: viewport } });
const page = await context.newPage();
page.on('pageerror', e => report.errors.push(String(e)));
const t0 = Date.now();
const mark = name => report.marks.push([name, +((Date.now() - t0) / 1000).toFixed(2)]);
const wait = ms => page.waitForTimeout(ms);
let shot = 0;
const still = async name => page.screenshot({ path: path.join(out, `0${++shot}-${name}.png`) });
const check = (name, pass, detail) => report.checks.push({ name, pass: !!pass, detail });
let mouse = { x: 720, y: 450 };
async function moveTo(x, y, steps = 14) { await page.mouse.move(x, y, { steps }); mouse = { x, y }; }
async function scroll(dy, steps = 12, pause = 30) { for (let i = 0; i < steps; i++) { await page.mouse.wheel(0, dy / steps); await wait(pause); } }
async function into(loc, y) {
  await loc.waitFor({ state: 'visible' });
  const b = await loc.boundingBox();
  const dy = b.y + b.height / 2 - (y ?? 450);
  if (y !== undefined || b.y < 80 || b.y + b.height > viewport.height - 40) await scroll(dy, Math.max(8, Math.round(Math.abs(dy) / 40)), 22);
  await wait(150);
}
async function hover(loc, opts = {}) {
  await into(loc, opts.y);
  const b = await loc.boundingBox();
  await moveTo(b.x + b.width * (opts.fx ?? .5), b.y + b.height * (opts.fy ?? .5), opts.steps ?? 14);
  await wait(opts.hold ?? 400);
  return b;
}
async function go(loc, opts = {}) { await hover(loc, opts); await loc.click(); }
const vis = loc => loc.locator('visible=true').first();

try {
  await page.goto(url + '#home', { waitUntil: 'networkidle' });
  await moveTo(900, 300, 1);
  await wait(300); mark('hero');
  // The record cursor drifts across the hero.
  await moveTo(560, 420, 30); await wait(500);
  await still('hero');

  // Hero parallax and scroll-pop reveals.
  mark('scroll');
  await scroll(1400, 40, 30); await wait(500);
  await scroll(900, 26, 30); await wait(400);
  await scroll(-2300, 18, 18); await wait(400);

  // Mega menu opens on hover.
  mark('mega');
  const shop = vis(page.locator('[data-mega]'));
  await hover(shop, { hold: 1300 });
  check('Hovering Shop opens the mega menu', await shop.getAttribute('aria-expanded') === 'true');
  await still('mega');
  await moveTo(560, 700, 16); await wait(450);

  // Needle button: hover then click "Shop new arrivals".
  mark('needle-button');
  const cta = vis(page.locator('[data-hgo="new"]'));
  await hover(cta, { hold: 900 });
  await cta.click();
  await page.waitForFunction(() => location.hash === '#jazz');
  await wait(900);

  // Sleeve → record: sweep across the covers, then scratch one.
  mark('covers');
  const title = t => vis(page.locator('#resultsView').getByText(t, { exact: true }));
  const cards = page.locator('#resultsView .card').locator('visible=true');
  const kob = vis(page.locator('#resultsView .card').filter({ hasText: 'Kind of Blue' }));
  await into(cards.first().locator('.sleeve'), 430);
  for (let i = 0; i < 5; i++) {
    const b = await cards.nth(i).locator('.sleeve').boundingBox();
    await moveTo(b.x + b.width / 2, b.y + b.height / 2, 14); await wait(i ? 550 : 800);
  }
  const sb = await kob.locator('.sleeve').boundingBox();
  const bt = { x: sb.x + sb.width / 2, y: sb.y + sb.height / 2 };
  await moveTo(bt.x, bt.y, 18); await wait(700);
  check('Hovering a cover turns the sleeve into a record', await page.locator('#resultsView .card.on').count() > 0);
  await still('record-hover');
  // Scratch: two quick circles around the record, then let it settle back to 8 s / turn.
  for (let k = 0; k < 2; k++) for (let a = 0; a <= 360; a += 24) {
    const r = 70; await page.mouse.move(bt.x + r * Math.cos(a * Math.PI / 180), bt.y + r * Math.sin(a * Math.PI / 180)); await wait(14);
  }
  await moveTo(bt.x + 20, bt.y + 10, 4); await wait(900);

  // Save heart.
  mark('save');
  const heart = vis(page.locator('#resultsView button.save[aria-label="Save Kind of Blue"]'));
  if (await heart.count()) { await go(heart, { hold: 300 }); await wait(700); check('Heart toggles saved', await heart.getAttribute('aria-pressed') === 'true'); }

  // Open a record; product tabs slide.
  mark('product');
  await go(title('Kind of Blue'), { hold: 350 });
  await page.waitForFunction(() => location.hash.startsWith('#p-'));
  await wait(1100);
  const used = page.locator('button[role="tab"][data-m="used"]'), neu = page.locator('button[role="tab"][data-m="new"]');
  await go(used, { hold: 250 }); await wait(900);
  await go(neu, { hold: 200 }); await wait(700);
  await go(used, { hold: 200 }); await wait(900);
  check('Used tab selected', await used.getAttribute('aria-selected') === 'true');

  // Add to cart: needle hover, loader, cart bump and toast.
  mark('add');
  const before = (await vis(page.locator('[data-cartn]')).textContent()).trim();
  const add = page.locator('#buyAdd');
  await hover(add, { hold: 800 });
  await add.click(); await wait(250);
  await still('adding');
  await wait(1300);
  const after = (await vis(page.locator('[data-cartn]')).textContent()).trim();
  check('Add to cart bumps the cart count', +after === +before + 1, `${before} → ${after}`);

  // Tracklist: needle-drop scrub.
  mark('tracks');
  const trk = vis(page.locator('#productView .trk'));
  const tb = await hover(trk, { fx: .08, y: 420, hold: 300 });
  for (let p = .08; p <= .9; p += .02) { await page.mouse.move(tb.x + tb.width * p, tb.y + tb.height / 2); await wait(28); }
  await wait(300);
  check('Scrubbing a track shows the needle position', /of/.test(await trk.innerText()), (await trk.innerText()).replace(/\s+/g, ' '));
  await still('scrub');
  const trk2 = vis(page.locator('#productView .trk').nth(1));
  const tb2 = await trk2.boundingBox();
  await page.mouse.move(tb2.x + tb2.width * .85, tb2.y + tb2.height / 2, { steps: 6 });
  for (let p = .85; p >= .25; p -= .025) { await page.mouse.move(tb2.x + tb2.width * p, tb2.y + tb2.height / 2); await wait(24); }
  await wait(600);
  mark('end');
  await moveTo(1200, 300, 10); await wait(500);
} catch (e) {
  report.errors.push(String(e));
  await page.screenshot({ path: path.join(out, 'failed.png') }).catch(() => {});
} finally {
  report.seconds = (Date.now() - t0) / 1000;
  const video = page.video();
  await context.close();
  await video.saveAs(path.join(out, 'capture.webm'));
  await video.delete();
  await browser.close();
  fs.writeFileSync(path.join(out, 'report.json'), JSON.stringify(report, null, 2));
  console.log(out);
  console.log(JSON.stringify({ checks: report.checks, errors: report.errors.map(e => e.slice(0, 400)), marks: report.marks, seconds: report.seconds }));
}
