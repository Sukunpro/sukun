'use strict';
// r1317: İngilizce modda anlam metinleri — Devrü'l-A'lâ (34), Celcelûtiye (122), Hizbü'l-Vikâye mealleri;
// okunuş ve Arapça değişmez; meal kipi İngilizce sesle okunur; Türkçeye dönünce meal geri gelir.
const path=require('path'),fs=require('fs'),assert=require('assert/strict');
const root=path.resolve(process.argv[2]||'.'),out=path.resolve(process.argv[3]||'/tmp/r1317/report.json');
const {fixture}=require(path.join(root,'tests/r1064/browser-fixture.cjs'));
fs.mkdirSync(path.dirname(out),{recursive:true});
const report={checks:[],limitations:['Disposable Chromium; controlled device speech. No physical Android.']};
const ok=(name,evidence)=>report.checks.push({name,passed:true,evidence});let f;
(async()=>{try{
 f=await fixture(root,{width:390,height:852,seed:{'sukun.onboardSeen':'1','sukun.obDone':'1','sukun.r920.focus':'0'}});const p=f.page;
 await p.evaluate(()=>{window.obClose?.();document.getElementById('dcClose')?.click();I18N.set('en');});await p.waitForTimeout(400);
 await p.evaluate(()=>window.SukunDiscoveryR1158?.open?.('okumalar',document.querySelector('[data-discovery=okumalar]')));await p.waitForTimeout(400);
 await p.evaluate(()=>{for(const id of ['hzvBox','celBox'])document.getElementById(id).open=true});await p.waitForTimeout(1600);
 const en=await p.evaluate(()=>{const all=s=>[...document.querySelectorAll(s)];return{
  hza:all('#hzaList .hzaMeal').map(x=>x.textContent),cel:all('#celList .celMeal').map(x=>x.textContent),
  hzaOk:document.querySelector('#hzaList .hzaOk').textContent.slice(0,16),celOk:document.querySelector('#celList .celOk').textContent.slice(0,12),
  hzv:[...document.querySelectorAll('#hzvKisim .hzvInlineAnlam')].map(x=>x.textContent).slice(0,3),hzvOk:document.querySelector('#hzvKisim .hzvInlineOkunus')?.textContent.slice(0,12)}});
 const turkish=/[ğışçĞİŞÇ]| ve | bir /;
 assert.equal(en.hza.length,34);assert.equal(en.cel.length,122);
 assert(en.hza.every(t=>t.length>20&&!turkish.test(t)),'Devrü’l-A‘lâ anlamları İngilizce');
 assert(en.cel.every(t=>t.length>20&&!turkish.test(t)),'Celcelûtiye anlamları İngilizce');
 assert(/^In the name of Allah/.test(en.hza[0])&&/^I begin my words with Bismillâh/.test(en.cel[0]));
 assert(en.hzv.length>=2&&en.hzv.every(t=>!turkish.test(t)),JSON.stringify(en.hzv));
 assert(/^Bismillâhirra/.test(en.hzaOk)&&/^Bede/.test(en.celOk)&&/^Allâhümme/.test(en.hzvOk),JSON.stringify({a:en.hzaOk,c:en.celOk,v:en.hzvOk}));
 ok('İngilizce anlamlar: 34 bent, 122 beyit, Hizbü\'l-Vikâye; okunuşlar korunur',{hza0:en.hza[0].slice(0,40),cel0:en.cel[0].slice(0,40)});
 await p.evaluate(()=>{SukunOkumaTekrar.set('vikayeAr',{on:false,next:false});window.__r1064SpeechFixture.reset();window.__r1064SpeechFixture.setAuto(true);});
 await p.locator('#hzaPanel .r1315CipSec [data-deger="meal"]').click();
 await p.locator('#hzaList [data-hza="2"]').click();
 await p.waitForFunction(()=>window.__r1064SpeechFixture.log.length>=1&&!SukunHizbArapca.snapshot().playing,null,{timeout:15000});
 const sp=await p.evaluate(()=>window.__r1064SpeechFixture.log.map(x=>({lang:x.lang,t:x.text.slice(0,30)})));
 // Test cihazında İngilizce ses yok: meal Türkçe sesle Türkçe okunur (okuma durmaz).
 assert(/^tr/i.test(sp[0].lang)&&/Halîm/.test(sp[0].t),JSON.stringify(sp));
 await p.locator('#hzaPanel .r1315CipSec [data-deger="ar"]').click();
 ok('İngilizce ses yoksa meal kipi Türkçe meale düşer, okuma durmaz',sp);
 await p.evaluate(()=>I18N.set('tr'));await p.waitForTimeout(1500);
 const tr=await p.evaluate(()=>({hza:document.querySelector('#hzaList .hzaMeal').textContent.slice(0,20),cel:document.querySelector('#celList .celMeal').textContent.slice(0,20),hzv:document.querySelector('#hzvKisim .hzvInlineAnlam')?.textContent.slice(0,15)}));
 assert(/^Rahmân ve Rahîm/.test(tr.hza)&&/^Her sırrın/.test(tr.cel)&&/^Ey Hayy/.test(tr.hzv),JSON.stringify(tr));
 ok('Türkçeye dönünce mealler geri gelir',tr);
 // Sûre anlamları
 await p.evaluate(()=>{I18N.set('en');for(const s of ['#surah-tarik','#surah-abese','#r1064YasinBox']){const d=document.querySelector(s);if(d)d.open=true}});
 await p.waitForFunction(()=>/^By the sky/.test(document.querySelector('#surah-tarik-verses .r1064-verse-meaning')?.textContent||'')&&/^Yâ Sîn/.test(document.querySelector('#r1064YasinVerses .r1064-verse-meaning')?.textContent||''),null,{timeout:20000});
 const su=await p.evaluate(()=>({t:[...document.querySelectorAll('#surah-tarik-verses .r1064-verse-meaning')].map(x=>x.textContent),a:[...document.querySelectorAll('#surah-abese-verses .r1064-verse-meaning')].length,y:[...document.querySelectorAll('#r1064YasinVerses .r1064-verse-meaning')].map(x=>x.textContent),note:document.querySelector('.r1317EnNot')?.textContent||''}));
 assert.equal(su.t.length,17);assert.equal(su.a,42);assert.equal(su.y.length,83);
 assert(/^By the sky and by the night-comer/.test(su.t[0])&&/^Yâ Sîn/.test(su.y[0])&&/not a published translation/.test(su.note),JSON.stringify({t0:su.t[0],y0:su.y[0]}));
 await p.evaluate(()=>I18N.set('tr'));
 await p.waitForFunction(()=>!/night-comer/.test(document.querySelector('#surah-tarik-verses .r1064-verse-meaning')?.textContent||''),null,{timeout:20000});
 const su2=await p.evaluate(()=>document.querySelector('#surah-tarik-verses .r1064-verse-meaning').textContent);
 assert(!/night-comer/.test(su2),su2);
 ok('Yâsîn, Abese ve Târık âyet anlamları İngilizcede İngilizce; Türkçede Elmalılı meali',{t0:su.t[0],tr:su2.slice(0,30)});

 assert.deepEqual(f.errors,[]);
}catch(e){report.fatal=e.stack;process.exitCode=1}finally{if(f)await f.close();report.total=report.checks.length;report.allPassed=!report.fatal;fs.writeFileSync(out,JSON.stringify(report,null,2));console.log(JSON.stringify({total:report.total,allPassed:report.allPassed,fatal:report.fatal?.slice(0,900)}))}})();
