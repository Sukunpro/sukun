'use strict';
// r1321: Feraset kayıtsız bölümü telefon sesiyle (emojisiz) okur, duraklar/sürer; Delâil'in gecikmeli iptali onu kesmez.
// Okumadayken «Oynatıcıyı göster» küçük hap olur; okuma kutusu açılınca menü ince şeride iner; görülen bildirim okundu sayılır.
const path=require('path'),fs=require('fs'),assert=require('assert/strict');
const root=path.resolve(process.argv[2]||'.'),out=path.resolve(process.argv[3]||'/tmp/r1321/report.json');
const {fixture}=require(path.join(root,'tests/r1064/browser-fixture.cjs'));
fs.mkdirSync(path.dirname(out),{recursive:true});
const report={checks:[],limitations:['Disposable Chromium; controlled device speech. Touch-scroll gestures are not simulated; the menu check uses the box-open trigger.']};
const ok=(name,evidence)=>report.checks.push({name,passed:true,evidence});let f;
(async()=>{try{
 f=await fixture(root,{width:411,height:900,seed:{'sukun.onboardSeen':'1','sukun.obDone':'1','sukun.r920.focus':'0'}});const p=f.page;
 await p.evaluate(()=>{window.obClose?.();document.getElementById('dcClose')?.click();});
 await p.locator('.tab[data-t="zkr"]').click();await p.waitForTimeout(400);
 await p.evaluate(()=>{SukunPracticeUI.openSection('zmgOkumalar',{reveal:false});let e=document.getElementById('ferasetBox');while(e){if(e.tagName==='DETAILS')e.open=true;e=e.parentElement}});
 await p.waitForFunction(()=>document.querySelector('[data-tek-kart="fer"]'));

 // Feraset: kayıt yok → telefon sesi
 await p.locator('[data-tek-kart="fer"] [data-tk="oku"]').click();
 await p.waitForFunction(()=>__r1064SpeechFixture.log.length>0&&/telefon sesi/.test(document.getElementById('ferasetProgress').textContent),null,{timeout:8000});
 await p.waitForTimeout(400);
 let s=await p.evaluate(()=>({log:__r1064SpeechFixture.log.map(x=>x.text),lang:__r1064SpeechFixture.log[0].lang,playing:SukunFerasetSections.snapshot().playing}));
 assert.equal(s.log.length,1,'Delâil/öteki okuyucuların gecikmeli iptali Feraset sesini kesmemeli');assert.equal(s.lang,'tr-TR');assert(s.playing);
 assert(!/\p{Extended_Pictographic}/u.test(s.log[0]),'emoji okunmamalı: '+s.log[0].slice(0,40));
 await p.locator('[data-tek-kart="fer"] [data-tk="dur"]').click();await p.waitForTimeout(400);
 assert.equal(await p.evaluate(()=>SukunFerasetSections.snapshot().paused),true);
 await p.locator('[data-tek-kart="fer"] [data-tk="dur"]').click();await p.waitForTimeout(500);
 const sonra=await p.evaluate(()=>__r1064SpeechFixture.log.map(x=>x.text));assert.equal(sonra.length,2);assert.equal(sonra[1],sonra[0],'duraklatılan cümle bir kez baştan okunur');
 await p.evaluate(()=>__r1064SpeechFixture.finish());await p.waitForTimeout(300);
 assert(await p.evaluate(()=>__r1064SpeechFixture.log.length)>=3,'sonraki cümleye geçmeli');
 await p.locator('[data-tek-kart="fer"] [data-tk="stop"]').click();await p.waitForTimeout(300);
 assert.equal(await p.evaluate(()=>SukunFerasetSections.snapshot().playing),false);
 ok('Feraset: kayıtsız bölüm telefon sesiyle, emojisiz; ❚❚/▶ aynı cümleden sürer; ■ durdurur',{ilk:s.log[0].slice(0,50)});

 // Okumadayken tutamak küçük hap
 await p.evaluate(()=>{document.getElementById('ferasetBox').scrollIntoView({block:'start'});window.scrollBy(0,400)});await p.waitForTimeout(300);
 await p.evaluate(()=>SukunDuzeltmeR1321.yokla());
 assert.equal(await p.evaluate(()=>document.body.classList.contains('r1321-okumada')),true);
 ok('Okuma kutusunun içindeyken gövde r1321-okumada işaretini alır (tutamak küçük hap)',null);

 // Okuma kutusu açılınca menü incelir
 await p.evaluate(()=>{SukunDuzen.ince(false);const b=document.getElementById('dhBox');b.open=false});await p.waitForTimeout(200);
 await p.evaluate(()=>{document.getElementById('dhBox').open=true});await p.waitForTimeout(800);
 assert.equal(await p.evaluate(()=>document.documentElement.classList.contains('r1315MenuInce')),true);
 ok('Sayfa başında değilken okuma kutusu açılınca üst menü ince şeride iner',null);

 // Bildirim: görülen okundu sayılır
 await p.evaluate(()=>{SukunAlertCenter.markAllRead('all');SukunAlertCenter.push({id:'r1321-test',kind:'warning',title:'Deneme bildirimi',body:'Görülünce okundu sayılır.'})});
 assert.equal(await p.evaluate(()=>SukunAlertCenter.snapshot().unread),1);
 await p.evaluate(()=>window.scrollTo(0,0));await p.setViewportSize({width:411,height:1600});await p.locator('.tab[data-t="ntf"]').click();await p.waitForTimeout(400);
 await p.evaluate(()=>document.querySelector('#r554CenterList article[data-alert-id="r1321-test"]')?.scrollIntoView({block:'nearest'}));
 await p.waitForFunction(()=>SukunAlertCenter.snapshot().unread===0,null,{timeout:6000}).catch(async e=>{throw Error('okunmamış kaldı: '+await p.evaluate(()=>JSON.stringify(SukunAlertCenter.snapshot().items.filter(x=>!x.read).map(x=>[x.id,x.title]))+' görünür:'+JSON.stringify([...document.querySelectorAll('#r554CenterList article.unread')].map(a=>[a.dataset.alertId,a.getBoundingClientRect().top|0,!!a.closest('[hidden]')]))))});
 assert.equal(await p.evaluate(()=>document.getElementById('r554NavCount').hidden),true);
 ok('Bildirimler ekranında görülen bildirim okundu sayılır; rozet kaybolur',null);
 assert.deepEqual(f.errors,[]);
}catch(e){report.fatal=e.stack;process.exitCode=1}finally{if(f)await f.close();report.total=report.checks.length;report.allPassed=!report.fatal;fs.writeFileSync(out,JSON.stringify(report,null,2));console.log(JSON.stringify({total:report.total,allPassed:report.allPassed,fatal:report.fatal?.slice(0,900)}))}})();
