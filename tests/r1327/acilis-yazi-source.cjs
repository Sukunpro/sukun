'use strict';
// r1327: Android uygulamasının açılışında da logonun altında SÜKÛN yazısı görünür.
// Kök neden: android/pack.py, android/brand altındaki PNG'leri site köküne kopyalar; orada duran yazısız eski
// logo kopyası, webdeki yazılı logoyu (assets/branding/sukun-frameless-logo-r1029.png) uygulamada eziyordu.
// Ayrıca yerel açılış ekranına (Android 12+ marka görseli ve eski sürümlerde pencere arka planı) ad eklendi.
const fs = require('node:fs'), path = require('node:path');
const root = path.resolve(process.argv[2] || path.join(__dirname, '../..'));
const out = process.argv[3] ? path.resolve(process.argv[3]) : null;
const read = f => fs.readFileSync(path.join(root, f), 'utf8');
const results = [];
const assert = (ok, msg) => { if (!ok) throw new Error(msg); };
function check(name, fn) {
  try { results.push({name, passed: true, evidence: fn()}); }
  catch (e) { results.push({name, passed: false, error: String(e && e.stack || e).slice(0, 1200)}); }
}
function walk(d) { return fs.existsSync(d) ? fs.readdirSync(d, {withFileTypes: true}).flatMap(e => e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]) : []; }

check('Android paketi webdeki yazılı giriş logosunu ezmez', () => {
  const pack = read('android/pack.py');
  assert(/\(APP \/ "brand"\)\.rglob\("\*\.png"\)/.test(pack), 'pack.py brand kopyalama düzeni değişti; bu sınama gözden geçirilmeli');
  const brand = path.join(root, 'android/brand');
  const ezen = walk(brand).map(f => path.relative(brand, f)).filter(r => r.startsWith('assets' + path.sep + 'branding'));
  assert(ezen.length === 0, 'android/brand/assets/branding altında web görselini ezen dosya var: ' + ezen.join(', '));
  assert(fs.existsSync(path.join(root, 'assets/branding/sukun-frameless-logo-r1029.png')), 'web giriş logosu yok');
  assert(read('nero.html').includes('<div id="sukun-auto-intro"'), 'giriş katmanı yok');
  return true;
});

check('Android 12+ açılış ekranı simgenin altında SÜKÛN marka görselini gösterir', () => {
  const s = read('android/res/values-v31/styles.xml');
  assert(s.includes('<item name="android:windowSplashScreenBrandingImage">@drawable/splash_brand</item>'), 'marka görseli tanımlı değil');
  const png = fs.readFileSync(path.join(root, 'android/res/drawable-nodpi/splash_brand.png'));
  assert(png.readUInt32BE(0) === 0x89504e47, 'splash_brand.png PNG değil');
  const w = png.readUInt32BE(16), h = png.readUInt32BE(20);
  assert(Math.abs(w / h - 2.5) < 0.01, 'marka görseli 200×80 oranında olmalı: ' + w + '×' + h);
  return {w, h};
});

check('Eski Android sürümlerinde pencere arka planında logo ve ad birlikte', () => {
  const x = read('android/res/drawable/start_background.xml');
  assert(x.includes('@drawable/splash_mark') && x.includes('@drawable/splash_brand'), 'logo ya da ad eksik');
  return true;
});

const passed = results.filter(r => r.passed).length;
const report = {passed, total: results.length, results, scope: 'Android açılış kaynakları; görsel cihazda doğrulanmalı.'};
if (out) { fs.mkdirSync(path.dirname(out), {recursive: true}); fs.writeFileSync(out, JSON.stringify(report, null, 1)); }
console.log(JSON.stringify({passed, total: results.length, failures: results.filter(r => !r.passed).map(r => [r.name, r.error.slice(0, 400)])}, null, 1));
process.exitCode = passed === results.length ? 0 : 1;
