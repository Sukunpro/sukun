'use strict';
// r1352: Seyir (28/99) hedefi her ismin kendi ebcedidir; seçilince (oynatmadan önce de) görünür,
// «İlerlemeyi sıfırla» ebcede döner. Seyir ve Mezcelin gönderimi oturum hedefidir: tekil zikrin
// kayıtlı hedefini bozmaz, oturumdan çıkınca kullanıcının kendi hedefi geri gelir.
// Nasuh sonrası «Zikre geç»: ikili, ≈2–3 dk (tempoya göre tekrar), kart «Kaç tekrar» seçiliyse o.
const path=require('path'),fs=require('fs'),assert=require('assert/strict');
const root=path.resolve(process.argv[2]||'.'),out=path.resolve(process.argv[3]||'/tmp/r1352/report.json');
const {fixture}=require(path.join(root,'tests/r1064/browser-fixture.cjs'));
fs.mkdirSync(path.dirname(out),{recursive:true});
const report={checks:[],limitations:['Disposable Chromium; konuşma sahte; tövbe okuması sona sarılarak tamamlanır.']};
const ok=(n,e)=>report.checks.push({name:n,passed:true,evidence:e});
const SEED={'sukun.onboardSeen':'1','sukun.obDone':'1','sukun.r920.focus':'0'};
async function ac(extra={}){const f=await fixture(root,{width:360,height:780,hasTouch:true,seed:{...SEED,...extra}});await f.page.evaluate(()=>{window.obClose?.();document.getElementById('dcClose')?.click();KLT_KABUL?.()});return f}
const sec=(p,mode,index,journeyKind)=>p.evaluate(a=>SukunTabOwner.run('manual',()=>SukunSessionState.command('select',a),{prime:false,releaseAfter:true}),{mode,index,journeyKind}).then(()=>p.waitForTimeout(600));
const st=p=>p.evaluate(()=>{const s=SukunSessionState.snapshot(),it=ZIKIR[s.activeMode]?.items?.[s.activeIndex];let saved=null;try{saved=JSON.parse(localStorage.getItem('sukun.set')||'null')?.z}catch(_){}return {kind:s.journeyKind,ad:it?.tr||it?.t,eb:zEbcedDegeri(it),hedef:Z.target,tm:Z.targetMode,bs:document.getElementById('bsMode')?.value,es:document.getElementById('es99Mode')?.value,saved:saved&&{t:saved.target,m:saved.targetMode},playing:s.playing}});
const kullaniciHedef=(p,n)=>p.evaluate(n=>{const sel=document.getElementById('targetSel');sel.value=String(n);sel.dispatchEvent(new Event('change',{bubbles:true}))},n).then(()=>p.waitForTimeout(200));
(async()=>{try{
 // 1) 28 seyir: seçilince ebced; serbest 1000 → sıfırla → ebced; tekil hedef korunur
 {const f=await ac();const p=f.page;try{
  await kullaniciHedef(p,99);
  await p.evaluate(()=>SukunMezcelin.gonder({bicim:'tek',hedefYoksa:33}));await p.waitForTimeout(600);
  let a=await st(p);assert.equal(a.hedef,33);assert.deepEqual(a.saved,{t:99,m:'fixed'},JSON.stringify(a));
  await sec(p,'berhet',0,'28');a=await st(p);
  assert.equal(a.kind,'28');assert.equal(a.bs,'ebced');assert.equal(a.hedef,a.eb,JSON.stringify(a));assert(a.eb>1);
  ok('28 seyir seçilince (oynatmadan) hedef ismin ebcedi; Mezcelin 33 taşınmaz',a);
  await p.evaluate(()=>SukunTabOwner.run('manual',()=>serbestHedefUygula(1000),{prime:false,releaseAfter:true}));await p.waitForTimeout(400);a=await st(p);assert.equal(a.hedef,1000);assert.equal(a.bs,'custom');
  await p.evaluate(()=>{SukunBerhetiyyeSeyir.ensureControls();SukunTabOwner.run('manual',()=>document.getElementById('bsReset').click(),{prime:false,releaseAfter:true})});await p.waitForTimeout(500);a=await st(p);
  assert.equal(a.bs,'ebced');assert.equal(a.hedef,a.eb,JSON.stringify(a));assert.deepEqual(a.saved,{t:99,m:'fixed'});
  ok('Elle 1000 → «İlerlemeyi sıfırla» → yeniden ebced',a);
  await sec(p,'temel',0,'single');a=await st(p);assert.equal(a.hedef,99,JSON.stringify(a));assert.equal(a.tm,'fixed');assert.deepEqual(a.saved,{t:99,m:'fixed'});
  ok('Seyirden tekile dönünce kullanıcının kendi hedefi (99) geri gelir',a);
  assert.deepEqual(f.errors||[],[]);
 }finally{await f.close()}}
 // 2) 99 seyir: oynatınca her isim ebcedi; sıfırla ebced; tekile geçince kayıt bozulmamış
 {const f=await ac();const p=f.page;try{
  await kullaniciHedef(p,33);
  await sec(p,'esma',0,'99');let a=await st(p);assert.equal(a.hedef,a.eb,JSON.stringify(a));
  await p.locator('.tab[data-t="zkr"]').click();await p.waitForTimeout(300);
  await p.evaluate(()=>{ZA_KAPALI_SET?.(true);document.getElementById('r920Play')?.click()});await p.waitForFunction(()=>SukunSessionState.snapshot().playing,null,{timeout:10000}).catch(()=>{});await p.waitForTimeout(800);
  a=await st(p);assert.equal(a.hedef,a.eb);assert.deepEqual(a.saved,{t:33,m:'fixed'},JSON.stringify(a));
  ok('99 seyir çalarken hedef ebced, kayıtlı tekil hedef 33 kalır',a);
  await p.evaluate(()=>{SukunEsma99Seyir.ensureControls();const m=document.getElementById('es99Mode');m.value='custom';document.getElementById('es99Custom').value='1000';m.dispatchEvent(new Event('change',{bubbles:true}))});
  await p.evaluate(()=>SukunTabOwner.run('manual',()=>document.getElementById('es99Reset').click(),{prime:false,releaseAfter:true}));await p.waitForTimeout(600);a=await st(p);
  assert.equal(a.es,'ebced');assert.equal(a.hedef,a.eb,JSON.stringify(a));
  const ls=await p.evaluate(()=>JSON.parse(localStorage.getItem('sukun.esma99.seyir.state')||'null')?.mode);assert.equal(ls,'ebced');
  ok('99 seyir özel 1000 → sıfırla → ebced (kayıt da ebced)',a);
  await sec(p,'esma',5,'single');a=await st(p);assert.equal(a.hedef,33,JSON.stringify(a));ok('99 seyirden tekil esmaya geçince hedef 33',a);
  assert.deepEqual(f.errors||[],[]);
 }finally{await f.close()}}
 // 3) Nasuh sonrası: ikili ≈2–3 dk; çıkınca kullanıcı ebced modu geri
 for(const kart of [0,77]){const f=await ac(kart?{'sukun.mzbz.hedef':JSON.stringify(kart)}:{});const p=f.page;try{
  await sec(p,'esma',3,'single');await p.evaluate(()=>zUserEbcedTarget());await p.waitForTimeout(200);
  await p.evaluate(()=>{ZA_KAPALI_SET?.(false);window.speechSynthesis.speak=u=>{setTimeout(()=>{u.onstart?.({});setTimeout(()=>u.onend?.({}),30)},10)};tvkSeyirPlay()});
  await p.waitForFunction(()=>TVK.playing,null,{timeout:10000}).catch(()=>{});
  await p.evaluate(()=>{window.__toasts=[];const o=window.toast;window.toast=m=>{window.__toasts.push(String(m));return o?.(m)};TVK.playing=true;TVK.i=TOVBE_KISIM.length;tvkSeyirNext()});await p.waitForSelector('#zaKat .zaEvet',{timeout:5000});
  await p.evaluate(()=>document.querySelector('#zaKat .zaEvet').click());
  await p.waitForFunction(()=>{const s=SukunSessionState.snapshot();return s.activeMode==='arinma'&&/Mezcelin/.test(ZIKIR.arinma.items[s.activeIndex]?.tr||'')},null,{timeout:10000});await p.waitForTimeout(500);
  let a=await st(p);const info=await p.evaluate(()=>({tempo:Z.tempo,toasts:window.__toasts||[],terkip:!!ZIKIR[Z.cat]?.items?.[Z.idx]?.mzbzTerkip}));
  assert.equal(a.ad,'Yâ Mezcelin • Yâ Bezcelin');assert.equal(info.terkip,false);assert.equal(a.kind,'single');
  if(kart)assert.equal(a.hedef,kart);
  else{const sn=a.hedef*(Math.max(2600,24*95+180)+Math.round(info.tempo*1000))/1000;assert(sn>=120&&sn<=180,'süre '+sn);assert(info.toasts.some(t=>/ikili.*tekrar \(≈2,5 dk\)/.test(t)),JSON.stringify(info.toasts));}
  assert.equal(a.saved?.m,'ebced',JSON.stringify(a));
  ok('Nasuh «Zikre geç» ikili '+(kart?'kart '+kart:'≈2,5 dk ('+a.hedef+' tekrar)')+', kayıtlı ebced modu bozulmaz',{...a,toasts:info.toasts});
  await sec(p,'esma',7,'single');a=await st(p);assert.equal(a.tm,'ebced');assert.equal(a.hedef,a.eb,JSON.stringify(a));
  ok('Mezcelin oturumundan çıkınca kullanıcının ebced hedefi geri gelir',a);
  assert.deepEqual(f.errors||[],[]);
 }finally{await f.close()}}
}catch(e){report.checks.push({name:'fail',passed:false,error:e.stack})}
report.passed=report.checks.filter(c=>c.passed).length;report.total=report.checks.length;fs.writeFileSync(out,JSON.stringify(report,null,1));
console.log(JSON.stringify({passed:report.passed,failed:report.checks.filter(c=>!c.passed).map(c=>c.error?.slice(0,900))}));process.exit(report.checks.every(c=>c.passed)?0:1);})();
