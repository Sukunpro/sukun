'use strict';
// r1288: When Android ends the page renderer during playback (memory pressure or a
// crash), the host keeps a small receipt and hands it to the reloaded page, which
// records it as the stop reason. Configuration changes no longer recreate the page.
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const root = path.resolve(process.argv[2] || path.join(__dirname, '../..'));
const out = process.argv[3] ? path.resolve(process.argv[3]) : null;
const read = f => fs.readFileSync(path.join(root, f), 'utf8');
const results = [];
const assert = (ok, msg) => { if (!ok) throw new Error(msg); };
function check(name, fn) {
  try { results.push({name, passed: true, evidence: fn()}); }
  catch (e) { results.push({name, passed: false, error: String(e && e.stack || e).slice(0, 1200)}); }
}

check('manifest keeps the page across display, font, locale and colour changes', () => {
  const m = /android:configChanges="([^"]+)"/.exec(read('android/AndroidManifest.xml'));
  assert(m, 'configChanges missing');
  const have = new Set(m[1].split('|'));
  for (const k of ['orientation', 'screenSize', 'smallestScreenSize', 'screenLayout', 'uiMode', 'density',
    'fontScale', 'locale', 'layoutDirection', 'colorMode', 'keyboard', 'keyboardHidden', 'navigation']) {
    assert(have.has(k), 'missing ' + k);
  }
  return m[1];
});

check('renderer loss during playback leaves a receipt before the page is recreated', () => {
  const s = read('android/src/tr/sukun/cevrimdisi/MainActivity.java');
  const i = s.indexOf('onRenderProcessGone');
  const body = s.slice(i, s.indexOf('return true;\n        }\n    }', i));
  assert(/playback\.wanted\(\)/.test(body), 'only while playing');
  assert(/putLong\("rendererGoneAt"/.test(body) && /didCrash\(\)/.test(body), 'receipt fields');
  assert(body.indexOf('rendererGoneAt') < body.indexOf('recoverRenderer()'), 'receipt before recreate');
  return true;
});

check('playback channel hands the receipt once, only fresh ones, and only time + crash flag', () => {
  const s = read('android/src/tr/sukun/cevrimdisi/PlaybackChannel.java');
  assert(/sendRendererReceipt\(\);\s*\}/.test(s), 'sent on connect');
  const i = s.indexOf('private void sendRendererReceipt');
  const body = s.slice(i, s.indexOf('\n    }\n', i));
  assert(/remove\("rendererGoneAt"\)/.test(body), 'consumed once');
  assert(/12L \* 60L \* 60L \* 1000L/.test(body), 'freshness window');
  assert(/put\("type", "renderer-gone"\)\.put\("at", at\)\.put\("crashed", crashed\)\.put\("killed", killed\)/.test(body), 'payload');
  assert(/fresh && left > 0L/.test(body) && /remove\("playingLeftAt"\)/.test(body), 'process-kill receipt once per fresh process');
  assert(/if \(!shown && wanted\) prefs\(\)\.edit\(\)\.putLong\("playingLeftAt"/.test(s) && /if \(!playing\) prefs\(\)\.edit\(\)\.remove\("playingLeftAt"\)/.test(s), 'left-while-playing mark');
  return true;
});

check('page turns the receipt into a stop reason (simulated Android origin)', () => {
  const src = read('android/web/playback-android.js');
  const events = [];
  const listeners = {};
  const win = {
    addEventListener: (t, f) => { (listeners[t] = listeners[t] || []).push(f); },
    dispatchEvent: e => { events.push(e); return true; },
    SukunAudioTruth: {snapshot: () => ({state: 'idle'})}
  };
  win.top = win;
  class CustomEvent { constructor(type, init) { this.type = type; this.detail = init && init.detail; } }
  const ctx = {window: win, location: {origin: 'https://appassets.androidplatform.net'}, document: {hidden: false},
    CustomEvent, JSON, Number, Math, Date, String, Set, setTimeout, clearTimeout};
  vm.runInNewContext(src, ctx);
  const port = {postMessage() {}, close() {}};
  for (const f of listeners.message) f({data: 'sukun-playback-v1', ports: [port], source: null});
  assert(typeof port.onmessage === 'function', 'port listener');
  const at = Date.now() - 1000;
  port.onmessage({data: JSON.stringify({type: 'renderer-gone', at, crashed: false})});
  port.onmessage({data: JSON.stringify({type: 'renderer-gone', at, crashed: true})});
  port.onmessage({data: JSON.stringify({type: 'renderer-gone', at, crashed: false, killed: true})});
  port.onmessage({data: 'not json'});
  port.onmessage({data: JSON.stringify({type: 'other', at})});
  const stops = events.filter(e => e.type === 'sukun:playbackstopped').map(e => e.detail);
  assert(stops.length === 3 && stops[2].code === 'process-killed', 'events ' + JSON.stringify(stops));
  assert(stops[0].code === 'renderer-gone' && stops[1].code === 'renderer-crash' && stops.every(d => d.scope === 'all' && d.at === at), JSON.stringify(stops));
  return stops;
});

check('stop reason accepts both codes and the dialog names them in Turkish and English', () => {
  const r = read('assets/runtime/playback-stop-reason-r1263.js');
  assert(/'renderer-gone', 'renderer-crash', 'process-killed'[,\]]/.test(r), 'codes'); // r1326: ses odağı kodları sona eklenir
  assert(/localStorage\.setItem\(key/.test(r) && /keepMs = 12 \* 60 \* 60 \* 1000/.test(r), 'receipt survives restart for 12 hours');
  const ui = read('assets/runtime/playback-stop-ui-r1263.js');
  assert(/'renderer-gone': \['Android, bellek darlığı/.test(ui) && /'renderer-crash': \['Uygulamanın sayfası beklenmedik/.test(ui) && /'process-killed': \['Sükûn arka plandayken Android/.test(ui), 'messages');
  return true;
});

const passed = results.filter(r => r.passed).length;
const report = {passed, total: results.length, results, scope: 'Android host and page source contracts for the renderer-gone stop reason; the Java side is compiled by the AAB workflow.'};
if (out) { fs.mkdirSync(path.dirname(out), {recursive: true}); fs.writeFileSync(out, JSON.stringify(report, null, 1)); }
console.log(JSON.stringify({passed, total: results.length, failures: results.filter(r => !r.passed).map(r => [r.name, r.error.slice(0, 400)])}, null, 1));
process.exitCode = passed === results.length ? 0 : 1;
