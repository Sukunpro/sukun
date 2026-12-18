'use strict';
// r1363: AI desteği anahtar sormadan çalışır. Varsayılan «Sükûn AI» = Pollinations anahtarsız hattı
// (text.pollinations.ai/openai, openai-fast). CSP bu adrese izin verir; istek kimlik bilgisi taşımaz.
// Ağ yanıtı yerelde taklit edilir; gerçek sağlayıcıya istek gitmez.
const path=require('path'),fs=require('fs'),assert=require('assert/strict');
const root=path.resolve(process.argv[2]||'.'),out=path.resolve(process.argv[3]||'/tmp/r1363/report.json');
const {fixture}=require(path.join(root,'tests/r1064/browser-fixture.cjs'));
fs.mkdirSync(path.dirname(out),{recursive:true});
const report={checks:[],limitations:['Pollinations yanıtı sentetik; gerçek hız/kota ölçülmez.']};
const ok=(n,e)=>report.checks.push({name:n,passed:true,evidence:e});
(async()=>{const f=await fixture(root,{width:411,height:860,hasTouch:true,seed:{'sukun.onboardSeen':'1','sukun.obDone':'1'}});const p=f.page;try{
 const istekler=[],dialoglar=[];let durum=200;
 p.on('dialog',d=>{dialoglar.push(d.message());d.accept()});
 await p.route('https://text.pollinations.ai/**',async route=>{const r=route.request();
  if(r.method()==='OPTIONS')return route.fulfill({status:204,headers:{'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'content-type','Access-Control-Allow-Methods':'POST'}});
  istekler.push({url:r.url(),headers:r.headers(),body:JSON.parse(r.postData()||'{}')});
  await route.fulfill({status:durum,headers:{'Access-Control-Allow-Origin':'*','Content-Type':'application/json'},body:JSON.stringify(durum===200?{choices:[{message:{content:'Kalbin sükûnete ersin. (sentetik yanıt)'}}]}:{error:{message:'busy'}})});
 });
 await p.evaluate(()=>{window.obClose?.();document.getElementById('dcClose')?.click()});
 const hazir=await p.evaluate(()=>({sel:SukunAIRouter.hasSelectedKey(),pref:SukunAIRouter.snapshot().preferred,order:[...SukunAIRouter.ORDER]}));
 assert.equal(hazir.sel,true);assert.equal(hazir.pref,'auto');assert.equal(hazir.order[0],'pollinations');
 ok('Anahtar girilmeden AI hazır; otomatik seçim Sükûn AI',hazir);
 // Tefekkür reçetesi → «Daha derin açıklama (AI)»
 await p.evaluate(()=>{rxShow('kaygılıyım, huzur istiyorum')});await p.waitForTimeout(400);
 await p.evaluate(()=>document.querySelector('#rxResult [data-rxai]').click());
 await p.waitForFunction(()=>/sentetik yanıt/.test(document.querySelector('#rxResult .rxAIText')?.textContent||''),null,{timeout:15000});
 const kutu=await p.evaluate(()=>({kaynak:document.querySelector('#rxResult .rxAIProvider')?.textContent,ayar:!!document.getElementById('r941AISettings')?.open}));
 assert.equal(istekler.length,1);const q=istekler[0];
 assert.equal(q.url,'https://text.pollinations.ai/openai/chat/completions');
 assert(!q.headers.authorization&&!q.headers.cookie,JSON.stringify(q.headers));
 assert.equal(q.body.model,'openai-fast');
 const n=q.body.messages.reduce((a,m)=>a+String(m.content).length,0);assert(n<=16000,String(n));
 assert.match(kutu.kaynak,/Sükûn AI · openai-fast/);assert.equal(kutu.ayar,false);
 assert.equal(dialoglar.length,1);assert.match(dialoglar[0],/text\.pollinations\.ai/);
 ok('«Daha derin açıklama» anahtar sormadan Sükûn AI yanıtını gösteriyor; CSP izin veriyor, kimlik bilgisi gitmiyor',{kaynak:kutu.kaynak,karakter:n,onay:dialoglar[0]});
 // Yoğunluk: ayar penceresi açılmaz, dostça uyarı
 durum=429;dialoglar.length=0;
 await p.evaluate(()=>document.querySelector('#rxResult [data-rxai]').click());
 await p.waitForFunction(()=>!document.querySelector('#rxResult .rxAIload'),null,{timeout:15000});await p.waitForTimeout(300);
 const yogun=await p.evaluate(()=>({ayar:!!document.getElementById('r941AISettings')?.open,hint:document.querySelector('#rxResult .rxAIHint')?.textContent||''}));
 assert.equal(yogun.ayar,false,JSON.stringify(yogun));assert.equal(istekler.length,2);
 ok('Ücretsiz hat yoğunsa anahtar penceresi açılmıyor',yogun);
 // Ayarlar penceresi: yeni seçenekler, TR ve EN metin
 await p.evaluate(()=>SukunAIRouter.openSettings());await p.waitForTimeout(300);
 const ayar=await p.evaluate(()=>({opts:[...document.querySelectorAll('#aiPreferred option')].map(o=>o.value+'='+o.textContent),metin:document.querySelector('#aiProvidersBox p')?.textContent,
  en:[I18N.D['Otomatik · ücretsiz Sükûn AI'],I18N.D['Ücretsiz AI şu an yoğun; biraz sonra yeniden dene.']]}));
 assert.equal(ayar.opts[0],'auto=Otomatik · ücretsiz Sükûn AI');assert(ayar.opts.includes('pollinations=Sükûn AI · yalnız ücretsiz hat'));
 assert.match(ayar.metin,/anahtar istemez/);assert(ayar.en.every(Boolean),JSON.stringify(ayar.en));
 ok('AI bağlantıları penceresi Sükûn AI varsayılanını gösteriyor; çeviriler var',ayar);
 const ev=f.evidence();assert.deepEqual(ev.pageErrors,[]);
 assert(!ev.consoleErrors.some(m=>/Content Security Policy|pollinations/i.test(m)),JSON.stringify(ev.consoleErrors));
 ok('Sayfa hatası ve CSP ihlali yok',{console:ev.consoleErrors.length});
 report.passed=report.checks.length;report.total=report.checks.length;fs.writeFileSync(out,JSON.stringify(report,null,1));console.log(JSON.stringify({passed:report.passed,total:report.total}));
}catch(e){report.error=String(e.stack||e);fs.writeFileSync(out,JSON.stringify(report,null,1));console.error(e);process.exitCode=1}finally{await f.close()}})();
