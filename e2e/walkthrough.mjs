// End-to-end walkthrough at iPhone size (390x844) against the production build.
// Usage: npm run build && npm run e2e
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import assert from 'node:assert/strict';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');

const ROOT = new URL('..', import.meta.url).pathname;
const SHOTS = ROOT + 'e2e/shots/';
const OUT = ROOT + 'e2e/out/';
mkdirSync(SHOTS, { recursive: true });
mkdirSync(OUT, { recursive: true });
const URL_ = 'http://localhost:4173/productivity/'; // same sub-path as GitHub Pages
const VIEW = { width: 390, height: 844 };
const failures = [];
const log = (...a) => console.log('  ', ...a);

// ---------- server ----------
const server = spawn('npx', ['vite', 'preview', '--port', '4173', '--strictPort', '--base', '/productivity/'], { cwd: ROOT, stdio: 'pipe', detached: true });
const stopServer = () => { try { process.kill(-server.pid); } catch {} };
process.on('exit', stopServer);
await new Promise((res, rej) => {
  const t = setTimeout(() => rej(new Error('preview server did not start')), 15000);
  server.stdout.on('data', (d) => d.toString().includes('4173') && (clearTimeout(t), res()));
});

// ---------- style checks run inside the page ----------
async function styleCheck(page, name) {
  const problems = await page.evaluate(() => {
    const PALETTE = ['22,11,38', '43,19,66', '58,28,85', '255,79,154', '255,154,77', '255,235,217', '200,166,196'];
    const out = [];
    const parse = (c) => {
      const m = c.match(/rgba?\(([^)]+)\)/);
      if (!m) return null;
      const p = m[1].split(/[ ,/]+/).filter(Boolean).map(Number);
      return { rgb: p.slice(0, 3).join(','), a: p[3] ?? 1, p };
    };
    const okColour = (c) => {
      const x = parse(c);
      return !x || x.a === 0 || PALETTE.includes(x.rgb);
    };
    const lum = ([r, g, b]) => {
      const f = (v) => ((v /= 255) <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4));
      return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
    };
    const contrast = (a, b) => {
      const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m);
      return (x + 0.05) / (y + 0.05);
    };
    const bgOf = (el) => {
      for (let e = el; e; e = e.parentElement) {
        const cs = getComputedStyle(e);
        if (cs.backgroundImage.includes('gradient') && !e.classList.contains('app')) return { grad: true };
        const x = parse(cs.backgroundColor);
        if (x && x.a > 0.5) return { rgb: x.p.slice(0, 3) };
      }
      return { rgb: [22, 11, 38] };
    };
    const vw = window.innerWidth;
    if (document.documentElement.scrollWidth > vw) out.push(`page scrolls sideways (${document.documentElement.scrollWidth}px)`);
    const emoji = /\p{Extended_Pictographic}/u;
    if (emoji.test(document.body.innerText)) out.push('emoji found in text');

    for (const el of document.querySelectorAll('body *')) {
      const cs = getComputedStyle(el);
      if (cs.display === 'none' || cs.visibility === 'hidden') continue;
      const r = el.getBoundingClientRect();
      if (r.width === 0 && r.height === 0) continue;
      const id = `${el.tagName.toLowerCase()}.${[...el.classList].join('.')}`;
      for (const prop of ['color', 'backgroundColor', 'borderTopColor', 'borderBottomColor', 'borderLeftColor', 'borderRightColor']) {
        if (prop.startsWith('border') && cs[prop.replace('Color', 'Width')] === '0px') continue;
        if (!okColour(cs[prop])) out.push(`${id} ${prop} ${cs[prop]} not in palette`);
      }
      for (const c of (cs.backgroundImage.match(/rgba?\([^)]+\)/g) || [])) if (!okColour(c)) out.push(`${id} gradient ${c} not in palette`);
      if (['TopLeft', 'TopRight', 'BottomLeft', 'BottomRight'].some((k) => cs[`border${k}Radius`] !== '0px')) out.push(`${id} has rounded corners`);
      if (r.right > vw + 1 && !el.closest('.fly') && cs.position !== 'fixed') out.push(`${id} overflows right (${Math.round(r.right)})`);
      const ff = cs.fontFamily;
      const hasText = [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
      if (hasText) {
        if (!/Bebas Neue|Inter/.test(ff)) out.push(`${id} font ${ff}`);
        const bg = bgOf(el);
        const fg = parse(cs.color);
        if (!bg.grad && fg && fg.a > 0) {
          const size = parseFloat(cs.fontSize);
          const ratio = contrast(fg.p.slice(0, 3), bg.rgb);
          const need = size >= 24 ? 3 : 4.5;
          if (ratio < need) out.push(`${id} "${el.textContent.trim().slice(0, 20)}" contrast ${ratio.toFixed(2)}`);
        }
      }
      if (el.matches('button, input:not(.visually-hidden), a, [role=checkbox], [role=radio]')) {
        if (r.height < 44 || r.width < 44) out.push(`${id} tap target ${Math.round(r.width)}x${Math.round(r.height)}`);
      }
    }
    return [...new Set(out)];
  });
  if (problems.length) {
    failures.push(`[${name}] ` + problems.join('; '));
    log(`STYLE ${name}:`, problems.join('\n      '));
  }
}

async function shot(page, name, { wait = 1700 } = {}) {
  await page.waitForTimeout(wait); // let fly-ins and count-ups settle
  await page.screenshot({ path: `${SHOTS}${name}.png` });
  const tall = await page.evaluate(() => {
    const el = document.querySelector('.sheet') || document.scrollingElement;
    return el.scrollHeight > el.clientHeight + 20;
  });
  await styleCheck(page, name);
  if (tall) {
    await page.evaluate(() => (document.querySelector('.sheet') || document.scrollingElement).scrollTo(0, 1e6));
    await page.waitForTimeout(200);
    await page.screenshot({ path: `${SHOTS}${name}-end.png` });
    await styleCheck(page, name + '-end');
    await page.evaluate(() => (document.querySelector('.sheet') || document.scrollingElement).scrollTo(0, 0));
  }
}

const text = (page, sel) => page.locator(sel).first().innerText();
const bigExp = async (page) => Number((await text(page, '.big-exp')).replace(/\D/g, ''));
async function setDay(page, iso) {
  await page.clock.setFixedTime(new Date(iso));
  await page.reload();
  await page.waitForSelector('.screen');
}
async function nav(page, label) {
  await page.locator('.nav-btn', { hasText: label }).click();
  await page.locator('.nav-btn.nav-on', { hasText: label }).waitFor();
}

async function addTask(page, name, exp, cat) {
  await page.getByRole('button', { name: 'Add task' }).click();
  await page.getByPlaceholder('e.g. Gym session').fill(name);
  await page.getByPlaceholder('0').fill(String(exp));
  await page.getByRole('radio', { name: cat }).click();
  await page.getByRole('button', { name: 'Save task' }).click();
}
const tick = (page, name) => page.getByRole('checkbox', { name: new RegExp(`^${name},`) }).click();

const browser = await chromium.launch();
try {
  // ======== main flow ========
  const ctx = await browser.newContext({ viewport: VIEW, deviceScaleFactor: 2, isMobile: true, hasTouch: true, acceptDownloads: true });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => failures.push('page error: ' + e.message));
  await page.clock.setFixedTime(new Date('2026-11-29T21:00:00'));
  await page.goto(URL_);
  await page.waitForSelector('.screen');

  console.log('0. Style checker catches violations');
  await page.evaluate(() => {
    const d = document.createElement('button');
    d.textContent = 'x';
    d.style.cssText = 'color:#00ff00;width:20px;height:20px;border-radius:8px !important;';
    d.id = 'probe';
    document.body.appendChild(d);
  });
  const n = failures.length;
  await styleCheck(page, 'probe');
  assert.ok(failures.length === n + 1 && /palette/.test(failures[n]) && /tap target/.test(failures[n]), 'checker works');
  failures.pop();
  await page.evaluate(() => document.getElementById('probe').remove());

  console.log('1. Fresh Today');
  assert.equal(await bigExp(page), 0);
  await shot(page, '01-today-empty');

  console.log('2. Tasks: add, edit, delete');
  await nav(page, 'Tasks');
  await shot(page, '02-tasks-empty');
  await page.getByRole('button', { name: 'Add task' }).click();
  await page.getByPlaceholder('e.g. Gym session').fill('Gym session');
  await page.getByRole('button', { name: '200', exact: true }).click();
  await page.getByRole('radio', { name: 'Health' }).click();
  await shot(page, '03-task-form', { wait: 600 });
  assert.ok(await page.evaluate(() => !!document.elementFromPoint(195, 820)?.closest('.sheet')), 'sheet covers the nav');
  await page.getByRole('button', { name: 'Save task' }).click();
  await addTask(page, 'Deep work block', 250, 'Work');
  await addTask(page, 'Budget review', 100, 'Money');
  await addTask(page, 'Clean kitchen', 75, 'Home');
  await addTask(page, 'Call Mum', 50, 'Relationship');
  await addTask(page, 'Temp task', 10, 'Home');
  // validation
  await page.getByRole('button', { name: 'Add task' }).click();
  await page.getByRole('button', { name: 'Save task' }).click();
  assert.match(await text(page, '.error'), /name/);
  await page.getByRole('button', { name: 'Close' }).click();
  // edit
  await page.getByRole('button', { name: 'Edit Clean kitchen' }).click();
  await page.getByPlaceholder('e.g. Gym session').fill('Clean the kitchen');
  await page.getByRole('button', { name: 'Save task' }).click();
  assert.ok(await page.getByRole('button', { name: 'Edit Clean the kitchen' }).isVisible());
  // delete
  await page.getByRole('button', { name: 'Edit Temp task' }).click();
  await page.getByRole('button', { name: 'Delete task' }).click();
  await shot(page, '04-task-delete-confirm', { wait: 500 });
  await page.getByRole('button', { name: 'Delete', exact: true }).click();
  assert.equal(await page.getByRole('button', { name: 'Edit Temp task' }).count(), 0);
  assert.match(await text(page, '.screen-head .label'), /^5 tasks/);
  await shot(page, '05-tasks');

  console.log('3. Plan tomorrow');
  await nav(page, 'Plan');
  assert.match(await text(page, '.screen-head .label'), /Monday 30 November/);
  await tick(page, 'Gym session');
  await tick(page, 'Deep work block');
  assert.match(await text(page, '.hero-status'), /50 EXP short/);
  await tick(page, 'Budget review');
  await tick(page, 'Clean the kitchen');
  await page.waitForTimeout(900);
  assert.equal(await bigExp(page), 625);
  assert.match(await text(page, '.hero-status'), /Covers the target with 125 to spare/);
  await shot(page, '06-plan');

  console.log('4. Settings defaults');
  await page.getByRole('button', { name: 'Settings' }).click();
  await page.locator('.h1', { hasText: 'Settings' }).waitFor();
  assert.equal(await page.locator('.setting input').nth(0).inputValue(), '500');
  assert.equal(await page.locator('.setting input').nth(1).inputValue(), '3000');
  assert.equal(await page.getByRole('radio', { name: 'Mon' }).getAttribute('aria-checked'), 'true');
  await shot(page, '07-settings');

  console.log('5. Next morning: tick to target');
  await page.goto(URL_ + '#/today');
  await setDay(page, '2026-11-30T08:00:00');
  assert.match(await text(page, '.screen-head .label'), /Monday 30 November/);
  assert.equal(await page.locator('.task-row').count(), 4);
  await shot(page, '08-today-planned');
  await tick(page, 'Gym session');
  await page.waitForTimeout(250);
  await page.screenshot({ path: `${SHOTS}09-tick-glow.png` });
  await tick(page, 'Deep work block');
  await page.waitForTimeout(900);
  assert.equal(await bigExp(page), 450);
  assert.equal(await page.locator('.complete').count(), 0);
  await tick(page, 'Budget review');
  await page.waitForSelector('.complete', { timeout: 3000 });
  await page.waitForTimeout(500);
  await page.screenshot({ path: `${SHOTS}10-day-complete-mid.png` });
  await shot(page, '11-day-complete', { wait: 1800 });
  assert.match(await text(page, '.complete-exp'), /\+550 EXP/);
  const stats = await page.locator('.complete-stats .stat-val').allInnerTexts();
  assert.equal(stats[0], '1', 'streak 1');
  assert.match(stats[1], /^550/);
  assert.equal(stats[2], '3');
  await page.getByRole('button', { name: 'Continue' }).click();
  assert.equal(await page.locator('.complete').count(), 0);

  console.log('6. Log unplanned task over target');
  await page.getByRole('button', { name: 'Log an unplanned task' }).click();
  await shot(page, '12-log-sheet', { wait: 600 });
  await tick(page, 'Call Mum');
  await page.waitForTimeout(1200);
  assert.equal(await bigExp(page), 600);
  assert.equal(await page.locator('.complete').count(), 0, 'Day Complete shows once');
  assert.ok(await page.locator('.mini-tag', { hasText: 'Unplanned' }).isVisible());
  await shot(page, '13-today-complete');

  console.log('7. Week: total and EXP over target');
  await nav(page, 'Week');
  await page.waitForTimeout(1000);
  assert.equal(await bigExp(page), 600);
  assert.match(await text(page, '[data-day="2026-11-30"] .over'), /\+100 over target/);
  await shot(page, '14-week');

  console.log('8. Reload persists');
  await page.reload();
  await page.waitForTimeout(1000);
  assert.equal(await bigExp(page), 600);
  await nav(page, 'Today');
  await page.waitForTimeout(1000);
  assert.equal(await bigExp(page), 600);
  assert.equal(await page.locator('.task-row.is-checked').count(), 4);

  console.log('9. Tuesday: streak 2, week rolls up');
  await setDay(page, '2026-12-01T19:00:00');
  await page.waitForTimeout(900);
  assert.equal(await bigExp(page), 0);
  assert.equal(await text(page, '.stat .stat-val'), '1', 'streak carries from Monday');
  for (const t of ['Gym session', 'Deep work block', 'Clean the kitchen']) {
    await page.getByRole('button', { name: 'Log an unplanned task' }).click();
    await tick(page, t);
  }
  await page.waitForSelector('.complete', { timeout: 3000 });
  await page.waitForTimeout(1800);
  const s2 = await page.locator('.complete-stats .stat-val').allInnerTexts();
  assert.equal(s2[0], '2');
  assert.match(s2[1], /^1,125/);
  await page.getByRole('button', { name: 'Continue' }).click();

  console.log('10. Missed Wednesday resets streak');
  await setDay(page, '2026-12-03T09:00:00');
  await page.waitForTimeout(900);
  assert.equal(await text(page, '.stat .stat-val'), '0');
  await nav(page, 'Week');
  await page.waitForTimeout(1000);
  assert.equal(await bigExp(page), 1125);
  assert.equal(await page.locator('.stat .stat-val').first().innerText(), '2/7');

  console.log('11. Settings: change target and week start');
  await page.getByRole('button', { name: 'Settings' }).click();
  await page.locator('.h1', { hasText: 'Settings' }).waitFor();
  await page.locator('.setting input').nth(0).fill('600');
  await page.locator('.setting input').nth(0).press('Enter');
  await page.getByRole('radio', { name: 'Sun' }).click();
  await nav(page, 'Week');
  assert.match(await text(page, '.screen-head .label'), /29 Nov/);
  await nav(page, 'Today');
  assert.match(await text(page, '.hero-target'), /600/);
  // past days keep their 500 target, so streak/complete history is unchanged
  await nav(page, 'Week');
  assert.equal(await page.locator('.stat .stat-val').first().innerText(), '2/7');

  console.log('12. Export, wipe, import');
  await page.getByRole('button', { name: 'Settings' }).click();
  await page.locator('.h1', { hasText: 'Settings' }).waitFor();
  const [dl] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Export' }).click()]);
  const file = OUT + (await dl.suggestedFilename());
  await dl.saveAs(file);
  const exported = JSON.parse(readFileSync(file, 'utf8'));
  assert.equal(exported.tasks.length, 5);
  const before = await page.evaluate(() => localStorage.getItem('exp.data.v1'));
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await page.waitForSelector('.screen');
  assert.equal(await page.locator('.setting input').nth(0).inputValue(), '500', 'wiped back to defaults');
  // bad file is rejected
  writeFileSync(OUT + 'bad.json', '{"hello":1}');
  await page.locator('input[type=file]').setInputFiles(OUT + 'bad.json');
  await page.waitForSelector('.msg');
  assert.match(await text(page, '.msg'), /not a valid backup/);
  await page.locator('input[type=file]').setInputFiles(file);
  await page.waitForSelector('.confirm');
  await shot(page, '15-import-confirm', { wait: 400 });
  await page.getByRole('button', { name: 'Replace' }).click();
  const after = await page.evaluate(() => localStorage.getItem('exp.data.v1'));
  assert.deepEqual(JSON.parse(after), JSON.parse(before), 'round-trip identical');
  await page.reload();
  await nav(page, 'Week');
  await page.waitForTimeout(1000);
  assert.equal(await bigExp(page), 1125);
  await nav(page, 'Tasks');
  assert.match(await text(page, '.screen-head .label'), /^5 tasks/);

  console.log('13. PWA: manifest, icons, service worker, offline');
  const manifest = await (await page.request.get(URL_ + 'manifest.webmanifest')).json();
  assert.equal(manifest.display, 'standalone');
  assert.equal(manifest.theme_color, '#160B26');
  for (const i of manifest.icons) assert.equal((await page.request.get(URL_ + i.src)).status(), 200, i.src);
  assert.equal((await page.request.get(URL_ + 'icons/apple-touch-icon.png')).status(), 200);
  assert.ok(await page.locator('link[rel=apple-touch-icon]').count());
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.reload(); // now controlled by the service worker
  await page.waitForFunction(() => !!navigator.serviceWorker.controller);
  await ctx.setOffline(true);
  await page.reload();
  await page.waitForSelector('.screen');
  await nav(page, 'Today');
  assert.ok(await page.locator('.big-exp').isVisible(), 'renders offline');
  assert.ok(await page.evaluate(() => document.fonts.check('40px "Bebas Neue"') && document.fonts.check('16px Inter')), 'fonts offline');
  await ctx.setOffline(false);
  await ctx.close();

  console.log('14. Motion: fly-ins vs reduce motion');
  for (const [mode, expect] of [['no-preference', 'flyleft'], ['reduce', 'fadein']]) {
    const c = await browser.newContext({ viewport: VIEW, reducedMotion: mode });
    const p = await c.newPage();
    await p.goto(URL_);
    const anim = await p.locator('.h1 .fly').evaluate((e) => getComputedStyle(e).animationName);
    assert.equal(anim, expect, `${mode} uses ${expect}`);
    await c.close();
  }

  console.log('15. Long names and big numbers do not overflow');
  const c3 = await browser.newContext({ viewport: VIEW, deviceScaleFactor: 2 });
  const p3 = await c3.newPage();
  await p3.goto(URL_);
  await p3.evaluate(() => {
    const d = { version: 1, settings: { dailyTarget: 99999, weeklyTarget: 999999, weekStart: 1 }, days: {}, tasks: [] };
    d.tasks.push({ id: 'x', name: 'An extremely long task name that keeps going and going past the edge', exp: 99999, category: 'relationship' });
    localStorage.setItem('exp.data.v1', JSON.stringify(d));
  });
  await p3.reload();
  await p3.locator('.nav-btn', { hasText: 'Plan' }).click();
  await p3.getByRole('checkbox').first().click();
  await shot(p3, '16-stress-plan');
  await c3.close();
} catch (e) {
  failures.push('FLOW: ' + (e.stack || e.message));
} finally {
  await browser.close();
  stopServer();
}

if (failures.length) {
  console.log('\nFAILURES:\n' + failures.join('\n'));
  process.exit(1);
}
console.log('\nWalkthrough passed. Screenshots in e2e/shots/');
