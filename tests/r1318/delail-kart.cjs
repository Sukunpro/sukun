'use strict';
// r1318: Delâil okuma kartı diğer okumalarla aynı düzende — bölüm seç, içerik seç (Arapça · Meal), tek «▶ Oku».
// Arapça kayıtlı kıraati, Meal aynı bölümün Türkçe mealini telefon sesiyle başlatır; kumanda duruma göre değişir.
const path=require('path'),fs=require('fs'),assert=require('assert/strict');
const root=path.resolve(process.argv[2]||'.'),out=path.resolve(process.argv[3]||'/tmp/r1318/report.json');
const {fixture}=require(path.join(root,'tests/r1064/browser-fixture.cjs'));
fs.mkdirSync(path.dirname(out),{recursive:true});
const report={checks:[],limitations:['Disposable Chromium; bundled MP3 and controlled device speech. No physical Android.']};
const ok=(name,evidence)=>report.checks.push({name,passed:true,evidence});let f;
(async()=>{try{
 f=await fixture(root,{width:411,height:900,voices:'tr',seed:{'sukun.onboardSeen':'1','sukun.obDone':'1','sukun.r920.focus':'0'}});const p=f.page;
 await p.evaluate(()=>{window.obClose?.();document.getElementById('dcClose')?.click();});await p.waitForTimeout(300);
 await p.waitForFunction(()=>window.SukunDelailRecordedR1128&&window.SukunReadingAudioR1064&&window.SukunPracticeUI);
 await p.locator('.tab[data-t="zkr"]').click();await p.waitForTimeout(500);
 await p.evaluate(()=>{SukunPracticeUI.openSection('zmgOkumalar',{reveal:false});document.getElementById('dlBox').open=true});await p.waitForTimeout(600);
 const st=()=>p.evaluate(()=>{const c=document.getElementById('r1128DelailRecorded'),v=n=>!!n&&n.offsetParent!==null;
  return{h:document.getElementById('r1128DelailHeading').textContent,yon:document.getElementById('r1318DelailYon').textContent,
   cips:[...c.querySelectorAll('[data-dlcip]')].map(b=>b.dataset.dlcip+(b.getAttribute('aria-checked')==='true'?'*':'')+(b.disabled?'-':'')),
   vis:[...[...c.querySelectorAll('button:not(.r1323Devam):not(.r1325Bastan)')].filter(v).map(b=>b.textContent.trim()),...(c.querySelector('.r1325Cift:not([hidden])')?[c.querySelector('.r1315Oku').textContent.trim()]:[])] /* r1325: kaldığın yer seçenekleri «▶ Oku» yerine geçer */,status:document.getElementById('r1128DelailStatus').textContent,
   r:SukunReadingAudioR1064.snapshot(),dl:{p:DL.playing,h:DL.hedefHizb},opts:document.getElementById('r1128DelailSection').options.length}});

 let s=await st();
 assert.match(s.h,/Delâil'i dinle/);assert.match(s.yon,/Arapça kayıtlı kıraat ya da Türkçe meal/);
 assert.deepEqual(s.cips,['arabic*','meaning']);assert.deepEqual(s.vis,['Arapça','Meal','▶ Oku']);assert.equal(s.opts,10);
 ok('Boşta: başlık, yönlendirme, Arapça · Meal çipleri ve tek «▶ Oku»',s);

 await p.locator('#r1128DelailPlay').click();
 await p.waitForFunction(()=>SukunReadingAudioR1064.snapshot().phase==='playing');await p.waitForTimeout(300);
 s=await st();assert.equal(s.r.content,'arabic');assert.equal(s.r.sourceKind,'bundled');assert.equal(s.r.id,'reading:delail:acilis');
 /* r1339: önceki/sonraki kaldırıldı */assert.deepEqual(s.vis,['Arapça','Meal','❚❚ Duraklat','■']);
 await p.locator('#r1128DelailPause').click();await p.waitForTimeout(500);
 assert.equal((await st()).vis[2],'▶ Devam ettir');
 await p.locator('#r1128DelailStop').click();await p.waitForTimeout(500);
 assert.deepEqual((await st()).vis,['Arapça','Meal','▶ Oku']);
 ok('Arapça: kayıtlı kıraat çalar; ❚❚/▶ ■ kumandası, durunca yine «▶ Oku»',{id:s.r.id});

 // r1325: kaldığın yer seçenekleri burada konu dışı; temizlenir ki «▶ Oku» görünsün.
 await p.evaluate(()=>{SukunOkumaEkrani.unut('delail');SukunOkumaEkrani.tik()});await p.waitForTimeout(200);
 await p.locator('[data-dlcip="meaning"]').click();await p.locator('#r1128DelailSection').selectOption({index:2});await p.waitForTimeout(200);
 await p.locator('#r1128DelailPlay').click();await p.waitForFunction(()=>DL.playing);await p.waitForTimeout(400);
 s=await st();assert.equal(s.dl.h,2);assert.notEqual(s.r.phase,'playing');assert.deepEqual(s.vis,['Arapça','Meal','■ Durdur']);assert.match(s.status,/Türkçe meal okunuyor · İkinci Hizb/);
 await p.locator('#r1128DelailStop').click();await p.waitForFunction(()=>!DL.playing);await p.waitForTimeout(300);
 s=await st();assert.deepEqual(s.vis,['Arapça','Meal','▶ Oku']);assert.match(s.status,/Türkçe meal hazır/);
 ok('Meal: aynı bölümün Türkçe meali telefon sesiyle; ■ Durdur, durunca «▶ Oku»',s.status);

 await p.locator('#r1128DelailSection').selectOption({index:9});await p.waitForTimeout(200);
 s=await st();assert.deepEqual(s.cips,['arabic-','meaning*']);
 await p.locator('#r1128DelailSection').selectOption({index:0});await p.waitForTimeout(200);
 assert.equal(await p.evaluate(()=>localStorage.getItem('sukun.r1318.delailIcerik')),'meaning');
 ok('Kapanışın Arapça kaydı yok: Arapça çipi kapalı, yalnız meal; içerik seçimi hatırlanır',s.cips);

 await p.evaluate(()=>I18N.set('en'));await p.waitForTimeout(400);
 s=await st();assert.match(s.h,/Listen to Dalail/);assert.deepEqual(s.vis,['Arabic','Meaning','▶ Read']);
 await p.evaluate(()=>I18N.set('tr'));await p.waitForTimeout(300);
 ok('İngilizce modda kart metinleri İngilizce',s.vis);

 assert.deepEqual(f.errors,[]);
}catch(e){report.fatal=e.stack;process.exitCode=1}finally{if(f)await f.close();report.total=report.checks.length;report.allPassed=!report.fatal;fs.writeFileSync(out,JSON.stringify(report,null,2));console.log(JSON.stringify({total:report.total,allPassed:report.allPassed,fatal:report.fatal?.slice(0,900)}))}})();
