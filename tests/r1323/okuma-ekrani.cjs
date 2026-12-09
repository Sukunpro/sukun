'use strict';
// r1323: Delâil okuma ekranı (Arapça · Meal · İkisi; okunan meal paragrafı vurgulanır) ve «Kaldığın yerden devam».
const path=require('path'),fs=require('fs'),assert=require('assert/strict');
const root=path.resolve(process.argv[2]||'.'),out=path.resolve(process.argv[3]||'/tmp/r1323/report.json');
const {fixture}=require(path.join(root,'tests/r1064/browser-fixture.cjs'));
fs.mkdirSync(path.dirname(out),{recursive:true});
const report={checks:[],limitations:['Disposable Chromium; controlled device speech advanced by the fixture.']};
const ok=(name,evidence)=>report.checks.push({name,passed:true,evidence});let f;
(async()=>{try{
 f=await fixture(root,{width:411,height:900,seed:{'sukun.onboardSeen':'1','sukun.obDone':'1','sukun.r920.focus':'0','sukun.r1325.hatirla':'1'}});const p=f.page;
 await p.evaluate(()=>{window.obClose?.();document.getElementById('dcClose')?.click();});await p.locator('.tab[data-t="zkr"]').click();await p.waitForTimeout(300);
 await p.evaluate(()=>{SukunPracticeUI.openSection('zmgOkumalar',{reveal:false});for(const id of ['dlBox','celBox']){let e=document.getElementById(id);while(e){if(e.tagName==='DETAILS')e.open=true;e=e.parentElement}}});
 await p.waitForFunction(()=>document.getElementById('r1323DlEkran'),null,{timeout:10000});

 // Okuma ekranı
 await p.locator('#r1323DlEkran > summary').click();await p.waitForTimeout(300);
 let e=await p.evaluate(()=>{const x=document.getElementById('r1323DlEkran');return{s:x.querySelector('summary').textContent,ar:x.querySelectorAll('.r1323Ar[dir="rtl"]').length,tr:x.querySelectorAll('p[data-p]').length}});
 assert.match(e.s,/Metni göster — Açılış/);assert(e.ar>10&&e.tr>10,JSON.stringify(e));
 await p.locator('#r1323DlEkran [data-g="meal"]').click();await p.waitForTimeout(300);
 assert.equal(await p.evaluate(()=>document.querySelectorAll('#r1323DlEkran .r1323Ar').length),0);
 await p.locator('#r1323DlEkran [data-g="ikisi"]').click();
 ok('Metni göster: Arapça (sağdan sola) ve Türkçe meal; Meal sekmesi yalnız meali gösterir',e);

 await p.locator('[data-dlcip="meaning"]').click();await p.locator('#r1128DelailSection').selectOption({index:1});await p.waitForTimeout(300);
 await p.locator('#r1128DelailPlay').click();await p.waitForFunction(()=>DL.playing&&__r1064SpeechFixture.log.length>0);
 for(let k=0;k<5;k++){await p.evaluate(()=>__r1064SpeechFixture.finish());await p.waitForTimeout(200)}
 await p.waitForTimeout(900);
 const v=await p.evaluate(()=>({qi:DL.activeQi,on:document.querySelector('#r1323DlEkran p.r1323On')?.textContent||'',said:__r1064SpeechFixture.log.at(-1).text,sum:document.querySelector('#r1323DlEkran summary').textContent}));
 assert.match(v.sum,/Birinci Hizb/);assert(v.on&&v.on.replace(/\s+/g,' ').includes(v.said.slice(0,25)),JSON.stringify(v));
 ok('Meal okunurken okunan paragraf vurgulanır',{qi:v.qi});

 await p.locator('#r1128DelailStop').click();await p.waitForTimeout(1200);
 const d=await p.evaluate(()=>[...document.querySelectorAll('.r1323Devam[data-devam="delail"]')].filter(b=>!b.hidden).map(b=>b.textContent));
 assert.equal(d.length,1);assert.match(d[0],/Kaldığın yerden: Birinci Hizb · 6\/\d+/);
 await p.locator('.r1323Devam[data-devam="delail"]').click();await p.waitForTimeout(800);
 const r=await p.evaluate(()=>({p:DL.playing,h:DL.hedefHizb,qi:DL.activeQi}));assert.deepEqual(r,{p:true,h:1,qi:5});
 await p.locator('#r1128DelailStop').click();await p.waitForTimeout(500);
 ok('Delâil: «Kaldığın yerden» aynı hizbin aynı paragrafından sürer',{d:d[0]});

 // Celcelûtiye: bölüm düzeyinde
 await p.locator('[data-tek-kart="cel"] [data-tk="oku"]').click();await p.waitForFunction(()=>document.querySelector('#celList .celBeyit.on'));
 for(let k=0;k<12&&await p.evaluate(()=>+(document.querySelector('#celList .celBeyit.on')?.dataset.i||0))<2;k++){await p.evaluate(()=>__r1064SpeechFixture.finish());await p.waitForTimeout(250)}
 const at=await p.evaluate(()=>+document.querySelector('#celList .celBeyit.on').dataset.i);assert(at>=2,'beyit ilerlemedi '+at);
 await p.waitForTimeout(800);await p.locator('[data-tek-kart="cel"] [data-tk="stop"]').click();await p.waitForTimeout(1000);
 const c=await p.evaluate(()=>[...document.querySelectorAll('[data-tek-kart="cel"] .r1323Devam')].filter(b=>!b.hidden).map(b=>b.textContent));
 const kayit=await p.evaluate(()=>SukunOkumaEkrani.kaldigi().cel.i);assert(kayit>=at,'kayıt '+kayit+' < '+at);
 assert.deepEqual(c,['⏯ Kaldığın yerden: '+(kayit+1)+'. beyit']);
 await p.locator('[data-tek-kart="cel"] .r1323Devam').click();await p.waitForFunction(i=>document.querySelector('#celList .celBeyit.on')?.dataset.i===String(i),kayit,{timeout:6000});
 await p.locator('[data-tek-kart="cel"] [data-tk="stop"]').click();
 ok('Celcelûtiye: «Kaldığın yerden» aynı beyitten başlar',{at});
 assert.deepEqual(f.errors,[]);
}catch(e){report.fatal=e.stack;process.exitCode=1}finally{if(f)await f.close();report.total=report.checks.length;report.allPassed=!report.fatal;fs.writeFileSync(out,JSON.stringify(report,null,2));console.log(JSON.stringify({total:report.total,allPassed:report.allPassed,fatal:report.fatal?.slice(0,900)}))}})();
