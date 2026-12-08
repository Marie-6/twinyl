// Twinyl — UI interaction demo. Shows how each interaction in the motion spec works, live in the
// prototype: cursor at rest (inverts "Jazz"), needle hover on buttons, Load results → Loading…,
// the loaders, sleeve → record with the tonearm cursor and a scratch, price-drop sticker,
// track needle drop, and the orange buy button on a real product page.
import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const url = process.argv[2] || pathToFileURL('/Users/marie/Desktop/homework/UI_UX/Twinyl — prototype/index.html').href;
const out = path.resolve('documentation', 'interaction-spec-' + Date.now());
fs.mkdirSync(out, { recursive: true });
const viewport = { width: 960, height: 600 }; // zoomed in: recorded at 1280 × 800, so components read clearly
const report = { project: url, viewport, input: 'Real controls only: mouse moves, hovers, clicks and wheel scrolling. No page code changed.', checks: [], errors: [], marks: [] };

const browser = await chromium.launch();
const context = await browser.newContext({ viewport, deviceScaleFactor: 1, recordVideo: { dir: out, size: { width: 1280, height: 800 } } });
const page = await context.newPage();
page.on('pageerror', e => report.errors.push(String(e)));
const t0 = Date.now();
const mark = name => report.marks.push([name, +((Date.now() - t0) / 1000).toFixed(2)]);
const wait = ms => page.waitForTimeout(ms);
let shot = 0;
const still = async name => page.screenshot({ path: path.join(out, `${String(++shot).padStart(2, '0')}-${name}.png`) });
const check = (name, pass, detail) => report.checks.push({ name, pass: !!pass, detail });
const moveTo = (x, y, steps = 12) => page.mouse.move(x, y, { steps });
async function scroll(dy, steps = 12, pause = 22) { for (let i = 0; i < steps; i++) { await page.mouse.wheel(0, dy / steps); await wait(pause); } }
async function bring(loc, y = 375) {
  await loc.waitFor({ state: 'visible' });
  const b = await loc.boundingBox(); const dy = b.y + b.height / 2 - y;
  if (Math.abs(dy) > 4) await scroll(dy, Math.max(8, Math.round(Math.abs(dy) / 45)), 20);
  await wait(200);
  return loc.boundingBox();
}
async function hover(loc, hold = 600, fx = .5) { const b = await loc.boundingBox(); await moveTo(b.x + b.width * fx, b.y + b.height / 2, 12); await wait(hold); return b; }
const vis = loc => loc.locator('visible=true').first();

try {
  await page.goto(url + '#spec', { waitUntil: 'networkidle' });
  await moveTo(900, 120, 1); await wait(400);

  // 1. Buttons: hover = needle.
  mark('needle');
  const needle = page.locator('#specView .hC.lb');
  await bring(needle.first(), 280);
  await hover(needle.nth(0), 900); await still('needle-primary');
  await hover(needle.nth(1), 900);
  check('Needle buttons in the hover lab', await needle.count() >= 2, `${await needle.count()} buttons`);

  // 2. Loaders: a record at 33⅓ rpm.
  mark('loaders');
  await bring(page.locator('#loaders'), 330);
  await moveTo(880, 120, 8); await wait(1700); await still('loaders');

  // 3. Cursor at rest: a tiny record that inverts what is under it.
  mark('cursor-rest');
  const jazz = page.locator('#specView .bigtitle');
  const jb = await bring(jazz, 330);
  await moveTo(jb.x - 40, jb.y + jb.height / 2, 8);
  for (let p = 0; p <= 1; p += .05) { await page.mouse.move(jb.x + 10 + jb.width * .8 * p, jb.y + jb.height * (.45 + .15 * Math.sin(p * 6))); await wait(30); }
  await wait(300); await still('cursor-invert');

  // 5. Load results → Loading… (button keeps its size, record spins, grid shows the loader).
  mark('loading');
  const load = page.locator('#loadBtn');
  await bring(load, 120);
  await hover(load, 700);
  await load.click(); await wait(500);
  check('Load results shows the loading state', await load.evaluate(e => e.classList.contains('loading')));
  await still('loading'); await wait(1500);

  // 6. Out of the sleeve: covers turn into records, the cursor becomes a tonearm; then scratch.
  mark('sleeve');
  const cards = page.locator('#grid .card .sleeve');
  await bring(cards.first(), 330);
  const n = Math.min(5, await cards.count());
  for (let i = 0; i < n; i++) { const b = await cards.nth(i).boundingBox(); await moveTo(b.x + b.width / 2, b.y + b.height / 2, 10); await wait(i === 0 ? 900 : 450); }
  const c = await cards.nth(1).boundingBox(); const cx = c.x + c.width / 2, cy = c.y + c.height / 2;
  await moveTo(cx, cy, 12); await wait(800);
  check('Hovering a cover turns it into a record', await page.locator('#grid .card.on').count() === 1);
  await still('record');
  for (let k = 0; k < 2; k++) for (let a = 0; a <= 360; a += 24) { await page.mouse.move(cx + 55 * Math.cos(a * Math.PI / 180), cy + 55 * Math.sin(a * Math.PI / 180)); await wait(14); }
  await moveTo(cx + 10, cy + 5, 3); await wait(900);
  await moveTo(c.x + c.width / 2, c.y + c.height + 120, 10); await wait(500); // mouse leaves: squares up again

  // 7. Price drop: the sticker pulses.
  mark('price-drop');
  const drop = page.locator('#dropBtn');
  await bring(drop, 120);
  await hover(drop, 450); await drop.click(); await wait(1100);

  // 8. Over a track: needle drop.
  mark('track');
  const trk = page.locator('#tracks .trk');
  const tb = await bring(trk.nth(1), 300);
  const tt = await trk.nth(1).locator('.t').boundingBox();
  await moveTo(tt.x + 10, tb.y + tb.height / 2, 10);
  for (let p = 0; p <= .7; p += .02) { await page.mouse.move(tt.x + tt.width * p, tb.y + tb.height / 2); await wait(30); }
  await wait(500);
  check('Track scrub shows where the needle lands', /of/.test(await trk.nth(1).innerText()), (await trk.nth(1).innerText()).replace(/\s+/g, ' '));
  await still('needle-drop');
  for (let p = .7; p >= .3; p -= .025) { await page.mouse.move(tt.x + tt.width * p, tb.y + tb.height / 2); await wait(24); }
  await wait(500);

  // 9. Buy: one orange button per page, on a real product page.
  mark('buy');
  await page.goto(url + '#p-0', { waitUntil: 'networkidle' });
  await moveTo(700, 450, 1); await wait(700);
  const buy = page.locator('#buyAdd');
  const before = (await vis(page.locator('[data-cartn]')).textContent()).trim();
  await hover(buy, 900);
  await buy.click(); await wait(300); await still('buy');
  await wait(1500);
  const after = (await vis(page.locator('[data-cartn]')).textContent()).trim();
  check('Buy button adds to cart', +after === +before + 1, `${before} → ${after}`);
  mark('end');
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
