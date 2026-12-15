'use strict';
// r1356: Mobil tarayıcıda (adres/alt çubuk görünürken 100lvh > 100dvh) Tekke içeriği görünen alana sığar:
// kapı sonuna kayınca «…başla», seansta Duraklat çubuğu ve panel görünen alanın içinde kalır.
// Headless'ta lvh=dvh olduğu için çubuk payı --r1356-alt ile 110px taklit edilir.
const path=require('path'),fs=require('fs'),assert=require('assert/strict');
const root=path.resolve(process.argv[2]||'.'),out=path.resolve(process.argv[3]||'/tmp/r1356/report.json');
const {fixture}=require(path.join(root,'tests/r1064/browser-fixture.cjs'));
fs.mkdirSync(path.dirname(out),{recursive:true});
const report={checks:[],limitations:['Headless Chromium\'da lvh=dvh; çubuk payı değişkenle taklit edilir.']};
const ok=(n,e)=>report.checks.push({name:n,passed:true,evidence:e});
const PAY=110;
(async()=>{const f=await fixture(root,{width:411,height:788,hasTouch:true,seed:{'sukun.onboardSeen':'1','sukun.obDone':'1','sukun.r920.focus':'0'}});const p=f.page;try{
 await p.evaluate(()=>{window.obClose?.();document.getElementById('dcClose')?.click()});
 await p.evaluate(()=>document.getElementById('tekkeBtn').click());await p.waitForTimeout(1200);
 const v0=await p.evaluate(()=>getComputedStyle(document.getElementById('tk')).paddingBottom);
 assert.equal(v0,'0px','çubuksuz pay 0');
 await p.evaluate(pay=>document.getElementById('tk').style.setProperty('--r1356-alt',pay+'px'),PAY);await p.waitForTimeout(200);
 const g=await p.evaluate(()=>{const g=document.getElementById('gate');g.scrollTop=g.scrollHeight;return null});await p.waitForTimeout(300);
 const a=await p.evaluate(()=>{const b=document.getElementById('gBtn').getBoundingClientRect(),g=document.getElementById('gate').getBoundingClientRect();return {btnB:b.bottom,btnT:b.top,gateB:g.bottom,ih:innerHeight}});
 assert(a.gateB<=a.ih-PAY+1,JSON.stringify(a));assert(a.btnB<=a.ih-PAY&&a.btnT>=0,JSON.stringify(a));
 ok('Kapı görünen alana sığıyor; sonuna kayınca «…başla» çubuğun üstünde',a);
 await p.evaluate(()=>document.getElementById('gBtn').click());await p.waitForTimeout(1500);
 await p.evaluate(()=>document.getElementById('r992TransportTitle')?.click());await p.waitForTimeout(700);
 const s=await p.evaluate(()=>{const t=document.getElementById('r992Transport').getBoundingClientRect(),pn=getComputedStyle(document.getElementById('panel'));return {trB:t.bottom,ih:innerHeight,panelBottom:pn.bottom}});
 assert(s.trB<=s.ih-PAY+1,JSON.stringify(s));assert.equal(s.panelBottom,PAY+'px');
 ok('Seansta Duraklat çubuğu ve panel çubuğun üstünde',s);
 assert.deepEqual(f.errors||[],[]);
}catch(e){report.checks.push({name:'fail',passed:false,error:e.stack})}finally{await f.close()}
report.passed=report.checks.filter(c=>c.passed).length;report.total=report.checks.length;fs.writeFileSync(out,JSON.stringify(report,null,1));
console.log(JSON.stringify({passed:report.passed,failed:report.checks.filter(c=>!c.passed).map(c=>c.error?.slice(0,700))}));process.exit(report.checks.every(c=>c.passed)?0:1);})();
