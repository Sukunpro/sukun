'use strict';
// r1325: kumanda düğmelerinde kelime bölünmez («Durakla/t» olmaz) — taş temasında da; Delâil Arapça kıraati
// Açılış'ta yarıda kalsa da «Kaldığın yerden» çıkar ve aynı bölümü Arapça başlatır.
const path=require('path'),fs=require('fs'),assert=require('assert/strict');
const root=path.resolve(process.argv[2]||'.'),out=path.resolve(process.argv[3]||'/tmp/r1325/report.json');
const {fixture}=require(path.join(root,'tests/r1064/browser-fixture.cjs'));
fs.mkdirSync(path.dirname(out),{recursive:true});
const report={checks:[],limitations:['Disposable Chromium; bundled MP3. Android text zoom is approximated with a 135% root font size.']};
const ok=(name,evidence)=>report.checks.push({name,passed:true,evidence});let f;
(async()=>{try{
 f=await fixture(root,{width:411,height:900,seed:{'sukun.onboardSeen':'1','sukun.obDone':'1','sukun.r920.focus':'0','sukun.r1325.hatirla':'1'}});const p=f.page;
 await p.evaluate(()=>{window.obClose?.();document.getElementById('dcClose')?.click();KLT_KABUL();});await p.locator('.tab[data-t="zkr"]').click();await p.waitForTimeout(400);
 await p.evaluate(()=>SukunTabOwner.run('manual',()=>SukunSessionState.command('select',{mode:'berhet',index:0,journeyKind:'single'}),{prime:false,releaseAfter:true}));
 await p.waitForFunction(()=>document.documentElement.getAttribute('data-r1074-theme')==='berhet',null,{timeout:15000});
 await p.evaluate(()=>{document.documentElement.style.fontSize='135%';SukunPracticeUI.openSection('zmgOkumalar',{reveal:false});let e=document.getElementById('dlBox');while(e){if(e.tagName==='DETAILS')e.open=true;e=e.parentElement}});
 await p.waitForTimeout(1200);
 await p.evaluate(()=>document.getElementById('r1128DelailPlay').click());
 await p.waitForFunction(()=>!document.querySelector('#r1128DelailRecorded .r1318Kum').hidden&&SukunReadingAudioR1064.snapshot().phase==='playing',null,{timeout:25000});await p.waitForTimeout(1200);
 const k=await p.evaluate(()=>[...document.querySelectorAll('#r1128DelailRecorded .r1318Kum button')].filter(b=>b.offsetParent).map(b=>{const c=getComputedStyle(b);return{t:b.textContent,ow:c.overflowWrap,wb:c.wordBreak,ws:c.whiteSpace,tasma:b.scrollWidth>b.clientWidth+1,satir:Math.round(b.getBoundingClientRect().top)}}));
 const ana=k.find(x=>/Duraklat/.test(x.t));assert(ana,JSON.stringify(k));
 assert.equal(ana.ws,'nowrap');assert(k.every(x=>x.ow!=='anywhere'&&x.wb==='keep-all'&&!x.tasma),JSON.stringify(k));
 assert.equal(new Set(k.map(x=>x.satir)).size,1,'kumanda tek satır');
 ok('Taş temasında, büyük yazıda «❚❚ Duraklat» tek satır; kelime bölünmez, taşmaz',k.map(x=>x.t));

 await p.evaluate(()=>document.getElementById('r1128DelailStop').click());await p.waitForTimeout(1500);
 const d=await p.evaluate(()=>{const b=document.querySelector('.r1323Devam[data-devam="delail"]');return{gor:!!b&&!b.hidden,t:b?.textContent||''}});
 assert(d.gor,'Arapça Açılış yarıda kaldı; düğme görünmeli');assert.match(d.t,/Kaldığın yerden: Açılış .*Arapça \(bölüm başından\)/);
 await p.evaluate(()=>document.querySelector('.r1323Devam[data-devam="delail"]').click());
 await p.waitForFunction(()=>{const s=SukunReadingAudioR1064.snapshot();return s.phase==='playing'&&s.id==='reading:delail:acilis'&&s.content==='arabic'},null,{timeout:10000});
 await p.evaluate(()=>document.getElementById('r1128DelailStop').click());
 ok('Delâil Arapça: Açılış yarıda kalınca «Kaldığın yerden» çıkar ve aynı bölümü Arapça başlatır',d.t);

 await p.evaluate(()=>{document.documentElement.style.fontSize='';I18N.set('en')});await p.waitForTimeout(1200);
 const en=await p.evaluate(()=>document.querySelector('.r1323Devam[data-devam="delail"]').textContent);
 assert.match(en,/Continue where you left off: .*Arabic \(from the section start\)/);
 await p.evaluate(()=>I18N.set('tr'));
 ok('İngilizcede «Kaldığın yerden» çevrilir',en);
 // İki seçenek: Kaldığın yerden / Baştan başla (Celcelûtiye ve Târık meali)
 await p.evaluate(()=>{let e=document.getElementById('celBox');while(e){if(e.tagName==='DETAILS')e.open=true;e=e.parentElement}});await p.waitForTimeout(600);
 await p.evaluate(()=>document.querySelector('[data-tek-kart="cel"] [data-tk="oku"]').click());await p.waitForFunction(()=>document.querySelector('#celList .celBeyit.on'),null,{timeout:10000});
 for(let k=0;k<12&&await p.evaluate(()=>+(document.querySelector('#celList .celBeyit.on')?.dataset.i||0))<2;k++){await p.evaluate(()=>__r1064SpeechFixture.finish());await p.waitForTimeout(250)}
 await p.waitForTimeout(900);await p.evaluate(()=>document.querySelector('[data-tek-kart="cel"] [data-tk="stop"]').click());await p.waitForTimeout(1000);
 const c=await p.evaluate(()=>{const k=document.querySelector('[data-tek-kart="cel"]');return{cift:[...k.querySelectorAll('.r1325Cift:not([hidden]) button')].map(b=>b.textContent),oku:!!k.querySelector('.r1315Oku').offsetParent}});
 assert.equal(c.cift.length,2);assert.match(c.cift[0],/^⏯ Kaldığın yerden: \d+\. beyit$/);assert.equal(c.cift[1],'↺ Baştan başla');assert.equal(c.oku,false,'«▶ Oku» ikiliyle yer değiştirir');
 await p.evaluate(()=>document.querySelector('[data-tek-kart="cel"] .r1325Bastan').click());
 await p.waitForFunction(()=>document.querySelector('#celList .celBeyit.on')?.dataset.i==='0',null,{timeout:8000});
 assert.equal(await p.evaluate(()=>!!SukunOkumaEkrani.kaldigi().cel&&SukunOkumaEkrani.kaldigi().cel.i>0),false);
 await p.evaluate(()=>document.querySelector('[data-tek-kart="cel"] [data-tk="stop"]').click());await p.waitForTimeout(500);
 ok('Kaldığın yer varsa «⏯ Kaldığın yerden» ve «↺ Baştan başla» birlikte; Baştan başla ilk beyitten başlar',c.cift);

 await p.evaluate(()=>{const d=document.getElementById('surah-tarik');let e=d;while(e){if(e.tagName==='DETAILS')e.open=true;e=e.parentElement}});await p.waitForTimeout(800);
 await p.evaluate(()=>document.querySelector('#surah-tarik .r1315Kart [data-cip="meaning"]')?.click());await p.waitForTimeout(200);
 await p.evaluate(()=>document.querySelector('#surah-tarik .r1315Kart .r1315Oku').click());
 await p.waitForFunction(()=>{const s=SukunReadingAudioR1064.snapshot();return s.id==='reading:tarik'&&s.phase==='playing'},null,{timeout:10000});
 for(let k=0;k<30&&await p.evaluate(()=>SukunReadingAudioR1064.snapshot().verse)<4;k++){await p.evaluate(()=>__r1064SpeechFixture.finish());await p.waitForTimeout(200)}
 const vs=await p.evaluate(()=>SukunReadingAudioR1064.snapshot().verse);assert(vs>=4,'âyet ilerlemedi '+vs);await p.waitForTimeout(900);
 await p.evaluate(()=>SukunReadingAudioR1064.stop?.()||document.querySelector('#surah-tarik .r1315Kum [data-kum="stop"], #surah-tarik .r1315Kum button:last-child')?.click());await p.waitForTimeout(1200);
 const sd=await p.evaluate(()=>[...document.querySelectorAll('#surah-tarik .r1325Cift:not([hidden]) button')].map(b=>b.textContent));
 assert.equal(sd.length,2,JSON.stringify(sd));assert.match(sd[0],/Kaldığın yerden: (?:Meal · |Arapça · )?\d+\. âyet/);
 const n=+sd[0].match(/(\d+)\. âyet/)[1];
 await p.evaluate(()=>document.querySelector('#surah-tarik .r1323Devam').click());
 await p.waitForFunction(n=>{const s=SukunReadingAudioR1064.snapshot();return s.id==='reading:tarik'&&s.phase==='playing'&&s.verse===n},n,{timeout:10000});
 ok('Sûre meali: kaldığın âyetten sürer',{n});
 await p.evaluate(()=>{SukunReadingAudioR1064.stop?.();localStorage.setItem('sukun.r1325.hatirla','0');SukunOkumaEkrani.tik()});await p.waitForTimeout(1500);
 assert.equal(await p.evaluate(()=>[...document.querySelectorAll('.r1325Cift')].some(c=>!c.hidden)),false);
 ok('Hatırlama kapatılınca ikili çıkmaz',null);
 assert.deepEqual(f.errors,[]);
}catch(e){report.fatal=e.stack;process.exitCode=1}finally{if(f)await f.close();report.total=report.checks.length;report.allPassed=!report.fatal;fs.writeFileSync(out,JSON.stringify(report,null,2));console.log(JSON.stringify({total:report.total,allPassed:report.allPassed,fatal:report.fatal?.slice(0,900)}))}})();
