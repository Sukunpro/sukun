'use strict';
// r1280 native Chromium regressions for tab navigation and readability.
// The production page is served byte-for-byte; no physical phone is claimed.
const fs = require('node:fs'), path = require('node:path');
const { fixture } = require('../r1064/browser-fixture.cjs');
const root = path.resolve(process.argv[2] || path.join(__dirname, '../..'));
const out = process.argv[3] ? path.resolve(process.argv[3]) : null;
const results = [];
async function check(name, fn) {
  try { const evidence = await fn(); results.push({ name, passed: true, evidence }); }
  catch (error) { results.push({ name, passed: false, error: String(error && error.stack || error).slice(0, 1200) }); }
}
const assert = (ok, message) => { if (!ok) throw new Error(message); };
const seedBase = { 'sukun.obDone': '1', 'sukun.onboardSeen': '1' };
async function open(seed) {
  const app = await fixture(root, { width: 384, height: 747, hasTouch: true, seed: { ...seedBase, ...seed } });
  await app.page.evaluate(() => { try { window.obClose?.() } catch (_) { } document.querySelector('#dcClose')?.click(); });
  await app.page.waitForTimeout(500);
  return app;
}
const geometry = (p, tab) => p.evaluate(tab => {
  const nav = document.querySelector('body .tabs').getBoundingClientRect();
  return { top: Math.round(document.getElementById('tab-' + tab).getBoundingClientRect().top), navBottom: Math.round(nav.bottom), y: Math.round(scrollY), max: document.documentElement.scrollHeight - innerHeight };
}, tab);

(async () => {
  let app = await open({});
  const p = app.page;
  try {
    await check('Notifications tab opens at its own top, never at the page end (4 taps)', async () => {
      const rows = [];
      for (let i = 0; i < 4; i++) {
        await p.locator('.tab[data-t=' + (i % 2 ? 'amb' : 'zkr') + ']').tap(); await p.waitForTimeout(600);
        await p.evaluate(() => scrollTo({ top: 0, behavior: 'instant' })); await p.waitForTimeout(200);
        await p.locator('.tab[data-t=ntf]').tap(); await p.waitForTimeout(1600);
        const g = await geometry(p, 'ntf'); rows.push(g);
        assert(g.top >= g.navBottom - 1 && g.top <= g.navBottom + 80, 'ntf landed at ' + JSON.stringify(g));
      }
      return rows;
    });
    await check('Every tab starts below the sticky tab grid', async () => {
      const rows = {};
      for (const tab of ['amb', 'frq', 'zkr', 'rx', 'ntf']) {
        await p.evaluate(() => scrollTo({ top: 0, behavior: 'instant' })); await p.waitForTimeout(200);
        await p.locator('.tab[data-t=' + tab + ']').tap(); await p.waitForTimeout(1500);
        const g = await geometry(p, tab); rows[tab] = g;
        assert(g.top >= g.navBottom - 1, tab + ' content hidden under the grid: ' + JSON.stringify(g));
      }
      const pad = await p.evaluate(() => parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop));
      const nav = await p.evaluate(() => document.querySelector('body .tabs').getBoundingClientRect().height);
      assert(pad >= nav, 'scroll padding ' + pad + ' < grid ' + nav);
      return { rows, pad, nav };
    });
    await check('Stuck tab grid is opaque; at the page top it keeps its glass look', async () => {
      await p.evaluate(() => scrollTo({ top: 0, behavior: 'instant' })); await p.waitForTimeout(300);
      const atTop = await p.evaluate(() => document.querySelector('body .tabs').classList.contains('r1280-stuck'));
      await p.evaluate(() => scrollTo({ top: 1500, behavior: 'instant' })); await p.waitForTimeout(300);
      const stuck = await p.evaluate(() => { const n = document.querySelector('body .tabs'), s = getComputedStyle(n); return { cls: n.classList.contains('r1280-stuck'), image: s.backgroundImage }; });
      const alphas = (stuck.image.match(/rgba\([^)]*,\s*([0-9.]+)\)/g) || []).map(x => +x.match(/([0-9.]+)\)$/)[1]);
      assert(!atTop, 'grid marked stuck at the page top');
      assert(stuck.cls && alphas.length && Math.min(...alphas) >= .9, 'stuck grid not opaque: ' + JSON.stringify(stuck));
      return { atTop, alphas };
    });
    await check('Frequency help buttons have a 37x31px touch area, add no overflow and steal no neighbouring control', async () => {
      await p.locator('.tab[data-t=frq]').tap(); await p.waitForTimeout(900);
      return await p.evaluate(() => {
        const out = [], buttons = [...document.querySelectorAll('#tab-frq button[id^="frequency-question-"]')].filter(b => b.getClientRects().length && b.offsetWidth);
        if (buttons.length < 6) throw new Error('help buttons missing: ' + buttons.length);
        for (const b of buttons) {
          const r0 = b.getBoundingClientRect(); scrollTo({ top: scrollY + r0.top - innerHeight / 2, behavior: 'instant' });
          const r = b.getBoundingClientRect(), hit = (x, y) => { const h = document.elementFromPoint(x, y); return !!h && (h === b || b.contains(h)); };
          const edges = [hit(r.left - 6, r.top + r.height / 2), hit(r.right + 6, r.top + r.height / 2), hit(r.left + r.width / 2, r.top - 8)];
          if (edges.includes(false)) {
            const who = (x, y) => { const h = document.elementFromPoint(x, y); return h ? (h.id || h.tagName + '.' + String(h.className).slice(0, 30)) : null; };
            throw new Error(b.id + ' touch area ' + JSON.stringify({ edges, rect: [r.left, r.top, r.right, r.bottom], right: who(r.right + 6, r.top + r.height / 2), vw: innerWidth }));
          }
          // The larger area grows up and sideways only: a label exactly one button tall keeps its box.
          const box = b.parentElement; if (box.scrollHeight > box.clientHeight + 1) throw new Error(b.id + ' parent overflows ' + box.scrollHeight + '>' + box.clientHeight);
          out.push(b.id);
        }
        const controls = [...document.querySelectorAll('#tab-frq button,#tab-frq input:not([type=hidden]),#tab-frq select')].filter(n => n.getClientRects().length && n.offsetWidth && !n.id.startsWith('frequency-question-'));
        const stolen = [];
        for (const n of controls) {
          const r0 = n.getBoundingClientRect(); scrollTo({ top: scrollY + r0.top - innerHeight / 2, behavior: 'instant' });
          const r = n.getBoundingClientRect(), h = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
          const q = h?.closest?.('button[id^="frequency-question-"]'); if (q && !n.contains(q)) stolen.push(n.id || n.className);
        }
        if (stolen.length) throw new Error('help area covers ' + stolen.join(','));
        return { buttons: out.length, controls: controls.length };
      });
    });
    await check('Footer version label is a 32px+ target and notification labels are at least 10px', async () => {
      await p.locator('.tab[data-t=ntf]').tap(); await p.waitForTimeout(900);
      return await p.evaluate(() => {
        const v = document.getElementById('surumEtiket').getBoundingClientRect().height;
        if (v < 32) throw new Error('version label ' + v);
        const small = [...document.querySelectorAll('#tab-ntf .r554NotifyCenter *')].filter(n => n.getClientRects().length && [...n.childNodes].some(c => c.nodeType === 3 && c.textContent.trim().length > 1) && parseFloat(getComputedStyle(n).fontSize) < 10).map(n => n.textContent.trim().slice(0, 30));
        if (small.length) throw new Error('tiny text: ' + small.join(' | '));
        return { versionLabel: Math.round(v) };
      });
    });
    await check('No page errors during the navigation checks', async () => { assert(!app.errors.length, app.errors.join('\n')); return { errors: 0 }; });
  } finally { await app.close(); }

  app = await open({ 'sukun.tema': '"sabah"' });
  try {
    await check('Sabah Nuru: tab labels have no dark glow and guide chips are readable', async () => {
      await app.page.locator('.tab[data-t=rx]').tap(); await app.page.waitForTimeout(1200);
      return await app.page.evaluate(() => {
        const shadows = [...document.querySelectorAll('.tabs>button')].map(b => getComputedStyle(b).textShadow);
        if (shadows.some(s => s !== 'none')) throw new Error('tab glow: ' + shadows[0]);
        const parse = c => c.match(/[\d.]+/g).map(Number), lum = ([r, g, b]) => [r, g, b].map(v => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }).reduce((a, v, i) => a + v * [.2126, .7152, .0722][i], 0);
        const chip = document.querySelector('#rxChips .rxChip'), s = getComputedStyle(chip), bg = parse(s.backgroundColor), fg = parse(s.color);
        if (bg.length > 3 && bg[3] < .9) throw new Error('chip background is not solid: ' + s.backgroundColor);
        const a = lum(fg), b = lum(bg), ratio = (Math.max(a, b) + .05) / (Math.min(a, b) + .05);
        if (ratio < 4.5) throw new Error('chip contrast ' + ratio.toFixed(2));
        return { chipContrast: +ratio.toFixed(2) };
      });
    });
  } finally { await app.close(); }

  const passed = results.filter(r => r.passed).length;
  const report = { suite: 'r1280-navigation-readability', browserExecuted: true, total: results.length, passed, allPassed: passed === results.length, scope: 'Linux Chromium 384x747 touch emulation; not a physical phone.', results };
  if (out) fs.writeFileSync(out, JSON.stringify(report, null, 2));
  console.log(JSON.stringify({ total: report.total, passed, failed: results.filter(r => !r.passed).map(r => ({ name: r.name, error: r.error })) }, null, 1));
  if (!report.allPassed) process.exitCode = 1;
})().catch(error => { console.error(error); process.exitCode = 1; });
