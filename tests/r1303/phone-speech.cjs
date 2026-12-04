'use strict';
// r1303: Android konuşma köprüsü — sayfa standart speechSynthesis'i kullanır, ses telefonun
// bütün motorlarındaki yüklü seslerden (ör. Google'daki Arapça) çalınır.
const fs=require('fs'),path=require('path'),assert=require('assert/strict');
const {chromium}=require('playwright');
const root=path.resolve(process.argv[2]||'.'),out=path.resolve(process.argv[3]||'/tmp/r1303/report.json');
fs.mkdirSync(path.dirname(out),{recursive:true});
const src=fs.readFileSync(path.join(root,'android/web/speech-android.js'),'utf8').replace("location.origin !== 'https://appassets.androidplatform.net' || ","");
const shell=fs.readFileSync(path.join(root,'android/web/android_shell.py'),'utf8');
const java=fs.readFileSync(path.join(root,'android/src/tr/sukun/cevrimdisi/SpeechChannel.java'),'utf8');
const main=fs.readFileSync(path.join(root,'android/src/tr/sukun/cevrimdisi/MainActivity.java'),'utf8');
const manifest=fs.readFileSync(path.join(root,'android/AndroidManifest.xml'),'utf8');
const report={checks:[]};const ok=(n,e)=>report.checks.push({name:n,passed:true,evidence:e});
(async()=>{let b;try{
 assert(shell.includes('<script id="sukun-android-speech">'));assert(manifest.includes('android.intent.action.TTS_SERVICE'));
 assert(/speech\.connect\(view\)/.test(main)&&/speech\.disconnected\(\)/.test(main)&&/speech\.close\(\)/.test(main));
 assert(java.includes('isNetworkConnectionRequired')&&java.includes('KEY_FEATURE_NOT_INSTALLED')&&java.includes('getEngines'));
 ok('kabuk, manifest ve kanal bağlantısı');
 b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});const p=await b.newPage();
 await p.goto('about:blank');await p.addScriptTag({content:src});
 const r=await p.evaluate(async()=>{
  const wait=ms=>new Promise(r=>setTimeout(r,ms)),log=[];
  const ch=new MessageChannel();let activeId=null;
  ch.port1.onmessage=e=>{const m=JSON.parse(e.data);log.push(m.type+(m.voice?':'+m.voice:'')+(m.lang?':'+m.lang:''));
   if(m.type==='voices')ch.port1.postMessage(JSON.stringify({type:'voices',voices:[{id:'com.samsung.SMT|tr',name:'Samsung · Türkçe',lang:'tr-TR',engine:'com.samsung.SMT',default:true},{id:'com.google.android.tts|ar-xa',name:'Google · Arapça',lang:'ar-XA',engine:'com.google.android.tts',default:false}]}));
   if(m.type==='speak'){activeId=m.id;setTimeout(()=>{ch.port1.postMessage(JSON.stringify({type:'start',id:m.id}));setTimeout(()=>{if(activeId===m.id){activeId=null;ch.port1.postMessage(JSON.stringify({type:'end',id:m.id}))}},40)},5)}
   if(m.type==='cancel'&&activeId){const id=activeId;activeId=null;ch.port1.postMessage(JSON.stringify({type:'error',id,error:'interrupted'}))}};
  let changed=0;speechSynthesis.addEventListener('voiceschanged',()=>changed++);
  window.dispatchEvent(new MessageEvent('message',{data:'sukun-speech-v1',ports:[ch.port2]}));
  await wait(80);
  const voices=speechSynthesis.getVoices().map(v=>v.lang+'|'+v.localService);
  const ar=speechSynthesis.getVoices().find(v=>/^ar/.test(v.lang));
  const ev=[];const u1=new SpeechSynthesisUtterance('بِسْمِ اللهِ');u1.lang='ar-SA';u1.voice=ar;u1.onstart=()=>ev.push('s1');u1.onend=()=>ev.push('e1');
  const u2=new SpeechSynthesisUtterance('Bismillâh');u2.lang='tr-TR';u2.addEventListener('end',()=>ev.push('e2'));
  speechSynthesis.speak(u1);speechSynthesis.speak(u2);const sp=speechSynthesis.speaking;
  await wait(250);
  const u3=new SpeechSynthesisUtterance('uzun');u3.onerror=e=>ev.push('x3:'+e.error);speechSynthesis.speak(u3);await wait(15);speechSynthesis.cancel();await wait(60);
  const u4=new SpeechSynthesisUtterance('devam');u4.onend=()=>ev.push('e4');speechSynthesis.speak(u4);await wait(12);speechSynthesis.pause();await wait(60);const pausedSpeaking=speechSynthesis.speaking;speechSynthesis.resume();await wait(120);
  return {changed,voices,ev,sp,log,pausedSpeaking,snap:SukunPhoneSpeech.snapshot()};
 });
 assert(r.changed>=1);assert.deepEqual(r.voices,['tr-TR|true','ar-XA|true']);
 ok('telefon sesleri listelenir (Google Arapça dahil), voiceschanged',r.voices);
 assert(r.log.includes('speak:com.google.android.tts|ar-xa:ar-SA'));assert(r.log.includes('speak:tr-TR'));
 assert.deepEqual(r.ev.slice(0,3),['s1','e1','e2']);assert(r.sp);
 ok('Arapça seçilen motorla, sırayla ve olaylarla okunur',r.ev);
 assert(r.ev.includes('x3:canceled'));ok('cancel bekleyen ve çalanı iptal eder');
 assert(r.ev.includes('e4')&&r.pausedSpeaking===false);ok('duraklat/sürdür aynı cümleyi yeniden okur');
}catch(e){report.fatal=e.stack;process.exitCode=1}finally{if(b)await b.close();report.total=report.checks.length;report.allPassed=!report.fatal;fs.writeFileSync(out,JSON.stringify(report,null,2));console.log(JSON.stringify({total:report.total,allPassed:report.allPassed,fatal:report.fatal?.slice(0,600)}))}})();
