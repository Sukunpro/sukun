'use strict';
// Production CSS cascade, native theme/quality owners and real return events.
// Run after release SRI/nero synchronization; no stylesheet injection or mocks.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {fixture,hash}=require('../r1064/browser-fixture.cjs');
const root=path.resolve(process.argv[2]||path.join(__dirname,'../..'));
const output=path.resolve(process.argv[3]||'/tmp/sukun-r1227-saver');
fs.mkdirSync(output,{recursive:true});
const build=fs.readFileSync(path.join(root,'version.txt'),'utf8').trim(),results=[],browserEvidence=[];
async function check(name,fn){try{const evidence=await fn();results.push({name,passed:true,evidence});console.log('PASS '+name)}catch(e){results.push({name,passed:false,error:e.stack,diagnostics:e.diagnostics,cleanup:e.cleanup});console.error('FAIL '+name+': '+e.message)}}
async function open(p){await p.waitForFunction(()=>!window.SukunInteractionGateR732?.active?.());await p.waitForFunction(()=>window.SukunKandil.snapshot().on||window.SukunKandil.show());await p.waitForTimeout(150)}
// emulateMedia resolves when the browser accepts emulation, not when the app's
// matchMedia change listener has run its queued requestAnimationFrame(sync).
// Wait for the native policy's DOM output, never mutate it or suppress motion.
async function media(p,options){
 await p.evaluate(()=>{
  if(window.__r1227MediaEvidence)return;
  const log=window.__r1227MediaEvidence={events:[],queries:[]};
  const add=value=>{log.events.push({at:performance.now(),...value});if(log.events.length>24)log.events.shift()};
  for(const query of ['(prefers-reduced-motion: reduce)','(forced-colors: active)']){
   const mq=matchMedia(query);log.queries.push(mq);mq.addEventListener('change',event=>add({event:'media',query,matches:event.matches}));
  }
  log.observer=new MutationObserver(()=>add({event:'motion',motion:document.documentElement.dataset.r1215Motion}));
  log.observer.observe(document.documentElement,{attributes:true,attributeFilter:['data-r1215-motion']});
 });
 await p.emulateMedia(options);
 try {await p.waitForFunction(options=>{
  if(options.reducedMotion&&matchMedia('(prefers-reduced-motion: reduce)').matches!==(options.reducedMotion==='reduce'))return false;
  if(options.forcedColors&&matchMedia('(forced-colors: active)').matches!==(options.forcedColors==='active'))return false;
  const policy=SukunCinematic.snapshot();
  return document.documentElement.dataset.r1215Motion===(policy.hidden?'hidden':policy.effective)&&policy.reduced===matchMedia('(prefers-reduced-motion: reduce)').matches;
 },options,{polling:100});
 } catch(error) {
  error.diagnostics=await p.evaluate(options=>({
   requested:options,atmosphere:!!document.getElementById('r1215Atmosphere'),policy:SukunCinematic.snapshot(),renderedMotion:document.documentElement.dataset.r1215Motion,
   renderedQuality:document.documentElement.dataset.r1215Quality,power:document.getElementById('kandil').dataset.power,
   reduced:matchMedia('(prefers-reduced-motion: reduce)').matches,forced:matchMedia('(forced-colors: active)').matches,
   cachedQueries:window.__r1227MediaEvidence.queries.map(q=>({query:q.media,matches:q.matches})),
   events:window.__r1227MediaEvidence.events,visibility:document.visibilityState,
   flame:getComputedStyle(document.querySelector('#kandil .kFlame')).animationName,
   performanceMode:window.SukunPerformance?.mode,performanceBody:document.body.dataset.perf,
   raf:Function.prototype.toString.call(requestAnimationFrame).slice(0,200)
  }),options);
  console.error('MEDIA DIAGNOSTICS '+JSON.stringify(error.diagnostics));throw error;
 }
}
// Do not let a cleanup timeout replace the assertion / first wait that failed.
async function visualScenario(p,fn){
 let failure;
 try {await resetVisuals(p);return await fn()}
 catch(error){failure=error;throw error}
 finally {try{await resetVisuals(p)}catch(cleanup){if(failure)failure.cleanup={error:cleanup.stack,diagnostics:cleanup.diagnostics};else throw cleanup}}
}
async function quality(p,value){
 assert(await p.evaluate(value=>SukunCinematic.setQuality(value),value),'native quality change accepted');
 await p.waitForFunction(value=>{
  const policy=SukunCinematic.snapshot(),root=document.documentElement;
  return policy.profile===value&&root.dataset.r1215Quality===value&&root.dataset.r1215Motion===(policy.hidden?'hidden':policy.effective)&&document.getElementById('kandil').dataset.power===(value==='saving'?'saving':'premium');
 },value);
}
async function resetVisuals(p){await media(p,{forcedColors:'none',reducedMotion:'no-preference'});await quality(p,'cinematic')}
async function geometry(p){return p.evaluate(()=>{
 const k=document.getElementById('kandil'),b=document.getElementById('kandilWake'),g=document.getElementById('kandilSettingsButton'),s=getComputedStyle(b),f=getComputedStyle(k,'::before');
 const range=document.createRange();range.selectNodeContents(b);
 return {policy:{...SukunCinematic.snapshot(),renderedMotion:document.documentElement.dataset.r1215Motion,forcedColors:matchMedia('(forced-colors: active)').matches},frame:{position:f.position,inset:f.inset,border:f.borderTopWidth,color:f.borderTopColor,shadow:f.boxShadow,background:f.backgroundImage,pointer:f.pointerEvents,animation:f.animationName},button:{rect:b.getBoundingClientRect().toJSON(),text:[...range.getClientRects()].map(r=>r.toJSON()),source:s.borderImageSource,border:s.borderTopWidth,padding:s.padding,outline:s.outlineStyle,outlineWidth:s.outlineWidth,color:s.color,animation:s.animationName},gear:g.getBoundingClientRect().toJSON(),flameAnimation:getComputedStyle(k.querySelector('.kFlame')).animationName};
 })}
function layout(m,width,height){const b=m.button.rect;assert(b.width>=44&&b.height>=44,'44px return target');assert(b.left>=14&&b.right<=width-14&&b.top>=0&&b.bottom<=height-14,'return clear of outer rim');assert(b.right<=m.gear.left-3,'return and settings do not overlap');assert(m.gear.right<=width-14,'settings clear of frame');for(const t of m.button.text){assert(t.left>=b.left+24&&t.right<=b.right-24,'caption clear of gemstone end caps');assert(t.top>=b.top+10&&t.bottom<=b.bottom-10,'caption clear of gemstone rim')}assert.equal(m.frame.pointer,'none');assert.equal(m.frame.position,'fixed');assert.equal(m.frame.border,'2px')}
(async()=>{let f;try{
 for(const [width,height] of [[320,740],[393,852],[1280,800]]){
  f=await fixture(root,{width,height,voices:'tr',seed:{'sukun.theme':'"feyz"','sukun.obDone':'1','sukun.onboardSeen':'1','sukun.r920.focus':'0','sukun.obSeenBuild':JSON.stringify(build)}});const p=f.page;
  await p.waitForFunction(()=>window.SukunCinematic&&window.SukunSaverInfo&&window.SukunKandil);
  const boot=await p.evaluate(()=>({policy:SukunCinematic.snapshot(),atmosphere:!!document.getElementById('r1215Atmosphere'),readyState:document.readyState}));
  console.log('CINEMATIC BOOT '+JSON.stringify(boot));
  assert.equal(boot.policy.runtime?.started,true,'cinematic native startup must finish before manual quality changes: '+JSON.stringify(boot));
  assert.equal(boot.policy.runtime?.mediaListener,true,'native media listener registered');assert.equal(boot.atmosphere,true,'native atmosphere mounted');
  if(await p.locator('#dailyCard').isVisible())await p.locator('#dcClose').click({timeout:4000}).catch(async e=>{/* r1284: faster start-up can reach the card's own fade-out; it must then be gone. */await p.waitForFunction(()=>{const d=document.getElementById('dailyCard');return !d||!d.getClientRects().length||getComputedStyle(d).visibility==='hidden'||Number(getComputedStyle(d).opacity)===0||getComputedStyle(d).pointerEvents==='none'},null,{timeout:6000}).catch(()=>{throw e})});
  await p.waitForFunction(()=>!window.SukunInteractionGateR732?.active?.());
  await p.locator('.tab[data-t="zkr"]').first().click();
  assert.equal(await p.evaluate(()=>KLT_AC('r1227-saver-disposable')),true);
  for(const theme of ['esma','berhet']){
   await p.evaluate(()=>SukunKandil.hide(false,false));
   assert((await p.evaluate(mode=>SukunSessionState.command('select',{mode,index:0,journeyKind:'single'}),theme)).accepted);
   await p.waitForFunction(mode=>document.documentElement.dataset.r1074Theme===mode,theme);
   await resetVisuals(p);
   await open(p);
   for(const content of ['simple','detailed'])await check(`${width} ${theme} ${content} frames`,async()=>{
    await p.locator(content==='simple'?'#r1213SaverSimple':'#r1213SaverDetailed').click();
    if(content==='detailed'){
     const card=p.locator(theme==='esma'?'#r1193SaverEsma':'#r1193SaverBerhet');
     const name=await card.locator('strong').innerText(),action=await card.locator('em').innerText();
     assert(name&&action,'the visible name and action are populated');
     assert.equal(await card.and(p.getByRole('button',{name:name+' '+action,exact:true})).count(),1,'the accessible name follows this card');
    }
    await p.keyboard.press('Tab');await p.locator('#kandilWake').focus();const m=await geometry(p);layout(m,width,height);
    assert.notEqual(m.frame.shadow,'none','gold rim visible');
    if(theme==='berhet'){assert(m.button.source.includes('gem-sapphire'),'sapphire artwork survives cascade');assert(m.frame.background.includes('radial-gradient'),'four gemstone corners survive')}
    else {assert.equal(m.button.source,'none');assert.equal(m.button.border,'2px')}
    assert.notEqual(m.button.outline,'none','keyboard focus visible');
    await p.locator('#kandil').screenshot({path:path.join(output,`${width}-${theme}-${content}.png`)});return m;
   });
   await check(`${width} ${theme} reduced motion and saving`,()=>visualScenario(p,async()=>{
     await media(p,{reducedMotion:'reduce'});
     const reduced=await geometry(p);assert.equal(reduced.flameAnimation,'none');assert.equal(reduced.frame.animation,'none');
     // Test the saving owner independently of the reduced-motion preference.
     await media(p,{reducedMotion:'no-preference'});await quality(p,'saving');
     const saving=await geometry(p);assert.equal(saving.frame.shadow,'none');assert.equal(saving.frame.background,'none');assert.equal(saving.flameAnimation,'none');layout(saving,width,height);
     return {reduced,saving};
   }));
   await check(`${width} ${theme} forced colors`,()=>visualScenario(p,async()=>{
     // Own this prerequisite even if an earlier assertion failed.
     await quality(p,'saving');await media(p,{forcedColors:'active'});
     assert.equal(await p.locator('#kandil').getAttribute('data-power'),'saving','exercise combined forced-colors and saving');
     const m=await geometry(p);const canvasText=await p.evaluate(()=>{const probe=document.createElement('span');probe.style.color='CanvasText';document.body.append(probe);const color=getComputedStyle(probe).color;probe.remove();return color});
     assert.equal(m.frame.color,canvasText,'saving frame uses opaque system CanvasText in forced colors');assert.equal(m.button.source,'none');assert.equal(m.frame.shadow,'none');assert.equal(m.frame.background,'none');assert.equal(m.button.border,'2px');return m;
   }));
   for(const action of ['click','Enter','Space'])await check(`${width} ${theme} return ${action}`,async()=>{
    await open(p);const before=await p.evaluate(()=>{const s=SukunSessionState.snapshot();return {mode:s.activeMode,index:s.activeIndex,count:s.count}});
    if(action==='click')await p.locator('#kandilWake').click();else{await p.locator('#kandilWake').focus();await p.keyboard.press(action)}
    await p.waitForFunction(()=>!SukunKandil.snapshot().on);
    assert.deepEqual(await p.evaluate(()=>{const s=SukunSessionState.snapshot();return {mode:s.activeMode,index:s.activeIndex,count:s.count}}),before,'return preserves session');return before;
   });
  }
  assert(!f.consoleErrors.some(x=>/integrity|digest/i.test(x)),'SRI prevents stylesheet load');
  browserEvidence.push({width,...f.evidence()});await f.close();f=null;
 }
 }catch(e){results.push({name:'fixture',passed:false,error:e.stack})}finally{if(f){browserEvidence.push(f.evidence());await f.close().catch(()=>{})}const report={build,browserEvidence,sourceSha256:hash(fs.readFileSync(path.join(root,'nero.html'))),passed:results.filter(r=>r.passed).length,total:results.length,results,limitations:['Headless Chromium; physical device and OS font scaling are not covered.']};fs.writeFileSync(path.join(output,'report.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify({passed:report.passed,total:report.total,output}));if(report.total!==42||report.passed!==report.total)process.exitCode=1}})();
