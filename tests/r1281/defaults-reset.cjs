'use strict';
// r1281 one-time reset to Klasik layout + Feyz appearance, in native Chromium.
// The production page is served byte-for-byte; no physical phone is claimed.
const fs = require('node:fs'), path = require('node:path');
const { fixture } = require('../r1064/browser-fixture.cjs');
const root = path.resolve(process.argv[2] || path.join(__dirname, '../..'));
const out = process.argv[3] ? path.resolve(process.argv[3]) : null;
const FLAG = 'sukun.ui.defaultsReset.r1281';
const results = [];
async function check(name, fn) {
  try { results.push({ name, passed: true, evidence: await fn() }); }
  catch (error) { results.push({ name, passed: false, error: String(error && error.stack || error).slice(0, 1200) }); }
}
const assert = (ok, message) => { if (!ok) throw new Error(message); };
const state = p => p.evaluate(flag => ({
  mode: window.SukunLayoutModes?.current?.(),
  appearance: window.SukunShellSkin?.getAppearance?.(),
  feyzScene: document.body.classList.contains('r716-shell'),
  tema: document.body.dataset.tema,
  stored: { mode: localStorage.getItem('sukun.ui.shellMode'), feyz: localStorage.getItem('sukun.shell.r716'), tema: localStorage.getItem('sukun.tema'), flag: localStorage.getItem(flag) }
}), FLAG);
async function open(seed) {
  const app = await fixture(root, { width: 384, height: 747, hasTouch: true, seed: { 'sukun.obDone': '1', 'sukun.onboardSeen': '1', [FLAG]: null, ...seed } });
  await app.page.waitForTimeout(700);
  return app;
}

(async () => {
  let app = await open({ 'sukun.ui.shellMode': 'simple', 'sukun.shell.r716': '0', 'sukun.ui.shellSkin': 'ottoman', 'sukun.tema': '"sabah"' });
  try {
    await check('An older device with Sade + Osmanlı + Sabah Nuru starts once as Klasik + Feyz', async () => {
      const s = await state(app.page);
      assert(s.mode === 'classic' && s.appearance === 'feyz' && s.feyzScene, 'not reset: ' + JSON.stringify(s));
      assert(s.tema === 'kuzey' && s.stored.tema === '"kuzey"', 'palette not reset: ' + JSON.stringify(s));
      assert(s.stored.flag === '1', 'flag missing: ' + JSON.stringify(s));
      return s;
    });
    await check('A choice made after the reset survives the next start', async () => {
      await app.page.evaluate(() => { localStorage.setItem('sukun.ui.shellMode', 'focus'); localStorage.setItem('sukun.shell.r716', '0'); localStorage.setItem('sukun.tema', '"amoled"'); });
      await app.page.reload(); await app.page.waitForTimeout(900);
      const s = await state(app.page);
      assert(s.mode === 'focus' && s.stored.feyz === '0' && s.stored.tema === '"amoled"', 'later choice overwritten: ' + JSON.stringify(s));
      return s;
    });
    await check('No page errors', async () => { assert(!app.errors.length, app.errors.join('\n')); return { errors: 0 }; });
  } finally { await app.close(); }

  app = await open({ 'sukun.ui.shellMode': null, 'sukun.shell.r716': null });
  try {
    await check('A new device starts as Klasik + Feyz and stores only the reset flag', async () => {
      const s = await state(app.page);
      assert(s.mode === 'classic' && s.appearance === 'feyz' && s.feyzScene, 'default changed: ' + JSON.stringify(s));
      assert(s.stored.mode === null && s.stored.feyz === null && s.stored.flag === '1', 'unexpected writes: ' + JSON.stringify(s));
      return s;
    });
  } finally { await app.close(); }

  app = await open({ 'sukun.ui.shellMode': 'classic', 'sukun.shell.r716': '1', 'sukun.tema': '"lacivert"' });
  try {
    await check('Other palettes and an already default layout are left as they are', async () => {
      const s = await state(app.page);
      assert(s.mode === 'classic' && s.appearance === 'feyz' && s.stored.tema === '"lacivert"', 'touched a non-blocking choice: ' + JSON.stringify(s));
      return s;
    });
  } finally { await app.close(); }

  const passed = results.filter(r => r.passed).length;
  const report = { suite: 'r1281-defaults-reset', browserExecuted: true, total: results.length, passed, allPassed: passed === results.length, scope: 'Linux Chromium 384x747 touch emulation; not a physical phone.', results };
  if (out) fs.writeFileSync(out, JSON.stringify(report, null, 2));
  console.log(JSON.stringify({ total: report.total, passed, failed: results.filter(r => !r.passed).map(r => ({ name: r.name, error: r.error })) }, null, 1));
  if (!report.allPassed) process.exitCode = 1;
})().catch(error => { console.error(error); process.exitCode = 1; });
