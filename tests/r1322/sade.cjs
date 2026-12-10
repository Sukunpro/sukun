'use strict';
// r1322: uzun okuma listeleri başlık başlık gelir (metin kapalı); başlığa dokununca bölüm açılır; okunan bölüm görünür;
// «Bölüme git» ve «Tüm metni aç» çalışır ve hatırlanır. Uzun notlar ℹ️ altında; açıklamalar baştan kısa.
const path=require('path'),fs=require('fs'),assert=require('assert/strict');
const root=path.resolve(process.argv[2]||'.'),out=path.resolve(process.argv[3]||'/tmp/r1322/report.json');
const {fixture}=require(path.join(root,'tests/r1064/browser-fixture.cjs'));
fs.mkdirSync(path.dirname(out),{recursive:true});
const report={checks:[],limitations:['Disposable Chromium; controlled device speech.']};
const ok=(name,evidence)=>report.checks.push({name,passed:true,evidence});let f;
const ac=async p=>{await p.evaluate(()=>{window.obClose?.();document.getElementById('dcClose')?.click();});await p.locator('.tab[data-t="zkr"]').click();await p.waitForTimeout(300);
 await p.evaluate(()=>{SukunPracticeUI.openSection('zmgOkumalar',{reveal:false});for(const id of ['hzvBox','celBox','ferasetBox','dlBox']){let e=document.getElementById(id);while(e){if(e.tagName==='DETAILS')e.open=true;e=e.parentElement}}});
 await p.waitForFunction(()=>['hza','cel','fer'].every(k=>document.querySelector('.r1322Bar[data-sade="'+k+'"]')),null,{timeout:12000});};
(async()=>{try{
 f=await fixture(root,{width:411,height:900,seed:{'sukun.onboardSeen':'1','sukun.obDone':'1','sukun.r920.focus':'0'}});let p=f.page;await ac(p);
 const H=()=>p.evaluate(()=>Object.fromEntries([['hza','#hzaList'],['cel','#celList'],['fer','#ferasetSections']].map(([k,s])=>[k,Math.round(document.querySelector(s).getBoundingClientRect().height)])));
 const kisa=await H();assert(kisa.hza<5000&&kisa.cel<12000&&kisa.fer<9000,JSON.stringify(kisa));
 const gizli=await p.evaluate(()=>({ar:getComputedStyle(document.querySelector('#hzaList .hzaRow .hzaAr')).display,kk:!!document.querySelector('#hzaList .hzaRow .hzaKk .kkBtn')?.getClientRects().length/* r1339: .hzaKk satır ızgarasına katılır (display:contents) */,play:!!document.querySelector('#celList .celBeyit button').offsetParent}));
 assert.equal(gizli.ar,'none');assert(gizli.kk&&gizli.play,'satır düğmeleri görünür kalır');
 ok('Uzun listeler başlık başlık gelir; satır düğmeleri görünür',kisa);

 await p.locator('#celList .celBeyit').nth(2).locator('.celHead').click({position:{x:4,y:4}});
 assert.notEqual(await p.evaluate(()=>getComputedStyle(document.querySelectorAll('#celList .celBeyit')[2].querySelector('.celAr')).display),'none');
 await p.locator('.r1322Bar[data-sade="hza"] select').selectOption('9');await p.waitForTimeout(500);
 const g=await p.evaluate(()=>{const r=document.querySelectorAll('#hzaList .hzaRow')[9];return{acik:r.classList.contains('r1322Acik'),gor:getComputedStyle(r.querySelector('.hzaAr')).display,top:Math.round(r.getBoundingClientRect().top)}});
 assert(g.acik&&g.gor!=='none'&&g.top<450,JSON.stringify(g));
 ok('Başlığa dokununca bölüm açılır; «Bölüme git» bölümü açıp oraya götürür',g);

 await p.locator('[data-tek-kart="cel"] [data-tk="oku"]').click();await p.waitForFunction(()=>document.querySelector('#celList .celBeyit.on'),null,{timeout:8000});
 assert.notEqual(await p.evaluate(()=>getComputedStyle(document.querySelector('#celList .celBeyit.on .celAr')).display),'none');
 await p.locator('[data-tek-kart="cel"] [data-tk="stop"]').click();
 ok('Okunan beyit kendiliğinden açık görünür',null);

 await p.locator('.r1322Bar[data-sade="fer"] [data-sade="ac"]').click();
 assert(((await H()).fer)>30000);assert.equal(await p.locator('.r1322Bar[data-sade="fer"] [data-sade="ac"]').textContent(),'📕 Metni kapat');
 await p.reload();await p.waitForFunction(()=>window.SukunSade);await ac(p);
 const h2=await H();assert(h2.fer>30000&&h2.hza<5000,JSON.stringify(h2));
 ok('«Tüm metni aç» listeyi açar ve cihazda hatırlanır',h2);

 const notlar=await p.evaluate(()=>({hza:!!document.querySelector('details.r1322Bilgi:not([open]) .hzaNot'),dl:!!document.querySelector('#dlBox details.r1322Bilgi:not([open]) .dlNot'),yon:[...document.querySelectorAll('#hzvBox .zYonerge')].every(x=>x.classList.contains('kisa'))}));
 assert.deepEqual(notlar,{hza:true,dl:true,yon:true});
 ok('Uzun notlar kapalı «ℹ️ Bilgi» altında; açıklamalar baştan kısa',notlar);
 assert.deepEqual(f.errors,[]);
}catch(e){report.fatal=e.stack;process.exitCode=1}finally{if(f)await f.close();report.total=report.checks.length;report.allPassed=!report.fatal;fs.writeFileSync(out,JSON.stringify(report,null,2));console.log(JSON.stringify({total:report.total,allPassed:report.allPassed,fatal:report.fatal?.slice(0,900)}))}})();
