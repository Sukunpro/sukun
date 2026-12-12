'use strict';
// r1349: Nasuh tövbesi bitince çıkan öneride «Zikre geç», Berhetiyye seyri (28 isim) ya da tekil Berhetiyye
// zikri açık/çalıyor olsa bile Yâ Mezcelin • Yâ Bezcelin'i oturum otoritesinde tekil zikir olarak açar.
const path=require('path'),fs=require('fs'),assert=require('assert/strict');
const root=path.resolve(process.argv[2]||'.'),out=path.resolve(process.argv[3]||'/tmp/r1349/report.json');
const {fixture}=require(path.join(root,'tests/r1064/browser-fixture.cjs'));
fs.mkdirSync(path.dirname(out),{recursive:true});
const report={checks:[],limitations:['Disposable Chromium; tövbe okuması sona sarılarak tamamlanır (sesler taklit).']};
const ok=(n,e)=>report.checks.push({name:n,passed:true,evidence:e});
async function senaryo(ad,kind,cal){
 const f=await fixture(root,{width:360,height:780,hasTouch:true,seed:{'sukun.onboardSeen':'1','sukun.obDone':'1','sukun.r920.focus':'0'}});const p=f.page;
 try{
  await p.evaluate(k=>{window.obClose?.();document.getElementById('dcClose')?.click();KLT_KABUL?.();SukunTabOwner.run('manual',()=>SukunSessionState.command('select',{mode:'berhet',index:0,journeyKind:k}),{prime:false,releaseAfter:true})},kind);
  await p.waitForFunction(k=>SukunSessionState.snapshot().activeMode==='berhet'&&SukunSessionState.snapshot().journeyKind===k,kind,{timeout:15000});
  if(cal){await p.locator('.tab[data-t="zkr"]').click();await p.waitForTimeout(400);await p.evaluate(()=>{ZA_KAPALI_SET?.(true);document.getElementById('r920Play')?.click()});await p.waitForTimeout(2000)}
  await p.evaluate(()=>{ZA_KAPALI_SET?.(false);window.speechSynthesis.speak=u=>{setTimeout(()=>{u.onstart?.({});setTimeout(()=>u.onend?.({}),30)},10)};tvkSeyirPlay()});
  await p.waitForFunction(()=>TVK.playing,null,{timeout:10000}).catch(()=>{});
  await p.evaluate(()=>{TVK.playing=true;TVK.i=TOVBE_KISIM.length;tvkSeyirNext()});
  await p.waitForSelector('#zaKat .zaEvet',{timeout:5000});
  await p.evaluate(()=>document.querySelector('#zaKat .zaEvet').click());
  await p.waitForFunction(()=>{const s=SukunSessionState.snapshot();return s.activeMode==='arinma'},null,{timeout:10000}).catch(()=>{});await p.waitForTimeout(800);
  const s=await p.evaluate(()=>{const s=SukunSessionState.snapshot();return {mode:s.activeMode,kind:s.journeyKind,item:ZIKIR[s.activeMode]?.items?.[s.activeIndex]?.tr,ekran:document.getElementById('zTr')?.textContent,tab:document.querySelector('.tab.on')?.dataset?.t}});
  assert.equal(s.mode,'arinma',ad+': '+JSON.stringify(s));assert.equal(s.kind,'single');assert.match(s.item,/Mezcelin/);assert.match(s.ekran,/Mezcelin/);
  assert.deepEqual(f.errors||[],[]);ok(ad+': «Zikre geç» Yâ Mezcelin • Yâ Bezcelin açar',s);
 }finally{await f.close()}
}
(async()=>{try{
 await senaryo('Berhetiyye seyri (28) açık','28',false);
 await senaryo('Berhetiyye seyri (28) çalıyor','28',true);
 await senaryo('Tekil Berhetîhin','single',false);
}catch(e){report.checks.push({name:'fail',passed:false,error:e.stack})}
report.passed=report.checks.filter(c=>c.passed).length;report.total=report.checks.length;fs.writeFileSync(out,JSON.stringify(report,null,1));
console.log(JSON.stringify({passed:report.passed,failed:report.checks.filter(c=>!c.passed).map(c=>c.error?.slice(0,900))}));process.exit(report.checks.every(c=>c.passed)?0:1);
})();
