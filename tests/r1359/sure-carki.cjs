'use strict';
// r1359: Sûre zikir çarkında — bir okuma = âyet sayısı (Abese 42, Târık 17) sayım, kayıt bitince bir kerede eklenir;
// hedef ebced değil 1 okuma (oturum hedefi, kayıtlı tekil hedefi bozmaz). Kategori/isim şeridini kaydırmak seçim
// yapmaz; sûre okunurken başka seçime geçmek onay ister (vazgeçilirse okuma sürer).
const path=require('path'),fs=require('fs'),assert=require('assert/strict');
const root=path.resolve(process.argv[2]||'.'),out=path.resolve(process.argv[3]||'/tmp/r1359/report.json');
const {fixture}=require(path.join(root,'tests/r1064/browser-fixture.cjs'));
fs.mkdirSync(path.dirname(out),{recursive:true});
const report={checks:[],limitations:['Disposable Chromium; gömülü kayıt gerçek hızda değil, okuma tamamlanması rep() ile verilir.']};
const ok=(n,e)=>report.checks.push({name:n,passed:true,evidence:e});
const SEED={'sukun.onboardSeen':'1','sukun.obDone':'1','sukun.r920.focus':'0'};
const RUN={sec:a=>SukunSessionState.command('select',a),ebced:()=>zUserEbcedTarget(),rep:()=>rep(),sessiz:n=>zSessizTamamla(n),play:()=>document.getElementById('r920Play').click()};
const own=(p,ad,arg)=>p.evaluate(([ad,a])=>{const R={sec:a=>SukunSessionState.command('select',a),ebced:()=>zUserEbcedTarget(),rep:()=>rep(),sessiz:n=>zSessizTamamla(n),play:()=>document.getElementById('r920Play').click()};return SukunTabOwner.run('manual',()=>R[ad](a),{prime:false,releaseAfter:true})},[ad,arg]);
const st=p=>p.evaluate(()=>{let saved=null;try{saved=JSON.parse(localStorage.getItem('sukun.set')||'null')?.z}catch(_){}return {cat:Z.cat,idx:Z.idx,ad:zItem()?.tr,count:Z.count,target:Z.target,tm:Z.targetMode,total:Z.total,devir:Z.devir,saved:saved&&{t:saved.target,m:saved.targetMode},playing:SukunSessionState.snapshot().playing}});
const sec=(p,mode,index)=>own(p,'sec',{mode,index,journeyKind:'single'}).then(()=>p.waitForTimeout(500));
(async()=>{try{
 {const f=await fixture(root,{width:411,height:800,hasTouch:false,seed:SEED});const p=f.page;try{
  await p.evaluate(()=>{window.obClose?.();document.getElementById('dcClose')?.click();KLT_KABUL?.()});
  await p.evaluate(()=>{const sel=document.getElementById('targetSel');sel.value='33';sel.dispatchEvent(new Event('change',{bubbles:true}))});
  await sec(p,'sure',0);let a=await st(p);
  assert.equal(a.ad,'Abese Sûresi');assert.equal(a.target,42,JSON.stringify(a));assert.equal(a.count,0);assert.deepEqual(a.saved,{t:33,m:'fixed'});
  ok('Abese seçilince hedef 42 âyet (1 okuma), kayıtlı tekil hedef 33 kalır',a);
  await own(p,'ebced');await p.waitForTimeout(200);a=await st(p);assert.equal(a.target,42,'ebced sûreye uygulanmaz '+JSON.stringify(a));
  ok('Ebced seçilse de sûrede hedef 42',a);
  const t0=a.total;await own(p,'rep');await p.waitForTimeout(400);a=await st(p);
  assert.equal(a.total-t0,42,JSON.stringify(a));assert(a.count===42||a.count===0&&a.devir>=1,JSON.stringify(a));
  ok('Bir okuma tamamlanınca sayım bir kerede 42 artar (hedef doldu)',a);
  const t1=a.total;await own(p,'sessiz',1);await p.waitForTimeout(200);a=await st(p);assert.equal(a.total-t1,42,JSON.stringify(a));
  ok('Kilit ekranı telafisi de okuma başına 42',a);
  await sec(p,'sure',1);a=await st(p);assert.equal(a.ad,'Târık Sûresi');assert.equal(a.target,17);ok('Târık hedefi 17',a);
  await sec(p,'esma',0);a=await st(p);assert.equal(a.target,33,JSON.stringify(a));assert.equal(a.tm,'fixed');assert.deepEqual(a.saved,{t:33,m:'fixed'});
  ok('Sûreden çıkınca kendi hedefin (33) geri gelir',a);
  const t2=a.total;await own(p,'rep');a=await st(p);assert.equal(a.total-t2,1);ok('Esmâda sayım yine 1',a);
  assert.deepEqual(f.errors||[],[]);
 }finally{await f.close()}}
 {const f=await fixture(root,{width:411,height:860,hasTouch:false,seed:SEED});const p=f.page;try{
  await p.evaluate(()=>{window.obClose?.();document.getElementById('dcClose')?.click();KLT_KABUL?.()});
  await sec(p,'sure',0);
  await p.locator('.tab[data-t="zkr"]').click();await p.waitForTimeout(500);
  const kutu=sel=>p.evaluate(sel=>{const b=document.querySelector(sel);b.scrollIntoView({block:'center'});const r=b.getBoundingClientRect();const at=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);return {x:r.left+r.width/2,y:r.top+r.height/2,w:r.width,at:at?.id||String(at?.className).slice(0,30),ust:at?(()=>{let e=at,c=[];while(e&&c.length<4){c.push(e.id||e.tagName);e=e.parentElement}return c.join('<')})():''}},sel);
  for(const sel of ['#r920ModeEsma','#r920ModeBerhet','#r920AtlasOpen']){
   const b=await kutu(sel);assert(b.w>0,sel+' görünür');
   await p.mouse.move(b.x,b.y);await p.mouse.down();await p.mouse.move(b.x+60,b.y+4,{steps:8});await p.mouse.move(b.x+3,b.y,{steps:8});await p.mouse.up();await p.waitForTimeout(500);
   const a=await st(p);assert.equal(a.cat,'sure',sel+' '+JSON.stringify(a));assert.equal(a.idx,0);
  }
  ok('«99 Esmâ · 28 Berhetiyye · Atlas» üzerinde kaydırma hareketi seçim yapmaz',await st(p));
  await own(p,'play');await p.waitForFunction(()=>SukunSessionState.snapshot().playing,null,{timeout:15000});
  const sorular=[];p.on('dialog',d=>{sorular.push(d.message());(sorular.length===1?d.dismiss():d.accept()).catch(()=>{})});
  let b;for(let i=0;i<25;i++){b=await kutu('#r920ModeEsma');if(b.at==='r920ModeEsma')break;await p.waitForTimeout(300)}assert.equal(b.at,'r920ModeEsma',JSON.stringify(b));
  await p.mouse.click(b.x,b.y);await p.waitForTimeout(700);let a=await st(p);
  assert.equal(sorular.length,1,JSON.stringify({sorular,a,b}));assert(/Abese Sûresi okunuyor/.test(sorular[0]));assert.equal(a.cat,'sure');assert.equal(a.playing,true,JSON.stringify(a));
  ok('Abese okunurken «99 Esmâ» onay sorar; vazgeçince okuma sürer',{sorular,...a});
  for(let i=0;i<25;i++){b=await kutu('#r920ModeEsma');if(b.at==='r920ModeEsma')break;await p.waitForTimeout(300)}
  await p.mouse.click(b.x,b.y);await p.waitForTimeout(1200);a=await st(p);
  assert.equal(sorular.length,2);assert.equal(a.cat,'esma',JSON.stringify(a));
  ok('Onaylanınca 99 Esmâ açılır',a);
  assert.deepEqual(f.errors||[],[]);
 }finally{await f.close()}}
}catch(e){report.checks.push({name:'fail',passed:false,error:e.stack})}
report.passed=report.checks.filter(c=>c.passed).length;report.total=report.checks.length;fs.writeFileSync(out,JSON.stringify(report,null,1));
console.log(JSON.stringify({passed:report.passed,failed:report.checks.filter(c=>!c.passed).map(c=>c.error?.slice(0,900))}));process.exit(report.checks.every(c=>c.passed)?0:1);})();
