'use strict';
// r1343: Kilit ekranında (sayfa gizli) telefon sesiyle okuma zinciri durmaz: cümle bitince okuyucunun
// kısa «sıradakini oku» beklemesi zamanlayıcı kısıtlamasına takılmadan hemen çalışır. Ekran açıkken davranış aynı;
// kendini yeniden kuran kısa döngü sayfayı kilitlemez; uzun bekleme (gözcü) dokunulmaz.
const fs=require('fs'),path=require('path'),assert=require('assert/strict');
const {chromium}=require('playwright');
const root=path.resolve(process.argv[2]||'.'),out=path.resolve(process.argv[3]||'/tmp/r1343/report.json');
fs.mkdirSync(path.dirname(out),{recursive:true});
const src=fs.readFileSync(path.join(root,'android/web/speech-android.js'),'utf8').replace("location.origin !== 'https://appassets.androidplatform.net' || ","");
const report={checks:[]};const ok=(n,e)=>report.checks.push({name:n,passed:true,evidence:e});
(async()=>{let b;try{
 b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});const p=await b.newPage();
 await p.goto('about:blank');
 await p.addInitScript(()=>{window.__gizli=false;Object.defineProperty(Document.prototype,'hidden',{configurable:true,get(){return window.__gizli}});Object.defineProperty(Document.prototype,'visibilityState',{configurable:true,get(){return window.__gizli?'hidden':'visible'}});});
 await p.reload();await p.addScriptTag({content:src});
 const r=await p.evaluate(async()=>{
  const wait=ms=>new Promise(r=>setTimeout(r,ms));
  // Gerçek kısılmayı taklit: gizliyken sayfanın kendi kısa zamanlayıcıları 5 sn gecikir.
  const ST=window.setTimeout;
  const ch=new MessageChannel();
  ch.port1.onmessage=e=>{const m=JSON.parse(e.data);
   if(m.type==='voices')ch.port1.postMessage(JSON.stringify({type:'voices',voices:[{id:'g|ar',name:'Google · Arapça',lang:'ar-XA',engine:'g',default:true}]}));
   if(m.type==='speak'){ST(()=>{ch.port1.postMessage(JSON.stringify({type:'start',id:m.id}));ST(()=>ch.port1.postMessage(JSON.stringify({type:'end',id:m.id})),20)},5)}};
  window.dispatchEvent(new MessageEvent('message',{data:'sukun-speech-v1',ports:[ch.port2]}));
  await wait(60);
  // Hizbü'l-Vikâye gibi bir okuyucu: cümle bitince 300 ms sonra sıradakini okur, gözcü 9 sn.
  async function zincir(gizli){
   window.__gizli=gizli;const okunan=[];let i=0,gozcuCalisti=false;const t0=performance.now();
   const kisitli=window.setTimeout;
   await new Promise(done=>{
    const oku=()=>{if(i>=4)return done();const u=new SpeechSynthesisUtterance('bent '+i);const g=setTimeout(()=>{gozcuCalisti=true},9000);
     u.onend=()=>{clearTimeout(g);okunan.push(i);i++;
      // sayfa gizliyken tarayıcı bunu geciktirir; köprü yoksa 5 sn bekler
      const t=setTimeout(oku,300);if(gizli&&t>0){clearTimeout(t);ST(oku,5000)}};
     speechSynthesis.speak(u)};
    oku();
   });
   return{okunan,ms:Math.round(performance.now()-t0),gozcuCalisti,setTimeoutGeri:window.setTimeout===kisitli};
  }
  const acik=await zincir(false);
  const kilit=await zincir(true);
  // Kendini yeniden kuran kısa döngü kilitlemez: en fazla 12 hemen çalışır, sonra normal zamanlayıcı.
  window.__gizli=true;let dongu=0;
  await new Promise(done=>{const u=new SpeechSynthesisUtterance('x');u.onend=()=>{const f=()=>{dongu++;if(dongu<40)setTimeout(f,10);else done()};f()};speechSynthesis.speak(u)});
  window.__gizli=false;
  return{acik,kilit,dongu,snap:SukunPhoneSpeech.snapshot(),geri:window.setTimeout===ST};
 });
 assert.deepEqual(r.acik.okunan,[0,1,2,3]);assert(r.acik.ms>=900,'ekran açıkken 300 ms bekleme korunur '+r.acik.ms);
 ok('Ekran açıkken okuyucunun beklemesi aynen (≈300 ms × 3)',r.acik);
 assert.deepEqual(r.kilit.okunan,[0,1,2,3]);assert(r.kilit.ms<2500,'kilitte zincir beklemeden sürmeli '+r.kilit.ms);assert.equal(r.kilit.gozcuCalisti,false);
 ok('Kilit ekranında cümle bitince sıradaki hemen okunur; uzun gözcü zamanlayıcısı dokunulmaz',r.kilit);
 assert.equal(r.dongu,40);assert(r.geri,'sayfanın zamanlayıcıları geri gelir');assert(r.snap.hiddenRelays>=4);
 ok('Kısa döngü sayfayı kilitlemez; zamanlayıcılar eski hâline döner',{dongu:r.dongu,hiddenRelays:r.snap.hiddenRelays});
}catch(e){report.fatal=e.stack;process.exitCode=1}finally{if(b)await b.close();report.total=report.checks.length;report.allPassed=!report.fatal;fs.writeFileSync(out,JSON.stringify(report,null,2));console.log(JSON.stringify({total:report.total,allPassed:report.allPassed,fatal:report.fatal?.slice(0,900)}))}})();
