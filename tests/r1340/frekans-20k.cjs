'use strict';
// r1340: Taşıyıcı frekansın üst sınırı 18.000 Hz'den 20.000 Hz'e çıktı (düğme, kaydırıcı, elle giriş, ikinci taşıyıcı,
// NeuroSync, setler ve tarama). Harmonikler ve ikili tonlar örnekleme sınırının altında kalır; koruma süzgeci 20 kHz tonu kısmaz.
const path=require('path'),fs=require('fs'),assert=require('assert/strict');
const root=path.resolve(process.argv[2]||'.'),out=path.resolve(process.argv[3]||'/tmp/r1340/report.json');
const {fixture}=require(path.join(root,'tests/r1064/browser-fixture.cjs'));
fs.mkdirSync(path.dirname(out),{recursive:true});
const report={checks:[],limitations:['Disposable Chromium; audible output above 18 kHz depends on the device and the listener.']};
const ok=(n,e)=>report.checks.push({name:n,passed:true,evidence:e});let f;
(async()=>{try{
 const src=fs.readFileSync(path.join(root,'nero.html'),'utf8');
 assert(!/max="18000"|aria-valuemax="18000"|KNOB_MAX=18000|NSK_MAX=18000|20,18000\)/.test(src),'18000 sınırı kalmış');
 for(const fn of ['assets/runtime/frequency-sets-r1120.js','assets/runtime/frequency-workbench-r1120.js','js/frequency-hub-r1101.js'])assert(!fs.readFileSync(path.join(root,fn),'utf8').includes('18000'),fn);
 ok('Kaynakta taşıyıcı sınırı her yerde 20000',{});
 f=await fixture(root,{width:390,height:852,seed:{'sukun.onboardSeen':'1','sukun.obDone':'1','sukun.r920.focus':'0'}});const p=f.page;
 await p.evaluate(()=>{window.obClose?.();document.getElementById('dcClose')?.click();});
 const r=await p.evaluate(()=>{const m=id=>document.getElementById(id)?.getAttribute('max');
   const n=document.getElementById('carNum');n.value='20000';n.dispatchEvent(new Event('change',{bubbles:true}));const c1=FR.c;
   n.value='25000';n.dispatchEvent(new Event('change',{bubbles:true}));const c2=FR.c;
   return{max:['carNum','carSld','fr2Car','carrierNum','carrierFreq'].map(m).filter(x=>x!=null),aria:document.getElementById('carKnob').getAttribute('aria-valuemax'),c1,c2,
     guv:typeof frSafeCarrier==='function'?frSafeCarrier(20000,8):null}});
 assert(r.max.length>=3&&r.max.every(x=>x==='20000'),JSON.stringify(r.max));assert.equal(r.aria,'20000');
 assert.equal(r.c1,20000);assert(r.c2<=20000,JSON.stringify(r));
 if(r.guv!=null)assert.equal(r.guv,20000);
 ok('Arayüzde 20.000 Hz girilebilir; üstü 20.000\'e sınırlanır',r);
 assert.deepEqual(f.errors,[]);
}catch(e){report.fatal=String(e&&e.stack||e);}
finally{try{await f?.close()}catch(_){}report.passed=report.checks.length;report.total=report.checks.length;fs.writeFileSync(out,JSON.stringify(report,null,1));console.log(JSON.stringify({passed:report.checks.length,fatal:report.fatal?.slice(0,900)}));process.exitCode=report.fatal?1:0;}})();
