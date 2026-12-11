'use strict';
// r1347: Berhetiyye taşları tek tasarım dilinde.
// - Dar taşlar (işlemeli uçlar 14 px'e sığmıyorsa) aynı renkte ana menü çerçevesini (r1287) alır; hiçbir taş ezik uçlu kalmaz.
// - Uçlar her zaman simetrik; aynı sıradaki kardeş taşlar eşit uç alır; köşe rozetleri uçları daraltmaz.
// - Oynatıcıda sayaç/bilgi kutucukları işlemeli uçlu (r1133), küçük düğmeler ve logo ana menü çerçeveli.
// - Standart temada Max'teki logo kesilmez; bildirim süzgeç taşları tam çerçeveli; medya kapağı logoyu ortada küçük taşır.
const path=require('path'),fs=require('fs'),assert=require('assert/strict');
const root=path.resolve(process.argv[2]||'.'),out=path.resolve(process.argv[3]||'/tmp/r1347/report.json');
const {fixture}=require(path.join(root,'tests/r1064/browser-fixture.cjs'));
fs.mkdirSync(path.dirname(out),{recursive:true});
const report={checks:[],limitations:['Disposable Chromium at 360x780.']};
const ok=(n,e)=>report.checks.push({name:n,passed:true,evidence:e});let f;
const caps=w=>{const t=w.split(' ');return [t[1]??t[0],t[3]??t[1]??t[0]].map(parseFloat)};
(async()=>{try{
 // 1) Standart tema: Max'te logo yatay ve tam.
 f=await fixture(root,{width:360,height:780,hasTouch:true,seed:{'sukun.onboardSeen':'1','sukun.obDone':'1','sukun.r920.focus':'0'}});let p=f.page;
 await p.evaluate(()=>{window.obClose?.();document.getElementById('dcClose')?.click();KLT_KABUL?.()});await p.waitForTimeout(600);
 await p.locator('.tab[data-t="frq"]').click();await p.waitForTimeout(400);await p.evaluate(()=>{const b=document.getElementById('frToggle');b.scrollIntoView();b.click()});
 await p.waitForFunction(()=>document.getElementById('r170Now')?.getClientRects().length,null,{timeout:15000});
 await p.evaluate(()=>SukunDockSize.set('max',true));await p.waitForTimeout(700);
 const L=await p.evaluate(()=>{const s=document.querySelector('#r633DockGrip>span');const b=getComputedStyle(s,'::before');return {dir:getComputedStyle(s).flexDirection,w:b.width,h:b.height,size:b.backgroundSize}});
 assert.equal(L.dir,'row');assert.equal(L.size,'52px 52px');assert.equal(L.h,'28px');ok('Standart tema Max: logo yatay, tam boyutta',L);
 const art=await p.evaluate(()=>new Promise(r=>{const a=window.SukunMediaArtworkR1028?.[0];const i=new Image();i.onload=()=>r({src:a.src,w:i.naturalWidth,h:i.naturalHeight});i.onerror=()=>r(null);i.src=a.src}));
 assert.ok(art&&/sukun-media-art-r1347\.png/.test(art.src)&&art.w===512&&art.h===512,'medya kapağı '+JSON.stringify(art));ok('Medya kapağı: koyu zeminde ortalanmış logo (512×512)',art);
 await f.close();f=null;
 // 2) Berhetiyye.
 f=await fixture(root,{width:360,height:780,hasTouch:true,seed:{'sukun.onboardSeen':'1','sukun.obDone':'1','sukun.r920.focus':'0'}});p=f.page;
 await p.emulateMedia({reducedMotion:'reduce'});
 await p.evaluate(()=>{window.obClose?.();document.getElementById('dcClose')?.click();KLT_KABUL();SukunTabOwner.run('manual',()=>SukunSessionState.command('select',{mode:'berhet',index:0,journeyKind:'single'}),{prime:false,releaseAfter:true})});
 await p.waitForFunction(()=>document.documentElement.dataset.r1074Theme==='berhet'&&window.SukunJewelFit,null,{timeout:15000});await p.waitForTimeout(800);
 const tara=()=>p.evaluate(()=>{const o=[];for(const e of document.querySelectorAll('[data-r1288-jewel]')){if(!e.getClientRects().length)continue;const R=e.getBoundingClientRect();if(R.width<8)continue;const c=getComputedStyle(e);
   o.push({id:e.id||e.className?.toString().split(' ')[0]||e.tagName,par:e.parentElement?.id||e.parentElement?.className?.toString().split(' ')[0]||'',src:(/premium\/([^")?]+)/.exec(c.borderImageSource)||[])[1]||'',biw:c.borderImageWidth,ince:e.getAttribute('data-r1347-ince')})}return o});
 let tum=[];
 for(const t of ['amb','frq','zkr','rx']){await p.locator(`.tab[data-t="${t}"]`).click();await p.waitForTimeout(900);await p.evaluate(()=>{for(const d of document.querySelectorAll('details'))if(d.getClientRects().length)d.open=true});await p.waitForTimeout(900);tum=tum.concat((await tara()).map(x=>({...x,t})))}
 const ezik=tum.filter(x=>/r1133\//.test(x.src)&&Math.min(...caps(x.biw))<14&&!/%/.test(x.biw.split(' ')[1]||''));
 assert.equal(ezik.length,0,'ezik uçlu taş: '+JSON.stringify(ezik.slice(0,6)));
 const inceler=tum.filter(x=>x.ince);assert.ok(inceler.length>=20,'dar taş az: '+inceler.length);assert.ok(inceler.every(x=>/r1287\/tab-/.test(x.src)));
 ok('Ezik uçlu taş kalmadı; dar taşlar ana menü çerçevesinde',{toplam:tum.length,ince:inceler.length});
 const asim=tum.filter(x=>{const [r,l]=caps(x.biw);return Math.abs(r-l)>.5});assert.equal(asim.length,0,'asimetrik: '+JSON.stringify(asim.slice(0,5)));ok('Tüm taşların uçları simetrik',tum.length);
 const sira=[['act','frq'],['hizBtn','frq']];
 for(const [cls,t] of sira){const g=tum.filter(x=>x.t===t&&x.id===cls||x.t===t&&x.par&&tum.some(y=>y.id===cls&&y.par===x.par));const ws=new Set(g.filter(x=>x.par===g[0]?.par).map(x=>x.src.split('/')[0]+x.biw));assert.ok(ws.size<=1,cls+' sırası karışık: '+[...ws])}
 ok('Bir sıradaki taşlar aynı çerçeve ve uç genişliğinde',null);
 // Oynatıcı
 await p.locator('.tab[data-t="zkr"]').click();await p.waitForTimeout(400);
 await p.evaluate(()=>{window.ZA_KAPALI_SET?.(true);document.getElementById('r920Play')?.click()});await p.waitForFunction(()=>/Berhet/.test(document.getElementById('r588Title')?.textContent||''),null,{timeout:15000});
 await p.evaluate(()=>SukunDockSize.set('max',true));await p.waitForTimeout(1000);
 const D=await p.evaluate(()=>{const src=e=>(/premium\/([^")?]+)/.exec(getComputedStyle(e).borderImageSource)||[])[1]||'';const q=s=>[...document.querySelectorAll(s)].filter(e=>e.getClientRects().length);
  return {stats:q('#r659DockBody .r588Stats>span').map(src),meta:q('#r659DockBody .r588Meta>span').map(src),mode:q('#r588DockShell .r588Mode button').map(src),alerts:q('#r588DockShell .r588Alert').map(e=>[src(e),getComputedStyle(e).borderImageWidth]),grip:src(document.querySelector('#r633DockGrip>span')),
   wide:['r920DockPrev','r920DockNext','r920DockAmbience','r588Details'].map(i=>getComputedStyle(document.getElementById(i)).borderImageWidth),scroll:(b=>[b.scrollHeight,b.clientHeight])(document.getElementById('r659DockBody'))}});
 assert.ok(D.stats.length>=6&&D.stats.every(s=>/^r1133\/gem-(akuamarin-r1347|topaz)\.webp$/.test(s)),'sayaçlar '+D.stats);
 assert.ok(D.meta.length>=2&&D.meta.every(s=>s==='r1133/gem-erguvan-r1347.webp'),'bilgi '+D.meta);
 assert.ok(D.mode.length>=6&&D.mode.every(s=>/^r1287\/tab-/.test(s)),'alt sıra '+D.mode);assert.ok(/^r1287\/tab-sapphire/.test(D.grip));
 assert.ok(D.alerts.every(([s,w])=>/^r1287\/tab-/.test(s)&&Math.abs(caps(w)[0]-caps(w)[1])<.5),'bildirim taşları '+JSON.stringify(D.alerts));
 assert.equal(new Set(D.wide).size,1,'geniş sıra eşit değil '+D.wide);assert.ok(D.scroll[0]<=D.scroll[1]+1,'Max kaydırma '+D.scroll);
 ok('Oynatıcı: kutucuklar işlemeli uçlu, küçük düğmeler ve logo ana menü çerçeveli, sıralar eşit, kaydırmasız',D);
 // Bildirim süzgeçleri
 await p.evaluate(()=>document.querySelector('#r588DockShell .r588Alert')?.click());await p.waitForFunction(()=>{const b=[...document.querySelectorAll('#r554AlertDrawer .r554Filter')].filter(x=>!x.hidden&&x.getClientRects().length);return b.length>=3&&b.every(x=>x.style.getPropertyValue('border-image-width'))},null,{timeout:10000}).catch(()=>{});await p.waitForTimeout(300);
 const F=await p.evaluate(()=>[...document.querySelectorAll('#r554AlertDrawer .r554Filter')].filter(b=>!b.hidden&&b.getClientRects().length).map(b=>({w:getComputedStyle(b).borderImageWidth,mark:getComputedStyle(b.querySelector('.r554FilterMark')).display})));
 assert.ok(F.length>=3);assert.ok(F.every(x=>x.mark==='none'));const cw=F.map(x=>caps(x.w));assert.ok(cw.every(([a,b])=>a===b&&a>=14),'süzgeç uçları '+JSON.stringify(F));assert.equal(new Set(cw.map(x=>x[0])).size,1);
 ok('Bildirim süzgeç taşları tam, simetrik ve eşit uçlu',F);
 assert.deepEqual(f.errors||[],[]);ok('Sayfa hatası yok',null);
}catch(e){report.checks.push({name:'fail',passed:false,error:e.stack});}
finally{try{await f?.close?.()}catch(_){}}
report.passed=report.checks.filter(c=>c.passed).length;report.total=report.checks.length;fs.writeFileSync(out,JSON.stringify(report,null,1));
console.log(JSON.stringify({passed:report.passed,failed:report.checks.filter(c=>!c.passed).map(c=>c.error?.slice(0,900))}));process.exit(report.checks.every(c=>c.passed)?0:1);
})();
