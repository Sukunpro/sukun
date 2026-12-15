'use strict';
// r1360: Ekran açıkken (ön planda) Abese zikir çarkında gömülü özgün kayıtla doğrudan çalar; eskiden PCM kadans
// hazırlığına sığmayan 4 dk'lık kayıt ~30 sn sonra «Gömülü Arapça kayıt açılamadı» deyip duruyordu.
// Okuyuş bitince sayım bir kerede 42 (âyet) artar.
const path=require('path'),fs=require('fs'),assert=require('assert/strict');
const root=path.resolve(process.argv[2]||'.'),out=path.resolve(process.argv[3]||'/tmp/r1360/report.json');
const {fixture}=require(path.join(root,'tests/r1064/browser-fixture.cjs'));
fs.mkdirSync(path.dirname(out),{recursive:true});
const report={checks:[],limitations:['Disposable Chromium; kayıt gerçek hızda çalar, sona yakın konuma sarılarak tamamlanır.']};
const ok=(n,e)=>report.checks.push({name:n,passed:true,evidence:e});
(async()=>{const f=await fixture(root,{width:411,height:800,hasTouch:true,seed:{'sukun.onboardSeen':'1','sukun.obDone':'1','sukun.r920.focus':'0'}});const p=f.page;try{
 await p.evaluate(()=>{window.obClose?.();document.getElementById('dcClose')?.click();KLT_KABUL?.()});
 await p.evaluate(()=>SukunTabOwner.run('manual',()=>SukunSessionState.command('select',{mode:'sure',index:0,journeyKind:'single'}),{prime:false,releaseAfter:true}));await p.waitForTimeout(500);
 await p.locator('.tab[data-t="zkr"]').click();await p.waitForTimeout(400);
 await p.evaluate(()=>SukunTabOwner.run('manual',()=>document.getElementById('r920Play').click(),{prime:false,releaseAfter:true}));
 const st=()=>p.evaluate(()=>{const s=SukunSessionState.snapshot();const a=[...document.querySelectorAll('audio')].find(x=>!x.paused&&x.duration>200);return {ph:s.phase,count:Z.count,total:Z.total,target:Z.target,devir:Z.devir,t:a?+a.currentTime.toFixed(1):null,d:a?+a.duration.toFixed(0):null,etiket:document.getElementById('r1290Source')?.textContent||''}});
 const a0=Date.now();let s0;
 for(;;){await p.waitForTimeout(2000);s0=await st();if(s0.t!=null||Date.now()-a0>15000)break}
 assert(s0.t!=null&&s0.d>=240,'özgün kayıt ön planda çalıyor '+JSON.stringify(s0));
 await p.waitForTimeout(36000);const s1=await st();
 assert.equal(s1.ph,'PLAYING',JSON.stringify(s1));assert(!/açılamadı/.test(s1.etiket),s1.etiket);assert(s1.t>s0.t+25,'kayıt ilerliyor '+JSON.stringify({s0,s1}));
 ok('Ekran açıkken Abese özgün kayıtla 36 sn+ kesintisiz çalıyor (eskiden ~30 sn\'de hata)',{s0,s1});
 // Tamamlanma: Târık (117 sn) 2× hızda; atlama (sarma) duyulmuş sayılmadığından gerçek çalma beklenir.
 await p.evaluate(()=>{window.OKUMA_HIZ=2;return SukunTabOwner.run('manual',()=>SukunSessionState.command('select',{mode:'sure',index:1,journeyKind:'single'}),{prime:false,releaseAfter:true})});
 await p.waitForTimeout(800);
 if(!(await p.evaluate(()=>SukunSessionState.snapshot().playing)))await p.evaluate(()=>SukunTabOwner.run('manual',()=>document.getElementById('r920Play').click(),{prime:false,releaseAfter:true}));
 const t0=await p.evaluate(()=>Z.total);
 await p.waitForFunction(t0=>Z.total>=t0+17,t0,{timeout:95000,polling:1000});await p.waitForTimeout(500);
 const s2=await p.evaluate(t0=>({ad:zItem().tr,count:Z.count,target:Z.target,devir:Z.devir,artis:Z.total-t0}),t0);
 assert.equal(s2.ad,'Târık Sûresi');assert.equal(s2.artis,17,JSON.stringify(s2));
 ok('Târık okuyuşu bitince sayım bir kerede 17 artıyor (yarım okuma sayılmaz)',s2);
 assert.deepEqual(f.errors||[],[]);
}catch(e){report.checks.push({name:'fail',passed:false,error:e.stack})}finally{await f.close()}
report.passed=report.checks.filter(c=>c.passed).length;report.total=report.checks.length;fs.writeFileSync(out,JSON.stringify(report,null,1));
console.log(JSON.stringify({passed:report.passed,failed:report.checks.filter(c=>!c.passed).map(c=>c.error?.slice(0,700))}));process.exit(report.checks.every(c=>c.passed)?0:1);})();
