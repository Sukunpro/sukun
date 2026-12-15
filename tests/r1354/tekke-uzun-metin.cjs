'use strict';
// r1354: Tekke'de sûre gibi uzun metin sahneyi taşırmaz — Arapça sınırlı/kayan kutuda,
// mana 3 satır; halka, faz ve sayaç ekranda, üst üste binmez. Kısa zikirde sınıf yok.
const path=require('path'),fs=require('fs'),assert=require('assert/strict');
const root=path.resolve(process.argv[2]||'.'),out=path.resolve(process.argv[3]||'/tmp/r1354/report.json');
const {fixture}=require(path.join(root,'tests/r1064/browser-fixture.cjs'));
fs.mkdirSync(path.dirname(out),{recursive:true});
const report={checks:[],limitations:['Disposable Chromium 360×780.']};
const ok=(n,e)=>report.checks.push({name:n,passed:true,evidence:e});
async function tekke(mode,index){
 const f=await fixture(root,{width:360,height:780,hasTouch:true,seed:{'sukun.onboardSeen':'1','sukun.obDone':'1','sukun.r920.focus':'0'}});const p=f.page;
 await p.evaluate(()=>{window.obClose?.();document.getElementById('dcClose')?.click();KLT_KABUL?.()});
 await p.evaluate(a=>SukunTabOwner.run('manual',()=>SukunSessionState.command('select',a),{prime:false,releaseAfter:true}),{mode,index,journeyKind:'single'});await p.waitForTimeout(400);
 await p.evaluate(()=>document.getElementById('tekkeBtn').click());await p.waitForTimeout(1200);
 const gate=await p.evaluate(()=>{const e=document.getElementById('gContextAr');return e?{h:e.getBoundingClientRect().height,sh:e.scrollHeight,fs:parseFloat(getComputedStyle(e).fontSize)}:null});
 await p.evaluate(()=>document.getElementById('gBtn').click());await p.waitForTimeout(2200);
 const m=await p.evaluate(()=>{const r=id=>{const b=document.getElementById(id).getBoundingClientRect();return {t:b.top,b:b.bottom,h:b.height}};return {uzun:document.getElementById('zk').classList.contains('zkUzun'),zk:r('zk'),ar:r('zkAr'),arSh:document.getElementById('zkAr').scrollHeight,hand:r('zkHand'),pill:r('zkPill'),hu:r('huZone'),phase:r('phase'),vh:innerHeight}});
 return {f,p,gate,m};
}
(async()=>{try{
 {const {f,gate,m}=await tekke('sure',0);try{
  assert.equal(m.uzun,true);assert(m.ar.h<=192,JSON.stringify(m.ar));assert(m.arSh>m.ar.h+100,'kayan kutu');
  assert(m.hand.h<=60,JSON.stringify(m.hand));assert(m.pill.b<m.vh&&m.pill.t>m.ar.b-1,JSON.stringify(m));
  assert(m.ar.t>=m.phase.b-1&&m.phase.t>=m.hu.b-1,JSON.stringify(m));assert(m.zk.h<420,JSON.stringify(m.zk));
  assert(gate&&gate.h<=gate.fs*9.7+2&&gate.sh>gate.h,JSON.stringify(gate));
  ok('Abese: Arapça kayan kutu, mana 3 satır, sayaç ekranda, halka/faz örtülmez; kapı kartı sınırlı',{m,gate});
  assert.deepEqual(f.errors||[],[]);
 }finally{await f.close()}}
 {const {f,m}=await tekke('esma',0);try{
  assert.equal(m.uzun,false);assert(m.ar.h<120,JSON.stringify(m.ar));ok('Kısa zikir (Yâ Rahmân) eskisi gibi',m);
 }finally{await f.close()}}
}catch(e){report.checks.push({name:'fail',passed:false,error:e.stack})}
report.passed=report.checks.filter(c=>c.passed).length;report.total=report.checks.length;fs.writeFileSync(out,JSON.stringify(report,null,1));
console.log(JSON.stringify({passed:report.passed,failed:report.checks.filter(c=>!c.passed).map(c=>c.error?.slice(0,700))}));process.exit(report.checks.every(c=>c.passed)?0:1);})();
