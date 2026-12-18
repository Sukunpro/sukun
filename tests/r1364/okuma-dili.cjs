'use strict';
// r1364: Yâsîn meal ile okunurken yarıda kalınca dil (Meal) de saklanır. Kart ve ana sayfa «Meal · N. âyet» gösterir;
// sonradan çip Arapça'ya çevrilse bile «Okumaya dön» okumayı yine Meal ile, kalınan âyetten doğrudan sürdürür.
const path=require('path'),fs=require('fs'),assert=require('assert/strict');
const root=path.resolve(process.argv[2]||'.'),out=path.resolve(process.argv[3]||'/tmp/r1364/report.json');
const {fixture}=require(path.join(root,'tests/r1064/browser-fixture.cjs'));
fs.mkdirSync(path.dirname(out),{recursive:true});
const report={checks:[],limitations:['Disposable Chromium; meal sesi denetimli cihaz sesiyle (TTS) taklit edilir.']};
const ok=(n,e)=>report.checks.push({name:n,passed:true,evidence:e});
(async()=>{const f=await fixture(root,{width:411,height:860,hasTouch:true,seed:{'sukun.onboardSeen':'1','sukun.obDone':'1','sukun.r920.focus':'0','sukun.r1325.hatirla':'1'}});const p=f.page;try{
 const run=(src)=>p.evaluate(src=>SukunTabOwner.run('manual',()=>document.querySelector(src).click(),{prime:false,releaseAfter:true}),src);
 const okuma=()=>p.evaluate(()=>{const s=SukunReadingAudioR1064.snapshot();return {ph:s.phase,c:s.content,v:s.verse,src:s.sourceKind}});
 await p.evaluate(()=>{window.obClose?.();document.getElementById('dcClose')?.click()});
 await p.locator('.tab[data-t="zkr"]').click();await p.waitForTimeout(400);
 await p.evaluate(()=>{document.getElementById('zmgOkumalar').open=true;const b=document.getElementById('r1064YasinBox');b.open=true;b.scrollIntoView({block:'center'})});await p.waitForTimeout(500);
 await run('#r1064YasinBox .r1315Kart [data-cip="meaning"]');await p.waitForTimeout(200);
 await run('#r1064YasinBox .r1315Kart .r1315Oku');
 await p.waitForFunction(()=>SukunReadingAudioR1064.snapshot().phase==='playing'&&SukunReadingAudioR1064.snapshot().content==='meaning',null,{timeout:20000});
 for(let n=0;n<40;n++){const s=await okuma();if(s.v>=4)break;await p.evaluate(()=>window.__r1064SpeechFixture.finish());await p.waitForTimeout(250)}
 await p.waitForTimeout(1600);
 const kayit=await p.evaluate(()=>SukunOkumaEkrani.kaldigi()['sure:reading:yasin']);
 assert(kayit&&kayit.cip==='meaning'&&kayit.c==='meaning'&&kayit.i>=3&&!kayit.kayit,JSON.stringify(kayit));
 ok('Meal okunurken âyet ile birlikte dil (Meal) saklanıyor',kayit);
 await p.evaluate(()=>SukunTabOwner.run('manual',()=>SukunReadingAudioR1064.stop(),{prime:false,releaseAfter:true}));await p.waitForTimeout(1200);
 // kullanıcı sonradan çipi Arapça'ya çevirdi
 await run('#r1064YasinBox .r1315Kart [data-cip="arabic"]');await p.waitForTimeout(900);
 const btn=await p.evaluate(()=>{const d=document.querySelector('#r1064YasinBox .r1323Devam');return d&&!d.parentElement.hidden?d.textContent:null});
 assert.equal(btn,'⏯ Kaldığın yerden: Meal · '+kayit.i+'. âyet');
 ok('Kart düğmesi dili gösteriyor',{btn});
 await p.evaluate(()=>window.SukunHomePractice.refresh());
 const ev=await p.evaluate(()=>({ne:document.getElementById('prDNow')?.textContent,dugme:document.getElementById('prDGo')?.textContent}));
 assert(/Meal · \d+\. âyet$/.test(ev.ne),JSON.stringify(ev));assert.equal(ev.dugme,'Okumaya dön');
 ok('Ana sayfa kartı «… · Meal · N. âyet» gösteriyor',ev);
 await p.evaluate(()=>{document.getElementById('r1064YasinBox').open=false;document.getElementById('zmgOkumalar').open=false});
 await p.evaluate(()=>window.SukunHomePractice.open());
 await p.waitForFunction(()=>SukunReadingAudioR1064.snapshot().phase==='playing',null,{timeout:20000});await p.waitForTimeout(500);
 const s2=await okuma(),cip=await p.evaluate(()=>document.querySelector('#r1064YasinBox .r1315Kart [data-cip].on')?.dataset.cip);
 assert.equal(s2.c,'meaning',JSON.stringify(s2));assert.equal(s2.v,kayit.i,JSON.stringify({s2,kayit}));assert.equal(cip,'meaning');
 ok('«Okumaya dön» aynı dilde (Meal) ve kalınan âyetten doğrudan sürdürüyor',{s2,cip});
 assert.deepEqual(f.errors||[],[]);
}catch(e){report.checks.push({name:'fail',passed:false,error:e.stack})}finally{await f.close()}
report.passed=report.checks.filter(c=>c.passed).length;report.total=report.checks.length;fs.writeFileSync(out,JSON.stringify(report,null,1));
console.log(JSON.stringify({passed:report.passed,failed:report.checks.filter(c=>!c.passed).map(c=>c.error?.slice(0,900))}));process.exit(report.checks.every(c=>c.passed)?0:1);})();
