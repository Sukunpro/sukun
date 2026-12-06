'use strict';
// r1312: Kumanda'daki DURDUR düğmesinde sonsuz parıltı/çekiç animasyonu yok (Android'de bölge titremesi);
// akıllı seans kartında sonsuz box-shadow animasyonu yok; çark denetim satırı görünürken «Oynatıcıyı göster»
// üstüne binmez; zikir listesi satırları okunur zeminli.
const path=require('path'),fs=require('fs'),assert=require('assert/strict');
const {fixture}=require('../r1064/browser-fixture.cjs');
const root=path.resolve(process.argv[2]||'.'),out=path.resolve(process.argv[3]||'/tmp/r1312/report.json');
fs.mkdirSync(path.dirname(out),{recursive:true});
const report={checks:[],limitations:['Disposable Chromium; Android WebView compositing is not reproduced, only its cause (infinite animations) is checked.']};
const ok=(n,e)=>report.checks.push({name:n,passed:true,evidence:e});let f;
(async()=>{try{
 f=await fixture(root,{width:393,height:852,seed:{'sukun.onboardSeen':'1','sukun.obDone':'1','sukun.r920.focus':'0'}});const p=f.page;
 await p.evaluate(()=>{window.obClose?.();document.getElementById('dcClose')?.click();});await p.waitForTimeout(1200);
 const anim=await p.evaluate(()=>{const stop=document.getElementById('stopAll');const ham=stop.querySelector('.stopHammer');
   const run=document.getAnimations().filter(a=>a.playState==='running').map(a=>{const t=a.effect?.target;return{t:t?.id||t?.tagName,n:a.animationName,pseudo:a.effect?.pseudoElement||''}});
   return{stop:run.filter(a=>a.t==='stopAll'||(a.t==='svg')||/stop/.test(a.n||'')),before:getComputedStyle(stop,'::before').animationName,hammer:ham?getComputedStyle(ham).animationName:'yok',beforeOpacity:getComputedStyle(stop,'::before').opacity}});
 assert.deepEqual(anim.stop,[]);assert.equal(anim.before,'none');assert.equal(anim.hammer,'none');assert(+anim.beforeOpacity>0);
 ok('DURDUR düğmesinde sonsuz parıltı ve çekiç animasyonu yok, durağan parıltı var',anim);
 const r1082=await p.evaluate(()=>{const e=document.getElementById('r1082SessionSummary');return e?{a:getComputedStyle(e).animationName}:{a:'none',missing:true}});
 assert.equal(r1082.a,'none');ok('Akıllı seans özeti sonsuz box-shadow animasyonu kullanmıyor',r1082);
 // peek yield
 await p.evaluate(()=>{document.querySelector('.tab[data-t=zkr]').click();SukunTefekkurLayout.setClassic?.(false);SukunTabOwner.run('manual',()=>SukunSessionState.command('select',{mode:'esma',index:0,journeyKind:'single'}),{prime:false,releaseAfter:true});});await p.waitForTimeout(1200);
 await p.evaluate(()=>{window.SukunDockVisibility?.setHidden?.(true);document.body.classList.add('r431-dock-visible','r433-dock-hidden');});
 await p.evaluate(()=>{const d=document.getElementById('r1290Dock');d?.scrollIntoView({block:'center'})});await p.waitForTimeout(700);
 const y=await p.evaluate(()=>{const d=document.getElementById('r1290Dock'),pk=document.getElementById('r433DockPeek');return{dock:!!d,yield:document.body.classList.contains('r1312-peek-yield'),peek:pk?getComputedStyle(pk).display:'yok'}});
 assert(y.dock);assert.equal(y.yield,true);assert.equal(y.peek,'none');
 await p.evaluate(()=>window.scrollTo(0,document.documentElement.scrollHeight));await p.waitForTimeout(700);
 const y2=await p.evaluate(()=>document.body.classList.contains('r1312-peek-yield'));assert.equal(y2,false);
 ok('Çark denetim satırı ekrandayken tutamak gizli; satır ekrandan çıkınca geri gelir',{y,y2});
 const row=await p.evaluate(()=>{const z=document.querySelector('#zList .zItem');if(!z)return null;const c=getComputedStyle(z);return c.backgroundImage});
 if(row){const m=row.match(/rgba\([^)]*,\s*([\d.]+)\)/);assert(m&&+m[1]>=.5,row);}
 ok('Zikir listesi satırları en az %50 opak zeminli',{row:row&&row.slice(0,90)});
 assert.deepEqual(f.errors,[]);
}catch(e){report.fatal=e.stack;process.exitCode=1}finally{if(f)await f.close();report.total=report.checks.length;report.allPassed=!report.fatal;fs.writeFileSync(out,JSON.stringify(report,null,2));console.log(JSON.stringify({total:report.total,allPassed:report.allPassed,fatal:report.fatal?.slice(0,900)}))}})();
