'use strict';
// r1332: (1) 320 kbps Arapça tilavetler (Fâtiha, İhlâs, Felak, Nâs, Abese, Târık) 128 kbps MP3'e yeniden kodlandı
// (−12,7 MB); uygulama içi boyut/SHA-256 doğrulaması yeni dosyalarla uyuşur, lisans notları güncel.
// Yâsîn, Âyetü'l-Kürsî ve «değiştirilmeden dağıtılır» izinli Delâil kayıtları özgün kalır.
// (2) Hiç çağrılmayan 30 işlev bildirimi kaldırıldı.
const path=require('path'),fs=require('fs'),crypto=require('crypto'),assert=require('assert/strict');
const root=path.resolve(process.argv[2]||'.'),out=path.resolve(process.argv[3]||'/tmp/r1332/report.json');
const {fixture}=require(path.join(root,'tests/r1064/browser-fixture.cjs'));
fs.mkdirSync(path.dirname(out),{recursive:true});
const report={checks:[],limitations:['Disposable Chromium; listening quality was compared by ear on a phone only by the user.']};const ok=(n,e)=>report.checks.push({name:n,passed:true,evidence:e});let f;
const SILINEN=["dockTipCloseLater", "spatialEnsure", "bakKey", "spkFilteredList", "tvkSure", "skClearAudioStore", "zBekciKur", "nefsStartAt", "idbRestoreAll", "virdVakitAd", "virdLoadKoruma", "rxGetKey", "diagOpen", "statsCreate", "backup2", "backupChoose", "motionBind", "delKeys", "setFav", "sessionRecord", "r653MediaPauseProtected", "enterCalm", "r554StoredO", "r554Bounds", "r682Journey", "selectedFilter", "insertButton", "toastify", "journeyProtected", "effectiveElapsed"];
const YENI=['abese','falaq','fatiha','ikhlas','nas','tarik'];
(async()=>{try{
 const src=fs.readFileSync(path.join(root,'assets/runtime/bundled-arabic-r1065.js'),'utf8');
 const rows=JSON.parse(/const rows=(\[[\s\S]*?\]),cache=/.exec(src)[1]);const ozet={};
 for(const r of rows){const b=fs.readFileSync(path.join(root,'assets/audio/arabic-r1065',r.file));
  assert.equal(b.length,r.bytes,r.key+' boyut');assert.equal(crypto.createHash('sha256').update(b).digest('hex'),r.sha256,r.key+' sha256');
  const kbps=Math.round(b.length*8/r.durationSeconds/1000);ozet[r.key]=kbps;
  if(YENI.includes(r.key)){assert(kbps>=120&&kbps<=136,r.key+' bit hızı '+kbps);assert(/Re-encoded by SÜKÛN in r1332/.test(r.modifications));
    if(/BY-SA/.test(r.license))assert(/CC BY-SA 4\.0/.test(r.modifications),r.key+' BY-SA notu');}
  else assert(/Original downloaded MP3 bytes preserved/.test(r.modifications),r.key+' özgün kalmalı');}
 assert.equal(rows.find(r=>r.key==='yasin').sha256,'4096f23ddba18fb4b410e54459cac520d91de178c5b5d2a78232e57723fb6a3d');
 const lic=fs.readFileSync(path.join(root,'assets/audio/arabic-r1065/LICENSES.txt'),'utf8');assert.equal((lic.match(/Re-encoded in r1332/g)||[]).length,4);
 const att=fs.readFileSync(path.join(root,'assets/audio/arabic-r1065/ABese-Tarik-ATTRIBUTION.md'),'utf8');assert(/re-encoded/.test(att)&&!/Unmodified audio is redistributed/.test(att));
 ok('Yeniden kodlanan tilavetlerin boyut/SHA-256 kaydı dosyalarla uyuşuyor; Yâsîn ve Kürsî özgün; lisans notları güncel',ozet);
 const meta=JSON.parse(fs.readFileSync(path.join(root,'assets/audio/delail-giles-r1128/source-metadata.json'),'utf8'));
 const dl=JSON.stringify(meta);let n=0;for(const fn of fs.readdirSync(path.join(root,'assets/audio/delail-giles-r1128')).filter(x=>x.endsWith('.mp3'))){
  const h=crypto.createHash('sha256').update(fs.readFileSync(path.join(root,'assets/audio/delail-giles-r1128',fn))).digest('hex');assert(dl.includes(h),fn+' Delâil kaydı değişmiş');n++;}
 ok('Delâil kayıtları yayıncı izni gereği özgün baytlarıyla duruyor',{dosya:n});
 const html=fs.readFileSync(path.join(root,'nero.html'),'utf8');
 const kalan=SILINEN.filter(x=>new RegExp('\\bfunction\\s+'+x+'\\s*\\(').test(html));assert.deepEqual(kalan,[],'geri gelen işlev');
 ok('Hiç çağrılmayan 30 işlev bildirimi kaldırıldı',{adet:SILINEN.length});
 f=await fixture(root,{width:393,height:852,seed:{'sukun.onboardSeen':'1','sukun.obDone':'1'}});const p=f.page;
 const sonuc=await p.evaluate(async()=>{const r={};for(const row of SukunBundledArabicR1065.list()){const x=await SukunBundledArabicR1065.find(row.ids[0]);r[row.key]=x?x.blob.size:null}return r});
 for(const r of rows)assert(sonuc[r.key]===r.bytes,r.key+' uygulama içinde yüklenemedi: '+sonuc[r.key]);

 const dek=await p.evaluate(async()=>{const x=await SukunBundledArabicR1065.find('reading:fatiha');const c=new OfflineAudioContext(2,44100,44100);const b=await c.decodeAudioData(await x.blob.arrayBuffer());return{sure:b.duration,kanal:b.numberOfChannels}});
 assert(Math.abs(dek.sure-58.78)<0.2&&dek.kanal===2,'Fâtiha çözülemedi: '+JSON.stringify(dek));
 ok('Uygulama yeni dosyaları bütünlük denetiminden geçirip çözebiliyor',{boyut:sonuc,fatiha:dek});
 assert.deepEqual(f.errors,[]);
 report.passed=report.checks.length;report.total=report.checks.length;
}catch(e){report.fatal=String(e&&e.stack||e);}
finally{try{await f?.close()}catch(_){}fs.writeFileSync(out,JSON.stringify(report,null,1));console.log(JSON.stringify({passed:report.checks.length,fatal:report.fatal?.slice(0,700)}));process.exitCode=report.fatal?1:0;}})();
