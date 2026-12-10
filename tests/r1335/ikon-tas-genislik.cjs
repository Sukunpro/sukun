'use strict';
// r1335: Berhetiyye temasında yalnız simge taşıyan taş düğmeler (Nasuh kısım ▶/🎙, Delâil ▶/⋯, niyet kaydı,
// ↺, ✕…) yan dolgu sıfırlanınca simge genişliğine (≈12 px) çöküyor, taşın altın yan başlıkları kayboluyordu.
// Artık en az 44 px; taş kabından ya da ekrandan taşmaz. Çark kontrolleri bu kurala girmez.
const path=require('path'),fs=require('fs'),assert=require('assert/strict');
const root=path.resolve(process.argv[2]||'.'),out=path.resolve(process.argv[3]||'/tmp/r1335/report.json');
const {fixture}=require(path.join(root,'tests/r1064/browser-fixture.cjs'));
fs.mkdirSync(path.dirname(out),{recursive:true});
const report={checks:[],limitations:['Disposable Chromium at 390 px; hidden panels are forced visible to measure them.']};
const ok=(n,e)=>report.checks.push({name:n,passed:true,evidence:e});let f;
(async()=>{try{
 const src=fs.readFileSync(path.join(root,'nero.html'),'utf8');
 assert(/\[data-r1288-jewel\]\[data-r1314-ikon\]:not\(#r1314x\)\{padding-inline:0!important;min-inline-size:44px!important;/.test(src),'r1335 kuralı yok');
 ok('Simge taşları için en az 44 px kuralı r1280 öncelik katmanında',{});
 f=await fixture(root,{width:390,height:852,seed:{'sukun.onboardSeen':'1','sukun.obDone':'1','sukun.r920.focus':'0'}});const p=f.page;
 await p.evaluate(()=>{window.obClose?.();document.getElementById('dcClose')?.click();KLT_KABUL();SukunTabOwner.run('manual',()=>SukunSessionState.command('select',{mode:'berhet',index:0,journeyKind:'single'}),{prime:false,releaseAfter:true});});
 await p.waitForFunction(()=>document.documentElement.dataset.r1074Theme==='berhet',null,{timeout:10000});
 await p.waitForTimeout(1200);
 await p.evaluate(()=>{let e=document.getElementById('tvText');while(e){const cs=getComputedStyle(e);if(cs.display==='none'||e.hidden){e.hidden=false;e.style.setProperty('display','block','important')}e=e.parentElement}
   document.querySelectorAll('details').forEach(d=>{d.open=true;d.dispatchEvent(new Event('toggle'))});});
 await p.waitForTimeout(800);
 await p.evaluate(()=>{const t=document.getElementById('tvText');t.hidden=false;t.style.setProperty('display','block','important')});
 await p.waitForTimeout(1200);
 const r=await p.evaluate(()=>{const dar=[],tasan=[];let n=0;const kisim=[];
   for(const b of document.querySelectorAll('[data-r1288-jewel][data-r1314-ikon]')){const cs=getComputedStyle(b);if(cs.display==='none'||cs.visibility==='hidden')continue;
     const rc=b.getBoundingClientRect();if(rc.width<2||rc.height<2)continue;n++;
     const ad=b.id?'#'+b.id:'.'+String(b.className).trim().split(/\s+/).join('.');
     if(b.closest('#tvText')&&b.classList.contains('kisimB'))kisim.push(Math.round(rc.width));
     if(rc.width<43.5)dar.push(ad+' '+Math.round(rc.width));
     const pr=b.parentElement.getBoundingClientRect();if(rc.right>innerWidth+1||rc.right>pr.right+1&&getComputedStyle(b.parentElement).overflowX!=='visible')tasan.push(ad)}
   const cark=[...document.querySelectorAll('#zWheel button,#r1290Dock button,#r938Hero button')].filter(b=>b.hasAttribute('data-r1314-ikon')).length;
   const ham=[...document.querySelectorAll('#tvText .kisimB')].map(b=>[b.textContent.trim(),Math.round(b.getBoundingClientRect().width),getComputedStyle(b).display,getComputedStyle(b).visibility]).slice(0,4);return{n,dar,tasan,kisim,cark,ham}});
 assert(r.n>20,'ölçülen simge taşı az: '+r.n);
 assert.deepEqual(r.dar,[],'dar simge taşı kaldı');assert.deepEqual(r.tasan,[],'taşan simge taşı');
 assert(r.kisim.length>=2&&r.kisim.every(w=>w>=44),'Nasuh kısım düğmeleri '+JSON.stringify(r.kisim)+JSON.stringify(r.ham));
 assert.equal(r.cark,0,'çark düğmeleri simge kuralına girmemeli');
 const kart=p.locator('#tvText .kisimB').first().locator('xpath=ancestor::*[self::div][2]');await kart.scrollIntoViewIfNeeded();await kart.screenshot({path:path.join(path.dirname(out),'nasuh-kisim.png')}).catch(()=>{});
 ok('Görünen tüm simge taşları ≥44 px, kabından taşmıyor; Nasuh ▶/🎙 dahil, çarka dokunulmadı',r);
 assert.deepEqual(f.errors,[]);
}catch(e){report.fatal=String(e&&e.stack||e);}
finally{try{await f?.close()}catch(_){}report.passed=report.checks.length;report.total=report.checks.length;fs.writeFileSync(out,JSON.stringify(report,null,1));console.log(JSON.stringify({passed:report.checks.length,fatal:report.fatal?.slice(0,800)}));process.exitCode=report.fatal?1:0;}})();
