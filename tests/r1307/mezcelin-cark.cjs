'use strict';
// r1307: Yâ Mezcelin • Yâ Bezcelin — döngü hedefi (N / ∞), zikir çarkına tek ya da terkip
// olarak gönderme; kilit kapalıysa Mevlevî çarkı, açıksa Berhetiyye çarkı; kayıt yoksa Arapça TTS.
const path=require('path'),fs=require('fs'),assert=require('assert/strict');
const {fixture}=require('../r1064/browser-fixture.cjs');
const root=path.resolve(process.argv[2]||'.'),out=path.resolve(process.argv[3]||'/tmp/r1307/report.json');
fs.mkdirSync(path.dirname(out),{recursive:true});
const report={checks:[],limitations:['Disposable Chromium with the speech fixture; no physical device audio.']};
const ok=(n,e)=>report.checks.push({name:n,passed:true,evidence:e});let f;
(async()=>{try{
 f=await fixture(root,{width:390,height:900,seed:{'sukun.onboardSeen':'1','sukun.obDone':'1','sukun.r920.focus':'0'}});const p=f.page;
 await p.evaluate(()=>{window.obClose?.();document.getElementById('dcClose')?.click();
  window.SukunGenericRecordings?.setEnabled?.(false);
  window.__r1064SpeechFixture.setAuto(true);window.__r1064SpeechFixture.reset();
  window.__T=[];const t=window.toast;window.toast=(x,...r)=>{window.__T.push(String(x));};
  Z.tempo=Math.min(Z.tempo||1500,1200);
  const b=document.getElementById('mzbzBox');if(b)b.open=true;});
 // 1) Döngü: 3 tekrar sonra durur, kayıt yokken Arapça TTS okur
 await p.evaluate(()=>{const i=document.getElementById('mzbzHedef');i.value='3';i.dispatchEvent(new Event('change',{bubbles:true}))});
 assert.equal(await p.evaluate(()=>SukunMezcelin.hedef()),3);
 const n0=await p.evaluate(()=>+document.getElementById('mzbzN').textContent);
 await p.evaluate(()=>document.getElementById('mzbzAuto').click());
 await p.waitForFunction(()=>SukunMezcelin.snapshot().oturum>=3&&!SukunMezcelin.snapshot().auto,null,{timeout:40000});
 await p.waitForTimeout(1500);
 const loop=await p.evaluate(n0=>({snap:SukunMezcelin.snapshot(),n:+document.getElementById('mzbzN').textContent-n0,
   spoken:window.__r1064SpeechFixture.log.filter(x=>/مَزْجَلٍ|مزجل/.test(x.text)).map(x=>({lang:x.lang,text:x.text}))}),n0);
 assert.equal(loop.n,3);assert.equal(loop.snap.auto,false);
 assert(loop.spoken.length>=1,'Arapça okunmadı');assert(loop.spoken.every(x=>/^ar/i.test(x.lang||'')),JSON.stringify(loop.spoken));
 ok('3 tekrar hedefi: akış tam 3 kez sayıp kendiliğinden durur; kayıt yokken Arapça TTS okur',loop);
 // 2) ∞ seçimi
 await p.evaluate(()=>document.querySelector('#mzbzDongu [data-mzh="0"]').click());
 assert.equal(await p.evaluate(()=>SukunMezcelin.hedef()),0);
 ok('∞ Sonsuz seçilebilir',{hedef:0});
 // 3) kilit kapalı → Mevlevî çarkı, tek zikir
 await p.evaluate(()=>document.querySelector('#mzbzDongu [data-mzh="99"]').click());
 await p.evaluate(()=>{document.getElementById('mzbzBicim').value='tek';document.getElementById('mzbzBicim').dispatchEvent(new Event('change'))});
 assert.equal(await p.evaluate(()=>SukunMezcelin.gonder()),true);
 const tek=await p.evaluate(()=>({kat:zKat(),tr:ZIKIR[zKat()].items[zIdx()].tr,target:Z.target,theme:document.documentElement.dataset.r1074Theme,key:zikirKey(),hint:document.getElementById('mzbzCarkHint').textContent}));
 assert.equal(tek.kat,'arinma');assert.equal(tek.target,99);assert.notEqual(tek.theme,'berhet');assert.equal(tek.key,'mzbz:berhetiyye');
 ok('Kilit kapalı: tek zikir Mevlevî çarkına 99 hedefle gider, kendi kayıt anahtarı ortak',tek);
 // 4) terkip
 await p.evaluate(()=>{document.getElementById('mzbzBicim').value='terkip';document.getElementById('mzbzBicim').dispatchEvent(new Event('change'))});
 await p.evaluate(()=>SukunMezcelin.gonder());await p.evaluate(()=>SukunMezcelin.gonder());
 const trk=await p.evaluate(()=>({kat:zKat(),it:ZIKIR.terkip.items[zIdx()],count:ZIKIR.terkip.items.filter(x=>x.mzbzTerkip).length,key:zikirKey(),target:Z.target,theme:document.documentElement.dataset.r1074Theme}));
 assert.equal(trk.kat,'terkip');assert.equal(trk.it.mzbzTerkip,true);assert.equal(trk.count,1);assert.notEqual(trk.key,'mzbz:berhetiyye');assert.notEqual(trk.theme,'berhet');
 ok('Terkip olarak gönderme: iki isimli terkip öğesi bir kez eklenir, çark terkipte',trk);
 // terkip çarkta iki ismi Arapça okur
 await p.evaluate(()=>{window.__r1064SpeechFixture.reset();});
 await p.evaluate(()=>document.getElementById('autoBtn').click());
 await p.waitForFunction(()=>window.__r1064SpeechFixture.log.some(x=>/بَزْجَلٍ/.test(x.text)),null,{timeout:30000}).catch(async e=>{console.log(JSON.stringify(await p.evaluate(()=>({log:window.__r1064SpeechFixture.log,auto:Z.auto,spk:SPK.on,count:Z.count,rec:window.__T}))));throw e});
 const wheelSpeech=await p.evaluate(()=>window.__r1064SpeechFixture.log.slice(0,6).map(x=>({lang:x.lang,text:x.text})));
 await p.evaluate(()=>{if(Z.auto)document.getElementById('autoBtn').click()});
 assert(wheelSpeech.filter(x=>/مَزْجَلٍ|بَزْجَلٍ/.test(x.text)).every(x=>/^ar/i.test(x.lang||'')),JSON.stringify(wheelSpeech));
 ok('Çark kayıt yokken terkibi Arapça TTS ile okur',wheelSpeech);
 // 5) kilit açık → Berhetiyye çarkı
 await p.evaluate(()=>KLT_AC('LABELLED-r1307'));
 await p.evaluate(()=>{document.getElementById('mzbzBicim').value='tek';document.getElementById('mzbzBicim').dispatchEvent(new Event('change'))});
 await p.evaluate(()=>SukunMezcelin.gonder());
 await p.waitForFunction(()=>document.documentElement.dataset.r1074Theme==='berhet',null,{timeout:5000});
 const acik=await p.evaluate(()=>({kat:zKat(),theme:document.documentElement.dataset.r1074Theme,hint:document.getElementById('mzbzCarkHint').textContent,toast:window.__T.slice(-1)[0]}));
 assert(/Berhetiyye/.test(acik.toast));
 ok('Kilit açık: Berhetiyye çarkına gider (tema berhet)',acik);
 assert.deepEqual(f.errors,[]);
}catch(e){report.fatal=e.stack;process.exitCode=1}finally{if(f)await f.close();report.total=report.checks.length;report.allPassed=!report.fatal;fs.writeFileSync(out,JSON.stringify(report,null,2));console.log(JSON.stringify({total:report.total,allPassed:report.allPassed,fatal:report.fatal?.slice(0,900)}))}})();
