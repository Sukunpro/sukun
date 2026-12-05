'use strict';
// r1309: Berhetiyye temasında Okumalar seçim kutuları (İçerik, Dinlenecek içerik, Ses kaynağı) ortalı,
// metin ve ▼ işareti mücevher taşlarının içinde kalır; uzun seçenek taşmaz, satıra iner.
const path=require('path'),fs=require('fs'),assert=require('assert/strict');
const {fixture}=require('../r1064/browser-fixture.cjs');
const root=path.resolve(process.argv[2]||'.'),out=path.resolve(process.argv[3]||'/tmp/r1309/report.json');
fs.mkdirSync(path.dirname(out),{recursive:true});
const report={checks:[],limitations:['Disposable Chromium (customizable select) at phone widths; Android WebView may draw native selects differently.']};
const ok=(n,e)=>report.checks.push({name:n,passed:true,evidence:e});let f;
(async()=>{try{
 for(const w of [360,393]){
  f=await fixture(root,{width:w,height:852,seed:{'sukun.onboardSeen':'1','sukun.obDone':'1','sukun.r920.focus':'0'}});const p=f.page;
  await p.evaluate(()=>{window.obClose?.();document.getElementById('dcClose')?.click();KLT_AC('LABELLED-r1309');SukunTabOwner.run('manual',()=>SukunSessionState.command('select',{mode:'berhet',index:0,journeyKind:'single'}),{prime:false,releaseAfter:true});});
  await p.waitForTimeout(600);await p.evaluate(()=>window.SukunDiscoveryR1158.open('okumalar',document.querySelector('[data-discovery=okumalar]')));await p.waitForTimeout(800);
  await p.evaluate(()=>{const s=document.getElementById('r1064ReadingContent');let d=s.closest('details');while(d){d.open=true;d=d.parentElement.closest('details')}});
  await p.waitForFunction(()=>['r1064ReadingSelect','r1064ReadingContent','r1064ReadingSource'].every(id=>getComputedStyle(document.getElementById(id)).justifyContent==='center'),null,{timeout:5000}).catch(()=>{});await p.waitForTimeout(200);
  const r=await p.evaluate(()=>['r1064ReadingSelect','r1064ReadingContent','r1064ReadingSource'].map(id=>{const s=document.getElementById(id),c=getComputedStyle(s),b=s.getBoundingClientRect(),card=s.closest('.r1064-reading,#r1064ReadingExplorer').getBoundingClientRect();
   return{icon:getComputedStyle(s,'::picker-icon').marginInlineStart,id,theme:document.documentElement.dataset.r1074Theme,jc:c.justifyContent,tal:c.textAlignLast,pl:parseFloat(c.paddingLeft),pr:parseFloat(c.paddingRight),ws:c.whiteSpace,inCard:b.left>=card.left-1&&b.right<=card.right+1,h:Math.round(b.height),scrollW:s.scrollWidth,clientW:s.clientWidth}}));
  for(const x of r){assert.equal(x.theme,'berhet');assert.equal(x.jc,'center',w+' '+x.id);assert.equal(x.tal,'center');assert(x.pl>=24&&x.pr>=24,JSON.stringify(x));assert(x.inCard,x.id);assert(x.icon!=='auto'&&parseFloat(x.icon)<20,'▼ yazının yanında: '+x.icon);assert(x.scrollW<=x.clientW+1,JSON.stringify(x));}
  await p.evaluate(()=>{const b=document.getElementById('r1064ReadingSelect').getBoundingClientRect();window.scrollBy(0,b.top-330)});await p.waitForTimeout(300);
  await p.screenshot({path:path.join(path.dirname(out),`secim-${w}.png`),clip:{x:0,y:280,width:w,height:300}});
  ok(`${w}px: üç seçim kutusu ortalı, metin ve ▼ taşların içinde, taşma yok`,r);
  /* r1311: dolgu yüksekliğe bağlıyken iki seçim saniyede ~34 kez stil yazıyordu (ısınma). Hepsi açıkken sakin kalmalı. */
  await p.evaluate(()=>{for(const d of document.querySelectorAll('#tab-zkr details'))d.open=true});await p.waitForTimeout(1500);
  const mut=await p.evaluate(()=>new Promise(res=>{let n=0;const mo=new MutationObserver(ms=>{for(const m of ms)if(m.target.tagName==='SELECT')n++});mo.observe(document.body,{subtree:true,attributes:true,attributeFilter:['style']});setTimeout(()=>{mo.disconnect();res(n)},2500)}));
  assert(mut<=8,'seçim stilleri durmadan yazılıyor: '+mut);
  ok(`${w}px: bütün bölümler açıkken seçim kutuları sakin (2,5 sn'de ${mut} stil yazımı)`,{mut});
  assert.deepEqual(f.errors,[]);await f.close();f=null;
 }
}catch(e){report.fatal=e.stack;process.exitCode=1}finally{if(f)await f.close();report.total=report.checks.length;report.allPassed=!report.fatal;fs.writeFileSync(out,JSON.stringify(report,null,2));console.log(JSON.stringify({total:report.total,allPassed:report.allPassed,fatal:report.fatal?.slice(0,800)}))}})();
