'use strict';
// r1313: Devrü'l-A'lâ okunuş + meal katmanları, dinleme kipleri, rivayet açıklaması
// ve kendi kayıt (Devrü'l-A'lâ bendi, Celcelûtiye beyti, Yâsîn/Abese/Târık sûresi).
const path=require('path'),fs=require('fs'),os=require('os'),assert=require('assert/strict');
const root=path.resolve(process.argv[2]||'.'),out=path.resolve(process.argv[3]||'/tmp/r1313/report.json');
const {fixture}=require(path.join(root,'tests/r1064/browser-fixture.cjs'));
fs.mkdirSync(path.dirname(out),{recursive:true});
// Chromium'un sentetik mikrofonu; işletim sistemi girişi kullanılmaz.
process.env.SUKUN_TEST_CHROMIUM=process.env.CHROMIUM_PATH||require('playwright').chromium.executablePath();
const work=fs.mkdtempSync(path.join(os.tmpdir(),'sukun-r1313-'));const launcher=path.join(work,'browser');
fs.writeFileSync(launcher,'#!/bin/sh\nexec "$SUKUN_TEST_CHROMIUM" --use-fake-device-for-media-stream --use-fake-ui-for-media-stream "$@"\n',{mode:0o700});
process.env.CHROMIUM_PATH=launcher;process.on('exit',()=>fs.rmSync(work,{recursive:true,force:true}));
const report={checks:[],limitations:['Disposable Chromium; synthetic microphone and controlled device speech. No physical Android audio.']};
const ok=(name,evidence)=>report.checks.push({name,passed:true,evidence});let f;
(async()=>{try{
 f=await fixture(root,{width:390,height:900,seed:{'sukun.onboardSeen':'1','sukun.obDone':'1','sukun.r920.focus':'0'}});const p=f.page;
 const alerts=[];p.on('dialog',async d=>{alerts.push(d.message());await d.accept();});
 await p.context().grantPermissions(['microphone'],{origin:new URL(f.origin).origin});
 await p.evaluate(()=>{window.obClose?.();document.getElementById('dcClose')?.click();window.SukunDiscoveryR1158?.open?.('okumalar',document.querySelector('[data-discovery=okumalar]'));});
 await p.waitForTimeout(500);await p.evaluate(()=>{document.getElementById('hzvBox').open=true});await p.waitForTimeout(600);

 const ui=await p.evaluate(()=>{const rows=[...document.querySelectorAll('#hzaList .hzaRow')];return{
  rows:rows.length,full:rows.filter(r=>r.querySelector('.hzaAr')?.textContent.trim()&&r.querySelector('.hzaOk')?.textContent.trim()&&r.querySelector('.hzaMeal')?.textContent.trim()).length,
  bars:document.querySelectorAll('#hzaList .kkBar[data-kk^="dua:vikayeAr:"] [data-kk-a="rec"]').length,
  metin:document.querySelectorAll('#hzaMetin p').length,lat0:rows[0]?.querySelector('.hzaOk')?.textContent.slice(0,90),meal2:rows[2]?.querySelector('.hzaMeal')?.textContent.slice(0,60),
  rivayet:document.querySelector('#hzaPanel .hzaRivayet p')?.textContent||'',yonerge:document.querySelector('#hzvBox .zYonerge')?.textContent||'',
  modes:[...document.querySelectorAll('#hzaMode option')].map(o=>o.value)}});
 assert.equal(ui.rows,34);assert.equal(ui.full,34,'her bentte Arapça + okunuş + meal');assert.equal(ui.bars,34);assert.equal(ui.metin,34);
 assert(/Hayyu yâ Kayyûm/.test(ui.lat0));assert(/Halîm/.test(ui.meal2));
 assert(/nüsha/.test(ui.rivayet)&&/rivayet/.test(ui.rivayet)&&/13 bent/.test(ui.rivayet),ui.rivayet);
 assert(/farklı rivayet/.test(ui.yonerge)&&/örtüşmez/.test(ui.yonerge));
 assert.deepEqual(ui.modes,['ar','ok','meal','arMeal','kendi']);
 ok('34 bentte Arapça, Latin okunuş ve meal; rivayet açıklaması; kipler; 34 kayıt düğmesi',ui);

 await p.evaluate(()=>{SukunOkumaTekrar.set('vikayeAr',{on:false,next:false});window.__r1064SpeechFixture.reset();window.__r1064SpeechFixture.setAuto(true);});
 await p.locator('#hzaPanel .r1315CipSec [data-deger=\"meal\"]').click();
 await p.locator('#hzaList [data-hza="2"]').click();
 await p.waitForFunction(()=>window.__r1064SpeechFixture.log.length>=1&&!SukunHizbArapca.snapshot().playing,null,{timeout:15000});
 const meal=await p.evaluate(()=>window.__r1064SpeechFixture.log.map(x=>({lang:x.lang,t:x.text.slice(0,40)})));
 assert.equal(meal.length,1);assert(/^tr/i.test(meal[0].lang));assert(/Halîm/.test(meal[0].t));
 ok('Meal kipi: bent Türkçe sesle meal olarak okunur',meal);
 await p.evaluate(()=>window.__r1064SpeechFixture.reset());
 await p.locator('#hzaPanel .r1315CipSec [data-deger=\"arMeal\"]').click();
 await p.locator('#hzaList [data-hza="0"]').click();
 await p.waitForFunction(()=>window.__r1064SpeechFixture.log.length>=2&&!SukunHizbArapca.snapshot().playing,null,{timeout:15000});
 const arm=await p.evaluate(()=>window.__r1064SpeechFixture.log.map(x=>x.lang));
 assert.equal(arm.length,2);assert(/^ar/i.test(arm[0])&&/^tr/i.test(arm[1]));
 ok('Arapça + meal kipi: önce Arapça, sonra Türkçe meal',arm);
 await p.evaluate(()=>window.__r1064SpeechFixture.reset());
 await p.locator('#hzaPanel .r1315CipSec [data-deger=\"ok\"]').click();
 await p.locator('#hzaList [data-hza="1"]').click();
 await p.waitForFunction(()=>window.__r1064SpeechFixture.log.length>=1&&!SukunHizbArapca.snapshot().playing,null,{timeout:15000});
 const okn=await p.evaluate(()=>window.__r1064SpeechFixture.log.map(x=>({lang:x.lang,t:x.text.slice(0,30)})));
 assert(/^tr/i.test(okn[0].lang)&&/Evvelü/.test(okn[0].t));
 ok('Okunuş kipi: Latin okunuş Türkçe sesle',okn);

 // Kendi kayıt: 3. bent
 const bar3=p.locator('#hzaList .kkBar[data-kk="dua:vikayeAr:3"]');
 await bar3.locator('[data-kk-a="rec"]').click();
 await p.waitForFunction(()=>SukunKendiKayit.snapshot().recording==='dua:vikayeAr:3',null,{timeout:8000}).catch(async e=>{console.log('start failure',alerts,f.errors);throw e;});
 await p.waitForTimeout(1500);
 assert.equal(await bar3.locator('[data-kk-a="rec"]').textContent(),'■ Bitir');
 await bar3.locator('[data-kk-a="rec"]').click();
 const draft=p.locator('.kkTaslak');await draft.waitFor({timeout:8000});
 assert.equal(await p.evaluate(()=>REC_DB.get('dua:vikayeAr:3').then(b=>!!b)),false,'onaydan önce yazılmaz');
 await draft.locator('[data-kkd="save"]').click();await draft.waitFor({state:'detached',timeout:8000});
 /* r1347: satır düğmeleri bir sonraki karede yalnız simgeye iner; son hâli beklenir. */
 await p.waitForFunction(()=>{const b=[...document.querySelectorAll('#hzaList .kkBar[data-kk="dua:vikayeAr:3"] button')].map(x=>x.textContent);return b.length===3&&b[0]==='🎧'},null,{timeout:4000}).catch(()=>{});
 const saved=await p.evaluate(async()=>{const b=await REC_DB.get('dua:vikayeAr:3');return{size:b?.size||0,has:SukunKendiKayit.has('dua:vikayeAr:3'),btns:[...document.querySelectorAll('#hzaList .kkBar[data-kk="dua:vikayeAr:3"] button')].map(x=>x.textContent)}});
 assert(saved.size>800&&saved.has,JSON.stringify(saved));/* r1339: satır düğmeleri yalnız simge */assert.deepEqual(saved.btns,['🎧','🎙','🗑']);
 ok('Bent kaydı: mikrofon → önizleme → «Kaydı kullan» → depoya yazıldı',saved);

 // Kendi kaydım kipi: 3. bent kaydı çalar, 4. bentte kayıt yok → Arapça ses
 await p.evaluate(()=>{window.__r1064SpeechFixture.reset();window.__mediaPlays=0;const o=HTMLMediaElement.prototype.play;HTMLMediaElement.prototype.play=function(...a){if(/^blob:/.test(this.src||''))window.__mediaPlays++;return o.apply(this,a)};SukunOkumaTekrar.set('vikayeAr',{on:false,next:true});});
 await p.locator('#hzaPanel .r1315CipSec [data-deger=\"kendi\"]').click();
 await p.locator('#hzaList [data-hza="3"]').click();
 await p.waitForFunction(()=>window.__r1064SpeechFixture.log.length>=1,null,{timeout:20000});
 const ken=await p.evaluate(()=>({plays:window.__mediaPlays,first:window.__r1064SpeechFixture.log[0]?.lang,i:SukunHizbArapca.snapshot().i,text:window.__r1064SpeechFixture.log[0]?.text.slice(0,20)}));
 assert(ken.plays>=1,'kendi kayıt çaldı');assert(/^ar/i.test(ken.first));assert.equal(ken.i,4);
 await p.evaluate(()=>SukunHizbArapca.stop());
 ok('Kendi kaydım kipi: kaydı olan bent kendi sesle, olmayan bent Arapça cihaz sesiyle',ken);

 // Celcelûtiye beyit kaydı düğmeleri ve kendi kip
 await p.evaluate(()=>{document.getElementById('celBox').open=true});await p.waitForTimeout(400);
 const cel=await p.evaluate(()=>({bars:document.querySelectorAll('#celList .kkBar[data-kk^="dua:celcel:"] [data-kk-a="rec"]').length,beyit:SukunCelcelutiye.beyit,head:[...document.querySelector('#celList .celBeyit .celHead').children].map(c=>c.className||c.tagName).join(','),modes:[...document.querySelectorAll('#celMode option')].map(o=>o.value)}));
 assert.equal(cel.bars,cel.beyit);assert(cel.modes.includes('kendi'));assert(/kkBar,hzvAction$/.test(cel.head),cel.head);
 const bar0=p.locator('#celList .kkBar[data-kk="dua:celcel:0"]');
 await bar0.locator('[data-kk-a="rec"]').click();
 await p.waitForFunction(()=>SukunKendiKayit.snapshot().recording==='dua:celcel:0',null,{timeout:8000});
 await p.waitForTimeout(1200);await bar0.locator('[data-kk-a="rec"]').click();
 await p.locator('.kkTaslak').waitFor({timeout:8000});await p.locator('.kkTaslak [data-kkd="save"]').click();await p.locator('.kkTaslak').waitFor({state:'detached'});
 assert(await p.evaluate(()=>SukunKendiKayit.has('dua:celcel:0')));
 // Dinle düğmesi: ■ Kaydım ↔ 🎧 Kaydım
 await bar0.locator('[data-kk-a="play"]').click();
 await p.waitForFunction(()=>SukunKendiKayit.snapshot().playing==='dua:celcel:0',null,{timeout:5000});
 assert.equal(await bar0.locator('[data-kk-a="play"]').textContent(),'■ Kaydım');
 await p.evaluate(()=>window.hardStopAll?.());await p.waitForTimeout(200);
 assert.equal(await p.evaluate(()=>SukunKendiKayit.snapshot().playing),'','genel durdur kaydı da susturur');
 ok('Celcelûtiye: her beyitte kayıt; kaydet, dinle, genel durdur',cel);

 // Sil
 await bar0.locator('[data-kk-a="del"]').click();await p.waitForTimeout(400);
 assert.equal(await p.evaluate(()=>SukunKendiKayit.has('dua:celcel:0')),false);
 ok('Kayıt silme onayla çalışır',{alerts:alerts.length});

 // Sûre kutuları
 await p.evaluate(()=>{for(const s of ['#r1064YasinBox','#surah-abese','#surah-tarik']){const d=document.querySelector(s);if(d)d.open=true}SukunKendiKayit.mount()});await p.waitForTimeout(500);
 const sure=await p.evaluate(()=>['dua:yasin','dua:abese','dua:tarik'].map(k=>{const b=document.querySelector('.kkSure .kkBar[data-kk="'+k+'"]');return{k,ok:!!b?.querySelector('[data-kk-a="rec"]'),max:b?.dataset.kkMax}}));
 assert(sure.every(x=>x.ok&&x.max==='3000'),JSON.stringify(sure));
 ok('Yâsîn, Abese ve Târık kutularında tam sûre kendi kayıt',sure);

 await p.locator('#hzaList .hzaRow[data-i="3"]').scrollIntoViewIfNeeded();await p.screenshot({path:path.join(path.dirname(out),'hza-katman.png')});
 assert.deepEqual(f.errors,[]);
}catch(e){report.fatal=e.stack;process.exitCode=1}finally{if(f)await f.close();report.total=report.checks.length;report.allPassed=!report.fatal;fs.writeFileSync(out,JSON.stringify(report,null,2));console.log(JSON.stringify({total:report.total,allPassed:report.allPassed,fatal:report.fatal?.slice(0,900)}))}})();
