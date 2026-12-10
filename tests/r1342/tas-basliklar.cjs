'use strict';
// r1342: Uygulamadaki tüm taş başlıklar (Berhetiyye summary) tek düzen: yazı çerçevenin iç alanında kalır,
// kesilmez; ok sağda ve simge solda dikeyde ortalı; ana sayfa, frekans, zikir ve seans bölümleri birlikte açılarak.
const path=require('path'),fs=require('fs'),assert=require('assert/strict');
const root=path.resolve(process.argv[2]||'.'),out=path.resolve(process.argv[3]||'/tmp/r1342/report.json');
const {fixture}=require(path.join(root,'tests/r1064/browser-fixture.cjs'));
fs.mkdirSync(path.dirname(out),{recursive:true});
const report={checks:[],limitations:['Disposable Chromium at 360 px with every details element opened; phone fonts can differ slightly.']};
const ok=(n,e)=>report.checks.push({name:n,passed:true,evidence:e});let f;
(async()=>{try{
 f=await fixture(root,{width:360,height:780,seed:{'sukun.onboardSeen':'1','sukun.obDone':'1','sukun.r920.focus':'0'}});const p=f.page;
 await p.evaluate(()=>{window.obClose?.();document.getElementById('dcClose')?.click();KLT_KABUL();SukunTabOwner.run('manual',()=>SukunSessionState.command('select',{mode:'berhet',index:0,journeyKind:'single'}),{prime:false,releaseAfter:true});});
 await p.waitForFunction(()=>document.documentElement.dataset.r1074Theme==='berhet',null,{timeout:10000});
 const all=new Map();
 for(const t of ['home','frq','zkr','rx']){
  if(t!=='home')await p.locator('.tab[data-t="'+t+'"]').click();
  await p.waitForTimeout(500);
  if(t==='zkr'){await p.evaluate(()=>{for(const d of document.querySelectorAll('[id^=zmg]')){try{SukunPracticeUI.openSection(d.id,{reveal:false})}catch(_){}if(d.tagName==='DETAILS')d.open=true}});await p.waitForTimeout(1200)}
  for(let k=0;k<3;k++){await p.evaluate(()=>{for(const d of document.querySelectorAll('details'))if(!d.open&&d.getClientRects().length)d.open=true});await p.waitForTimeout(700)}
  const r=await p.evaluate(()=>[...document.querySelectorAll('summary[data-r1288-jewel][data-r1342]')].filter(s=>s.getClientRects().length&&s.getBoundingClientRect().width>60).map(s=>{
   const R=s.getBoundingClientRect(),c=getComputedStyle(s),bw=c.borderImageWidth.split(' ').map(parseFloat);
   const inner={l:R.left+bw[(bw.length>3)?3:(bw.length>1?1:0)]-1,r:R.right-bw[bw.length>1?1:0]+1,t:R.top+bw[0]-2,b:R.bottom-bw[bw.length>2?2:0]+2};
   const rg=document.createRange(),bad=[];
   const wk=document.createTreeWalker(s,NodeFilter.SHOW_TEXT);let n;
   while((n=wk.nextNode())){if(!n.data.trim())continue;let e=n.parentElement,gizli=false;for(;e&&e!==s;e=e.parentElement){if(getComputedStyle(e).display==='none')gizli=true}if(gizli)continue;rg.selectNodeContents(n);for(const q of rg.getClientRects()){if(q.width<1)continue;if(q.left<inner.l||q.right>inner.r||q.top<inner.t||q.bottom>inner.b)bad.push(n.data.trim().slice(0,24))}}
   const af=getComputedStyle(s,'::after'),ik=s.querySelector(':scope>[data-r1342-ikon]'),ir=ik?.getBoundingClientRect();
   return{k:(s.parentElement.id||'')+'|'+s.textContent.trim().slice(0,30),display:c.display,bad:[...new Set(bad)],ok:af.content,okPos:af.position,okTop:af.top,ikHiza:ir?Math.round(Math.abs((ir.top+ir.bottom)/2-(R.top+R.bottom)/2)):0,ikSol:ir?Math.round(ir.left-R.left):null,ellipsis:[...s.querySelectorAll('*')].some(x=>getComputedStyle(x).textOverflow==='ellipsis'&&x.scrollWidth>x.clientWidth+1)}}));
  for(const x of r)if(!all.has(x.k))all.set(x.k,{tab:t,...x});
 }
 const v=[...all.values()];
 assert(v.length>=40,'en az 40 taş başlık beklenir: '+v.length);
 for(const x of v){assert.equal(x.display,'block',x.k);assert.deepEqual(x.bad,[],x.k+' çerçeveye taşıyor');assert.equal(x.ellipsis,false,x.k+' kesik');assert.equal(x.okPos,'absolute',x.k);assert(/[▾▴]/.test(x.ok),x.k+' ok '+x.ok);assert(x.ikHiza<=2,x.k+' simge dikey '+x.ikHiza);if(x.ikSol!==null)assert(x.ikSol>=18&&x.ikSol<=24,x.k+' simge sol '+x.ikSol)}
 ok('Tüm taş başlıklarda yazı çerçeve içinde, kesik yok; ok sağda, simge solda ve ortalı',{count:v.length,sample:v.slice(0,6)});
 // Kategori başlıkları ve Okumalar kartları kendi düzeninde kalır
 const ayri=await p.evaluate(()=>({zmg:[...document.querySelectorAll('details[id^=zmg]>summary')].some(s=>s.hasAttribute('data-r1342')),ok:[...document.querySelectorAll('#zmgOkumalar .zMegaBody>details>summary')].some(s=>s.hasAttribute('data-r1342')),okGrid:getComputedStyle(document.querySelector('#hzvBox>summary')).display}));
 assert.deepEqual(ayri,{zmg:false,ok:false,okGrid:'grid'});ok('Kategori başlıkları ve Okumalar kartları kendi tasarımında',ayri);
 // Taş başlıklara satır içi küçültme/daraltma yazılmaz
 const satirici=await p.evaluate(()=>[...document.querySelectorAll('summary[data-r1342]')].filter(s=>s.style.getPropertyValue('font-size')||s.style.getPropertyValue('border-image-width')).length);
 assert.equal(satirici,0);ok('Taş başlıklara yazı küçültme ya da uç daraltma uygulanmaz',null);
 assert.deepEqual(f.errors||[],[]);
}catch(e){report.checks.push({name:'fail',passed:false,error:e.stack});}
finally{try{await f?.close?.()}catch(_){}}
report.passed=report.checks.filter(c=>c.passed).length;report.total=report.checks.length;fs.writeFileSync(out,JSON.stringify(report,null,1));
console.log(JSON.stringify({passed:report.passed,failed:report.checks.filter(c=>!c.passed).map(c=>c.error?.slice(0,700))}));process.exit(report.checks.every(c=>c.passed)?0:1);
})();
