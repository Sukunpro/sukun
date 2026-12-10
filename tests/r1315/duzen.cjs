'use strict';
// r1315: hizb satırı ▶ + ⋯, ayar özeti, Devrü'l-A'lâ çipleri, Delâil boşta/çalarken, üst menü daralma.
const path=require('path'),fs=require('fs'),assert=require('assert/strict');
const root=path.resolve(process.argv[2]||'.'),out=path.resolve(process.argv[3]||'/tmp/r1315/report.json');
const {fixture}=require(path.join(root,'tests/r1064/browser-fixture.cjs'));
fs.mkdirSync(path.dirname(out),{recursive:true});
const report={checks:[],limitations:['Disposable Chromium; controlled device speech; wheel events stand in for finger scrolling. No physical Android.']};
const ok=(name,evidence)=>report.checks.push({name,passed:true,evidence});let f;
(async()=>{try{
 f=await fixture(root,{width:390,height:852,seed:{'sukun.onboardSeen':'1','sukun.obDone':'1','sukun.r920.focus':'0'}});const p=f.page;
 await p.evaluate(()=>{window.obClose?.();document.getElementById('dcClose')?.click();KLT_AC('LABELLED-r1315');SukunTabOwner.run('manual',()=>SukunSessionState.command('select',{mode:'berhet',index:0,journeyKind:'single'}),{prime:false,releaseAfter:true});});
 await p.waitForTimeout(800);

 // 3) Üst menü: programla kaydırma değiştirmez; tekerlek/parmak aşağı → ince, yukarı → tam.
 const navH=()=>p.evaluate(()=>Math.round(document.querySelector('.wrap > nav.tabs').getBoundingClientRect().height));
 const full=await navH();
 await p.evaluate(()=>scrollTo(0,1500));await p.waitForTimeout(300);
 assert.equal(await p.evaluate(()=>SukunDuzen.snapshot().ince),false,'programla kaydırma menüyü daraltmaz');
 const docH=await p.evaluate(()=>document.documentElement.scrollHeight);
 await p.mouse.move(200,500);for(let i=0;i<4;i++){await p.mouse.wheel(0,120);await p.waitForTimeout(60);}await p.waitForTimeout(500);
 const thin={ince:await p.evaluate(()=>SukunDuzen.snapshot().ince),h:await navH(),doc:await p.evaluate(()=>document.documentElement.scrollHeight),
  over:await p.evaluate(()=>{const n=document.querySelector('.wrap > nav.tabs'),r=n.getBoundingClientRect();return [...n.querySelectorAll(':scope > :is(button,.tabTekke)')].filter(b=>{const q=b.getBoundingClientRect();return q.right>r.right+1||q.left<r.left-1}).length})};
 assert(thin.ince&&thin.h<full*0.65,JSON.stringify({full,thin}));assert(Math.abs(thin.doc-docH)<=2,'düzen kaymaz '+docH+' '+thin.doc+' '+full+' '+thin.h);assert.equal(thin.over,0,'simgeler şeride sığar');
 await p.screenshot({path:path.join(path.dirname(out),'menu-ince.png'),clip:{x:0,y:0,width:390,height:200}});
 for(let i=0;i<3;i++){await p.mouse.wheel(0,-120);await p.waitForTimeout(60);}await p.waitForTimeout(500);
 // r1338: yukarı kaydırmak menüyü hiçbir yerde açmaz (zıplama, içeriği örtme); büyük menü sayfa başında açılır.
 const yukari={ince:await p.evaluate(()=>SukunDuzen.snapshot().ince)};assert(yukari.ince,'yukarı kaydırma menüyü açmamalı');
 for(let k=0;k<4;k++){await p.evaluate(()=>window.scrollTo(0,0));await p.waitForTimeout(500);if(await p.evaluate(()=>scrollY<40&&!SukunDuzen.snapshot().ince))break}
 const back={ince:await p.evaluate(()=>SukunDuzen.snapshot().ince),h:await navH()};assert(!back.ince&&Math.abs(back.h-full)<=2,JSON.stringify({back,full}));
 ok('Üst menü aşağı kayınca ince şeride iner, yukarı kaydırmada ince kalır, sayfa başında açılır; düzen kaymaz',{full,thin,yukari,back});
 await p.evaluate(()=>scrollTo(0,0));await p.waitForTimeout(200);

 await p.evaluate(()=>window.SukunDiscoveryR1158?.open?.('okumalar',document.querySelector('[data-discovery=okumalar]')));await p.waitForTimeout(500);

 // 2) Hizb satırı
 await p.evaluate(()=>{const d=document.getElementById('dlBox');d.open=true;d.scrollIntoView()});await p.waitForTimeout(800);
 const row=await p.evaluate(()=>{const r=document.querySelector('#dlList .dlRow[data-i="1"]');return{btns:[...r.querySelectorAll('.dlBtns button')].map(b=>b.textContent.trim()),mic:!!r.querySelector('[data-kayit]'),edit:!!r.querySelector('[data-duzen]')}});
 assert.deepEqual(row,{btns:['▶','⋯'],mic:false,edit:false});
 await p.locator('#dlList [data-dlmore="1"]').click();await p.waitForTimeout(200);
 const more=await p.evaluate(()=>{const m=document.querySelector('#dlList .dlMore[data-i="1"]');return m?[...m.querySelectorAll('button')].map(b=>({t:b.textContent.trim(),k:b.dataset.kayit??null,d:b.dataset.duzen??null})):null});
 assert(more&&more.length===2&&more[0].k==='1'&&more[1].d==='1',JSON.stringify(more));
 await p.locator('#dlList [data-dlmore="1"]').click();await p.waitForTimeout(200);
 assert.equal(await p.evaluate(()=>!!document.querySelector('#dlList .dlMore')),false);
 ok('Hizb satırında ▶ ve ⋯; kayıt ve düzenleme ⋯ altında',{row,more});

 // Delâil kıraat kartı: boşta yalnız «Seçili bölümü dinle»
 const dl=await p.evaluate(()=>{const v=id=>{const n=document.getElementById(id);return !!n&&getComputedStyle(n).display!=='none'&&!n.hidden};return{play:v('r1128DelailPlay'),pause:v('r1128DelailPause'),resume:v('r1128DelailResume'),stop:v('r1128DelailStop')}});
 assert.deepEqual(dl,{play:true,pause:false,resume:false,stop:false});
 ok('Delâil kıraati boşta yalnız dinle düğmesi gösterir',dl);

 // 4) Ayar özeti ve Devrü'l-A'lâ çipleri
 await p.evaluate(()=>{for(const id of ['hzvBox','surah-abese']){document.getElementById(id).open=true}});await p.waitForTimeout(900);
 const ay=await p.evaluate(()=>{const d=document.querySelector('#surah-abese .r1315Ayar');return{open:d?.open,oz:d?.querySelector('.r1315AyarOz')?.textContent,has:!!d?.querySelector('.r1300Rep'),field:!!d?.querySelector('select'),hza:!!document.querySelector('#hzvBox .r1315Ayar .r1300Rep')}});
 assert(ay.open===false&&/^Âyet 1 · Tekrar kapalı/.test(ay.oz)&&ay.has&&ay.field&&ay.hza,JSON.stringify(ay));
 await p.evaluate(()=>{document.querySelector('#surah-abese .r1315Ayar').open=true});await p.waitForTimeout(150);
 await p.locator('#surah-abese .r1315Ayar [data-r1300="on"]').click();await p.waitForTimeout(150);
 const oz2=await p.locator('#surah-abese .r1315AyarOz').textContent();assert(/Tekrar \d+ kez/.test(oz2),oz2);
 await p.locator('#surah-abese .r1315Ayar [data-r1300="on"]').click();
 ok('Âyet, tekrar ve geçiş ayarları kapalı tek satır özetinde',{ay,oz2});
 const cip=await p.evaluate(()=>({hza:[...document.querySelectorAll('#hzaPanel .r1315CipSec [data-deger]')].map(b=>b.textContent),sel:getComputedStyle(document.getElementById('hzaMode').closest('label')).display}));
 assert.deepEqual(cip.hza,['Arapça','Okunuş','Meal','Arapça + meal','Kaydım']);assert.equal(cip.sel,'none');
 await p.locator('#hzaPanel .r1315CipSec [data-deger="meal"]').click();
 assert.equal(await p.evaluate(()=>SukunHizbArapca.mode()),'meal');
 await p.locator('#hzaPanel .r1315CipSec [data-deger="ar"]').click();
 ok('Devrü\'l-A\'lâ dinleme seçimi çip satırında',cip);
 assert.deepEqual(f.errors,[]);
}catch(e){report.fatal=e.stack;process.exitCode=1}finally{if(f)await f.close();report.total=report.checks.length;report.allPassed=!report.fatal;fs.writeFileSync(out,JSON.stringify(report,null,2));console.log(JSON.stringify({total:report.total,allPassed:report.allPassed,fatal:report.fatal?.slice(0,900)}))}})();
