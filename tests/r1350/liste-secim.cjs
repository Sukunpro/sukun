'use strict';
// r1350: Esmâ/zikir listesinden seçim, Berhetiyye seyri (28) açık ya da çalıyorken de çarka (oturum otoritesine) işlenir.
// Seyrin kendi kategorisinden seçimde seyir sürer ve o isme atlar; başka kategoride tekil zikre geçilir.
const path=require('path'),fs=require('fs'),assert=require('assert/strict');
const root=path.resolve(process.argv[2]||'.'),out=path.resolve(process.argv[3]||'/tmp/r1350/report.json');
const {fixture}=require(path.join(root,'tests/r1064/browser-fixture.cjs'));
fs.mkdirSync(path.dirname(out),{recursive:true});
const report={checks:[],limitations:['Disposable Chromium; seçim liste düğmelerine dokunularak yapılır.']};
const ok=(n,e)=>report.checks.push({name:n,passed:true,evidence:e});
async function senaryo(kind,cal){
 const f=await fixture(root,{width:360,height:780,hasTouch:true,seed:{'sukun.onboardSeen':'1','sukun.obDone':'1','sukun.r920.focus':'0'}});const p=f.page;const ad=(kind==='28'?'Seyir':'Tekil')+(cal?' çalarken':' durgun');
 try{
  await p.evaluate(k=>{window.obClose?.();document.getElementById('dcClose')?.click();KLT_KABUL?.();SukunTabOwner.run('manual',()=>SukunSessionState.command('select',{mode:'berhet',index:0,journeyKind:k}),{prime:false,releaseAfter:true})},kind);
  await p.waitForFunction(k=>SukunSessionState.snapshot().journeyKind===k,kind,{timeout:15000});
  await p.locator('.tab[data-t="zkr"]').click();await p.waitForTimeout(400);
  if(cal){await p.evaluate(()=>{ZA_KAPALI_SET?.(true);document.getElementById('r920Play')?.click()});await p.waitForFunction(()=>SukunSessionState.snapshot().playing,null,{timeout:10000}).catch(()=>{})}
  await p.evaluate(()=>document.body.classList.add('r920-details-open'));
  const sec=async(cat,re,bek)=>{await p.evaluate(c=>document.querySelector('#zCats [data-c="'+c+'"]')?.click(),cat);await p.waitForTimeout(500);
   await p.evaluate(r=>[...document.querySelectorAll('#zList [data-i]')].find(x=>new RegExp(r).test(x.textContent))?.click(),re);
   await p.waitForFunction(b=>{const s=SukunSessionState.snapshot();return s.activeMode===b.mode&&s.activeIndex===b.idx},bek,{timeout:10000}).catch(()=>{});await p.waitForTimeout(300);
   return p.evaluate(()=>{const s=SukunSessionState.snapshot();return {mode:s.activeMode,idx:s.activeIndex,kind:s.journeyKind,ad:ZIKIR[s.activeMode]?.items?.[s.activeIndex]?.tr,eski:ZIKIR[Z.cat]?.items?.[Z.idx]?.tr}})};
  const b=await sec('berhet','^\\s*3\\.',{mode:'berhet',idx:2});
  assert.equal(b.mode,'berhet');assert.equal(b.idx,2,ad+' berhet '+JSON.stringify(b));assert.equal(b.kind,kind==='28'?'28':'single');assert.equal(b.eski,b.ad);
  const m=await sec('arinma','Mezcelin',{mode:'arinma',idx:8});
  assert.equal(m.mode,'arinma',ad+' mezcelin '+JSON.stringify(m));assert.match(m.ad,/Mezcelin/);assert.equal(m.kind,'single');assert.equal(m.eski,m.ad);
  const e=await sec('esma','^\\s*2\\.',{mode:'esma',idx:1});
  assert.equal(e.mode,'esma',ad+' esma '+JSON.stringify(e));assert.equal(e.idx,1);assert.equal(e.eski,e.ad);
  assert.deepEqual(f.errors||[],[]);ok(ad+': Berhetiyye ismi, Mezcelin ve esmâ listeden çarka işlenir',{b,m,e});
 }finally{await f.close()}
}
(async()=>{try{await senaryo('28',true);await senaryo('28',false);await senaryo('single',true);}catch(e){report.checks.push({name:'fail',passed:false,error:e.stack})}
report.passed=report.checks.filter(c=>c.passed).length;report.total=report.checks.length;fs.writeFileSync(out,JSON.stringify(report,null,1));
console.log(JSON.stringify({passed:report.passed,failed:report.checks.filter(c=>!c.passed).map(c=>c.error?.slice(0,900))}));process.exit(report.checks.every(c=>c.passed)?0:1);})();
