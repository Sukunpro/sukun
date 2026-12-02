'use strict';
// r1290: Tefekkür ekranı derli toplu: üstte Çık/Gizle, bilgi etiketleri, çark, dört düğmeli
// şerit (Duraklat · Bu ismi baştan · Sesler · Daha fazla), alttan açılan sayfalar, gizli düzen.
const fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const {chromium}=require('playwright');
const root=path.resolve(process.argv[2]||path.join(__dirname,'../..'));
const out=process.argv[3]?path.resolve(process.argv[3]):null;
const TOUR=JSON.stringify((/const OB_BUILD='([^']+)'/.exec(fs.readFileSync(path.join(root,'nero.html'),'utf8'))||[])[1]||'');
const mime={'.html':'text/html; charset=utf-8','.js':'application/javascript','.json':'application/json','.css':'text/css','.png':'image/png','.webp':'image/webp','.svg':'image/svg+xml','.woff2':'font/woff2','.mp3':'audio/mpeg','.wav':'audio/wav','.webmanifest':'application/manifest+json'};
const results=[];const assert=(ok,msg)=>{if(!ok)throw new Error(msg)};
async function check(name,fn){try{results.push({name,passed:true,evidence:await fn()})}catch(e){results.push({name,passed:false,error:String(e&&e.stack||e).slice(0,1500)})}}
(async()=>{
 const server=http.createServer((q,r)=>{let n;try{n=decodeURIComponent(new URL(q.url,'http://x').pathname)}catch(_){r.writeHead(400).end();return}
  const f=path.resolve(root,'.'+(n==='/'?'/index.html':n));if(!f.startsWith(root+path.sep)){r.writeHead(403).end();return}
  fs.readFile(f,(e,b)=>{if(e){r.writeHead(404).end();return}r.writeHead(200,{'Content-Type':mime[path.extname(f)]||'application/octet-stream','Cache-Control':'no-store'});r.end(b)})});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/tmp/sukun-browser/chromium',headless:true,args:['--no-sandbox','--disable-gpu']});
 try{
  for(const [width,height] of [[390,844],[1280,900]]){
   const ctx=await browser.newContext({viewport:{width,height},serviceWorkers:'block',locale:'tr-TR',reducedMotion:'reduce'});
   await ctx.route('**/*',r=>r.request().url().startsWith(origin+'/')||/^(data|blob):/.test(r.request().url())?r.continue():r.abort());
   await ctx.addInitScript(tour=>{try{localStorage.setItem('sukun.obSeenBuild',tour);localStorage.setItem('sukun.onboardSeen','1')}catch(_){}},TOUR);
   const p=await ctx.newPage();const errors=[];p.on('pageerror',e=>errors.push(String(e)));
   await p.goto(origin+'/nero.html',{waitUntil:'load',timeout:300000});
   await p.waitForTimeout(1500);await p.keyboard.press('Escape').catch(()=>{});
   await p.evaluate(()=>{window.KLT_AC?.('LABELLED-r1290-tefekkur');document.querySelector('.wrap > nav.tabs .tab[data-t="zkr"]').click()});
   await p.waitForFunction(()=>!!document.getElementById('r920ModeBerhet'),null,{timeout:20000});await p.evaluate(()=>document.getElementById('r920ModeBerhet').click());
   await p.waitForFunction(()=>document.documentElement.getAttribute('data-r1074-theme')==='berhet',null,{timeout:20000});
   await p.evaluate(()=>document.getElementById('r920TefEnter')?.click());
   await p.waitForFunction(()=>document.body.classList.contains('sukun-tefekkur-mode')&&!!document.getElementById('r1290Dock'),null,{timeout:20000});
   await p.selectOption('#r920JourneyMode','journey').catch(()=>{});await p.waitForTimeout(1200);
   const vis=sel=>p.evaluate(sel=>[...document.querySelectorAll(sel)].filter(e=>e.getClientRects().length&&getComputedStyle(e).visibility!=='hidden').length,sel);
   await check(`${width}px: üst şerit, bilgi etiketleri ve dört düğmeli şerit görünür`,async()=>{const r=await p.evaluate(()=>({bar:[...document.querySelectorAll('#r1290Bar button')].map(b=>b.innerText.trim()),chips:[...document.querySelectorAll('#r1290Chips span')].filter(s=>!s.hidden).map(s=>s.textContent),dock:[...document.querySelectorAll('#r1290Dock button')].filter(b=>b.getClientRects().length).map(b=>b.innerText.replace(/\s+/g,' ').trim())}));
     assert(/Çık/.test(r.bar.join())&&/Gizle/.test(r.bar.join()),JSON.stringify(r));assert(r.chips.some(c=>/^Hedef \d+/.test(c))&&r.chips.some(c=>/^\d+\/28$/.test(c)),JSON.stringify(r));
     assert(r.dock.length===4&&/Bu ismi baştan/.test(r.dock[1])&&/Sesler/.test(r.dock[2])&&/Daha fazla/.test(r.dock[3]),JSON.stringify(r));return r});
   await check(`${width}px: çarktaki ve şeritteki tekrarlar ekranda yok`,async()=>{const n={};for(const s of ['#r920TefExit','#r1056FocusControlsToggle','#r932EasyPlay','#r932EasyStop','#r920JourneyRestartAll','#r968ManualHint','#r938Hero .r920Stats > span','#r1275LayerPlay'])n[s]=await vis(s);
     assert(Object.values(n).every(v=>v===0),JSON.stringify(n));return n});
   await check(`${width}px: dokunma hedefleri en az 44 px`,async()=>{const r=await p.evaluate(()=>[...document.querySelectorAll('#r1290Bar button,#r1290Dock button')].filter(b=>b.getClientRects().length).map(b=>{const q=b.getBoundingClientRect();return [b.id,Math.round(q.width),Math.round(q.height)]}));assert(r.every(x=>x[1]>=44&&x[2]>=44),JSON.stringify(r));return r});
   await check(`${width}px: Daha fazla — tüm seyri baştan, bitir, ses kaynağı, ayarlar`,async()=>{await p.click('#r1290More');await p.waitForTimeout(250);
     const r=await p.evaluate(()=>({open:!document.getElementById('r1290Sheet').hidden,rows:[...document.querySelectorAll('#r1290Sheet .r1290Row b')].map(b=>b.textContent)}));
     assert(r.open&&r.rows.includes('Tüm seyri baştan')&&r.rows.includes('Seyri bitir')&&r.rows.includes('Ayarlar ve görünüm'),JSON.stringify(r));
     const conf=await p.evaluate(()=>{let asked='';const c=window.confirm;window.confirm=m=>{asked=String(m);return false};const row=[...document.querySelectorAll('#r1290Sheet .r1290Row')].find(b=>/Tüm seyri/.test(b.textContent));row.click();window.confirm=c;return asked});
     await p.waitForTimeout(300);
     const after=await p.evaluate(()=>({sheet:document.getElementById('r1290Sheet').hidden,tef:document.body.classList.contains('sukun-tefekkur-mode')}));
     assert(after.sheet&&after.tef,JSON.stringify(after));return {rows:r.rows,asked:conf.slice(0,80)}});
   await check(`${width}px: Sesler sayfası ambiyans ve frekans denetimlerini ekranda gösterir`,async()=>{await p.click('#r1290Sounds');await p.waitForTimeout(400);
     const r=await p.evaluate(()=>{const o=document.getElementById('r1275AudioOptions');const hit=id=>{const e=document.getElementById(id),q=e.getBoundingClientRect();const t=document.elementFromPoint(q.left+q.width/2,q.top+q.height/2);return q.width>0&&q.top>=0&&q.bottom<=innerHeight+1&&!!t&&(t===e||e.contains(t))};
       return {inSheet:!!o.closest('#r1290Sheet'),amb:hit('r1275Ambience'),act:hit('r1275AmbienceAction'),freq:hit('r1275FrequencyAction')}});
     // Gerçek dokunuşla: bir ambiyans seç ve aç; sonra kapat.
     const id=await p.evaluate(()=>[...document.getElementById('r1275Ambience').options].map(o=>o.value).filter(Boolean)[1]);
     await p.selectOption('#r1275Ambience',id);await p.click('#r1275AmbienceAction');
     await p.waitForFunction(id=>typeof AMB!=='undefined'&&!!AMB[id],id,{timeout:15000});
     await p.click('#r1275AmbienceAction');await p.waitForFunction(id=>!AMB[id],id,{timeout:15000});
     await p.keyboard.press('Escape');await p.waitForTimeout(200);const closed=await p.evaluate(()=>!document.getElementById('r1275AudioDetails').open&&document.getElementById('r1290Sheet').hidden&&!!document.getElementById('r1275AudioOptions').closest('#r1275AudioDetails'));
     assert(r.inSheet&&r.amb&&r.act&&r.freq&&closed,JSON.stringify({r,closed}));return r});
   await check(`${width}px: Gizle — yalnız çark ve Göster; Göster geri getirir`,async()=>{await p.click('#r1290Hide');await p.waitForTimeout(250);
     const hid={dock:await vis('#r1290Dock'),chips:await vis('#r1290Chips'),bar:await vis('#r1290Bar'),wheel:await vis('#r924WheelFrame'),show:await vis('#r1290Show')};
     await p.click('#r1290Show');await p.waitForTimeout(250);const back={dock:await vis('#r1290Dock'),show:await vis('#r1290Show')};
     assert(hid.dock===0&&hid.chips===0&&hid.bar===0&&hid.wheel===1&&hid.show===1&&back.dock===1&&back.show===0,JSON.stringify({hid,back}));return {hid,back}});
   if(width>=760)await check('geniş ekranda çark solda, şerit sağda',async()=>{const r=await p.evaluate(()=>{const w=document.getElementById('r924WheelFrame').getBoundingClientRect(),d=document.getElementById('r1290Dock').getBoundingClientRect();return {wheelRight:Math.round(w.right),dockLeft:Math.round(d.left)}});assert(r.dockLeft>=r.wheelRight-4,JSON.stringify(r));return r});
   await check(`${width}px: Ayarlar → Tefekkür ekranı: Klasik eski düzeni geri getirir, Yeni geri alır`,async()=>{const r=await p.evaluate(async()=>{SukunTefekkurLayout.setClassic(true);await new Promise(r=>setTimeout(r,200));
      const c={attr:document.body.hasAttribute('data-r1290-tef'),dock:document.getElementById('r1290Dock').getClientRects().length,exit:document.getElementById('r920TefExit').getClientRects().length};
      SukunTefekkurLayout.setClassic(false);await new Promise(r=>setTimeout(r,200));return {c,n:{attr:document.body.hasAttribute('data-r1290-tef'),dock:document.getElementById('r1290Dock').getClientRects().length}}});
     assert(!r.c.attr&&r.c.dock===0&&r.c.exit>0&&r.n.attr&&r.n.dock>0,JSON.stringify(r));return r});
   await check(`${width}px: Çık tefekkürden çıkarır; normal çark ekranı aynı şeridi taşır`,async()=>{await p.click('#r1290Exit');await p.waitForTimeout(900);
     await p.evaluate(()=>document.querySelector('.wrap > nav.tabs .tab[data-t="zkr"]').click());await p.waitForTimeout(600);
     const r=await p.evaluate(()=>({tef:document.body.classList.contains('sukun-tefekkur-mode'),view:document.body.dataset.r1290View,dock:[...document.querySelectorAll('#r1290Dock button')].filter(b=>b.getClientRects().length).length,bar:document.getElementById('r1290Bar')?.getClientRects().length||0,enter:document.getElementById('r920TefEnter')?.getClientRects().length||0}));
     const dup={};for(const s of ['#r932EasyPlay','#r1056FinishRow','#r1056ReadingSource','#r1056FocusControlsToggle','#r1275LayerPlay'])dup[s]=await vis(s);
     assert(!r.tef&&r.view==='normal'&&r.dock===4&&r.bar===0&&r.enter===1,JSON.stringify(r));assert(Object.values(dup).every(v=>v===0),JSON.stringify(dup));return {r,dup}});
   await check(`${width}px: sayfa hatası yok`,async()=>{assert(!errors.length,errors.join('\n'));return true});
   await ctx.close();
  }
 }finally{await browser.close();server.close()}
 const passed=results.filter(r=>r.passed).length;
 const report={passed,total:results.length,results,scope:'Native Chromium DOM, geometry and state for the r1290/r1291 practice layout (tefekkür and normal wheel view); no pixel claim.'};
 if(out){fs.mkdirSync(path.dirname(out),{recursive:true});fs.writeFileSync(out,JSON.stringify(report,null,1))}
 console.log(JSON.stringify({passed,total:results.length,failures:results.filter(r=>!r.passed).map(r=>[r.name,r.error.slice(0,400)])},null,1));process.exitCode=passed===results.length?0:1;
})().catch(e=>{console.error(e);process.exitCode=1});
