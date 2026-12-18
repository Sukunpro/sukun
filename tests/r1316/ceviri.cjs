'use strict';
// r1316: eksik İngilizce çeviriler — okuma kartı, ayar özeti, Devrü'l-A'lâ, Celcelûtiye, kendi kayıt;
// Arapça/okunuş korunur; Türkçeye dönüş kayıpsız.
const path=require('path'),fs=require('fs'),assert=require('assert/strict');
const root=path.resolve(process.argv[2]||'.'),out=path.resolve(process.argv[3]||'/tmp/r1316/report.json');
const {fixture}=require(path.join(root,'tests/r1064/browser-fixture.cjs'));
fs.mkdirSync(path.dirname(out),{recursive:true});
const report={checks:[],limitations:['Disposable Chromium. No physical Android.']};
const ok=(name,evidence)=>report.checks.push({name,passed:true,evidence});let f;
(async()=>{try{
 f=await fixture(root,{width:390,height:852,seed:{'sukun.onboardSeen':'1','sukun.obDone':'1','sukun.r920.focus':'0'}});const p=f.page;
 await p.evaluate(()=>{window.obClose?.();document.getElementById('dcClose')?.click();I18N.set('en');});await p.waitForTimeout(500);
 await p.evaluate(()=>window.SukunDiscoveryR1158?.open?.('okumalar',document.querySelector('[data-discovery=okumalar]')));await p.waitForTimeout(500);
 await p.evaluate(()=>{for(const id of ['surah-tarik','hzvBox','celBox'])document.getElementById(id).open=true});await p.waitForTimeout(1600);
 const en=await p.evaluate(()=>{const q=s=>document.querySelector(s);const tx=s=>q(s)?.textContent.trim().replace(/\s+/g,' ');return{
  cips:[...document.querySelectorAll('#surah-tarik .r1315Kart [data-cip]')].filter(b=>!b.hidden).map(b=>b.textContent),oku:tx('#surah-tarik .r1315Oku'),
  oz:tx('#surah-tarik .r1315AyarOz'),hzaCips:[...document.querySelectorAll('#hzaPanel .r1315CipSec [data-deger]')].map(b=>b.textContent),
  hzaNote:tx('#hzvDevrulAlaSources > div'),riv:tx('#hzaPanel .hzaRivayet summary'),kk:tx('#hzaList .kkBar[data-kk="dua:vikayeAr:0"] [data-kk-a="rec"]'),kkAria:document.querySelector('#hzaList .kkBar[data-kk="dua:vikayeAr:0"] [data-kk-a="rec"]')?.getAttribute('aria-label')||'',
  cel:tx('#celBox > summary'),celNext:tx('#celBox .r1300Rep')||'yok',
  okAr:q('#hzaList .hzaRow .hzaOk')?.textContent.slice(0,25),ar:q('#hzaList .hzaRow .hzaAr')?.textContent.slice(0,10),
  yon:tx('#hzvBox .zYonerge b')}});
 assert.deepEqual(en.cips,['Arabic','Meaning','Transliteration + Meaning']);assert.equal(en.oku,'▶ Read');
 if(!/^⚙?\s*Verse 1 · Repeat off · Continue to next verse on$/.test(en.oz)){const dbg=await p.evaluate(()=>{const s=document.querySelector('#surah-tarik .r1315AyarOz');const n=s.firstChild;return{lang:I18N.lang,o:n?.__o,r:n?.__i18nRendered,v:n?.nodeValue,skip:I18N.skip(s),look:I18N.look(s.textContent),kids:s.childNodes.length}});assert.fail(JSON.stringify(dbg)+JSON.stringify(f.errors).slice(0,600))}
 assert.deepEqual(en.hzaCips,['Arabic','Transliteration','Meaning','Arabic + meaning','My recording']);
 assert(/original Arabic text/.test(en.hzaNote)&&/Why are there two different texts/.test(en.riv),JSON.stringify(en));
 /* r1339: satır düğmeleri yalnız simge; anlam erişilebilir adda */assert.equal(en.kk,'🎙',JSON.stringify(en));assert(/record/i.test(en.kkAria),JSON.stringify(en));assert(/Jaljalutiyya Ode/.test(en.cel),JSON.stringify(en));assert(/Continue to the next couplet automatically/.test(en.celNext),en.celNext);
 assert(/^Bismillâhirrahmânirrahîm/.test(en.okAr),'okunuş çevrilmez');assert(/[؀-ۿ]/.test(en.ar));
 assert(/different narration/.test(en.yon),en.yon);
 ok('İngilizce: kart, ayar özeti, Devrü\'l-A\'lâ, Celcelûtiye ve kendi kayıt düğmeleri çevrilir; Arapça ve okunuş korunur',en);
 await p.evaluate(()=>I18N.set('tr'));await p.waitForTimeout(400);
 const tr=await p.evaluate(()=>({oku:document.querySelector('#surah-tarik .r1315Oku').textContent.trim(),oz:document.querySelector('#surah-tarik .r1315AyarOz').textContent.trim(),kk:document.querySelector('#hzaList .kkBar[data-kk="dua:vikayeAr:0"] [data-kk-a="rec"]').textContent.trim(),cip:document.querySelector('#hzaPanel .r1315CipSec [data-deger="ok"]').textContent}));
 assert.deepEqual(tr,{oku:'▶ Oku',oz:'Âyet 1 · Tekrar kapalı · Sonraki âyete geç açık',kk:'🎙',cip:'Okunuş'});
 ok('Türkçeye dönüş kayıpsız',tr);
 // Kapı beyanı İngilizce
 await p.evaluate(()=>{I18N.set('en');SukunBerhetGate.open({fullAnimation:false})});await p.waitForTimeout(400);
 await p.locator('#sbgKnock').click();await p.waitForFunction(()=>SukunBerhetGate.snapshot().phase==='challenge',null,{timeout:12000});
 const gate=await p.evaluate(()=>document.getElementById('sbgKabulMetin')?.textContent||'');
 assert(/accomplished guide/.test(gate)&&/responsibility/.test(gate),gate.slice(0,120));
 ok('Kapıdaki sorumluluk beyanı İngilizce',{len:gate.length});
 assert.deepEqual(f.errors,[]);
}catch(e){report.fatal=e.stack;process.exitCode=1}finally{if(f)await f.close();report.total=report.checks.length;report.allPassed=!report.fatal;fs.writeFileSync(out,JSON.stringify(report,null,2));console.log(JSON.stringify({total:report.total,allPassed:report.allPassed,fatal:report.fatal?.slice(0,900)}))}})();
