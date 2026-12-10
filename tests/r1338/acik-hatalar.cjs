'use strict';
// r1338: Canlı videoda görülen açık hatalar.
// 1) «Hizbü'l-Vikâye» özet çubuğunun sağ ucu daralıp kesik görünüyordu → kısa başlık, uçlar tam.
// 2) «Neden iki farklı metin var?» bilgi özeti üç satıra inip çerçevenin üstüne biniyordu → kısa yazı, sabit uç kalınlığı.
// 3) Üst menü yukarı kaydırınca, adres çubuğu açılıp kapanınca (yalnız yükseklik değişimi) ve ince şeritteki simgeye
//    dokununca büyüyüp içeriği örtüyordu → büyük menü yalnız sayfa başında açılır.
// 4) YouTube'a giden «Arapça okuyuşu dinle» bağlantısı kaldırıldı.
const path=require('path'),fs=require('fs'),assert=require('assert/strict');
const root=path.resolve(process.argv[2]||'.'),out=path.resolve(process.argv[3]||'/tmp/r1338/report.json');
const {fixture}=require(path.join(root,'tests/r1064/browser-fixture.cjs'));
fs.mkdirSync(path.dirname(out),{recursive:true});
const report={checks:[],limitations:['Disposable Chromium at 360 px with Roboto as on Android; the device font scale is not emulated.']};
const ok=(n,e)=>report.checks.push({name:n,passed:true,evidence:e});let f;
(async()=>{try{
 const src=fs.readFileSync(path.join(root,'nero.html'),'utf8');
 assert(!/youtube\.com|youtu\.be/i.test(src),'YouTube bağlantısı duruyor');assert(!src.includes('>▶ Arapça okuyuşu dinle<'));
 ok('YouTube «Arapça okuyuşu dinle» bağlantısı ve çevirisi kaldırıldı',{});
 f=await fixture(root,{width:360,height:780,seed:{'sukun.onboardSeen':'1','sukun.obDone':'1','sukun.r920.focus':'0'}});const p=f.page;
 await p.evaluate(()=>{window.obClose?.();document.getElementById('dcClose')?.click();KLT_KABUL();SukunTabOwner.run('manual',()=>SukunSessionState.command('select',{mode:'berhet',index:0,journeyKind:'single'}),{prime:false,releaseAfter:true});});
 await p.waitForFunction(()=>document.documentElement.dataset.r1074Theme==='berhet',null,{timeout:10000});
 await p.evaluate(()=>{document.querySelector('.tab[data-t="zkr"]')?.click();});await p.waitForTimeout(500);
 await p.addStyleTag({content:'*:not([lang=ar]){font-family:Roboto,sans-serif!important}'});
 await p.evaluate(()=>{let e=document.getElementById('hzvBox');while(e){if(e.tagName==='DETAILS')e.open=true;const cs=getComputedStyle(e);if(cs.display==='none'||e.hidden){e.hidden=false;e.style.setProperty('display','block','important')}e=e.parentElement}});
 await p.waitForFunction(()=>document.querySelector('.hzaRivayet>summary'),null,{timeout:8000});await p.waitForTimeout(1200);
 const ozet=await p.evaluate(()=>{const s=document.querySelector('#hzvBox>summary'),x=SukunJewelFit.explain(s),r=s.getBoundingClientRect(),pr=document.getElementById('hzvBox').getBoundingClientRect();
   return{text:s.textContent.trim(),x,in:r.left>=pr.left-1&&r.right<=pr.right+1}});
 assert.equal(ozet.text,"Hizbü'l-Vikâye");assert(ozet.in,'çubuk kutudan taşıyor');
 assert(!ozet.x||(ozet.x.nl>=ozet.x.endL-.5&&ozet.x.nr>=ozet.x.endR-.5),'uçlar daraltıldı: '+JSON.stringify(ozet.x));
 ok('«Hizbü\'l-Vikâye» çubuğu kutunun içinde, iki ucu da tam',ozet);
 const bilgi=await p.evaluate(()=>{const out=[];for(const fs of ['',17,20]){const s=document.querySelector('.hzaRivayet>summary');if(fs)s.style.setProperty('font-size',fs+'px','important');
   const r=s.getBoundingClientRect(),rg=document.createRange();rg.selectNodeContents(s);const t=[...rg.getClientRects()].filter(q=>q.width>2);
   const top=Math.min(...t.map(q=>q.top)),bot=Math.max(...t.map(q=>q.bottom));const cs=getComputedStyle(s);
   out.push({fs:cs.fontSize,text:s.textContent.trim(),h:Math.round(r.height),ustBosluk:Math.round(top-r.top),altBosluk:Math.round(r.bottom-bot),uc:cs.borderImageWidth})}
   document.querySelector('.hzaRivayet>summary').style.removeProperty('font-size');return out});
 /* r1339: bilgi özeti artık taş çerçevesiz sade satır; yazı kutunun içinde kalmalı */for(const b of bilgi){assert.equal(b.text,'Neden iki farklı metin var?');const m=b.uc==='1'||b.uc==='none'?6:12;assert(b.ustBosluk>=m&&b.altBosluk>=m,'yazı uca biniyor: '+JSON.stringify(b))}
 ok('Bilgi özeti büyük yazıda da çok satırlı kalır, yazı üst ve alt uca binmez',bilgi);
 await p.evaluate(()=>scrollTo(0,0));await p.waitForTimeout(300);
 const menu=await p.evaluate(async()=>{const W=window,C=()=>document.documentElement.classList.contains('r1315MenuInce'),bek=ms=>new Promise(r=>setTimeout(r,ms)),jest=()=>W.dispatchEvent(new Event('touchmove'));
   const r={};for(const y of [200,600,1000]){jest();scrollTo(0,y);await bek(450)}r.asagi=C();
   for(const y of [800,500,300]){jest();scrollTo(0,y);await bek(450)}r.yukari=C();
   W.dispatchEvent(new Event('resize'));await bek(100);r.adresCubugu=C();
   document.querySelector('.wrap > nav.tabs .tab[data-t="zkr"]')?.click();await bek(200);r.dokunma=C();
   await bek(900);r.y=scrollY;jest();scrollTo(0,0);await bek(450);if(scrollY>40){jest();scrollTo(0,0);await bek(450)}r.y2=scrollY;r.sayfaBasi=C();return r});
 const {y,y2,...m}=menu;assert.deepEqual(m,{asagi:true,yukari:true,adresCubugu:true,dokunma:true,sayfaBasi:false},JSON.stringify(menu));
 ok('Üst menü aşağı kaydırınca incelir; yukarı kaydırma, yalnız yükseklik değişimi ve şeritte dokunma büyütmez; sayfa başında açılır',menu);
 assert.deepEqual(f.errors,[]);
}catch(e){report.fatal=String(e&&e.stack||e);}
finally{try{await f?.close()}catch(_){}report.passed=report.checks.length;report.total=report.checks.length;fs.writeFileSync(out,JSON.stringify(report,null,1));console.log(JSON.stringify({passed:report.checks.length,fatal:report.fatal?.slice(0,900)}));process.exitCode=report.fatal?1:0;}})();
