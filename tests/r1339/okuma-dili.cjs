'use strict';
// r1339: Okumalarda ortak kontrol dili (onaylı taslak).
// Üstte tek takım (▶ Oku → ❚❚ Duraklat + ■ Durdur), önceki/sonraki yok; okunan satırın düğmesi ■ ve durdurur;
// satırlar numara · ad · ▶ · 🎙 tek satırda; Seyyidü'l-İstiğfar çip + tek Oku; Ayarlar/Bilgi sade satır.
const path=require('path'),fs=require('fs'),assert=require('assert/strict');
const root=path.resolve(process.argv[2]||'.'),out=path.resolve(process.argv[3]||'/tmp/r1339/report.json');
const {fixture}=require(path.join(root,'tests/r1064/browser-fixture.cjs'));
fs.mkdirSync(path.dirname(out),{recursive:true});
const report={checks:[],limitations:['Disposable Chromium with the controlled speech fixture at 390 px.']};
const ok=(n,e)=>report.checks.push({name:n,passed:true,evidence:e});let f;
const gor=(p,sel)=>p.evaluate(s=>{const e=document.querySelector(s);return !!e&&!!e.getClientRects().length&&getComputedStyle(e).display!=='none'},sel);
(async()=>{try{
 f=await fixture(root,{width:390,height:852,seed:{'sukun.onboardSeen':'1','sukun.obDone':'1','sukun.r920.focus':'0'}});const p=f.page;
 await p.evaluate(()=>{window.obClose?.();document.getElementById('dcClose')?.click();KLT_KABUL();SukunTabOwner.run('manual',()=>SukunSessionState.command('select',{mode:'berhet',index:0,journeyKind:'single'}),{prime:false,releaseAfter:true});});
 await p.waitForFunction(()=>document.documentElement.dataset.r1074Theme==='berhet',null,{timeout:10000});
 await p.locator('.tab[data-t="zkr"]').click();await p.waitForTimeout(300);
 await p.evaluate(()=>{SukunPracticeUI.openSection('zmgOkumalar',{reveal:false});for(const id of ['hzvBox','celBox','seyBox','akBox','tvBox','dhBox']){let e=document.getElementById(id);while(e){if(e.tagName==='DETAILS')e.open=true;e=e.parentElement}}window.__r1064SpeechFixture.setAuto(false)});
 await p.waitForFunction(()=>document.querySelector('#hzaList .hzaRow')&&document.getElementById('r1339SeyKart'),null,{timeout:12000});await p.waitForTimeout(800);

 // Boşta: Âyetü'l-Kürsî, Nasuh, Seyyid'de yalnız «▶ Oku»
 const bos=await p.evaluate(()=>{const v=id=>{const e=document.getElementById(id);return !!e&&!!e.getClientRects().length};return{ak:[v('akPlay'),v('akStop')],tv:[v('tvKisimPlay'),v('tvStop')],sey:[v('r1339SeyOku'),v('seyStop'),v('seyArPlay'),v('seyTrPlay'),v('seyMeanPlay')],cip:[...document.querySelectorAll('#r1339SeyKart [data-sey]')].map(b=>b.textContent)}});
 assert.deepEqual(bos,{ak:[true,false],tv:[true,false],sey:[true,false,false,false,false],cip:['Arapça','Okunuş','Meal']});
 ok('Boşta tek «▶ Oku»; Seyyidü\'l-İstiğfar\'da Arapça · Okunuş · Meal çipleri',bos);

 // Seyyid çalarken: Oku gizli, Duraklat + Durdur görünür
 await p.locator('#r1339SeyKart [data-sey="tr"]').click();await p.locator('#r1339SeyOku').click();
 await p.waitForFunction(()=>!document.getElementById('seyDurakla').hidden,null,{timeout:8000});await p.waitForTimeout(300);
 const sey=await p.evaluate(()=>{const v=id=>{const e=document.getElementById(id);return !!e&&!!e.getClientRects().length};return{oku:v('r1339SeyOku'),dur:v('seyDurakla'),stop:v('seyStop'),log:window.__r1064SpeechFixture.log.slice(-1)[0]?.lang}});
 assert.equal(sey.oku,false);assert.equal(sey.dur,true);assert.equal(sey.stop,true);
 await p.locator('#seyStop').click();await p.waitForTimeout(400);
 assert.equal(await gor(p,'#r1339SeyOku'),true);assert.equal(await gor(p,'#seyStop'),false);
 ok('Seyyid çalarken ❚❚ Duraklat + ■ Durdur; durunca yine «▶ Oku»',sey);

 // Hizbü'l-Vikâye: tek takım, önceki/sonraki yok; çalan bendin düğmesi ■ ve durdurur
 await p.locator('[data-tek-kart="hza"] [data-tk="oku"]').click();await p.waitForFunction(()=>SukunHizbArapca.snapshot().playing,null,{timeout:8000});await p.waitForTimeout(300);
 const hza=await p.evaluate(()=>{const k=document.querySelector('[data-tek-kart="hza"]');const vis=[...k.querySelectorAll('button')].filter(b=>b.getClientRects().length).map(b=>b.textContent.trim());const i=SukunHizbArapca.snapshot().i;return{vis,satir:document.querySelector('#hzaList [data-hza="'+i+'"]').textContent,i}});
 assert.deepEqual(hza.vis,['❚❚ Duraklat','■']);assert.equal(hza.satir,'■');
 await p.locator('#hzaList [data-hza="'+hza.i+'"]').click();await p.waitForTimeout(300);
 assert.equal(await p.evaluate(()=>SukunHizbArapca.snapshot().playing),false);
 ok('Hizbü\'l-Vikâye: üstte yalnız ❚❚ Duraklat + ■; okunan bendin düğmesi ■ ve okumayı durdurur',hza);

 // Salavât tek kartında önceki/sonraki gizli
 await p.locator('[data-tek-kart="dh"] [data-tk="oku"]').click();await p.waitForTimeout(800);
 const dh=await p.evaluate(()=>[...document.querySelectorAll('[data-tek-kart="dh"] button')].filter(b=>b.getClientRects().length).map(b=>b.textContent.trim()));
 assert(!dh.includes('⏮')&&!dh.includes('⏭'),JSON.stringify(dh));
 await p.evaluate(()=>document.querySelector('[data-tek-kart="dh"] [data-tk="stop"]')?.click());await p.waitForTimeout(300);
 ok('Salavât: üst kumandada önceki/sonraki yok',dh);

 // Satırlar: numara · ad · ▶ · 🎙 tek satırda, simge düğmeler
 const sat=await p.evaluate(()=>{const satir=(row,sels)=>{const els=sels.map(s=>row.querySelector(s));if(els.some(x=>!x))return null;const r=els.map(e=>e.getBoundingClientRect());const mid=r.map(x=>x.top+x.height/2);return{tek:Math.max(...mid)-Math.min(...mid)<14,sira:r.every((x,i)=>i===0||x.left>=r[i-1].left-1),metin:els.slice(2).map(e=>e.textContent.trim())}};
   return{hza:satir(document.querySelector('#hzaList .hzaRow'),['.sn','b','[data-hza]','.kkBtn.kkRec']),
     tv:satir(document.querySelector('#tvText .kisimBas'),['.kisimNo','b','[data-tvoku]','.kisimB.mic']),
     dh:satir(document.querySelector('#dhBox .kisimBas'),['.kisimNo','b','[data-oku]','.kisimB.mic']),
     cel:satir(document.querySelector('#celList .celHead'),['.sn','.sn','[data-cel]','.kkBtn.kkRec'])}});
 for(const [k,v] of Object.entries(sat)){assert(v,k+' satırı bulunamadı');assert(v.tek&&v.sira,k+' '+JSON.stringify(v));assert(v.metin.every(t=>t==='▶'||t==='🎙'),k+' '+JSON.stringify(v))}
 ok('Satırlar tek satırda numara · ad · ▶ · 🎙 (yalnız simge)',sat);

 // Ayarlar ve Bilgi: taş çerçevesiz sade satır
 const sade=await p.evaluate(()=>[...document.querySelectorAll('#zmgOkumalar :is(.r1315Ayar,.r1322Bilgi,.hzaRivayet)>summary')].filter(s=>s.getClientRects().length).map(s=>getComputedStyle(s).borderImageSource));
 assert(sade.length>=3&&sade.every(x=>x==='none'),JSON.stringify(sade));
 ok('Ayarlar ve Bilgi taş çerçevesiz, katlanır sade satır',{adet:sade.length});
 const tk=await p.evaluate(()=>{const t=document.getElementById('tk');if(!t)return null;const h=t.hidden;t.hidden=false;const c=getComputedStyle(t);const r={pos:c.position,top:c.top,bottom:c.bottom,min:c.minHeight};t.hidden=h;return r});
 if(tk){assert.equal(tk.pos,'fixed');assert.equal(tk.top,'0px');assert.equal(tk.bottom,'0px');assert(tk.min!=='0px'&&tk.min!=='auto',JSON.stringify(tk));}
 ok('Tekke ekranı üst ve alt kenara bağlı, en büyük görünüm kadar yüksek (altta ana sayfa görünmez)',tk);
 assert.deepEqual(f.errors,[]);
}catch(e){report.fatal=String(e&&e.stack||e);}
finally{try{await f?.close()}catch(_){}report.passed=report.checks.length;report.total=report.checks.length;fs.writeFileSync(out,JSON.stringify(report,null,1));console.log(JSON.stringify({passed:report.checks.length,fatal:report.fatal?.slice(0,900)}));process.exitCode=report.fatal?1:0;}})();
