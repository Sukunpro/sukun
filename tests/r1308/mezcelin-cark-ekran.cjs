'use strict';
// r1308: Yâ Mezcelin kartı telefonda taşmaz; «Zikir çarkına gönder» Okumalar'ı kapatıp çarkı ekrana getirir.
const path=require('path'),fs=require('fs'),assert=require('assert/strict');
const {fixture}=require('../r1064/browser-fixture.cjs');
const root=path.resolve(process.argv[2]||'.'),out=path.resolve(process.argv[3]||'/tmp/r1308/report.json');
fs.mkdirSync(path.dirname(out),{recursive:true});
const report={checks:[],limitations:['Disposable Chromium at phone widths; not a physical Android WebView.']};
const ok=(n,e)=>report.checks.push({name:n,passed:true,evidence:e});let f;
(async()=>{try{
 for(const [w,h] of [[360,780],[393,852]]){
  f=await fixture(root,{width:w,height:h,seed:{'sukun.onboardSeen':'1','sukun.obDone':'1','sukun.r920.focus':'0'}});const p=f.page;
  await p.evaluate(()=>{window.obClose?.();document.getElementById('dcClose')?.click();KLT_AC('LABELLED-r1308');});
  await p.evaluate(()=>window.SukunDiscoveryR1158.open('okumalar',document.querySelector('[data-discovery=okumalar]')));await p.waitForTimeout(800);
  await p.evaluate(()=>{document.getElementById('mzbzBox').open=true});await p.waitForTimeout(300);
  await p.locator('#mzbzCarka').scrollIntoViewIfNeeded();await p.waitForTimeout(300);
  const fit=await p.evaluate(()=>{const card=document.getElementById('mzbzBox').getBoundingClientRect(),bad=[];for(const e of document.querySelectorAll('.mzbzDongu *,.mzbzGonder *')){const r=e.getBoundingClientRect();if(r.width&&(r.right>card.right+1||r.left<card.left-1))bad.push((e.id||e.textContent.trim().slice(0,20))+':'+Math.round(r.left)+'-'+Math.round(r.right))}
   const hint=parseFloat(getComputedStyle(document.getElementById('mzbzCarkHint')).fontSize);return{card:[Math.round(card.left),Math.round(card.right)],bad,hint}});
  assert.deepEqual(fit.bad,[]);assert(fit.hint<=13,fit.hint);
  await p.screenshot({path:path.join(path.dirname(out),`kart-${w}.png`)});
  await p.locator('#mzbzBicim [data-mzb="terkip"]').click();
  await p.locator('#mzbzCarka').click();await p.waitForTimeout(2600);
  const nav=await p.evaluate(()=>{const tb=document.querySelector('.tabs'),ust=tb?tb.getBoundingClientRect().bottom:0;const ar=document.getElementById('r938Hero')||document.getElementById('r920Practice');const r=ar.getBoundingClientRect();return{okumalarOpen:document.getElementById('zmgOkumalar').open,top:Math.round(r.top),bottom:Math.round(r.bottom),ust:Math.round(ust),vh:innerHeight,kat:zKat(),theme:document.documentElement.dataset.r1074Theme}});
  assert.equal(nav.okumalarOpen,false);assert.equal(nav.kat,'terkip');assert.equal(nav.theme,'berhet');
  assert(nav.top>=nav.ust-60&&nav.top<nav.vh*.7&&nav.bottom>nav.ust+200,JSON.stringify(nav));
  await p.screenshot({path:path.join(path.dirname(out),`cark-${w}.png`)});
  ok(`${w}px: kart taşmıyor; gönderince Okumalar kapanıp çark görünür (Berhetiyye, terkip)`,{fit,nav});
  assert.deepEqual(f.errors,[]);await f.close();f=null;
 }
}catch(e){report.fatal=e.stack;process.exitCode=1}finally{if(f)await f.close();report.total=report.checks.length;report.allPassed=!report.fatal;fs.writeFileSync(out,JSON.stringify(report,null,2));console.log(JSON.stringify({total:report.total,allPassed:report.allPassed,fatal:report.fatal?.slice(0,900)}))}})();
