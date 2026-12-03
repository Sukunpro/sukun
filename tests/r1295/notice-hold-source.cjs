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
// r1296: isteğe bağlı arama susturma — varsayılan kapalı; medya ve alarmlar çalar; geri yüklenir.
const q=fs.readFileSync(path.join(root,'android/src/tr/sukun/cevrimdisi/CallQuiet.java'),'utf8');
const m=fs.readFileSync(path.join(root,'android/AndroidManifest.xml'),'utf8');
const ps=fs.readFileSync(path.join(root,'android/src/tr/sukun/cevrimdisi/PlaybackService.java'),'utf8');
assert(/ACCESS_NOTIFICATION_POLICY/.test(m),'permission declared');
assert(/PRIORITY_CATEGORY_ALARMS\s*\|\s*NotificationManager\.Policy\.PRIORITY_CATEGORY_MEDIA/.test(q),'media and alarms keep playing');
assert(!/INTERRUPTION_FILTER_NONE/.test(q),'never total silence (would mute the dhikr)');
assert(/case "calls":/.test(c)&&/CallQuiet\.end\(activity\)/.test(c)&&/CallQuiet\.end\(this\)/.test(ps),'restored on stop, reconnect and service end');
assert(/return v === 'starred' \|\| v === 'all' \? v : 'off'/.test(w),'default is off: calls ring');
// r1296: kulaklık ve kilit ekranı oynat/duraklat.
const mc=fs.readFileSync(path.join(root,'android/src/tr/sukun/cevrimdisi/MediaControl.java'),'utf8');
const pc=fs.readFileSync(path.join(root,'android/src/tr/sukun/cevrimdisi/PlaybackChannel.java'),'utf8');
const pw=fs.readFileSync(path.join(root,'android/web/playback-android.js'),'utf8');
assert(/onPlay\(\) \{ send\("play"\)/.test(mc)&&/onPause\(\) \{ send\("pause"\)/.test(mc)&&/ACTION_PLAY_PAUSE/.test(mc),'media session routes headset buttons');
assert(/MediaControl\.attach\(activity/.test(pc)&&/"media-state"/.test(pc)&&/MediaControl\.detach\(activity\)/.test(pc),'channel wires the session');
assert(/Notification\.MediaStyle\(\)\.setMediaSession\(token\)/.test(ps)&&/ACTION_TOGGLE/.test(ps),'lock screen notification has play/pause');
assert(/data\.type === 'media'/.test(pw)&&/PAUSE_HOLD_MS = 30 \* 60000/.test(pw)&&/if \(!!s\.playing === want\) return;/.test(pw),'page applies only the requested direction; paused hold 30 min');
assert(/METADATA_KEY_ART, art/.test(mc)&&/assets\/scenes\//.test(mc)&&/sub, count, art/.test(pw),'r1297: lock screen shows scene art, meaning and count');
console.log(JSON.stringify({passed:16,total:16}));
