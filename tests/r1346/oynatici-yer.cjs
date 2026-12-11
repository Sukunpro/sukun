'use strict';
// r1346: Ambiyans/frekans çalarken «Ses neden durdu?» araç satırının boş sütununa iner, üstteki ad
// kesilmeden iki sütuna yayılır; Max'te Frekans · Ambiyans · Ses neden durdu? tek sırada ve her şey sığar.
// Göstergeler düğmelerden ayrı renkte: ölçümler topaz, bilgi kutucukları erguvan (bildirim morundan farklı).
// Zikirde araç satırı dolu olduğundan «Ses neden durdu?» üstte kalır.
const path=require('path'),fs=require('fs'),assert=require('assert/strict');
const root=path.resolve(process.argv[2]||'.'),out=path.resolve(process.argv[3]||'/tmp/r1346/report.json');
const {fixture}=require(path.join(root,'tests/r1064/browser-fixture.cjs'));
fs.mkdirSync(path.dirname(out),{recursive:true});
const report={checks:[],limitations:['Disposable Chromium at 360x780; berhet theme via a selected Berhetiyye item.']};
const ok=(n,e)=>report.checks.push({name:n,passed:true,evidence:e});let f;
const olc=p=>p.evaluate(()=>{const R=e=>{const r=e.getBoundingClientRect();return {l:Math.round(r.left),r:Math.round(r.right),t:Math.round(r.top),b:Math.round(r.bottom)}};const sh=document.getElementById('r588DockShell'),b=document.getElementById('r659DockBody'),ti=document.getElementById('r588Title');
 const tools=[...document.querySelectorAll('#r920DockTools>button')].filter(e=>e.getClientRects().length);const src=s=>getComputedStyle(s).borderImageSource;
 return {alt:sh.hasAttribute('data-r1345-alt'),title:ti.textContent,kesik:ti.scrollWidth>ti.clientWidth+1,q:R(document.getElementById('r1263StopReasonButton')),grip:R(document.querySelector('#r633DockGrip>span')),main:R(document.querySelector('#r659DockBody>.r588Main')),
  tools:tools.map(R),freq:[...document.querySelectorAll('#r659DockBody .r588Stats>span')].filter(e=>e.getClientRects().length).map(R),scroll:[b.scrollHeight,b.clientHeight],
  stat:[...document.querySelectorAll('#r659DockBody .r588Stats>span')].filter(e=>e.getClientRects().length).map(e=>(e.classList.contains('core')?'core:':'')+src(e)),meta:[...document.querySelectorAll('#r659DockBody .r588Meta>span')].filter(e=>e.getClientRects().length).map(src),
  uyari:[...document.querySelectorAll('#r588DockShell .r588Alert')].map(src)}});
(async()=>{try{
 f=await fixture(root,{width:360,height:780,hasTouch:true,seed:{'sukun.onboardSeen':'1','sukun.obDone':'1','sukun.r920.focus':'0'}});const p=f.page;
 await p.emulateMedia({reducedMotion:'reduce'});
 await p.evaluate(()=>{window.obClose?.();document.getElementById('dcClose')?.click();KLT_KABUL();SukunTabOwner.run('manual',()=>SukunSessionState.command('select',{mode:'berhet',index:0,journeyKind:'single'}),{prime:false,releaseAfter:true});});
 await p.waitForFunction(()=>document.documentElement.dataset.r1074Theme==='berhet'&&window.SukunDockSize&&window.SukunOynaticiDuzen?.yer,null,{timeout:10000});
 await p.locator('.tab[data-t="amb"]').click();await p.waitForTimeout(500);
 await p.evaluate(()=>{const b=document.querySelector('#mixer [data-sw="wind"]');b.scrollIntoView();b.click()});await p.waitForTimeout(700);
 await p.locator('.tab[data-t="frq"]').click();await p.waitForTimeout(400);
 await p.evaluate(()=>{const b=document.getElementById('frToggle');b.scrollIntoView();b.click()});
 await p.waitForFunction(()=>document.getElementById('r170Now')?.getClientRects().length&&/frekans/i.test(document.getElementById('r588Title')?.textContent||''),null,{timeout:15000});
 for(const mode of ['midi','max']){
  await p.evaluate(v=>SukunDockSize.set(v,true),mode);await p.waitForFunction(v=>document.body.classList.contains('r588-mode-'+v),mode);await p.waitForTimeout(900);
  const m=await olc(p);
  assert.equal(m.alt,true,mode+' alt yerleşim yok');assert.equal(m.kesik,false,mode+' ad kesik: '+m.title);
  assert.ok(m.main.r>=m.q.r-3,mode+' ad iki sütuna yayılmadı');
  const a=m.tools[0];assert.ok(Math.abs(m.q.t-a.t)<=2,mode+' Ses neden durdu araç satırında değil '+JSON.stringify([m.q,a]));
  assert.ok(m.q.l>a.r,mode+' Ses neden durdu Ambiyans\'ın sağında değil');assert.ok(m.q.b-m.q.t>=44,mode+' Ses neden durdu 44 pikselden alçak');assert.ok(m.q.r<=m.main.r+3);
  assert.ok(m.scroll[0]<=m.scroll[1]+1,mode+' kaydırma istiyor '+m.scroll);
  ok(mode+': ad kesilmeden tam, «Ses neden durdu?» Ambiyans satırının sağında',{title:m.title,q:m.q,amb:a,scroll:m.scroll});
  if(mode==='max'){
   assert.equal(m.freq.length,1);assert.ok(Math.abs(m.freq[0].t-a.t)<=3,'Max: Frekans ve Ambiyans aynı sırada değil');assert.ok(m.freq[0].r<a.l);
   ok('Max: Frekans · Ambiyans · Ses neden durdu? tek sırada',{freq:m.freq[0],amb:a,q:m.q});
   assert.ok(m.stat.every(s=>/gem-topaz/.test(s)),'Frekans topaz değil '+m.stat);assert.ok(m.meta.length>=2&&m.meta.every(s=>/gem-erguvan-r13(46|47)/.test(s)),'Bilgi kutucukları erguvan değil '+m.meta);
   assert.ok(m.uyari.every(s=>!/erguvan/.test(s)),'Bildirim rengi değişmemeli');
   ok('Göstergeler topaz, bilgi kutucukları erguvan; bildirimler kendi renginde',{stat:m.stat.map(s=>s.slice(-30)),meta:m.meta.map(s=>s.slice(-30))});
  }
 }
 for(const ad of ['erguvan','akuamarin']){const img=await p.evaluate(a=>new Promise(r=>{const i=new Image();i.onload=()=>r([i.naturalWidth,i.naturalHeight]);i.onerror=()=>r(null);i.src='./assets/berhetiyye-premium/gem-'+a+'-r1346.webp'}),ad);
 assert.deepEqual(img,[1254,1254]);ok(ad+' taş görseli yükleniyor',img);}
 // Zikirde araç satırı dolu: Ses neden durdu üstte kalır.
 await p.locator('.tab[data-t="zkr"]').click();await p.waitForTimeout(400);
 await p.evaluate(()=>{window.ZA_KAPALI_SET?.(true);document.getElementById('r920Play')?.click()});
 await p.waitForFunction(()=>/Berhet/.test(document.getElementById('r588Title')?.textContent||''),null,{timeout:15000});
 for(const mode of ['midi','max']){await p.evaluate(v=>SukunDockSize.set(v,true),mode);await p.waitForTimeout(900);const m=await olc(p);
  assert.equal(m.alt,false,mode+' zikirde alt yerleşim olmamalı');assert.ok(Math.abs(m.q.t-m.grip.t)<=3,mode+' zikirde Ses neden durdu üstte değil');
  if(mode==='max'){const core=m.stat.filter(s=>s.startsWith('core:')),diger=m.stat.filter(s=>!s.startsWith('core:'));assert.equal(core.length,3);assert.ok(core.every(s=>/gem-akuamarin-r13(46|47)/.test(s)),'Üst sayaç sırası açık mavi değil '+core);assert.ok(diger.length>=1&&diger.every(s=>/gem-topaz/.test(s)),'Alt sıra topaz değil '+diger);ok('Zikir Max: üst sayaç sırası akuamarin, alt sıra topaz',{core:core.length,diger:diger.length})}
  assert.ok(m.scroll[0]<=m.scroll[1]+1);ok(mode+' zikir: «Ses neden durdu?» üst sırada, yerleşim r1345 gibi',{q:m.q,grip:m.grip});}
 assert.deepEqual(f.errors||[],[]);ok('Sayfa hatası yok',null);
}catch(e){report.checks.push({name:'fail',passed:false,error:e.stack});}
finally{try{await f?.close?.()}catch(_){}}
report.passed=report.checks.filter(c=>c.passed).length;report.total=report.checks.length;fs.writeFileSync(out,JSON.stringify(report,null,1));
console.log(JSON.stringify({passed:report.passed,failed:report.checks.filter(c=>!c.passed).map(c=>c.error?.slice(0,900))}));process.exit(report.checks.every(c=>c.passed)?0:1);
})();
