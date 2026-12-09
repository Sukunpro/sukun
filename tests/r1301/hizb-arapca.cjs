'use strict';
// r1301: Hizbü'l-Vikâye (ed-Devrü'l-A'lâ) Arapça asıl metni, Arapça cihaz sesiyle.
const path=require('path'),fs=require('fs'),assert=require('assert/strict');
const {fixture}=require('../r1064/browser-fixture.cjs');
const root=path.resolve(process.argv[2]||'.'),out=path.resolve(process.argv[3]||'/tmp/r1301/report.json');
fs.mkdirSync(path.dirname(out),{recursive:true});
const report={checks:[],limitations:['Disposable Chromium; controlled device speech. No physical Android audio.']};
const ok=(name,evidence)=>report.checks.push({name,passed:true,evidence});let f;
(async()=>{try{
 f=await fixture(root,{width:390,height:900,seed:{'sukun.onboardSeen':'1','sukun.obDone':'1','sukun.r920.focus':'0'}});const p=f.page;
 await p.evaluate(()=>{window.obClose?.();document.getElementById('dcClose')?.click();window.SukunDiscoveryR1158?.open?.('okumalar',document.querySelector('[data-discovery=okumalar]'));});
 await p.waitForTimeout(500);await p.evaluate(()=>{document.getElementById('hzvBox').open=true});await p.waitForTimeout(600);
 const ui=await p.evaluate(()=>({rows:document.querySelectorAll('#hzaList .hzaRow').length,texts:document.querySelectorAll('#hzaMetin p').length,rep:!!document.querySelector('.r1300Rep[data-key="vikayeAr"]'),rtl:document.getElementById('hzaMetin')?.dir,first:document.querySelector('#hzaMetin p')?.textContent.slice(0,40)}));
 assert.equal(ui.rows,34);assert.equal(ui.texts,34);assert(ui.rep);assert.equal(ui.rtl,'rtl');assert(/يَا حَيُّ يَا قَيُّوْمُ/.test(ui.first+await p.evaluate(()=>document.querySelector('#hzaMetin p').textContent)));
 ok('34 bent (33 + kapanış), Arapça metin ve tekrar satırı',ui);
 await p.evaluate(()=>{SukunOkumaTekrar.set('vikayeAr',{on:false,next:false});window.__r1064SpeechFixture.reset();window.__r1064SpeechFixture.setAuto(true);});
 await p.locator('#hzaList [data-hza="2"]').click();
 await p.waitForFunction(()=>window.__r1064SpeechFixture.log.length>=1&&!SukunHizbArapca.snapshot().playing,null,{timeout:15000});
 await p.waitForTimeout(800);
 const one=await p.evaluate(()=>({log:window.__r1064SpeechFixture.log.map(x=>({lang:x.lang,voice:x.voice?.lang,t:x.text.slice(0,30)})),prog:document.getElementById('hzaProg').textContent}));
 assert.equal(one.log.length,1);assert(/^ar/i.test(one.log[0].lang));assert(/حَلِيْمُ/.test(await p.evaluate(()=>window.__r1064SpeechFixture.log[0].text)));
 ok('Geçiş kapalı: bent ▶ yalnız o bendi Arapça sesle okur',one);
 await p.evaluate(()=>{SukunOkumaTekrar.set('vikayeAr',{on:true,n:2,next:true});window.__r1064SpeechFixture.reset();});
 await p.locator('#hzaList [data-hza="32"]').click();
 await p.waitForFunction(()=>window.__r1064SpeechFixture.log.length>=4&&!SukunHizbArapca.snapshot().playing&&!SukunOkumaTekrar.snapshot().pending,null,{timeout:20000});
 await p.waitForTimeout(1800);
 const two=await p.evaluate(()=>({n:window.__r1064SpeechFixture.log.length,prog:document.getElementById('hzaProg').textContent}));
 assert.equal(two.n,4,JSON.stringify(two));
 ok('Geçiş açık + 2 tekrar: 33. bent ve kapanış iki kez',two);
 await p.evaluate(()=>{SukunOkumaTekrar.set('vikayeAr',{on:false,next:true});window.__r1064SpeechFixture.setVoices([{name:'Tolga',lang:'tr-TR',voiceURI:'synthetic-tr-male',localService:true,default:true}]);window.SukunVoiceCatalog?.refresh?.();window.__r1064SpeechFixture.reset();});
 await p.evaluate(()=>{window.SukunOkumaEkrani?.unut('hza');window.SukunOkumaEkrani?.tik()});await p.waitForTimeout(200); // r1325: kalan yer ikilisi «▶ Oku» yerine geçmesin
 await p.locator('[data-tek-kart="hza"] [data-tk="oku"]').click(); // r1320: tek tip kartın ▶ Oku düğmesi
await p.waitForTimeout(1800);
 const nov=await p.evaluate(()=>({n:window.__r1064SpeechFixture.log.length,card:!!document.getElementById('r1300VoiceCard'),prog:document.getElementById('hzaProg').textContent}));
 assert.equal(nov.n,0);assert(nov.card);
 ok('Arapça ses yoksa Türkçe sese verilmez; ses paketi kartı çıkar',nov);
 await p.locator('#hzaList').scrollIntoViewIfNeeded();await p.screenshot({path:path.join(path.dirname(out),'hza.png')});
 assert.deepEqual(f.errors,[]);
}catch(e){report.fatal=e.stack;process.exitCode=1}finally{if(f)await f.close();report.total=report.checks.length;report.allPassed=!report.fatal;fs.writeFileSync(out,JSON.stringify(report,null,2));console.log(JSON.stringify({total:report.total,allPassed:report.allPassed,fatal:report.fatal?.slice(0,800)}))}})();
