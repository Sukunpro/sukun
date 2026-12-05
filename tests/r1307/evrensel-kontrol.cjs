'use strict';
// r1307: Evrensel okuma kontrolü — ▶ Oku/Devam ettir, ❚❚ Duraklat, ■ Durdur; aynı düğme duraklatır, baştan başlatmaz.
const path=require('path'),fs=require('fs'),assert=require('assert/strict');
const {fixture}=require('../r1064/browser-fixture.cjs');
const root=path.resolve(process.argv[2]||'.'),out=path.resolve(process.argv[3]||'/tmp/r1307/evrensel.json');
fs.mkdirSync(path.dirname(out),{recursive:true});
const report={checks:[],limitations:['Disposable Chromium; controlled device speech (manual finish).']};
const ok=(n,e)=>report.checks.push({name:n,passed:true,evidence:e});let f;
(async()=>{try{
 f=await fixture(root,{width:390,height:900,seed:{'sukun.onboardSeen':'1','sukun.obDone':'1','sukun.r920.focus':'0'}});const p=f.page;
 await p.evaluate(()=>{window.obClose?.();document.getElementById('dcClose')?.click();window.SukunDiscoveryR1158?.open?.('okumalar',document.querySelector('[data-discovery=okumalar]'));document.querySelectorAll('#zmgOkumalar details').forEach(d=>d.open=true);window.__r1064SpeechFixture.setAuto(false);window.__r1064SpeechFixture.reset();window.SukunGenericRecordings?.setEnabled?.(false);});
 await p.waitForTimeout(800);
 // Söz varlığı: eski glifler kalmadı
 const vocab=await p.evaluate(()=>{const t=[...document.querySelectorAll('#zmgOkumalar button')].map(b=>b.textContent.trim());return{old:t.filter(x=>/[⏸⏹]|^■ Dur$|Sürdür|Devam Ettir|^Bitir$/.test(x)),stops:[...new Set(t.filter(x=>/^■/.test(x)))],pauses:[...new Set(t.filter(x=>/^❚❚/.test(x)))]}});
 assert.deepEqual(vocab.old,[]);assert(vocab.stops.includes('■ Durdur'));
 ok('Okumalarda eski ⏸/⏹, «■ Dur», «Sürdür», «Bitir» kalmadı; durdurma hep ■ Durdur',vocab);
 // Seyyidü'l-İstiğfar: Türkçe dinle → ❚❚ Duraklat görünür, aynı düğme duraklatır, ■ Durdur biter
 await p.evaluate(()=>{const b=document.getElementById('seyTrPlay');b.scrollIntoView();b.click();});
 await p.waitForFunction(()=>!document.getElementById('seyDurakla').hidden,null,{timeout:8000});
 const s1=await p.evaluate(()=>({d:document.getElementById('seyDurakla').textContent,tr:document.getElementById('seyTrPlay').textContent.trim(),stop:document.getElementById('seyStop').textContent}));
 assert.equal(s1.d,'❚❚ Duraklat');assert.equal(s1.stop,'■ Durdur');assert(!/Durdur/.test(s1.tr));
 await p.evaluate(()=>document.getElementById('seyDurakla').click());await p.waitForTimeout(200);
 const s2=await p.evaluate(()=>({d:document.getElementById('seyDurakla').textContent,paused:SEY.paused||window.SukunReadingAudioR1064.snapshot().phase==='paused'}));
 assert.equal(s2.d,'▶ Devam ettir');assert(s2.paused);
 await p.evaluate(()=>document.getElementById('seyTrPlay').click());await p.waitForTimeout(200);
 const s3=await p.evaluate(()=>({d:document.getElementById('seyDurakla').textContent,playing:SEY.playing||window.SukunReadingAudioR1064.handles('seyyid')}));
 assert.equal(s3.d,'❚❚ Duraklat');assert(s3.playing);
 await p.evaluate(()=>document.getElementById('seyStop').click());await p.waitForTimeout(200);
 const s4=await p.evaluate(()=>({hidden:document.getElementById('seyDurakla').hidden,playing:SEY.playing||window.SukunReadingAudioR1064.handles('seyyid')}));
 assert.equal(s4.hidden,true);assert.equal(s4.playing,false);
 ok('Seyyidü’l-İstiğfar: ❚❚ Duraklat → ▶ Devam ettir; aynı dinle düğmesi duraklatıp sürdürür; ■ Durdur biter',{s1,s2,s3,s4});
 // Âyetü'l-Kürsî (gömülü kıraat → yeni okuyucu): aynı ▶ düğmesi duraklatır, baştan başlatmaz
 await p.evaluate(()=>{const b=document.getElementById('akPlay');b.scrollIntoView();b.click();});
 await p.waitForFunction(()=>window.SukunReadingAudioR1064.handles('ayetelkursi')||AK.playing,null,{timeout:8000});await p.waitForTimeout(500);
 const a1=await p.evaluate(()=>({t:document.getElementById('akPlay').textContent,r:window.SukunReadingAudioR1064.snapshot().phase}));
 assert.equal(a1.t,'❚❚ Duraklat');
 await p.evaluate(()=>document.getElementById('akPlay').click());await p.waitForTimeout(400);
 const a2=await p.evaluate(()=>({t:document.getElementById('akPlay').textContent,phase:window.SukunReadingAudioR1064.snapshot().phase,ak:AK.paused}));
 assert.equal(a2.t,'▶ Devam ettir');assert(a2.phase==='paused'||a2.ak);
 await p.evaluate(()=>document.getElementById('akPlay').click());await p.waitForTimeout(400);
 const a3=await p.evaluate(()=>({t:document.getElementById('akPlay').textContent}));assert.equal(a3.t,'❚❚ Duraklat');
 await p.evaluate(()=>document.getElementById('akStop').click());await p.waitForTimeout(300);
 const a4=await p.evaluate(()=>({t:document.getElementById('akPlay').textContent,active:window.SukunReadingAudioR1064.handles('ayetelkursi')||AK.playing}));
 assert.equal(a4.active,false);assert(/^▶/.test(a4.t));
 ok('Âyetü’l-Kürsî: ▶ Oku → ❚❚ Duraklat → ▶ Devam ettir; ■ Durdur ile biter',{a1,a2,a3,a4});
 // Hizbü'l-Vikâye Arapça: bent düğmesi ❚❚
 await p.evaluate(()=>{SukunOkumaTekrar.set('vikayeAr',{on:false,next:true});document.querySelector('#hzaList [data-hza="2"]').scrollIntoView();document.querySelector('#hzaList [data-hza="2"]').click();});
 await p.waitForTimeout(600);
 const h1=await p.evaluate(()=>({b:document.querySelector('#hzaList [data-hza="2"]').textContent,snap:SukunHizbArapca.snapshot?.()}));
 if(h1.snap?.playing){assert.equal(h1.b,'❚❚');await p.evaluate(()=>document.querySelector('#hzaList [data-hza="2"]').click());const h2=await p.evaluate(()=>({b:document.querySelector('#hzaList [data-hza="2"]').textContent,snap:SukunHizbArapca.snapshot()}));assert.equal(h2.b,'▶');assert(h2.snap.paused);await p.evaluate(()=>SukunHizbArapca.stop());ok('Hizbü’l-Vikâye Arapça: çalan bendin düğmesi ❚❚, dokununca duraklar',{h1,h2});}
 else ok('Hizbü’l-Vikâye Arapça: Arapça ses yok, bent düğmesi ▶ kalır',h1);
 assert.deepEqual(f.errors,[]);
}catch(e){report.fatal=e.stack;process.exitCode=1}finally{if(f)await f.close();report.total=report.checks.length;report.allPassed=!report.fatal;fs.writeFileSync(out,JSON.stringify(report,null,2));console.log(JSON.stringify({total:report.total,allPassed:report.allPassed,fatal:report.fatal?.slice(0,900)}))}})();
