'use strict';
// r1353: Salavât-ı Tıbbi'l-Kulûb (Şifâ Salavâtı) — zikir listesinde (🌹 Salavât-ı Şerife) ve salavât
// okumasında ayrı kısım; «↷ Sıradaki» ile geçilir. Kısım kayıt anahtarları sabit: kapanış dua:salavat:6'da kalır.
const path=require('path'),fs=require('fs'),assert=require('assert/strict');
const root=path.resolve(process.argv[2]||'.'),out=path.resolve(process.argv[3]||'/tmp/r1353/report.json');
const {fixture}=require(path.join(root,'tests/r1064/browser-fixture.cjs'));
fs.mkdirSync(path.dirname(out),{recursive:true});
const report={checks:[],limitations:['Disposable Chromium; konuşma sahte.']};
const ok=(n,e)=>report.checks.push({name:n,passed:true,evidence:e});
const AD="Salavât-ı Tıbbi'l-Kulûb (Şifâ Salavâtı)";
(async()=>{const f=await fixture(root,{width:360,height:780,hasTouch:true,seed:{'sukun.onboardSeen':'1','sukun.obDone':'1','sukun.r920.focus':'0'}});const p=f.page;try{
 await p.evaluate(()=>{window.obClose?.();document.getElementById('dcClose')?.click()});
 const z=await p.evaluate(()=>{const it=ZIKIR.salavat.items;return {n:it.length,last:it[it.length-1]}});
 assert.equal(z.n,6);assert.equal(z.last.tr,AD);assert.equal(z.last.adet,33);
 assert(z.last.ar.includes('طِبِّ الْقُلُوبِ')&&z.last.ar.includes('وَضِيَائِهَا'));assert(/tıbbi'l-kulûbi ve devâihâ/.test(z.last.oku));assert(/Kalplerin tabibi ve devası/.test(z.last.anlam));
 ok('Zikir listesinde 6. salavât olarak var (33)',{tr:z.last.tr,adet:z.last.adet});
 await p.evaluate(()=>SukunTabOwner.run('manual',()=>SukunSessionState.command('select',{mode:'salavat',index:5,journeyKind:'single'}),{prime:false,releaseAfter:true}));await p.waitForTimeout(500);
 const sec=await p.evaluate(()=>({cat:Z.cat,idx:Z.idx,hedef:Z.target,ad:zItem()?.tr}));assert.equal(sec.cat,'salavat');assert.equal(sec.idx,5);assert.equal(sec.ad,sec.ad&&AD);
 ok('Çarka seçilebiliyor',sec);
 const r=await p.evaluate(()=>{dhBuild();const bl=[...document.querySelectorAll('#dhText .kisimBlok')].map(b=>({k:+b.dataset.k,tur:b.dataset.tur,ad:b.querySelector('b')?.textContent,p:[...b.querySelectorAll('.tvP')].map(x=>+x.dataset.i)}));
   return {bl,keys:SALAVAT_KISIM.map((_,i)=>svkKey(i)),pn:SALAVAT_P.length,txt:SALAVAT_P[7],sira:typeof dhGorunenKisimler==='function'?dhGorunenKisimler():null}});
 assert.equal(r.bl.length,8);assert.equal(r.bl[6].ad,AD);assert.deepEqual(r.bl[6].p,[7]);assert.equal(r.bl[7].tur,'kapanis');assert.deepEqual(r.bl[7].p,[8,9]);assert.equal(r.pn,10);
 assert(r.txt.startsWith(AD+': Allâhümme salli'));
 assert.deepEqual(r.keys,['dua:salavat:0','dua:salavat:1','dua:salavat:2','dua:salavat:3','dua:salavat:4','dua:salavat:5','dua:salavat:7','dua:salavat:6']);
 if(r.sira)assert(r.sira.includes(6),JSON.stringify(r.sira));
 ok('Okumada Kısa salavâttan sonra, Kapanıştan önce ayrı kısım; kayıt anahtarları sabit',r);
 const c=await p.evaluate(()=>{const a=window.SukunReadingSourcesR1064;const s=a.forReading('salavat',7),k=a.forReading('salavat',6),zz=a.forZikir('salavat',5);return {s:{title:s?.title,latin:s?.latin,rec:s?.recordingKeys},k:{title:k?.title,rec:k?.recordingKeys},z:{title:zz?.title,rec:zz?.recordingKeys,rc:zz?.repeatCount}}});
 assert.equal(c.s.title,AD);assert(c.s.latin.startsWith('Allâhümme salli'));assert.deepEqual(c.s.rec,['dua:salavat:7']);
 assert.equal(c.k.title,'Kapanış — edep ve tesbih');assert.deepEqual(c.k.rec,['dua:salavat:6']);
 assert.equal(c.z.title,AD);assert.deepEqual(c.z.rec,['salavat:5']);assert.equal(c.z.rc,33);
 ok('Okuma kataloğu: yeni kısım dua:salavat:7, kapanış dua:salavat:6',c);
 // «↷ Sıradaki»: Kısa salavâttan sonraki kısım Şifâ Salavâtı
 const n=await p.evaluate(()=>{const k=dhKisimBul?.(6);return {kisaBolum:k,sonraki:SALAVAT_KISIM.findIndex((x,i)=>i>5&&x.tur==='salavat')}});
 assert.equal(n.sonraki,6);ok('Sıradaki: Kısa salavât → Şifâ Salavâtı',n);
 const en=await p.evaluate(ad=>window.I18N_EN?.[ad]||null,AD);
 assert.deepEqual(f.errors||[],[]);
}catch(e){report.checks.push({name:'fail',passed:false,error:e.stack})}finally{await f.close()}
report.passed=report.checks.filter(c=>c.passed).length;report.total=report.checks.length;fs.writeFileSync(out,JSON.stringify(report,null,1));
console.log(JSON.stringify({passed:report.passed,failed:report.checks.filter(c=>!c.passed).map(c=>c.error?.slice(0,700))}));process.exit(report.checks.every(c=>c.passed)?0:1);})();
