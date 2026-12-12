'use strict';
// r1348: (1) «Atlas'tan bir isim seç…» ilk kullanım yönergesi bölümde ilk dokunuşta kaybolur ve bir daha gösterilmez.
// (2) Berhetiyye'de Esmâ listesi (kategori, arama, isimler, «Tüm isimleri göster») tek koyu panelde; arka plan görseli aradan görünmez.
const path=require('path'),fs=require('fs'),assert=require('assert/strict');
const root=path.resolve(process.argv[2]||'.'),out=path.resolve(process.argv[3]||'/tmp/r1348/report.json');
const {fixture}=require(path.join(root,'tests/r1064/browser-fixture.cjs'));
fs.mkdirSync(path.dirname(out),{recursive:true});
const report={checks:[],limitations:['Disposable Chromium at 360x780.']};
const ok=(n,e)=>report.checks.push({name:n,passed:true,evidence:e});let f;
(async()=>{try{
 f=await fixture(root,{width:360,height:780,hasTouch:true,seed:{'sukun.onboardSeen':'1','sukun.obDone':'1','sukun.r920.focus':'0','sukun.firstPracticeHints.v1':JSON.stringify({dhikr:true})}});const p=f.page;
 await p.evaluate(()=>{window.obClose?.();document.getElementById('dcClose')?.click();KLT_KABUL?.();SukunTabOwner.run('manual',()=>SukunSessionState.command('select',{mode:'berhet',index:0,journeyKind:'single'}),{prime:false,releaseAfter:true})});
 await p.waitForFunction(()=>document.documentElement.dataset.r1074Theme==='berhet',null,{timeout:15000});
 await p.locator('.tab[data-t="zkr"]').click();
 const var1=await p.waitForFunction(()=>!!document.getElementById('obHint-dhikr'),null,{timeout:8000}).then(()=>true,()=>false);
 assert.ok(var1,'yönerge ilk kullanımda görünmeli');ok('Yönerge ilk kullanımda görünür',null);
 await p.evaluate(()=>{const host=document.getElementById('r920Practice');const t=host.querySelector('button:not([hidden])')||host;t.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,cancelable:true}))});
 await p.waitForTimeout(200);
 const st=await p.evaluate(()=>({var:!!document.getElementById('obHint-dhikr'),kayit:localStorage.getItem('sukun.firstPracticeHints.v1')}));
 assert.equal(st.var,false,'dokununca kaybolmalı');assert.ok(!st.kayit||!/dhikr/.test(st.kayit),'bir daha gösterilmemeli '+st.kayit);
 await p.evaluate(()=>window.dispatchEvent(new Event('sukun:languagechange')));await p.waitForTimeout(300);
 assert.equal(await p.evaluate(()=>!!document.getElementById('obHint-dhikr')),false);
 ok('İlk dokunuşta kaybolur, bir daha eklenmez',st);
 // Esmâ paneli
 await p.evaluate(()=>document.body.classList.add('r920-details-open'));await p.waitForTimeout(800);
 const P=await p.evaluate(()=>{const ids=['zCats','zList'];const q=[document.getElementById('zCats'),document.querySelector('#tab-zkr>.zTools'),document.getElementById('zList'),document.getElementById('zListToggle')].filter(e=>e&&!e.hidden&&e.getClientRects().length);
  const bg=q.slice(0,3).map(e=>getComputedStyle(e).backgroundImage);const R=q.map(e=>e.getBoundingClientRect());const z=document.getElementById('zList');
  return {n:q.length,bg,gaps:R.slice(1).map((r,i)=>Math.round(r.top-R[i].bottom)),lr:R.slice(0,3).map(r=>[Math.round(r.left),Math.round(r.right)]),mask:getComputedStyle(z).maskImage||getComputedStyle(z).webkitMaskImage,fade:getComputedStyle(z,'::after').backgroundImage,tog:document.getElementById('zListToggle')&&getComputedStyle(document.getElementById('zListToggle')).boxShadow}});
 assert.ok(P.n>=3,'panel parçaları '+P.n);assert.ok(P.bg.every(b=>/rgba\(10, 35, 61, 0\.97\)/.test(b)),'koyu zemin '+P.bg);
 assert.ok(P.gaps.slice(0,2).every(g=>Math.abs(g)<=1),'boşluk '+P.gaps);assert.equal(new Set(P.lr.map(x=>x.join())).size,1,'hizasız '+JSON.stringify(P.lr));
 assert.ok(!P.mask||P.mask==='none','liste maskesi zemini silmemeli '+P.mask);
 ok('Esmâ listesi tek, opak, kesintisiz panelde',P);
 assert.deepEqual(f.errors||[],[]);ok('Sayfa hatası yok',null);
}catch(e){report.checks.push({name:'fail',passed:false,error:e.stack});}
finally{try{await f?.close?.()}catch(_){}}
report.passed=report.checks.filter(c=>c.passed).length;report.total=report.checks.length;fs.writeFileSync(out,JSON.stringify(report,null,1));
console.log(JSON.stringify({passed:report.passed,failed:report.checks.filter(c=>!c.passed).map(c=>c.error?.slice(0,900))}));process.exit(report.checks.every(c=>c.passed)?0:1);
})();
