'use strict';
// r1344: Telefon sesiyle okuma sürerken sayfa gizliyse (kilit / başka uygulama) çok alçak ve çok pes bir ton
// sayfayı «ses çalıyor» tutar; ekran açıkken, duraklatınca, durdurunca ve okuma 8 sn susunca ton kapanır.
const fs=require('fs'),path=require('path'),assert=require('assert/strict');
const {chromium}=require('playwright');
const root=path.resolve(process.argv[2]||'.'),out=path.resolve(process.argv[3]||'/tmp/r1344/report.json');
fs.mkdirSync(path.dirname(out),{recursive:true});
const src=fs.readFileSync(path.join(root,'android/web/speech-android.js'),'utf8').replace("location.origin !== 'https://appassets.androidplatform.net' || ","");
const report={checks:[]};const ok=(n,e)=>report.checks.push({name:n,passed:true,evidence:e});
(async()=>{let b;try{
 b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox','--autoplay-policy=no-user-gesture-required']});const p=await b.newPage();
 await p.addInitScript(()=>{window.__gizli=false;Object.defineProperty(Document.prototype,'hidden',{configurable:true,get(){return window.__gizli}});Object.defineProperty(Document.prototype,'visibilityState',{configurable:true,get(){return window.__gizli?'hidden':'visible'}});});
 await p.goto('about:blank');await p.addScriptTag({content:src});
 const r=await p.evaluate(async()=>{
  const wait=ms=>new Promise(r=>setTimeout(r,ms));const ST=window.setTimeout;
  const ch=new MessageChannel();
  ch.port1.onmessage=e=>{const m=JSON.parse(e.data);
   if(m.type==='voices')ch.port1.postMessage(JSON.stringify({type:'voices',voices:[{id:'g|ar',name:'Google · Arapça',lang:'ar-XA',engine:'g',default:true}]}));
   if(m.type==='speak'){ST(()=>{ch.port1.postMessage(JSON.stringify({type:'start',id:m.id}));ST(()=>ch.port1.postMessage(JSON.stringify({type:'end',id:m.id})),400)},5)}};
  window.dispatchEvent(new MessageEvent('message',{data:'sukun-speech-v1',ports:[ch.port2]}));
  await wait(60);const snap=()=>SukunPhoneSpeech.snapshot();const vis=v=>{window.__gizli=!v;document.dispatchEvent(new Event('visibilitychange'))};
  const o={};
  speechSynthesis.speak(new SpeechSynthesisUtterance('açık'));await wait(100);o.acikKonusurken=snap().awake;
  vis(false);await wait(100);o.gizliKonusurken=snap().awake;o.hz=snap().awakeHz;o.gain=snap().awakeGain;
  await wait(500);o.bitinceHemenKapanmaz=snap().awake;
  vis(true);await wait(60);o.ekranAcilinca=snap().awake;
  vis(false);await wait(60);o.yenidenGizli=snap().awake;
  speechSynthesis.speak(new SpeechSynthesisUtterance('uzun'));await wait(100);speechSynthesis.pause();await wait(60);o.duraklatinca=snap().awake;
  speechSynthesis.resume();await wait(100);o.surdurunce=snap().awake;
  speechSynthesis.cancel();await wait(60);o.durdurunca=snap().awake;
  speechSynthesis.speak(new SpeechSynthesisUtterance('son'));await wait(600);o.sonBent=snap().awake;
  await wait(10500);o.sekizSnSonra=snap().awake;o.starts=snap().awakeStarts;
  return o;
 });
 assert.equal(r.acikKonusurken,false);ok('Ekran açıkken ton çalmaz',r);
 assert.equal(r.gizliKonusurken,true);assert(r.hz<=30&&r.gain<=0.002);ok('Gizli sayfada okuma sürerken ton açık (24 Hz, ≈ −58 dBFS)',{hz:r.hz,gain:r.gain});
 assert.equal(r.bitinceHemenKapanmaz,true);ok('Bentler arası boşlukta açık kalır',null);
 assert.equal(r.ekranAcilinca,false);assert.equal(r.yenidenGizli,true);ok('Ekran açılınca kapanır, gizlenince yeniden açılır',null);
 assert.equal(r.duraklatinca,false);assert.equal(r.surdurunce,true);assert.equal(r.durdurunca,false);ok('Duraklat ve Durdur tonu kapatır; Devam yeniden açar',null);
 assert.equal(r.sonBent,true);assert.equal(r.sekizSnSonra,false);ok('Okuma 8 sn susunca ton kendiliğinden kapanır',{starts:r.starts});
}catch(e){report.fatal=e.stack;process.exitCode=1}finally{if(b)await b.close();report.total=report.checks.length;report.allPassed=!report.fatal;fs.writeFileSync(out,JSON.stringify(report,null,2));console.log(JSON.stringify({total:report.total,allPassed:report.allPassed,fatal:report.fatal?.slice(0,900)}))}})();
