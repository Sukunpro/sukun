'use strict';
// r1315: Berhetiyye herkese açık — şifre yok; sorumluluk beyanı okunup kabul edilince giriş.
const path=require('path'),fs=require('fs'),assert=require('assert/strict');
const root=path.resolve(process.argv[2]||'.'),out=path.resolve(process.argv[3]||'/tmp/r1315k/report.json');
const {fixture}=require(path.join(root,'tests/r1064/browser-fixture.cjs'));
fs.mkdirSync(path.dirname(out),{recursive:true});
const report={checks:[],limitations:['Disposable Chromium. No physical Android.']};
const ok=(name,evidence)=>report.checks.push({name,passed:true,evidence});let f;
(async()=>{try{
 f=await fixture(root,{width:390,height:852,seed:{'sukun.onboardSeen':'1','sukun.obDone':'1','sukun.r920.focus':'0'}});const p=f.page;
 await p.evaluate(()=>{window.obClose?.();document.getElementById('dcClose')?.click();});await p.waitForTimeout(600);
 const s0=await p.evaluate(()=>({unlocked:SukunBerhetGateAccess.isUnlocked(),consent:SukunBerhetGateAccess.consentMode(),setup:SukunBerhetGateAccess.snapshot().configured,kabul:KLT_KABUL_VAR()}));
 assert.deepEqual(s0,{unlocked:false,consent:true,setup:true,kabul:false},JSON.stringify(s0));
 ok('İlk açılış: kilitli, şifre kurulumu istemiyor, beyan kipinde',s0);

 await p.evaluate(()=>SukunBerhetGate.open({fullAnimation:false}));await p.waitForTimeout(400);
 const g=p.locator('#sukunBerhetGate');
 assert.equal(await p.evaluate(()=>SukunBerhetGate.snapshot().phase),'closed');
 await g.locator('#sbgKnock').click();
 await p.waitForFunction(()=>SukunBerhetGate.snapshot().phase==='challenge',null,{timeout:12000});
 const form=await p.evaluate(()=>({pw:!!document.getElementById('sbgPassword'),box:!!document.getElementById('sbgKabul'),checked:document.getElementById('sbgKabul')?.checked,text:document.getElementById('sbgKabulMetin')?.textContent||'',timer:!!document.getElementById('sbgCountdown')}));
 assert(!form.pw&&form.box&&!form.checked&&!form.timer,JSON.stringify(form));
 assert(/kâmil/.test(form.text)&&/sorumluluk sana aittir/.test(form.text)&&/icazet/.test(form.text),form.text);
 ok('Kapı şifre yerine sorumluluk beyanı soruyor; süre sayacı yok',{len:form.text.length});
 await p.screenshot({path:path.join(path.dirname(out),'beyan.png')});

 await g.locator('#sbgPasswordForm button[type=submit]').click();await p.waitForTimeout(200);
 const miss=await p.evaluate(()=>({phase:SukunBerhetGate.snapshot().phase,err:document.getElementById('sbgPasswordError')?.textContent,unlocked:SukunBerhetGateAccess.isUnlocked()}));
 assert(miss.phase==='challenge'&&/kutuyu işaretle/.test(miss.err)&&!miss.unlocked,JSON.stringify(miss));
 ok('Kutu işaretlenmeden giriş yok',miss);

 await p.waitForTimeout(46000>0?1500:0);
 await g.locator('#sbgKabul').check();await g.locator('#sbgPasswordForm button[type=submit]').click();
 await p.waitForFunction(()=>SukunBerhetGate.snapshot().phase==='ready',null,{timeout:15000});
 const s1=await p.evaluate(()=>({unlocked:SukunBerhetGateAccess.isUnlocked(),kabul:KLT_KABUL_VAR(),rec:JSON.parse(localStorage.getItem('sukun.berhetKabul.v1')||'null'),label:document.querySelector('#sukunBerhetGate .sbg-lock-label')?.textContent}));
 assert(s1.unlocked&&s1.kabul&&s1.rec?.surum===1&&/BEYAN KABUL EDİLDİ/.test(s1.label),JSON.stringify(s1));
 ok('Beyan kabul edilince şifresiz açılır; beyan sürüm ve tarihle kaydedilir',s1);
 await g.locator('#sbgEnter').click();
 await p.waitForFunction(()=>SukunSessionState.snapshot().activeMode==='berhet',null,{timeout:10000});
 ok('Saraya gir: Berhetiyye seçildi',{});

 // Kilitle → yeniden girişte kutu önceden işaretli; geri alınabilir.
 await p.evaluate(()=>SukunBerhetGateAccess.endSession());await p.waitForTimeout(300);
 assert.equal(await p.evaluate(()=>SukunBerhetGateAccess.isUnlocked()),false);
 await p.evaluate(()=>{SukunBerhetGate.close();});await p.waitForTimeout(300);
 await p.evaluate(()=>SukunBerhetGate.open({fullAnimation:false}));await p.waitForTimeout(300);
 // r1324: beyan bir kez kabul edildiyse yeniden sorulmaz — kapı çalınmadan doğrudan «Saraya gir» gelir.
 await p.waitForFunction(()=>SukunBerhetGate.snapshot().phase==='ready',null,{timeout:12000});
 const again=await p.evaluate(()=>({form:!!document.getElementById('sbgKabul'),knock:!!document.getElementById('sbgKnock'),enter:!!document.getElementById('sbgEnter'),once:!!document.querySelector('[data-act="kabul-geri"]')}));
 assert.deepEqual(again,{form:false,knock:false,enter:true,once:true});
 await g.locator('#sbgEnter').click();await p.waitForFunction(()=>SukunSessionState.snapshot().activeMode==='berhet',null,{timeout:10000});
 // Geri alınca beyan silinir; sonraki girişte form yeniden ve işaretsiz gelir.
 await p.evaluate(()=>SukunBerhetGateAccess.endSession());await p.waitForTimeout(300);
 await p.evaluate(()=>{SukunBerhetGate.close();});await p.waitForTimeout(300);
 await p.evaluate(()=>SukunBerhetGate.open({fullAnimation:false}));await p.waitForFunction(()=>SukunBerhetGate.snapshot().phase==='ready',null,{timeout:12000});
 await g.locator('[data-act="kabul-geri"]').click();await p.waitForFunction(()=>SukunBerhetGate.snapshot().phase==='challenge',null,{timeout:8000});
 const geri=await p.evaluate(()=>({checked:document.getElementById('sbgKabul').checked,kabul:KLT_KABUL_VAR(),open:SukunBerhetGateAccess.isUnlocked()}));
 assert.deepEqual(geri,{checked:false,kabul:false,open:false});
 ok('Kabul bir kez: sonraki girişler sormadan açılır; «Beyanımı geri al» beyanı siler ve formu geri getirir',{again,geri});
 assert.deepEqual(f.errors,[]);
}catch(e){report.fatal=e.stack;process.exitCode=1}finally{if(f)await f.close();report.total=report.checks.length;report.allPassed=!report.fatal;fs.writeFileSync(out,JSON.stringify(report,null,2));console.log(JSON.stringify({total:report.total,allPassed:report.allPassed,fatal:report.fatal?.slice(0,900)}))}})();
