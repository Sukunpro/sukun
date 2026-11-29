'use strict';
// r1282 phone notifications in native Chromium. The Android shell is produced by
// android/web/android_shell.py from the repository's nero.html and served from the
// packaged origin; a scripted stand-in plays the Android host's side of the
// message port. Alarms and posting are native code and are not claimed here.
const fs = require('node:fs'), path = require('node:path'), {execFileSync} = require('node:child_process');
const {chromium} = require('playwright');
const root = path.resolve(process.argv[2] || path.join(__dirname, '../..'));
const out = process.argv[3] ? path.resolve(process.argv[3]) : null;
const ORIGIN = 'https://appassets.androidplatform.net';
// Monday 30 November 2026, 10:30 in Istanbul: İşrak · Duhâ is the current period.
const NOW = Date.parse('2026-11-30T07:30:00Z');
const GEO = JSON.stringify({lat: 41.015, lon: 28.979});
// A returning user who has already seen the tour and its newest steps.
const TOUR = JSON.stringify((/const OB_BUILD='([^']+)'/.exec(fs.readFileSync(path.join(root, 'nero.html'), 'utf8')) || [])[1] || '');
const results = [];
const assert = (ok, message) => { if (!ok) throw new Error(message); };
async function check(name, fn) {
  try { results.push({name, passed: true, evidence: await fn()}); }
  catch (error) { results.push({name, passed: false, error: String(error && error.stack || error).slice(0, 1500)}); }
}
const mime = {'.html': 'text/html; charset=utf-8', '.js': 'application/javascript', '.json': 'application/json', '.css': 'text/css',
  '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.mp3': 'audio/mpeg', '.webmanifest': 'application/manifest+json'};

function androidShell() {
  return execFileSync('python3', ['-I', '-c', `
import pathlib, re, sys, types
root = pathlib.Path(sys.argv[1])
source = root / 'android/web/android_shell.py'
html = (root / 'nero.html').read_bytes()
release = re.search(rb'<meta name="sukun-build" content="(r\\d+)"', html).group(1).decode()
module = types.ModuleType('android_shell'); module.__file__ = str(source)
exec(compile(source.read_text('utf-8').replace("'r1278'", repr(release)), str(source), 'exec'), module.__dict__)
sys.stdout.buffer.write(module.android_shell(html))
`, root], {maxBuffer: 96 * 1024 * 1024});
}

async function open({shell, android = true, seed = {}}) {
  const browser = await chromium.launch({executablePath: process.env.CHROMIUM_PATH || '/tmp/sukun-browser/chromium', headless: true,
    args: ['--no-sandbox', '--disable-gpu', '--autoplay-policy=no-user-gesture-required']});
  const context = await browser.newContext({viewport: {width: 384, height: 747}, locale: 'tr-TR', timezoneId: 'Europe/Istanbul', serviceWorkers: 'block', hasTouch: true});
  const errors = [], external = [];
  const base = android ? ORIGIN + '/sukun/' : 'https://sukun.test/';
  await context.route('**/*', async route => {
    const url = route.request().url();
    if (!url.startsWith(base)) { if (!/^(data|blob):/.test(url)) external.push(url); return url.startsWith('data:') || url.startsWith('blob:') ? route.continue() : route.abort(); }
    let rel = decodeURIComponent(new URL(url).pathname.slice(new URL(base).pathname.length)) || 'nero.html';
    if (android && (rel === 'nero.html' || rel === 'index.html')) return route.fulfill({status: 200, contentType: mime['.html'], body: shell});
    const file = path.resolve(root, rel);
    if (!file.startsWith(root + path.sep) || !fs.existsSync(file) || !fs.statSync(file).isFile()) return route.fulfill({status: 404, body: ''});
    return route.fulfill({status: 200, contentType: mime[path.extname(file)] || 'application/octet-stream', body: fs.readFileSync(file)});
  });
  await context.addInitScript(seed => {
    for (const [key, value] of Object.entries({'sukun.obDone': '1', 'sukun.onboardSeen': '1', 'sukun.ui.shellMode': 'classic', 'sukun.shell.r716': '1', 'sukun.ui.defaultsReset.r1281': '1', ...seed.base, ...seed.extra}))
      if (value != null && localStorage.getItem(key) === null) localStorage.setItem(key, value);
    // Stand-in for the Android host's end of the notices channel.
    const host = window.__host = {log: [], port: null, grant: true, schedule: [],
      status: {type: 'status', sdk: 34, permission: 'prompt', asking: false, appEnabled: true, enabled: false, scheduled: 0, next: 0, delivered: [],
        channels: {esma: true, berhet: true, warning: true, reminder: true}},
      reply() { host.port?.postMessage(JSON.stringify(host.status)); },
      connect() {
        const channel = new MessageChannel();
        host.port = channel.port1;
        channel.port1.onmessage = e => { const m = JSON.parse(e.data); host.log.push(m); host.handle(m); };
        window.dispatchEvent(new MessageEvent('message', {data: 'sukun-notices-v1', ports: [channel.port2]}));
      },
      handle(m) {
        const s = host.status;
        if (m.type === 'config') { s.enabled = m.enabled; if (!m.enabled) { host.schedule = []; s.scheduled = 0; } host.reply(); }
        else if (m.type === 'status') host.reply();
        else if (m.type === 'schedule') { host.schedule = s.enabled ? m.items : []; s.scheduled = host.schedule.length; s.next = host.schedule[0]?.at || 0; host.reply(); }
        else if (m.type === 'permission') { s.asking = true; host.reply(); setTimeout(() => { s.asking = false; s.permission = host.grant ? 'granted' : 'denied'; host.reply(); }, 60); }
        else if (m.type === 'ack') s.delivered = s.delivered.filter(d => !m.ids.includes(d.id));
      },
      send(packet) { host.port.postMessage(JSON.stringify(packet)); }
    };
  }, {base: {'sukun.obSeenBuild': TOUR}, extra: seed});
  const page = await context.newPage();
  // Optional: SUKUN_CPU_THROTTLE=4 reproduces a slower CI machine locally.
  if (+process.env.SUKUN_CPU_THROTTLE > 1) await (await context.newCDPSession(page)).send('Emulation.setCPUThrottlingRate', {rate: +process.env.SUKUN_CPU_THROTTLE});
  await page.clock.setFixedTime(NOW);
  page.on('pageerror', e => errors.push(e.stack || e.message));
  await page.goto(base + 'nero.html', {waitUntil: 'load', timeout: 90000});
  await page.waitForFunction(() => !!window.SukunAlertCenter && !!window.SukunSacredTiming, null, {timeout: 20000});
  // Slower machines open a pending tour later; close any tour before the checks start.
  await page.waitForFunction(() => !window.__obNewPending, null, {timeout: 20000}).catch(() => {});
  await page.waitForTimeout(2200);
  for (let i = 0; i < 3 && await page.locator('#obSkip').isVisible().catch(() => false); i++) {
    await page.locator('#obSkip').click().catch(() => {});
    await page.waitForTimeout(700);
  }
  return {browser, context, page, errors, external, async close() { await context.close(); await browser.close(); }};
}
const messages = (page, type) => page.evaluate(type => window.__host.log.filter(m => m.type === type), type);
const lastOf = async (page, type) => (await messages(page, type)).at(-1);
// The production page is large; wait for the outcome instead of a fixed time.
const until = (page, predicate, arg) => page.waitForFunction(predicate, arg, {timeout: 15000, polling: 100});
const mark = page => page.evaluate(() => window.__host.log.length);
async function after(page, start, type, predicate = () => true) {
  for (const stop = Date.now() + 15000; Date.now() < stop; await page.waitForTimeout(100)) {
    const log = await page.evaluate(start => window.__host.log.slice(start), start);
    if (log.some(m => m.type === type && predicate(m))) return;
  }
  throw new Error('timed out waiting for ' + type);
}

(async () => {
  const shell = androidShell();
  let app = await open({shell, seed: {'sukun.geo': GEO}});
  try {
    await check('The live in-app alerts and the forecast for the phone share ids and text', async () => {
      const r = await app.page.evaluate(() => {
        const items = window.SukunAlertCenter.snapshot().items, T = window.SukunSacredTiming;
        const live = prefix => items.find(x => x.id.startsWith(prefix));
        // Each live alert is compared with the forecast for the minute it started.
        const at = (topic, start) => T.forecast(start - 1, start + 60000, [topic])[0];
        const vakit = live('esma-vakit:');
        return {day: {live: live('esma-day:'), plan: at('day', new Date(2026, 10, 30, 8, 0).getTime())},
          hour: {live: live('esma-hour:'), plan: at('hour', +T.planetaryHour(new Date()).start)},
          vakit: {live: vakit, plan: T.forecast(Date.now() - 6 * 3600000, Date.now(), ['vakit']).find(x => x.item.id === vakit?.id)},
          topics: [...new Set(T.forecast(Date.now(), Date.now() + 86400000).map(x => x.topic))]};
      });
      for (const key of ['day', 'vakit', 'hour']) {
        const {live, plan} = r[key];
        assert(live && plan, key + ' missing: ' + JSON.stringify(r[key]).slice(0, 300));
        assert(live.id === plan.item.id && live.title === plan.item.title && live.body === plan.item.body, key + ' differs: ' + JSON.stringify(r[key]).slice(0, 600));
        assert(JSON.stringify(live.meta) === JSON.stringify(plan.item.meta) && live.actionLabel === plan.item.actionLabel, key + ' action differs');
      }
      assert(r.vakit.live.id === 'esma-vakit:2026-11-30:israk', 'unexpected period ' + r.vakit.live.id);
      return {day: r.day.live.id, vakit: r.vakit.live.id, hour: r.hour.live.title, topics: r.topics};
    });

    await check('Before the host connects the card explains it is waiting and does not plan anything', async () => {
      const s = await app.page.evaluate(() => ({card: !!document.querySelector('#tab-ntf > #sukunPhoneNotices'), before: document.getElementById('sukunPhoneNotices')?.nextElementSibling?.id,
        master: document.getElementById('sukunPhoneMaster')?.disabled, status: document.getElementById('sukunPhoneStatus')?.textContent,
        delivery: document.getElementById('r1277Delivery')?.textContent, body: document.getElementById('sukunPhoneBody')?.hidden}));
      assert(s.card && s.before === 'r1277Suggestions', 'card placement ' + JSON.stringify(s));
      assert(s.master === true && /bekleniyor/.test(s.status), 'master should wait for the host ' + JSON.stringify(s));
      assert(/Telefon bildirimleri › Günlük öneri/.test(s.delivery), 'Android delivery text ' + s.delivery);
      assert(s.body === true, 'topics should be hidden while off');
      return s;
    });

    await check('Connecting sends the settings, asks for the status and plans nothing while off', async () => {
      await app.page.evaluate(() => window.__host.connect());
      await after(app.page, 0, 'schedule');
      await until(app.page, () => /Kapalı/.test(document.getElementById('sukunPhoneStatus').textContent));
      const config = await lastOf(app.page, 'config'), schedule = await lastOf(app.page, 'schedule');
      const text = await app.page.locator('#sukunPhoneStatus').textContent();
      assert(config && config.enabled === false && config.quiet.on === true && config.quiet.start === 1380 && config.quiet.end === 420, 'config ' + JSON.stringify(config));
      assert(schedule && Array.isArray(schedule.items) && schedule.items.length === 0, 'schedule while off ' + JSON.stringify(schedule));
      assert(/Kapalı/.test(text), 'status ' + text);
      return {config, text};
    });

    await check('Turning it on asks Android first, then plans day and period notices for 7 days', async () => {
      await app.page.locator('.tab[data-t="ntf"]').click();
      await app.page.waitForTimeout(250);
      let start = await mark(app.page);
      await app.page.locator('#sukunPhoneMaster').click();
      await after(app.page, start, 'schedule', m => m.items.length > 0);
      await until(app.page, () => /sonraki bildirim/.test(document.getElementById('sukunPhoneStatus').textContent));
      const log = await app.page.evaluate(() => window.__host.log.map(m => m.type));
      const firstPermission = log.indexOf('permission'), configAfter = log.lastIndexOf('config');
      assert(firstPermission >= 0 && configAfter > firstPermission, 'order ' + log.join(','));
      const items = (await lastOf(app.page, 'schedule')).items;
      const topics = [...new Set(items.map(x => x.topic))].sort();
      assert(topics.join() === 'day,vakit', 'default topics ' + topics);
      assert(items.every((x, i) => x.at > Date.parse('2026-11-30T07:30:00Z') && x.until > x.at && (!i || items[i - 1].at <= x.at)), 'times not future/sorted');
      assert(items.every(x => x.at <= Date.parse('2026-11-30T07:30:00Z') + 7 * 86400000), 'beyond 7 days');
      const days = items.filter(x => x.topic === 'day');
      assert(days.length === 7 && days[0].id === 'esma-day:2026-12-01' && new Date(days[0].at).toISOString() === '2026-12-01T05:00:00.000Z', 'day items ' + JSON.stringify(days.slice(0, 2)));
      assert(!items.some(x => x.id === 'esma-day:2026-11-30' || x.id === 'esma-vakit:2026-11-30:israk'), 'items already in the app were planned again');
      const vakit = items.filter(x => x.topic === 'vakit');
      assert(vakit.length >= 30 && vakit.every(x => /^esma-vakit:\d{4}-\d\d-\d\d:(teheccud|seher|israk|ogle|ikindi|aksam|gece)$/.test(x.id) && x.kind === 'esma'), 'vakit items');
      assert(vakit.every(x => x.data && x.data.source && x.title.endsWith('zikir vakti')), 'vakit data');
      const state = await app.page.evaluate(() => ({text: document.getElementById('sukunPhoneStatus').textContent, body: document.getElementById('sukunPhoneBody').hidden,
        checked: document.getElementById('sukunPhoneMaster').getAttribute('aria-checked'), test: document.getElementById('sukunPhoneTest').hidden,
        stored: JSON.parse(localStorage.getItem('sukun.android.notices.v1'))}));
      assert(state.checked === 'true' && !state.body && !state.test && state.stored.enabled === true, 'ui ' + JSON.stringify(state));
      assert(/Açık · sonraki bildirim/.test(state.text), 'status ' + state.text);
      return {count: items.length, first: items[0], text: state.text};
    });

    await check('Planetary hours and the daily suggestion are added only when chosen', async () => {
      let start = await mark(app.page);
      await app.page.locator('#sukunPhone_hour').click();
      await app.page.locator('#sukunPhone_daily').click();
      await after(app.page, start, 'schedule', m => m.items.some(x => x.topic === 'daily') && m.items.some(x => x.topic === 'hour'));
      let items = (await lastOf(app.page, 'schedule')).items;
      const hours = items.filter(x => x.topic === 'hour'), daily = items.filter(x => x.topic === 'daily');
      assert(hours.length > 10 && hours.every(x => x.at <= Date.parse('2026-11-30T07:30:00Z') + 3 * 86400000), 'hour items ' + hours.length);
      assert(hours.every((x, i) => !i || x.at - hours[i - 1].at >= 85 * 60000), 'hour spacing');
      assert(daily.length === 7 && daily[0].id === 'daily:2026-12-01' && daily[0].kind === 'reminder' && daily[0].title === 'Sabah önerisi', 'daily ' + JSON.stringify(daily[0]));
      await app.page.locator('#sukunPhoneDaily').fill('20:30');
      start = await mark(app.page);
      await app.page.locator('#sukunPhoneDaily').dispatchEvent('change');
      await after(app.page, start, 'schedule', m => m.items.some(x => x.title === 'Akşam önerisi'));
      items = (await lastOf(app.page, 'schedule')).items;
      const evening = items.filter(x => x.topic === 'daily');
      assert(evening[0].id === 'daily:2026-11-30' && evening[0].title === 'Akşam önerisi' && new Date(evening[0].at).toISOString() === '2026-11-30T17:30:00.000Z', 'evening ' + JSON.stringify(evening[0]));
      return {hours: hours.length, daily: evening[0]};
    });

    await check('Quiet hours are sent to Android in minutes and can be turned off', async () => {
      await app.page.locator('#sukunPhoneQuietStart').fill('22:15');
      let start = await mark(app.page);
      await app.page.locator('#sukunPhoneQuietStart').dispatchEvent('change');
      await after(app.page, start, 'config', m => m.quiet.start === 1335);
      let config = await lastOf(app.page, 'config');
      assert(config.quiet.on && config.quiet.start === 22 * 60 + 15 && config.quiet.end === 420, 'quiet ' + JSON.stringify(config));
      start = await mark(app.page);
      await app.page.locator('#sukunPhoneQuiet').click();
      await after(app.page, start, 'config', m => m.quiet.on === false);
      config = await lastOf(app.page, 'config');
      const hidden = await app.page.locator('#sukunPhoneQuietTimes').isHidden();
      assert(config.quiet.on === false && hidden, 'quiet off ' + JSON.stringify(config));
      await app.page.locator('#sukunPhoneQuiet').click();
      return config;
    });

    await check('Notices shown while the app was closed join the in-app list, unread, and are acknowledged', async () => {
      const delivered = {id: 'esma-vakit:2026-11-30:seher', kind: 'esma', topic: 'vakit', title: 'Seher · Fecir · zikir vakti', body: 'Yâ Gaffâr · fecirden tulûa · istiğfar demi.',
        at: Date.parse('2026-11-30T04:10:00Z'), until: Date.parse('2026-11-30T04:55:00Z'), deliveredAt: Date.parse('2026-11-30T04:12:00Z'),
        data: {source: 'SÜKÛN cihaz-içi güneş/vakit rehberi', actionLabel: 'Esmâya git', meta: {action: 'esma', name: 'Gaffâr', layer: 'sukun-vakit'}}};
      const start = await mark(app.page);
      await app.page.evaluate(d => { window.__host.status.delivered = [d]; window.__host.reply(); }, delivered);
      await after(app.page, start, 'sync', m => m.unread.includes('esma-vakit:2026-11-30:seher'));
      const r = await app.page.evaluate(() => ({item: window.SukunAlertCenter.snapshot().items.find(x => x.id === 'esma-vakit:2026-11-30:seher'),
        ack: window.__host.log.filter(m => m.type === 'ack').at(-1), sync: window.__host.log.filter(m => m.type === 'sync').at(-1)}));
      assert(r.item && r.item.read === false && r.item.at === Date.parse('2026-11-30T04:12:00Z') && r.item.actionLabel === 'Esmâya git' && r.item.meta.name === 'Gaffâr', 'item ' + JSON.stringify(r.item));
      assert(r.ack && r.ack.ids.includes('esma-vakit:2026-11-30:seher'), 'ack ' + JSON.stringify(r.ack));
      assert(r.sync && r.sync.unread.includes('esma-vakit:2026-11-30:seher'), 'sync ' + JSON.stringify(r.sync));
      return {item: r.item.id, unread: r.sync.unread.length};
    });

    await check('Opening a notice marks it read, shows Bildirimler and tells Android to clear it', async () => {
      await app.page.locator('.tab[data-t="amb"]').click().catch(() => {});
      const start = await mark(app.page);
      await app.page.evaluate(() => window.__host.send({type: 'open', id: 'esma-vakit:2026-11-30:seher'}));
      await after(app.page, start, 'sync', m => !m.unread.includes('esma-vakit:2026-11-30:seher'));
      const r = await app.page.evaluate(() => ({read: window.SukunAlertCenter.snapshot().items.find(x => x.id === 'esma-vakit:2026-11-30:seher')?.read,
        tab: !document.getElementById('tab-ntf').hidden, sync: window.__host.log.filter(m => m.type === 'sync').at(-1)}));
      assert(r.read === true && r.tab, 'open ' + JSON.stringify(r));
      assert(r.sync && !r.sync.unread.includes('esma-vakit:2026-11-30:seher'), 'still unread for Android ' + JSON.stringify(r.sync));
      return r;
    });

    await check('With the screen off, warnings and unexpected audio stops are posted; ordinary pauses are not', async () => {
      await app.page.evaluate(() => { Object.defineProperty(document, 'hidden', {configurable: true, get: () => true}); document.dispatchEvent(new Event('visibilitychange')); });
      await app.page.waitForTimeout(200);
      await app.page.evaluate(() => {
        window.SukunAlertCenter.push({id: 'neuro:test:1', kind: 'warning', title: 'Uzun oturum', body: 'Bir mola iyi gelebilir.'});
        window.dispatchEvent(new CustomEvent('sukun:playbackstopreason', {detail: {code: 'user-paused', scope: 'zikir', at: Date.now() - 5}}));
        window.dispatchEvent(new CustomEvent('sukun:playbackstopreason', {detail: {code: 'unknown', scope: 'recording', at: Date.now()}}));
        window.SukunAlertCenter.push({id: 'esma-test:quiet', kind: 'esma', title: 'Esmâ', body: '…'});
      });
      await until(app.page, () => window.__host.log.filter(m => m.type === 'post').length >= 2);
      await app.page.waitForTimeout(400);
      const posts = await messages(app.page, 'post');
      const ids = posts.map(p => p.item.id);
      assert(ids.includes('neuro:test:1') && ids.some(id => id.startsWith('stop:')), 'posts ' + JSON.stringify(ids));
      assert(!ids.includes('esma-test:quiet') && posts.length === 2, 'unexpected posts ' + JSON.stringify(ids));
      const stop = posts.find(p => p.item.id.startsWith('stop:')).item;
      assert(stop.kind === 'warning' && stop.title === 'Ses durdu · Ses kaydı' && /nedeni belirlenemedi/.test(stop.body), 'stop ' + JSON.stringify(stop));
      await app.page.evaluate(() => { Object.defineProperty(document, 'hidden', {configurable: true, get: () => false}); document.dispatchEvent(new Event('visibilitychange')); });
      return ids;
    });

    await check('A refused permission shows how to turn it on and keeps the choice', async () => {
      await app.page.evaluate(() => { window.__host.status.permission = 'denied'; window.__host.reply(); });
      await until(app.page, () => /izni kapalı/.test(document.getElementById('sukunPhoneStatus').textContent));
      const r = await app.page.evaluate(() => ({text: document.getElementById('sukunPhoneStatus').textContent, test: document.getElementById('sukunPhoneTest').hidden,
        settings: document.getElementById('sukunPhoneSettings').hidden, on: JSON.parse(localStorage.getItem('sukun.android.notices.v1')).enabled}));
      assert(/izni kapalı/.test(r.text) && r.test && !r.settings && r.on, 'denied ' + JSON.stringify(r));
      const start = await mark(app.page);
      await app.page.locator('#sukunPhoneSettings').click();
      await after(app.page, start, 'settings');
      return r;
    });

    await check('Turning it off clears the plan and hides the choices', async () => {
      const start = await mark(app.page);
      await app.page.locator('#sukunPhoneMaster').click();
      await after(app.page, start, 'schedule', m => m.items.length === 0);
      const config = await lastOf(app.page, 'config'), schedule = await lastOf(app.page, 'schedule');
      const hidden = await app.page.locator('#sukunPhoneBody').isHidden();
      assert(config.enabled === false && schedule.items.length === 0 && hidden, 'off ' + JSON.stringify({config, n: schedule.items.length, hidden}));
      return {config};
    });

    await check('Berhetiyye stays out of the plan and the list while the section is locked', async () => {
      const r = await app.page.evaluate(() => ({row: document.getElementById('sukunPhone_berhet').closest('.sukunPhoneRow').hidden,
        planned: window.SukunSacredTiming.forecast(Date.now(), Date.now() + 40 * 86400000, ['berhet']).length}));
      assert(r.row === true && r.planned === 0, 'berhet ' + JSON.stringify(r));
      return r;
    });

    await check('English labels follow the app language', async () => {
      await app.page.evaluate(() => { window.I18N.lang = 'en'; window.dispatchEvent(new CustomEvent('sukun:languagechange')); });
      await until(app.page, () => document.getElementById('sukunPhoneTitle').textContent === 'Phone notifications').catch(() => {});
      const r = await app.page.evaluate(() => ({title: document.getElementById('sukunPhoneTitle').textContent, master: document.getElementById('sukunPhoneMasterLabel').firstChild.textContent}));
      await app.page.evaluate(() => { window.I18N.lang = 'tr'; window.dispatchEvent(new CustomEvent('sukun:languagechange')); });
      assert(r.title === 'Phone notifications' && r.master === 'Send to my phone too', 'en ' + JSON.stringify(r));
      return r;
    });

    await check('Card fits a 384 px screen without overflow and keeps 44 px controls', async () => {
      await app.page.evaluate(() => { window.__host.status.permission = 'granted'; window.__host.reply(); });
      await app.page.locator('#sukunPhoneMaster').click();
      await until(app.page, () => !document.getElementById('sukunPhoneBody').hidden && !document.getElementById('sukunPhoneTest').hidden);
      await app.page.locator('#sukunPhoneNotices').scrollIntoViewIfNeeded();
      const r = await app.page.evaluate(() => {
        const card = document.getElementById('sukunPhoneNotices'), box = card.getBoundingClientRect();
        // A switch keeps the app's 46×26 drawing; its whole row is the touch target.
        const area = el => { const r = (el.closest('.sukunPhoneRow') || el).getBoundingClientRect(); return {w: r.width, h: r.height}; };
        const small = [...card.querySelectorAll('button,input')].filter(el => el.offsetParent && (area(el).h < 44 || area(el).w < 44)).map(el => el.id + ' ' + JSON.stringify(area(el)));
        const wide = [...card.querySelectorAll('*')].filter(el => el.offsetParent && el.getBoundingClientRect().right > innerWidth + 0.5).map(el => el.id || el.className);
        const tiny = [...card.querySelectorAll('small,p,span,label,button')].filter(el => el.offsetParent && el.textContent.trim() && parseFloat(getComputedStyle(el).fontSize) < 12).map(el => el.id || el.className || el.tagName);
        return {width: box.width, right: box.right, small, wide, tiny};
      });
      if (out) await app.page.locator('#sukunPhoneNotices').screenshot({path: out.replace(/\.json$/, '') + '-card.png'});
      assert(r.right <= 384.5 && !r.wide.length, 'overflow ' + JSON.stringify(r));
      assert(!r.small.length, 'small targets ' + r.small.join());
      assert(!r.tiny.length, 'tiny text ' + r.tiny.join());
      return r;
    });

    await check('Tapping the text of a row operates its switch', async () => {
      const before = await app.page.evaluate(() => JSON.parse(localStorage.getItem('sukun.android.notices.v1')).topics.hour);
      await app.page.locator('#sukunPhone_hourLabel').click();
      await until(app.page, b => JSON.parse(localStorage.getItem('sukun.android.notices.v1')).topics.hour === !b, before);
      const r = await app.page.evaluate(() => ({checked: document.getElementById('sukunPhone_hour').getAttribute('aria-checked'), role: document.getElementById('sukunPhone_hour').getAttribute('role'),
        name: document.getElementById('sukunPhone_hour').getAttribute('aria-labelledby')}));
      assert(r.checked === String(!before) && r.role === 'switch' && r.name === 'sukunPhone_hourLabel', 'row tap ' + JSON.stringify(r));
      return r;
    });

    await check('No page errors and nothing outside the packaged origin', async () => {
      assert(!app.errors.length, app.errors.join('\n'));
      assert(!app.external.length, 'external ' + app.external.slice(0, 3).join());
      return {errors: 0};
    });
  } finally { await app.close(); }

  app = await open({shell, android: false, seed: {'sukun.geo': GEO}});
  try {
    await check('The web version has no phone card and keeps its own message', async () => {
      const r = await app.page.evaluate(() => ({card: !!document.getElementById('sukunPhoneNotices'), api: typeof window.SukunPhoneNotices,
        delivery: document.getElementById('r1277Delivery')?.textContent, forecast: window.SukunSacredTiming.forecast(Date.now(), Date.now() + 86400000).length,
        suggestion: window.SukunDailySuggestion.at(new Date(2026, 10, 30, 21, 0)).title}));
      assert(!r.card && r.api === 'undefined', 'android card on web ' + JSON.stringify(r));
      assert(/web push|gönderici/.test(r.delivery), 'web delivery text ' + r.delivery);
      assert(r.forecast > 3 && r.suggestion === 'Akşam önerisi', 'shared api ' + JSON.stringify(r));
      assert(!app.errors.length, app.errors.join('\n'));
      return r;
    });
  } finally { await app.close(); }

  const passed = results.every(r => r.passed);
  const report = {suite: 'r1282-android-notices', passed, results};
  if (out) fs.writeFileSync(out, JSON.stringify(report, null, 2));
  for (const r of results) console.log((r.passed ? 'PASS ' : 'FAIL ') + r.name + (r.passed ? '' : '\n  ' + r.error));
  process.exit(passed ? 0 : 1);
})().catch(error => { console.error(error); process.exit(1); });
