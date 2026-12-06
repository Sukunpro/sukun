'use strict';
// r1300: okumalarda Tekrarla (N kez) ve Sıradaki bölüme geç anahtarları.
const path=require('path'),fs=require('fs'),assert=require('assert/strict');
const {fixture}=require('../r1064/browser-fixture.cjs');
const root=path.resolve(process.argv[2]||'.'),out=path.resolve(process.argv[3]||'/tmp/r1300/report.json');
fs.mkdirSync(path.dirname(out),{recursive:true});
const report={checks:[],limitations:['Disposable Chromium; device speech is the shared controlled fixture (auto-completing). No physical Android audio.']};
const ok=(name,evidence)=>report.checks.push({name,passed:true,evidence});
let f;
(async()=>{try{
 f=await fixture(root,{width:390,height:900,seed:{'sukun.onboardSeen':'1','sukun.obDone':'1','sukun.r920.focus':'0'}});const p=f.page;
 await p.evaluate(()=>{window.obClose?.();document.getElementById('dcClose')?.click();});
 // 1) Saf mantık: N kez tekrar, durdurunca bekleyen tekrar iptal.
 const logic=await p.evaluate(async()=>{
  const T=window.SukunOkumaTekrar,wait=ms=>new Promise(r=>setTimeout(r,ms));
  T.set('seyyid',{on:true,n:3,next:true});
  let plays=0;const replay=()=>{plays++;T.start('seyyid',replay);setTimeout(()=>T.finish('seyyid'),20)};
  // cfg okuması depodan değil bellekten; arayüzle aynı yolu kullan
  const out={};
  T.start('seyyid',replay);T.finish('seyyid');
  await wait(5200);out.playsAfter=plays;out.snap=T.snapshot();
  plays=0;T.start('seyyid',replay);T.finish('seyyid');T.cancel();await wait(1800);out.cancelled=plays;out.snap2=T.snapshot();
  T.set('seyyid',{on:false});
  return out;
 });
 assert.equal(logic.playsAfter,2,JSON.stringify(logic));assert.equal(logic.cancelled,0);assert.equal(logic.snap.run,null);
 ok('saf mantık: 3 kez = ilk okuma + 2 tekrar, sonra durur; iptal bekleyeni siler',logic);
 // Arayüzden aç: Okumalar → Hizbü'l-Vikâye
 await p.evaluate(()=>{window.SukunDiscoveryR1158?.open?.('okumalar',document.querySelector('[data-discovery=okumalar]'));});
 await p.waitForTimeout(600);
 await p.evaluate(()=>{for(const id of ['hzvBox','tvBox','dhBox','seyBox','akBox','ferasetBox','surah-abese','surah-tarik']){const d=document.getElementById(id);if(d)d.open=true;}});
 await p.waitForTimeout(500);
 // r1315: ayarlar kapalı özet satırının altında; açıp bakılır.
 await p.waitForTimeout(500);await p.evaluate(()=>{window.SukunDuzen?.yenile?.();document.querySelectorAll('.r1315Ayar').forEach(d=>d.open=true)});await p.waitForTimeout(200);
 const rows=await p.evaluate(()=>[...document.querySelectorAll('.r1300Rep')].map(r=>({key:r.dataset.key,box:r.closest('details')?.id||'',next:!!r.querySelector('[data-r1300=next]'),visible:r.getClientRects().length>0})));
 for(const k of ['vikaye','tovbe','salavat','seyyid','ayetelkursi','abese','tarik'])assert(rows.some(r=>r.key===k&&r.visible),'satır yok: '+k+' '+JSON.stringify(rows));
 assert(!rows.find(r=>r.key==='seyyid').next,'bölümsüz okumada geçiş anahtarı olmamalı');
 ok('her okuyucuda tekrar satırı görünür',rows);
 // Arayüz: anahtar ve sayı
 const row=p.locator('#hzvBox .r1300Rep[data-key="vikaye"]');
 await row.locator('[data-r1300=on]').click();
 await row.locator('.r1300N').fill('2');await row.locator('.r1300N').dispatchEvent('change');
 await row.locator('[data-r1300=next]').click();
 const cfg=await p.evaluate(()=>window.SukunOkumaTekrar.cfg('vikaye'));
 assert.deepEqual(cfg,{on:true,n:2,next:false});
 ok('anahtar, sayı ve geçiş ayarı saklanır',cfg);
 // 2) HZV: geçiş kapalı + 2 tekrar → yalnız 1. bölüm, iki kez.
 // Hazır (jenerik) kayıtlar gerçek MP3 süresinde çalar; deneme cihaz sesini kullansın.
 await p.evaluate(async()=>{await window.SukunGenericRecordings?.setEnabled?.(false);window.__r1064SpeechFixture.reset();window.__r1064SpeechFixture.setAuto(true);});
 await p.locator('#hzvKisim [data-hzv-action=git][data-index="1"]').click();
 try{await p.waitForFunction(()=>window.__r1064SpeechFixture.log.length>=2&&!HZV.playing&&!window.SukunOkumaTekrar.snapshot().pending,null,{timeout:20000});}
 catch(e){throw Error('HZV tekrar bekleme: '+JSON.stringify(await p.evaluate(()=>({log:window.__r1064SpeechFixture.log.map(x=>x.text.slice(0,30)),hzv:{playing:HZV.playing,i:HZV.i,tek:HZV.tek},prog:document.getElementById('hzvProg')?.textContent,snap:window.SukunOkumaTekrar.snapshot(),mode:SukunVoiceSettings.getMode()}))))}
 await p.waitForTimeout(2200);
 const single=await p.evaluate(()=>({log:window.__r1064SpeechFixture.log.map(x=>x.text.slice(0,40)),first:HZV_P[1].slice(0,40),second:HZV_P[3].slice(0,40),playing:HZV.playing,snap:window.SukunOkumaTekrar.snapshot()}));
 assert.equal(single.log.length,2,JSON.stringify(single));
 assert(single.log.every(t=>t===single.first),JSON.stringify(single));
 ok('Hizbü’l-Vikâye: geçiş kapalı, bölüm ▶ yalnız o bölümü 2 kez okur ve biter',single);
 // 3) HZV: geçiş açık, tekrar kapalı → 12. bölümden sona kadar bir kez.
 await row.locator('[data-r1300=on]').click();await row.locator('[data-r1300=next]').click();
 await p.evaluate(()=>window.__r1064SpeechFixture.reset());
 await p.locator('#hzvKisim [data-hzv-action=git][data-index="12"]').click();
 await p.waitForFunction(()=>window.__r1064SpeechFixture.log.length>=3&&!HZV.playing,null,{timeout:20000});
 await p.waitForTimeout(1800);
 const chain=await p.evaluate(()=>({n:window.__r1064SpeechFixture.log.length,texts:window.__r1064SpeechFixture.log.map(x=>x.text.slice(0,30)),playing:HZV.playing}));
 assert.equal(chain.n,3,JSON.stringify(chain));
 ok('Hizbü’l-Vikâye: geçiş açık, 12. bölümden sona kadar sürer',chain);
 // 4) Bekleyen tekrar Durdur ile iptal olur.
 await row.locator('[data-r1300=on]').click();
 await p.evaluate(()=>window.__r1064SpeechFixture.reset());
 await p.locator('#hzvKisim [data-hzv-action=git][data-index="13"]').click();
 await p.waitForFunction(()=>window.SukunOkumaTekrar.snapshot().pending,null,{timeout:20000});
 await p.evaluate(()=>{document.getElementById('hzvDur')?.click();hzvDurdur();});
 await p.waitForTimeout(2600);
 const stopped=await p.evaluate(()=>({n:window.__r1064SpeechFixture.log.length,playing:HZV.playing,snap:window.SukunOkumaTekrar.snapshot()}));
 assert.equal(stopped.playing,false);assert.equal(stopped.snap.pending,false);
 ok('Durdur bekleyen tekrarı iptal eder',stopped);
 // 5) r1064 okuma motoru (Abese): Arapça cihaz sesi, geçiş kapalı, 2 kez → yalnız seçili âyet iki kez.
 await p.evaluate(async()=>{await SukunVoiceSettings.setMode('arabic');SukunOkumaTekrar.set('abese',{on:true,n:2,next:false});window.__r1064SpeechFixture.reset();document.getElementById('surah-abese').open=true;});
 await p.waitForTimeout(400);
 await p.locator('#surah-abese .r1064-content select').first().selectOption('3');
 await p.evaluate(()=>{const b=[...document.querySelectorAll('#surah-abese .r1064-content > .r1064-actions button')][0];b.click();});
 try{await p.waitForFunction(()=>window.__r1064SpeechFixture.log.length>=2&&window.SukunReadingAudioR1064?.snapshot?.().phase==='ended'&&!SukunOkumaTekrar.snapshot().pending&&!SukunOkumaTekrar.snapshot().run,null,{timeout:25000});}
 catch(e){throw Error('abese: '+JSON.stringify(await p.evaluate(()=>({log:window.__r1064SpeechFixture.log.map(x=>[x.lang,x.text.slice(0,24)]),snap:window.SukunReadingAudioR1064?.snapshot?.().phase,t:SukunOkumaTekrar.snapshot()}))))}
 await p.waitForTimeout(1800);
 const ab=await p.evaluate(()=>({log:window.__r1064SpeechFixture.log.map(x=>[x.lang,x.text.slice(0,24)]),verse3:window.SukunReadingSourcesR1064?.get?.('reading:abese').verses[2]}));
 assert.equal(ab.log.length,2,JSON.stringify(ab));assert.equal(ab.log[0][1],ab.log[1][1]);assert(/^ar/i.test(ab.log[0][0]));
 ok('Abese: Arapça cihaz sesi, geçiş kapalıyken yalnız seçili âyet, 2 kez',{log:ab.log});
 await p.evaluate(async()=>{await SukunVoiceSettings.setMode('auto');SukunOkumaTekrar.set('abese',{on:false,next:true});});
 // 6) Ses paketi kartı
 const card=await p.evaluate(()=>{window.SukunDeviceVoice.open('ar');const c=document.getElementById('r1300VoiceCard');const r=c.getBoundingClientRect();const t=c.textContent;c.querySelector('[data-v=close]').click();return{t:t.slice(0,80),inView:r.top>=0&&r.bottom<=innerHeight,closed:!document.getElementById('r1300VoiceCard')}});
 assert(card.inView&&card.closed);ok('Arapça ses paketi kartı görünür ve kapanır',card);
 await p.screenshot({path:path.join(path.dirname(out),'hzv-row.png')});
 assert.deepEqual(f.errors,[]);
}catch(e){report.fatal=e.stack;process.exitCode=1}finally{if(f)await f.close();report.total=report.checks.length;report.allPassed=!report.fatal;fs.writeFileSync(out,JSON.stringify(report,null,2));console.log(JSON.stringify({total:report.total,allPassed:report.allPassed,fatal:report.fatal?.slice(0,900)}))}})();
