'use strict';
// r1355: Tekke'de uzun sûre «Zikir ve nefes»: her sayımda Arapça yeniden yazılmaz (kayan kutunun
// yeri korunur), tüm blok büyüyüp küçülmez (sayaç parlar), sahne (#tk) kod/WebView ile kaydırılamaz.
const path=require('path'),fs=require('fs'),assert=require('assert/strict');
const root=path.resolve(process.argv[2]||'.'),out=path.resolve(process.argv[3]||'/tmp/r1355/report.json');
const {fixture}=require(path.join(root,'tests/r1064/browser-fixture.cjs'));
fs.mkdirSync(path.dirname(out),{recursive:true});
const report={checks:[],limitations:['Disposable Chromium 411×800; telefon GPU davranışı burada ölçülemez, yalnız nedenleri (yeniden yazma, büyüt-küçült, kaydırma) ölçülür.']};
const ok=(n,e)=>report.checks.push({name:n,passed:true,evidence:e});
(async()=>{const f=await fixture(root,{width:411,height:800,hasTouch:true,seed:{'sukun.onboardSeen':'1','sukun.obDone':'1','sukun.r920.focus':'0'}});const p=f.page;try{
 await p.evaluate(()=>{window.obClose?.();document.getElementById('dcClose')?.click();KLT_KABUL?.()});
 await p.evaluate(()=>SukunTabOwner.run('manual',()=>SukunSessionState.command('select',{mode:'sure',index:0,journeyKind:'single'}),{prime:false,releaseAfter:true}));await p.waitForTimeout(400);
 await p.evaluate(()=>document.getElementById('tekkeBtn').click());await p.waitForTimeout(1200);
 await p.evaluate(()=>document.getElementById('gBtn').click());await p.waitForTimeout(1800);
 await p.evaluate(()=>{window.__r1355={ar:0,zkAnim:0,pill:0,c0:parseInt(document.getElementById('zkPill').textContent)||0};const ar=document.getElementById('zkAr');ar.scrollTop=200;
   new MutationObserver(ms=>{for(const m of ms){if(m.target===ar&&m.type==='childList')window.__r1355.ar++;if(m.target===ar&&m.attributeName==='class'&&ar.classList.contains('zkFlash'))window.__r1355.zkAnim++;if(m.target.id==='zkPill'&&m.attributeName==='class'&&m.target.classList.contains('zkFlash'))window.__r1355.pill++}}).observe(document.getElementById('zk'),{subtree:true,childList:true,attributes:true,attributeFilter:['class']})});
 await p.waitForFunction(()=>(parseInt(document.getElementById('zkPill').textContent)||0)>=window.__r1355.c0+3,null,{timeout:30000});await p.waitForTimeout(300);
 const r=await p.evaluate(()=>{const tk=document.getElementById('tk');tk.scrollTop=300;return {...window.__r1355,arTop:document.getElementById('zkAr').scrollTop,tkTop:tk.scrollTop,ov:getComputedStyle(tk).overflowY,uzun:document.getElementById('zk').classList.contains('zkUzun'),pillText:document.getElementById('zkPill').textContent}});
 assert.equal(r.uzun,true);assert.equal(r.ar,0,JSON.stringify(r));assert.equal(r.zkAnim,0);assert(r.pill>=3,JSON.stringify(r));
 assert(r.arTop>=150,'kayan kutu başa atılmamalı '+r.arTop);assert.equal(r.tkTop,0);assert.equal(r.ov,'clip');
 ok('Sayımlar boyunca Arapça yeniden yazılmıyor, yeri korunuyor, sayaç parlıyor, sahne kaydırılamıyor',r);
 assert.deepEqual(f.errors||[],[]);
}catch(e){report.checks.push({name:'fail',passed:false,error:e.stack})}finally{await f.close()}
report.passed=report.checks.filter(c=>c.passed).length;report.total=report.checks.length;fs.writeFileSync(out,JSON.stringify(report,null,1));
console.log(JSON.stringify({passed:report.passed,failed:report.checks.filter(c=>!c.passed).map(c=>c.error?.slice(0,700))}));process.exit(report.checks.every(c=>c.passed)?0:1);})();
