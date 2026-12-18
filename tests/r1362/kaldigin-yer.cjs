'use strict';
// r1362: Yâsîn / sûre hafız kaydı yarıda kalınca (telefon, durdurma) kaldığın saniye (Yâsîn'de âyet de) saklanır;
// kartta «⏯ Kaldığın yerden: 3. âyet · 0:17» çıkar ve oradan sürer. Son yapılan iş okumaysa ana sayfadaki
// «Kaldığın yerden» kartı onu hatırlatır («Okumaya dön»). Zikre dönülünce kart yine zikri gösterir.
const path=require('path'),fs=require('fs'),assert=require('assert/strict');
const root=path.resolve(process.argv[2]||'.'),out=path.resolve(process.argv[3]||'/tmp/r1362/report.json');
const {fixture}=require(path.join(root,'tests/r1064/browser-fixture.cjs'));
fs.mkdirSync(path.dirname(out),{recursive:true});
const report={checks:[],limitations:['Disposable Chromium; telefon görüşmesi durdurma ile taklit edilir.']};
const ok=(n,e)=>report.checks.push({name:n,passed:true,evidence:e});
(async()=>{const f=await fixture(root,{width:411,height:860,hasTouch:true,seed:{'sukun.onboardSeen':'1','sukun.obDone':'1','sukun.r920.focus':'0','sukun.r1325.hatirla':'1'}});const p=f.page;try{
 const run=(src)=>p.evaluate(src=>SukunTabOwner.run('manual',()=>document.querySelector(src).click(),{prime:false,releaseAfter:true}),src);
 const okuma=()=>p.evaluate(()=>{const s=SukunReadingAudioR1064.snapshot();return {ph:s.phase,src:s.sourceKind,c:s.content,t:s.currentTime,v:s.verse}});
 const ev=()=>p.evaluate(()=>({etiket:document.getElementById('r1275HomeLabel')?.textContent,ne:document.getElementById('prDNow')?.textContent,dugme:document.getElementById('prDGo')?.textContent}));
 await p.evaluate(()=>{window.obClose?.();document.getElementById('dcClose')?.click()});
 // önce bir zikir tekrarı: ana kart zikri gösterir
 await p.evaluate(()=>SukunTabOwner.run('manual',()=>rep(),{prime:false,releaseAfter:true}));await p.waitForTimeout(300);
 await p.evaluate(()=>window.SukunHomePractice.refresh());let e=await ev();assert.equal(e.dugme,'Zikre dön',JSON.stringify(e));
 await p.locator('.tab[data-t="zkr"]').click();await p.waitForTimeout(400);
 await p.evaluate(()=>{document.getElementById('zmgOkumalar').open=true;const b=document.getElementById('r1064YasinBox');b.open=true;b.scrollIntoView({block:'center'})});await p.waitForTimeout(500);
 await run('#r1064YasinBox .r1315Kart .r1315Oku');
 await p.waitForFunction(()=>(SukunReadingAudioR1064.snapshot().currentTime||0)>=16,null,{timeout:40000});await p.waitForTimeout(1200);
 const kayit=await p.evaluate(()=>SukunOkumaEkrani.kaldigi()['sure:reading:yasin']);
 assert(kayit&&kayit.kayit===1&&kayit.s>=12&&kayit.i>=2,JSON.stringify(kayit));
 ok('Yâsîn hafız kaydı çalarken kaldığın saniye ve âyet saklanıyor',kayit);
 await p.evaluate(()=>SukunTabOwner.run('manual',()=>SukunReadingAudioR1064.stop(),{prime:false,releaseAfter:true}));await p.waitForTimeout(1500);
 const btn=await p.evaluate(()=>{const d=document.querySelector('#r1064YasinBox .r1323Devam');return d&&!d.parentElement.hidden?d.textContent:null});
 assert(/^⏯ Kaldığın yerden: Arapça · \d+\. âyet · 0:\d\d$/.test(btn||''),btn);
 ok('Kartta «Kaldığın yerden: âyet · süre» seçeneği çıkıyor',{btn});
 await p.evaluate(()=>window.SukunHomePractice.refresh());e=await ev();
 assert.equal(e.etiket,'Kaldığın yerden');assert(/Yâsîn|Yasin/i.test(e.ne)&&/Arapça · /.test(e.ne)&&/0:\d\d/.test(e.ne),JSON.stringify(e));assert.equal(e.dugme,'Okumaya dön');
 ok('Ana sayfa kartı yarıda kalan Yâsîn\'i hatırlatıyor',e);
 await p.evaluate(()=>{document.getElementById('r1064YasinBox').open=false;document.getElementById('zmgOkumalar').open=false});
 // r1364: «Okumaya dön» kartı açar ve doğrudan kaldığın saniyeden sürdürür (ayrıca «Kaldığın yerden»e basmak gerekmez).
 // r1364: arada çip Meal'e çevrilse de Arapça hafız kaydından sürer
 await run('#r1064YasinBox .r1315Kart [data-cip="meaning"]');await p.waitForTimeout(300);
 await p.evaluate(()=>window.SukunHomePractice.open());
 await p.waitForFunction(()=>SukunReadingAudioR1064.snapshot().phase==='playing'&&(SukunReadingAudioR1064.snapshot().currentTime||0)>0,null,{timeout:30000});await p.waitForTimeout(800);
 const ac=await p.evaluate(()=>({open:document.getElementById('r1064YasinBox').open}));
 const s2=await okuma();assert(ac.open&&s2.src==='bundled'&&s2.t>=kayit.s-1&&s2.t<kayit.s+12,JSON.stringify({ac,s2,kayit}));
 ok('«Okumaya dön» Yâsîn kartını açıp okumayı kaldığın yerden sürdürüyor',{ac,s2});
 ok('Kaldığın yerden: kayıt saklanan saniyeden sürüyor',{s2,kayit});
 await p.evaluate(()=>SukunTabOwner.run('manual',()=>SukunReadingAudioR1064.stop(),{prime:false,releaseAfter:true}));await p.waitForTimeout(1200);
 await run('#r1064YasinBox .r1325Bastan');await p.waitForFunction(()=>SukunReadingAudioR1064.snapshot().phase==='playing'&&SukunReadingAudioR1064.snapshot().currentTime>0,null,{timeout:30000});
 const s3=await okuma();assert(s3.t<6,JSON.stringify(s3));ok('«Baştan başla» kaydı baştan çalıyor',s3);
 await p.evaluate(()=>SukunTabOwner.run('manual',()=>SukunReadingAudioR1064.stop(),{prime:false,releaseAfter:true}));await p.waitForTimeout(800);
 await p.evaluate(()=>SukunTabOwner.run('manual',()=>rep(),{prime:false,releaseAfter:true}));await p.evaluate(()=>window.SukunHomePractice.refresh());e=await ev();
 assert.equal(e.dugme,'Zikre dön',JSON.stringify(e));ok('Sonra zikir yapılınca ana kart yine zikri gösteriyor',e);
 assert.deepEqual(f.errors||[],[]);
}catch(e){report.checks.push({name:'fail',passed:false,error:e.stack})}finally{await f.close()}
report.passed=report.checks.filter(c=>c.passed).length;report.total=report.checks.length;fs.writeFileSync(out,JSON.stringify(report,null,1));
console.log(JSON.stringify({passed:report.passed,failed:report.checks.filter(c=>!c.passed).map(c=>c.error?.slice(0,700))}));process.exit(report.checks.every(c=>c.passed)?0:1);})();
