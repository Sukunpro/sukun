'use strict';
// r1337: Android Chrome Google motorunda Arapça kurulu olsa da getVoices() listesinde Arapça göstermeyebiliyor.
// Bu durumda Arapça «yalnız dil kodu» sesiyle okunur (voice boş, lang ar-SA); kurulum kartı çıkmaz. Motor
// Arapçayı okuyamazsa ses geri çekilir ve kart yine çıkar. Masaüstünde ve Android uygulamasında bu yol kapalı.
const path=require('path'),fs=require('fs'),assert=require('assert/strict');
const root=path.resolve(process.argv[2]||'.'),out=path.resolve(process.argv[3]||'/tmp/r1337/report.json');
const {fixture}=require(path.join(root,'tests/r1064/browser-fixture.cjs'));
fs.mkdirSync(path.dirname(out),{recursive:true});
const report={checks:[],limitations:['speechSynthesis is stubbed with the voice list seen on the user\'s phone (no «ar»); real speech output is verified on the device.']};
const ok=(n,e)=>report.checks.push({name:n,passed:true,evidence:e});let f;
(async()=>{try{
 f=await fixture(root,{width:390,height:852,seed:{'sukun.onboardSeen':'1','sukun.obDone':'1','sukun.r920.focus':'0'}});const p=f.page;
 // Gerçek Chrome'daki gibi: voice, prototipte bir erişimci ve yalnız gerçek SpeechSynthesisVoice kabul eder.
 await p.addInitScript(()=>{class Real extends EventTarget{constructor(t=''){super();this.text=String(t);this.lang='';this._v=null;this.rate=1;this.pitch=1;this.volume=1}}
  Object.defineProperty(Real.prototype,'voice',{configurable:true,enumerable:true,get(){return this._v},set(v){if(v!==null&&!(v&&v.__real))throw new TypeError("The provided value is not of type 'SpeechSynthesisVoice'.");this._v=v}});
  Object.defineProperty(window,'SpeechSynthesisUtterance',{configurable:true,value:Real});});
 await p.reload();await p.waitForFunction(()=>window.SukunVoiceCatalog&&window.SukunHizbArapca,null,{timeout:20000});
 await p.evaluate(()=>{window.obClose?.();document.getElementById('dcClose')?.click();
  const fake=[['tr_TR','Türkçe Türkiye'],['en_US','İngilizce Amerika Birleşik Devletleri'],['he_IL','İbranice İsrail']].map(([lang,name])=>({lang,name,voiceURI:name,localService:true,default:false,__real:true}));
  window.__said=[];speechSynthesis.getVoices=()=>fake;speechSynthesis.cancel=()=>{};
  speechSynthesis.speak=u=>{window.__said.push({lang:u.lang,voice:u.voice,text:String(u.text).slice(0,20)});setTimeout(()=>{try{u.onstart?.({})}catch(_){}},10);setTimeout(()=>{try{u.dispatchEvent(new Event('end'))}catch(_){}try{u.onend?.({})}catch(_){}},40)};
  window.SukunVoiceCatalog.refresh();});
 const masa=await p.evaluate(()=>({ar:window.SukunVoiceCatalog.resolve('ar'),has:window.SukunDeviceVoice.has('ar')}));
 assert.equal(masa.ar,null);assert.equal(masa.has,false);
 ok('Android dışında Arapça yoksa yine «ses yok» sayılır (kurulum kartı akışı korunur)',masa);
 await p.evaluate(()=>{Object.defineProperty(navigator,'userAgent',{configurable:true,get:()=>'Mozilla/5.0 (Linux; Android 15; SM-S928B) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0 Mobile Safari/537.36'});window.SukunVoiceCatalog.refresh();});
 const and=await p.evaluate(()=>{const v=window.SukunVoiceCatalog.resolve('ar');const u=new SpeechSynthesisUtterance('x');let threw=false;try{u.voice=v}catch(_){threw=true}
   const tr=window.SukunVoiceCatalog.resolve('tr');return{lang:v?.lang,name:v?.name,threw,uVoice:u.voice,uLang:u.lang,has:window.SukunDeviceVoice.has('ar'),tr:tr?.lang,sel:[...(document.getElementById('arVoiceSel')?.options||[])].map(o=>o.textContent)}});
 assert.equal(and.lang,'ar-SA');assert.equal(and.threw,false);assert.equal(and.uVoice,null);assert.equal(and.uLang,'ar-SA');assert.equal(and.has,true);assert.equal(and.tr,'tr_TR');
 ok('Android Chrome\'da Arapça dil koduyla sunuluyor; voice atanınca hata yok, voice boş, lang ar-SA',and);
 await p.evaluate(()=>{window.__said=[];window.SukunHizbArapca.start(0,true)});
 await p.waitForFunction(()=>window.__said.some(x=>x.lang==='ar-SA'),null,{timeout:8000});
 const okuma=await p.evaluate(()=>({said:window.__said.slice(0,3),kart:!!document.getElementById('r1300VoiceCard'),durum:window.SukunHizbArapca.snapshot?.()}));
 assert.equal(okuma.kart,false,'kurulum kartı çıkmamalı');assert(okuma.said[0].voice===null);
 ok('Hizbü\'l-Vikâye Arapça bendi ar-SA ile okunuyor, «ses bulunamadı» kartı çıkmıyor',okuma);
 await p.evaluate(()=>{try{window.SukunHizbArapca.stop()}catch(_){}});
 const hata=await p.evaluate(()=>{const u=new SpeechSynthesisUtterance('x');u.voice=window.SukunVoiceCatalog.resolve('ar');const e=new Event('error');Object.defineProperty(e,'error',{value:'language-unavailable'});u.dispatchEvent(e);
   return{snap:window.SukunLangVoice.snapshot(),ar:window.SukunVoiceCatalog.resolve('ar'),has:window.SukunDeviceVoice.has('ar')}});
 assert.equal(hata.snap.failed,true);assert.equal(hata.ar,null);assert.equal(hata.has,false);
 ok('Motor Arapçayı okuyamazsa dil kodu sesi geri çekiliyor; kurulum akışı yeniden devreye giriyor',hata);
 assert.deepEqual(f.errors,[]);
}catch(e){report.fatal=String(e&&e.stack||e);}
finally{try{await f?.close()}catch(_){}report.passed=report.checks.length;report.total=report.checks.length;fs.writeFileSync(out,JSON.stringify(report,null,1));console.log(JSON.stringify({passed:report.checks.length,fatal:report.fatal?.slice(0,900)}));process.exitCode=report.fatal?1:0;}})();
