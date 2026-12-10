'use strict';
// r1341: Okumalar kartları tek düzen (onaylı önizleme): simge madalyonu · ortalı başlık + açıklama + rozet · ok;
// yazı kesilmez/taşmaz; sûrelerde âyet sayısı alt satırda; Salavât simgesi cami; Hz./(s.a.v.)/(a.s.) açık yazım;
// Celcelûtiye satırları «1. Beyit»; Feraset düzenlenirken düğmeler başlığa binmez.
const path=require('path'),fs=require('fs'),assert=require('assert/strict');
const root=path.resolve(process.argv[2]||'.'),out=path.resolve(process.argv[3]||'/tmp/r1341/report.json');
const {fixture}=require(path.join(root,'tests/r1064/browser-fixture.cjs'));
fs.mkdirSync(path.dirname(out),{recursive:true});
const report={checks:[],limitations:['Disposable Chromium with the controlled speech fixture at 360 px; real phone fonts can differ slightly.']};
const ok=(n,e)=>report.checks.push({name:n,passed:true,evidence:e});let f;
(async()=>{try{
 const src=fs.readFileSync(path.join(root,'nero.html'),'utf8');
 assert(!/M12 2v3m-3 0h6/.test(src),'eski haçlı simge kalmış');assert(/"quran":/.test(src));
 assert(!/Hz\.\s?(Muhammed|Ali|Îsâ|Ömer|Peygamber)/.test(src));assert(!src.includes('(s.a.v.)'));assert(!src.includes('(a.s.)'));
 assert(src.includes('Hazreti Muhammed'));assert(src.includes('(sallallâhu aleyhi ve sellem)'));assert(src.includes('(aleyhisselâm)'));assert(src.includes('30–40 Hz. Bunlar'));
 for(const fn of ['assets/runtime/nefs-data-r948.js','assets/runtime/tekke-journey-r993.js','assets/runtime/surah-data-r1250.js']){const t=fs.readFileSync(path.join(root,fn),'utf8');assert(!/Hz\.\s?[A-ZÇĞİÖŞÜÂÎÛ]/.test(t),fn)}
 ok('Metinler: Hazreti, (sallallâhu aleyhi ve sellem), (aleyhisselâm); frekans birimi «Hz.» korunur; cami simgesinde haç yok',null);

 f=await fixture(root,{width:360,height:780,seed:{'sukun.onboardSeen':'1','sukun.obDone':'1','sukun.r920.focus':'0'}});const p=f.page;
 await p.evaluate(()=>{window.obClose?.();document.getElementById('dcClose')?.click();KLT_KABUL();SukunTabOwner.run('manual',()=>SukunSessionState.command('select',{mode:'berhet',index:0,journeyKind:'single'}),{prime:false,releaseAfter:true});});
 await p.waitForFunction(()=>document.documentElement.dataset.r1074Theme==='berhet',null,{timeout:10000});
 await p.locator('.tab[data-t="zkr"]').click();await p.waitForTimeout(300);
 await p.evaluate(()=>{SukunPracticeUI.openSection('zmgOkumalar',{reveal:false});document.getElementById('zmgOkumalar').open=true;window.__r1064SpeechFixture?.setAuto?.(false)});
 await p.waitForFunction(()=>document.querySelector('#surah-tarik>summary[data-r1341-satir]')&&document.querySelector('#dhBox>summary[data-r1341-satir]'),null,{timeout:15000});await p.waitForTimeout(1200);

 const kart=await p.evaluate(()=>[...document.querySelectorAll('#zmgOkumalar .zMegaBody>details>summary[data-r1288-jewel]')].filter(s=>s.getClientRects().length).map(s=>{
  const r=s.getBoundingClientRect(),c=getComputedStyle(s),ic=s.querySelector(':scope>.ico'),t=s.querySelector(':scope>.r1299T');
  const ir=ic?.getBoundingClientRect(),tr=t?.getBoundingClientRect();
  const kids=[...s.children].filter(k=>k.getClientRects().length&&getComputedStyle(k).display!=='none');
  const tasma=kids.filter(k=>{const b=k.getBoundingClientRect();return b.left<r.left-.5||b.right>r.right+.5||b.top<r.top-.5||b.bottom>r.bottom+.5}).map(k=>k.className);
  const metin=kids.filter(k=>k!==ic);const top=Math.min(...metin.map(k=>k.getBoundingClientRect().top)),bot=Math.max(...metin.map(k=>k.getBoundingClientRect().bottom));
  return{id:s.parentElement.id,display:c.display,svg:!!ic?.querySelector('svg'),kesik:kids.some(k=>k.scrollWidth>k.clientWidth+1&&getComputedStyle(k).overflow!=='visible'),ellipsis:kids.filter(k=>getComputedStyle(k).textOverflow==='ellipsis'&&k.scrollWidth>k.clientWidth+1).length,tasma,
   ortaT:tr?Math.round(Math.abs((tr.left+tr.right)/2-(r.left+r.right)/2)):null,icoHiza:ir?Math.round(Math.abs((ir.top+ir.bottom)/2-(top+bot)/2)):null,icoIc:ir?[Math.round(ir.left-r.left)]:null,font:t?getComputedStyle(t).fontSize:null}}));
 assert(kart.length>=12,JSON.stringify(kart.map(k=>k.id)));
 for(const k of kart){assert.equal(k.display,'grid',k.id);assert(k.svg,k.id+' simge');assert.equal(k.ellipsis,0,k.id+' kesik');assert.deepEqual(k.tasma,[],k.id+' taşma');assert(k.ortaT<=4,k.id+' başlık ortada değil '+k.ortaT);assert(k.icoHiza<=4,k.id+' simge hizası '+k.icoHiza);assert.equal(k.font,'15.5px',k.id)}
 ok('Her Okumalar kartı: simge madalyonu, ortalı başlık, kesik/taşma yok, simge yazı bloğuyla dikeyde hizalı',kart);

 const sure=await p.evaluate(()=>['r1064YasinBox','surah-abese','surah-tarik'].map(id=>{const s=document.querySelector('#'+id+'>summary');return{id,t:s.querySelector('.r1299T')?.textContent,sub:s.querySelector('.r1299Sub')?.innerText,tc:s.textContent,ico:s.querySelector('.ico')?.dataset.ico}}));
 assert.deepEqual(sure.map(x=>[x.t,x.sub,x.ico]),[['Yâsîn sûresi','83 âyet','quran'],['Abese Sûresi','42 âyet','quran'],['Târık Sûresi','17 âyet','quran']]);
 for(const x of sure)assert(/ · \d+ âyet$/.test(x.tc),'metin aynen korunur '+x.tc);
 ok('Sûre kartlarında Kur\'ân simgesi; âyet sayısı alt satırda; özgün metin aynen korunur',sure);

 // Yeniden çizimde (okuma durumu değişince) yapı bozulmaz
 await p.evaluate(()=>window.dispatchEvent(new Event('sukun:languagechange')));await p.waitForTimeout(600);
 const tekrar=await p.evaluate(()=>document.querySelector('#surah-abese>summary .r1299Sub')?.innerText);assert.equal(tekrar,'42 âyet');
 const dh=await p.evaluate(()=>document.querySelector('#dhBox>summary>.ico')?.innerHTML||'');assert(!dh.includes('M12 2v3'));assert(dh.includes('M12.6 1.3'));
 ok('Salavât-ı Şerife simgesi hilalli cami',null);

 // Celcelûtiye «1. Beyit»
 await p.evaluate(()=>{const c=document.getElementById('celBox');c.open=true});await p.waitForFunction(()=>document.querySelector('#celList .celHead .sn'),null,{timeout:8000});
 const sn=await p.evaluate(()=>[...document.querySelectorAll('#celList .celHead .sn')].slice(0,2).map(x=>x.textContent.trim()));
 assert.deepEqual(sn,['1. Beyit','2. Beyit']);ok('Celcelûtiye satırları «1. Beyit»',sn);

 // Feraset düzenleme: düğmeler başlığın altında, üst üste binmez
 await p.evaluate(()=>{document.getElementById('ferasetBox').open=true});
 await p.waitForFunction(()=>document.querySelector('#zmgOkumalar .feraset-section .feraset-controls [data-r1339-sira="3"]'),null,{timeout:10000});
 await p.evaluate(()=>{const b=document.querySelector('#zmgOkumalar .feraset-section .feraset-controls [data-r1339-sira="3"]');b.closest('.feraset-section').id='r1341FerTest';b.click()});await p.waitForFunction(()=>document.getElementById('r1341FerTest').hasAttribute('data-r1341-duzen'),null,{timeout:3000}).catch(()=>{});await p.waitForTimeout(200);
 const fer=await p.evaluate(()=>{const s=document.getElementById('r1341FerTest');const h=s.querySelector('h3').getBoundingClientRect();const bs=[...s.querySelectorAll('.feraset-controls>button')].filter(b=>b.getClientRects().length).map(b=>{const r=b.getBoundingClientRect();return{t:b.textContent.trim(),top:r.top,bottom:r.bottom,left:r.left,right:r.right}});return{duzen:s.hasAttribute('data-r1341-duzen'),h:{bottom:h.bottom,right:h.right,width:h.width},bs}});
 if(!fer.duzen)fer.dbg=await p.evaluate(()=>{const s=document.getElementById('r1341FerTest');let er=null;try{SukunOkumaDili.kart()}catch(e){er=String(e)}return{er,after:s.hasAttribute('data-r1341-duzen'),q:!!s.querySelector(':scope>textarea:not([hidden])'),par:s.querySelector('textarea').parentElement.className,ta:[...s.querySelectorAll('textarea')].map(t=>t.hidden),bs:[...s.querySelectorAll('.feraset-controls>button')].map(b=>b.textContent+'|'+b.hidden+'|'+(b.dataset.r1339Sira||''))}});assert.equal(fer.duzen,true,JSON.stringify(fer.dbg));assert(fer.h.width>200,'başlık sıkışmamalı '+fer.h.width);
 for(const b of fer.bs)assert(b.top>=fer.h.bottom-1,'düğme başlığa biniyor '+JSON.stringify(b));
 assert(fer.bs.some(b=>/kaydet|Save/i.test(b.t)));
 ok('Feraset düzenlenirken «Metni kaydet · Vazgeç» başlığın altında; başlık tam genişlik',fer);
 await p.evaluate(()=>[...document.querySelectorAll('#r1341FerTest .feraset-controls>button')].find(b=>/Vazgeç|Cancel/.test(b.textContent)&&b.getClientRects().length)?.click());await p.waitForTimeout(400);
 assert.equal(await p.evaluate(()=>document.getElementById('r1341FerTest').hasAttribute('data-r1341-duzen')),false);
 ok('Vazgeç sonrası düzen eski hâline döner',null);
 assert.deepEqual(f.errors||[],[]);
}catch(e){report.checks.push({name:'fail',passed:false,error:e.stack});}
finally{try{await f?.close?.()}catch(_){}}
report.passed=report.checks.filter(c=>c.passed).length;report.total=report.checks.length;fs.writeFileSync(out,JSON.stringify(report,null,1));
console.log(JSON.stringify({passed:report.passed,failed:report.checks.filter(c=>!c.passed).map(c=>c.error?.slice(0,600))}));process.exit(report.checks.every(c=>c.passed)?0:1);
})();
