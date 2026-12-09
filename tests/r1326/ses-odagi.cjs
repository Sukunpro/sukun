'use strict';
// r1326: Android ses odağı. Başka uygulama sesi alınca (Sükûn arka plandayken) her şey duraklar ve neden kaydı
// yazılır; arama / kısa kesintide odak dönünce kendiliğinden sürer; Sükûn ekranı açıkken gelen kayıp yok sayılır.
// Android kabuğunun sayfa betiği (android/web/playback-android.js) kökeni dışında sınanır; yerel Java ayrıca derlenir.
const path=require('path'),fs=require('fs'),assert=require('assert/strict');
const root=path.resolve(process.argv[2]||'.'),out=path.resolve(process.argv[3]||'/tmp/r1326/report.json');
const {fixture}=require(path.join(root,'tests/r1064/browser-fixture.cjs'));
fs.mkdirSync(path.dirname(out),{recursive:true});
const report={checks:[],limitations:['Disposable Chromium; the Android host is simulated with a MessageChannel. Real AudioFocus callbacks need a phone.']};
const ok=(name,evidence)=>report.checks.push({name,passed:true,evidence});let f;
(async()=>{try{
 const java=fs.readFileSync(path.join(root,'android/src/tr/sukun/cevrimdisi/MediaControl.java'),'utf8');
 for(const s of ['AUDIOFOCUS_LOSS:','AUDIOFOCUS_LOSS_TRANSIENT:','AUDIOFOCUS_GAIN:','send("focus-loss")','send(call ? "focus-call" : "focus-pause")','abandonAudioFocusRequest'])assert(java.includes(s),'Java: '+s);
 assert(!/AUDIOFOCUS_LOSS_TRANSIENT_CAN_DUCK:\s*\n?\s*send/.test(java),'kısma bildirilmez');
 ok('Java: kalıcı/kısa/arama kaybı ve geri kazanım sayfaya iletilir; kısma iletilmez; oturum bitince odak bırakılır',null);

 const kod=fs.readFileSync(path.join(root,'android/web/playback-android.js'),'utf8').replace("if (location.origin !== 'https://appassets.androidplatform.net' || window !== window.top) return;",'');
 f=await fixture(root,{width:411,height:900,seed:{'sukun.onboardSeen':'1','sukun.obDone':'1','sukun.r920.focus':'0'}});const p=f.page;
 await p.evaluate(()=>{window.obClose?.();document.getElementById('dcClose')?.click();});
 await p.evaluate(k=>{(0,eval)(k);const ch=new MessageChannel();window.__host=ch.port1;window.__gelen=[];ch.port1.onmessage=e=>window.__gelen.push(String(e.data));
  window.dispatchEvent(new MessageEvent('message',{data:'sukun-playback-v1',ports:[ch.port2]}));
  window.__gizli=false;Object.defineProperty(document,'hidden',{configurable:true,get:()=>window.__gizli});},kod);
 const gonder=a=>p.evaluate(a=>window.__host.postMessage(JSON.stringify({type:'media',action:a})),a);
 const durum=()=>p.evaluate(()=>({mini:MINI.paused,neden:JSON.parse(localStorage.getItem('sukun.playback-stop.r1263')||'null')?.code||null,tts:__r1064SpeechFixture.log.length}));
 // Feraset: kayıtsız bölüm telefon sesiyle okunur — çalan bir okuma
 await p.locator('.tab[data-t="zkr"]').click();await p.waitForTimeout(300);
 await p.evaluate(()=>{SukunPracticeUI.openSection('zmgOkumalar',{reveal:false});let e=document.getElementById('ferasetBox');while(e){if(e.tagName==='DETAILS')e.open=true;e=e.parentElement}});
 await p.waitForFunction(()=>document.querySelector('[data-tek-kart="fer"]'));
 await p.evaluate(()=>document.querySelector('[data-tek-kart="fer"] [data-tk="oku"]').click());
 await p.waitForFunction(()=>SukunFerasetSections.snapshot().playing&&SukunAudioTruth?.snapshot?.().state==='playing',null,{timeout:10000});
 await p.evaluate(()=>__r1064SpeechFixture.finish());await p.waitForTimeout(300);

 // Ekran açıkken: yok sayılır
 await gonder('focus-loss');await p.waitForTimeout(300);
 assert.equal((await durum()).mini,false,'Sükûn ekranı açıkken duraklatılmamalı');
 // Arka planda kısa kesinti, ama Sükûn'ün kendi sesi konuşuyor: yok sayılır
 await p.evaluate(()=>{window.__gizli=true});
 if(await p.evaluate(()=>speechSynthesis.speaking)){await gonder('focus-pause');await p.waitForTimeout(300);assert.equal((await durum()).mini,false,'kendi cihaz sesimiz konuşurken kısa kayıp yok sayılır')}
 ok('Sükûn ekranı açıkken ya da kendi sesi konuşurken gelen kayıp duraklatmaz',null);

 // Arama: duraklar, neden yazılır, odak dönünce sürer
 await gonder('focus-call');await p.waitForTimeout(400);
 let d=await durum();assert.equal(d.mini,true);assert.equal(d.neden,'focus-call');assert.equal(await p.evaluate(()=>SukunFerasetSections.snapshot().paused),true);
 await gonder('focus-gain');await p.waitForTimeout(600);
 d=await durum();assert.equal(d.mini,false,'arama bitince sürmeli');assert.equal(await p.evaluate(()=>SukunFerasetSections.snapshot().paused),false);
 ok('Arama gelince duraklar ve «Ses neden durdu?» kaydı yazılır; arama bitince kendiliğinden sürer',d);

 // Başka uygulama (Instagram/X videosu): duraklar, kendiliğinden sürmez
 await gonder('focus-loss');await p.waitForTimeout(400);
 d=await durum();assert.equal(d.mini,true);assert.equal(d.neden,'focus-loss');
 await gonder('focus-gain');await p.waitForTimeout(600);
 assert.equal((await durum()).mini,true,'kalıcı kayıptan sonra kendiliğinden sürmez');
 const metin=await p.evaluate(()=>{window.__gizli=false;document.getElementById('r1263StopReasonButton')?.click();return document.getElementById('r1263StopReasonDialog')?.textContent||''});
 assert.match(metin,/Başka bir uygulama .*Instagram, X/);
 ok('Başka uygulama sesi alınca duraklar, kendiliğinden sürmez; «Ses neden durdu?» Instagram/X örneğiyle açıklar',null);
 assert.deepEqual(f.errors,[]);
}catch(e){report.fatal=e.stack;process.exitCode=1}finally{if(f)await f.close();report.total=report.checks.length;report.allPassed=!report.fatal;fs.writeFileSync(out,JSON.stringify(report,null,2));console.log(JSON.stringify({total:report.total,allPassed:report.allPassed,fatal:report.fatal?.slice(0,900)}))}})();
