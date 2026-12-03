'use strict';
// r1295: Android'de tefekkür zikri sürerken bildirimler bekletilir (kaynak sözleşmesi).
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert');
const root=path.resolve(process.argv[2]||path.join(__dirname,'../..'));
const n=fs.readFileSync(path.join(root,'android/src/tr/sukun/cevrimdisi/Notices.java'),'utf8');
const c=fs.readFileSync(path.join(root,'android/src/tr/sukun/cevrimdisi/NoticeChannel.java'),'utf8');
const w=fs.readFileSync(path.join(root,'android/web/notices-android.js'),'utf8');
assert(/case "hold":\s*Notices\.hold\(activity, message\.optLong\("until", 0\)\)/.test(c),'channel handles hold');
assert(/static void hold\(Context c, long until\)/.test(n)&&/MAX_HOLD = 30L \* 60 \* 1000/.test(n),'hold capped at 30 min');
assert(/split\(read\(p, "schedule"\), now, quietEnd\(p, now\), holdEnd\(p, now\), keep\)/.test(n),'deliverDue honours hold');
assert(/if \(holdEnd > now\)/.test(n)&&/item\.put\("held", true\)/.test(n),'held items wait');
assert(/addEventListener\('sukun:quietchange'/.test(w)&&/send\('hold', \{until: 0\}\)/.test(w),'page sends hold and release');
assert(/x\.kind === 'warning' && !document\.documentElement\.hasAttribute\('data-sukun-quiet'\)/.test(w),'warnings wait too');
console.log(JSON.stringify({passed:6,total:6}));
