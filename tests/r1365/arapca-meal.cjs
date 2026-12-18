'use strict';
// r1365: Yâsîn «Arapça + Meal» — hâfız kaydı her âyet sonunda bekler, o âyetin meali cihaz sesiyle okunur,
// sonra kayıt kaldığı yerden sürer (ölçülü âyet zamanları). Abese/Târık «Okunuş + Meal» — âyet âyet okunuş, ardından meal.
// Çiplerin altında seçeneğin ne yaptığı yazar.
const path=require('path'),fs=require('fs'),assert=require('assert/strict');
const root=path.resolve(process.argv[2]||'.'),out=path.resolve(process.argv[3]||'/tmp/r1365/report.json');
const {fixture}=require(path.join(root,'tests/r1064/browser-fixture.cjs'));
fs.mkdirSync(path.dirname(out),{recursive:true});
const report={checks:[],limitations:['Disposable Chromium; meal sesi denetimli cihaz sesiyle (TTS) taklit edilir; hâfız kaydı gerçek dosyadır.']};
const ok=(n,e)=>report.checks.push({name:n,passed:true,evidence:e});
(async()=>{const f=await fixture(root,{width:411,height:860,hasTouch:true,seed:{'sukun.onboardSeen':'1','sukun.obDone':'1','sukun.r920.focus':'0','sukun.r1325.hatirla':'1'}});const p=f.page;try{
 const run=(src)=>p.evaluate(src=>SukunTabOwner.run('manual',()=>document.querySelector(src).click(),{prime:false,releaseAfter:true}),src);
 const durum=()=>p.evaluate(()=>{const s=SukunReadingAudioR1064.snapshot();const a=[...SES.ler].find(x=>x instanceof HTMLMediaElement);return {ph:s.phase,c:s.content,v:s.verse,src:s.sourceKind,a:a?{p:a.paused,t:Math.round(a.currentTime*100)/100}:null,konus:window.__r1064SpeechFixture.log.map(x=>x.text)}});
 await p.evaluate(()=>{window.obClose?.();document.getElementById('dcClose')?.click()});
 await p.locator('.tab[data-t="zkr"]').click();await p.waitForTimeout(400);
 await p.evaluate(()=>{document.getElementById('zmgOkumalar').open=true;const b=document.getElementById('r1064YasinBox');b.open=true;b.scrollIntoView({block:'center'})});await p.waitForTimeout(500);
 const cips=await p.evaluate(()=>[...document.querySelectorAll('#r1064YasinBox .r1315Kart [data-cip]')].filter(b=>!b.hidden).map(b=>b.dataset.cip+'='+b.textContent));
 assert.deepEqual(cips,['arabic=Arapça','meaning=Meal','arapcaMeal=Arapça + Meal'],JSON.stringify(cips));
 await run('#r1064YasinBox .r1315Kart [data-cip="arapcaMeal"]');await p.waitForTimeout(200);
 const ne=await p.evaluate(()=>({ne:document.querySelector('#r1064YasinBox .r1315Ne')?.textContent,title:document.querySelector('#r1064YasinBox [data-cip="meaning"]')?.title}));
 assert.equal(ne.ne,'Her âyet önce hâfızdan Arapça, ardından Türkçe meali okunur.');assert.match(ne.title,/meal/i);
 ok('Yâsîn çipleri: Arapça · Meal · Arapça + Meal; seçeneğin açıklaması altta yazıyor',{cips,...ne});
 const mealler=await p.evaluate(()=>SukunYasinDataR1064.verses.slice(0,4).map(v=>v.meaning));
 // 2. âyetten başlat
 await p.evaluate(()=>{const s=document.getElementById('r1064YasinVerse');s.value='2';s.dispatchEvent(new Event('change',{bubbles:true}))});
 await run('#r1064YasinBox .r1315Kart .r1315Oku');
 await p.waitForFunction(()=>SukunReadingAudioR1064.snapshot().phase==='playing'&&SukunReadingAudioR1064.snapshot().sourceKind==='bundled',null,{timeout:40000});
 let d=await durum();assert(d.a&&d.a.t>=12&&d.a.t<14.5,JSON.stringify(d));assert.equal(d.c,'arabic-meaning');
 ok('Seçilen 2. âyetten hâfız kaydı o âyetin başlangıcından başlıyor',d);
 await p.waitForFunction(m=>window.__r1064SpeechFixture.log.some(x=>x.text===m),mealler[1].slice(0,0)||mealler[1],{timeout:20000}).catch(()=>{});
 await p.waitForFunction(()=>window.__r1064SpeechFixture.log.length>0,null,{timeout:20000});
 await p.waitForTimeout(400);d=await durum();
 assert(d.a.p&&d.a.t>=16.9&&d.a.t<=17.7,JSON.stringify(d));assert.equal(d.ph,'playing');assert.equal(d.v,2);
 assert(mealler[1].startsWith(d.konus[0].slice(0,20)),JSON.stringify({k:d.konus,m:mealler[1]}));
 ok('2. âyet bitince kayıt bekliyor ve 2. âyetin meali okunuyor',d);
 await p.evaluate(()=>{const f=window.__r1064SpeechFixture;while(f.finish());});
 await p.waitForFunction(()=>{const a=[...SES.ler].find(x=>x instanceof HTMLMediaElement);return a&&!a.paused&&a.currentTime>17.7},null,{timeout:15000});
 d=await durum();ok('Meal bitince kayıt kaldığı yerden (3. âyet) sürüyor',d);
 // 3. âyetin meali sırasında duraklat / sürdür
 const n0=d.konus.length;
 await p.waitForFunction(n=>window.__r1064SpeechFixture.log.length>n,n0,{timeout:20000});await p.waitForTimeout(300);
 await p.evaluate(()=>SukunTabOwner.run('manual',()=>SukunReadingAudioR1064.pause(),{prime:false,releaseAfter:true}));await p.waitForTimeout(500);
 let e=await durum();assert.equal(e.ph,'paused');assert(e.a.p,JSON.stringify(e));
 await p.evaluate(()=>SukunTabOwner.run('manual',()=>SukunReadingAudioR1064.resume(),{prime:false,releaseAfter:true}));await p.waitForTimeout(700);
 e=await durum();assert.equal(e.ph,'playing');assert(e.a.p,'meal bitmeden kayıt sürmemeli '+JSON.stringify(e));
 assert(e.konus.length>n0+1&&e.konus.at(-1)===e.konus[n0],JSON.stringify(e.konus.slice(n0)));
 ok('Meal sırasında duraklat/sürdür: meal yeniden okunur, kayıt meal bitene kadar bekler',{konus:e.konus.slice(n0),a:e.a});
 await p.evaluate(()=>{const f=window.__r1064SpeechFixture;while(f.finish());});
 await p.waitForFunction(()=>{const a=[...SES.ler].find(x=>x instanceof HTMLMediaElement);return a&&!a.paused&&a.currentTime>23.8},null,{timeout:15000});
 await p.waitForTimeout(1500);
 const kayit=await p.evaluate(()=>SukunOkumaEkrani.kaldigi()['sure:reading:yasin']);
 assert(kayit&&kayit.cip==='arapcaMeal'&&kayit.kayit===1,JSON.stringify(kayit));
 ok('Kaldığın yer «Arapça + Meal» diliyle saklanıyor',kayit);
 await p.evaluate(()=>SukunTabOwner.run('manual',()=>SukunReadingAudioR1064.stop(),{prime:false,releaseAfter:true}));await p.waitForTimeout(1000);
 const btn=await p.evaluate(()=>document.querySelector('#r1064YasinBox .r1323Devam')?.textContent);
 assert.match(btn||'',/^⏯ Kaldığın yerden: Arapça \+ Meal · \d+\. âyet · 0:\d\d$/);ok('Kart düğmesi «Arapça + Meal» yazıyor',{btn});
 // Abese: Okunuş + Meal
 await p.evaluate(()=>window.__r1064SpeechFixture.reset());
 const abese=await p.evaluate(()=>{const b=document.getElementById('surah-abese');b.open=true;b.scrollIntoView({block:'center'});return !!b});assert(abese);await p.waitForTimeout(500);
 const ac=await p.evaluate(()=>[...document.querySelectorAll('#surah-abese .r1315Kart [data-cip]')].filter(b=>!b.hidden).map(b=>b.dataset.cip));
 assert.deepEqual(ac,['arabic','meaning','okunusMeal'],JSON.stringify(ac));
 await run('#surah-abese .r1315Kart [data-cip="okunusMeal"]');await p.waitForTimeout(200);
 await run('#surah-abese .r1315Kart .r1315Oku');
 await p.waitForFunction(()=>window.__r1064SpeechFixture.log.length>0,null,{timeout:20000});
 const sira=[];for(let i=0;i<4;i++){await p.waitForFunction(n=>window.__r1064SpeechFixture.log.length>n,i,{timeout:10000});sira.push(await p.evaluate(i=>window.__r1064SpeechFixture.log[i].text,i));await p.evaluate(()=>window.__r1064SpeechFixture.finish());await p.waitForTimeout(150)}
 const ab=await p.evaluate(()=>SukunSurahDataR1250.abese.verses.slice(0,1).map(v=>[v.latin,v.meaning])[0]);
 const s2=await p.evaluate(()=>SukunReadingAudioR1064.snapshot());
 assert.equal(sira[0],'Bismillâhirrahmânirrahîm.');assert(ab[0].startsWith(sira[2].slice(0,10))&&ab[1].startsWith(sira[3].slice(0,10)),JSON.stringify({sira,ab}));
 assert.equal(s2.content,'latin-meaning');assert.equal(s2.sourceKind,'tts');
 ok('Abese «Okunuş + Meal»: besmele, sonra her âyet okunuş → meal',{sira});
 await p.evaluate(()=>SukunTabOwner.run('manual',()=>SukunReadingAudioR1064.stop(),{prime:false,releaseAfter:true}));
 const en=await p.evaluate(()=>[I18N.D['Arapça + Meal'],I18N.D['Okunuş + Meal'],I18N.D['Her âyet önce hâfızdan Arapça, ardından Türkçe meali okunur.']]);assert(en.every(Boolean));
 ok('İngilizce karşılıklar var',en);
 assert.deepEqual(f.errors||[],[]);
}catch(e){report.checks.push({name:'fail',passed:false,error:e.stack})}finally{await f.close()}
report.passed=report.checks.filter(c=>c.passed).length;report.total=report.checks.length;fs.writeFileSync(out,JSON.stringify(report,null,1));
console.log(JSON.stringify({passed:report.passed,failed:report.checks.filter(c=>!c.passed).map(c=>c.error?.slice(0,1200))}));process.exit(report.checks.every(c=>c.passed)?0:1);})();
