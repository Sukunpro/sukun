'use strict';
// r1320: Devrü'l-A'lâ, Celcelûtiye, Hizbü'l-Vikâye, Salavât ve Feraset aynı okuma kartını kullanır:
// boşta tek «▶ Oku»; okurken aynı yerde ❚❚/▶ (tek düğme) ve ■; Salavât'ta ⏮ ⏭ de var. Eski düğmeler görünmez.
const path=require('path'),fs=require('fs'),assert=require('assert/strict');
const root=path.resolve(process.argv[2]||'.'),out=path.resolve(process.argv[3]||'/tmp/r1320/report.json');
const {fixture}=require(path.join(root,'tests/r1064/browser-fixture.cjs'));
fs.mkdirSync(path.dirname(out),{recursive:true});
const report={checks:[],limitations:['Disposable Chromium; controlled device speech. Feraset plays only personal recordings, so only its idle card is exercised.']};
const ok=(name,evidence)=>report.checks.push({name,passed:true,evidence});let f;
(async()=>{try{
 f=await fixture(root,{width:411,height:900,seed:{'sukun.onboardSeen':'1','sukun.obDone':'1','sukun.r920.focus':'0'}});const p=f.page;
 await p.evaluate(()=>{window.obClose?.();document.getElementById('dcClose')?.click();});
 await p.locator('.tab[data-t="zkr"]').click();await p.waitForTimeout(400);
 await p.evaluate(()=>{SukunPracticeUI.openSection('zmgOkumalar',{reveal:false});for(const id of ['hzvBox','celBox','dhBox','ferasetBox']){let e=document.getElementById(id);while(e){if(e.tagName==='DETAILS')e.open=true;e=e.parentElement}}});
 await p.waitForFunction(()=>['hza','cel','hzv','dh','fer'].every(k=>document.querySelector('[data-tek-kart="'+k+'"]')),null,{timeout:15000});
 const st=k=>p.evaluate(k=>{const c=document.querySelector('[data-tek-kart="'+k+'"]'),v=n=>!!n&&n.offsetParent!==null;
  return{vis:[...[...c.querySelectorAll('button:not(.r1323Devam):not(.r1325Bastan)')].filter(v).map(b=>b.textContent.trim()),...(c.querySelector('.r1325Cift:not([hidden])')?[c.querySelector('.r1315Oku').textContent.trim()]:[])] /* r1325: kaldığın yer seçenekleri «▶ Oku» yerine geçer */,eski:{hza:['hzaOku','hzaDurakla','hzaDur'],cel:['celOku','celDurakla','celDur'],hzv:['hzvOku','hzvDurakla','hzvDur'],dh:['dhPlay','dhStop','dhPrevSec','dhNextSec'],fer:[]}[k].filter(id=>v(document.getElementById(id)))}},k);
 for(const k of ['hza','cel','hzv','dh','fer']){const s=await st(k);assert.deepEqual(s.vis,['▶ Oku'],k+' '+JSON.stringify(s));assert.deepEqual(s.eski,[],k+' eski düğme görünür')}
 assert.equal(await p.evaluate(()=>[...document.querySelectorAll('#ferasetSections > .feraset-controls')][0].querySelectorAll('button:not(.r1320Eski)').length>=1),true);
 ok('Beş kutuda da boşta yalnız «▶ Oku»; eski düğmeler görünmez',null);

 const tap=async(k,a)=>{await p.locator('[data-tek-kart="'+k+'"] [data-tk="'+a+'"]').click();await p.waitForTimeout(700)};
 for(const k of ['hza','cel','hzv']){
  await tap(k,'oku');await p.waitForFunction(k=>!document.querySelector('[data-tek-kart="'+k+'"] .r1315Kum').hidden,k,{timeout:6000}).catch(()=>{});let s=await st(k);assert.deepEqual(s.vis,['❚❚ Duraklat','■'],k+' çalarken '+JSON.stringify(s.vis));
  await tap(k,'dur');s=await st(k);assert.deepEqual(s.vis,['▶ Devam ettir','■'],k+' duraklı');
  await tap(k,'dur');s=await st(k);assert.deepEqual(s.vis,['❚❚ Duraklat','■'],k+' devam');
  await tap(k,'stop');s=await st(k);assert.deepEqual(s.vis,['▶ Oku'],k+' durunca');
 }
 ok('Devrü\'l-A\'lâ, Celcelûtiye ve Hizbü\'l-Vikâye: ▶ Oku → ❚❚ Duraklat / ▶ Devam ettir + ■ → ▶ Oku',null);

 await tap('dh','oku');let s=await st('dh');assert.deepEqual(s.vis,['⏮','❚❚ Duraklat','⏭','■'],'salavât '+JSON.stringify(s.vis));
 const ek=await p.evaluate(()=>['dhSkipPart','dhAtlaBtn'].map(id=>!!document.getElementById(id)?.offsetParent));assert.deepEqual(ek,[true,true]);
 await tap('dh','next');await p.waitForTimeout(800);s=await st('dh');assert.deepEqual(s.vis,['⏮','⏭','■ Durdur'],'bölüm kipi '+JSON.stringify(s.vis));
 assert(s.vis.includes('⏮')&&s.vis.includes('⏭')&&s.vis.some(x=>x.startsWith('■')),'bölüm kipinde kumanda '+JSON.stringify(s.vis));
 await tap('dh','stop');s=await st('dh');assert.deepEqual(s.vis,['▶ Oku']);
 assert.deepEqual(await p.evaluate(()=>['dhSkipPart','dhAtlaBtn'].map(id=>!!document.getElementById(id)?.offsetParent)),[false,true]);
 ok('Salavât: ⏮ ❚❚ ⏭ ■ kumandası; «Atla» yalnız okurken; «Açıklamayı atla» ayarı her zaman görünür',s.vis);

 await p.evaluate(()=>I18N.set('en'));await p.waitForTimeout(400);
 s=await st('cel');assert.deepEqual(s.vis,['▶ Read']);await p.evaluate(()=>I18N.set('tr'));
 ok('İngilizcede kart metni çevrilir',s.vis);
 assert.deepEqual(f.errors,[]);
}catch(e){report.fatal=e.stack;process.exitCode=1}finally{if(f)await f.close();report.total=report.checks.length;report.allPassed=!report.fatal;fs.writeFileSync(out,JSON.stringify(report,null,2));console.log(JSON.stringify({total:report.total,allPassed:report.allPassed,fatal:report.fatal?.slice(0,900)}))}})();
