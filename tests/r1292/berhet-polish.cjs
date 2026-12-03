'use strict';
// r1292: Berhetiyye cilası — tefekkürden çıkınca çark altında boş çubuk ve "Göster" yok,
// "Daha fazla" sayfası Berhetiyye çerçevesinde, Atlas (28 isim) telefonda kaydırmasız sığar,
// sürüm rozetinin süs uçları tam, Seans günlüğü kapatma işareti ortada.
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
  const ctx=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,serviceWorkers:'block',locale:'tr-TR',reducedMotion:'reduce'});
  await ctx.route('**/*',r=>r.request().url().startsWith(origin+'/')||/^(data|blob):/.test(r.request().url())?r.continue():r.abort());
  await ctx.addInitScript(tour=>{try{localStorage.setItem('sukun.obSeenBuild',tour);localStorage.setItem('sukun.onboardSeen','1')}catch(_){}},TOUR);
  const p=await ctx.newPage();const errors=[];p.on('pageerror',e=>errors.push(String(e)));
  await p.goto(origin+'/nero.html',{waitUntil:'load',timeout:300000});
  await p.waitForTimeout(1500);await p.keyboard.press('Escape').catch(()=>{});
  await p.evaluate(()=>{window.KLT_AC?.('LABELLED-r1292-polish');document.querySelector('.wrap > nav.tabs .tab[data-t="zkr"]').click()});
  await p.waitForFunction(()=>!!document.getElementById('r920ModeBerhet'),null,{timeout:20000});await p.evaluate(()=>document.getElementById('r920ModeBerhet').click());
  await p.waitForFunction(()=>document.documentElement.getAttribute('data-r1074-theme')==='berhet',null,{timeout:20000});
  await p.selectOption('#r920JourneyMode','journey').catch(()=>{});await p.waitForTimeout(800);
  await p.evaluate(()=>document.getElementById('r920TefEnter')?.click());
  await p.waitForFunction(()=>document.body.classList.contains('sukun-tefekkur-mode')&&!!document.getElementById('r1290Dock'),null,{timeout:20000});
  await p.click('#r1290Exit');await p.waitForFunction(()=>!document.body.classList.contains('sukun-tefekkur-mode'),null,{timeout:20000});await p.waitForTimeout(600);
  const shown=id=>p.evaluate(id=>{const e=document.getElementById(id);return !!e&&!!e.getClientRects().length&&getComputedStyle(e).visibility!=='hidden'},id);
  await check('tefekkürden çıkınca çark altında boş çubuk ve Göster düğmesi yok; dört düğmeli şerit var',async()=>{
    const r={show:await shown('r1290Show'),bar:await shown('r1275WheelAudio'),dock:await shown('r1290Dock'),wheel:await shown('r924WheelFrame')};
    assert(!r.show&&!r.bar&&r.dock&&r.wheel,JSON.stringify(r));return r});
  await check('tefekkürde de çark altındaki boş ses çubuğu görünmez',async()=>{await p.evaluate(()=>document.getElementById('r920TefEnter')?.click());
    await p.waitForFunction(()=>document.body.classList.contains('sukun-tefekkur-mode'),null,{timeout:20000});await p.waitForTimeout(400);
    const r={bar:await shown('r1275WheelAudio'),show:await shown('r1290Show'),dock:await shown('r1290Dock')};
    await p.click('#r1290Exit');await p.waitForFunction(()=>!document.body.classList.contains('sukun-tefekkur-mode'),null,{timeout:20000});await p.waitForTimeout(400);
    assert(!r.bar&&!r.show&&r.dock,JSON.stringify(r));return r});
  await check('Daha fazla sayfası Berhetiyye zümrüt çerçevesinde',async()=>{await p.evaluate(()=>document.getElementById('r1290Dock').scrollIntoView({block:'center',behavior:'instant'}));await p.click('#r1290More');await p.waitForTimeout(400);
    const r=await p.evaluate(()=>{const s=document.getElementById('r1290Sheet'),c=getComputedStyle(s),h=getComputedStyle(s.querySelector('h2'));return {open:!s.hidden,bi:c.borderImageSource,bg:c.backgroundImage.slice(0,40),font:h.fontFamily}});
    if(out)await p.screenshot({path:path.join(out,'more.png')});
    await p.keyboard.press('Escape');await p.waitForTimeout(200);
    assert(r.open&&/panel-emerald/.test(r.bi)&&/gradient/.test(r.bg)&&/Georgia/.test(r.font),JSON.stringify(r));return r});
  await check('Berhetiyye Atlası telefonda üç sütun, iç kaydırma yok, ayrıntı ve Bu isme geç ekranda',async()=>{await p.evaluate(()=>window.SukunPracticeUI?.atlas?.()||document.getElementById('r920AtlasOpen')?.click());
    await p.waitForFunction(()=>document.getElementById('r920Atlas')?.open,null,{timeout:10000});await p.waitForTimeout(700);
    const r=await p.evaluate(()=>{const a=document.getElementById('r920Atlas'),l=a.querySelector('.r1215AtlasList'),b=[...document.querySelectorAll('#r920AtlasNodes > button')].filter(x=>!x.hidden);const q=e=>e.getBoundingClientRect();
      const ch=q(document.getElementById('r920AtlasChoose'));const clipped=b.filter(x=>x.scrollWidth>x.clientWidth+1||x.scrollHeight>x.clientHeight+1).map(x=>x.textContent);
      return {n:b.length,row:[q(b[0]).top,q(b[1]).top,q(b[2]).top,q(b[3]).top].map(Math.round),listScroll:l.scrollHeight-l.clientHeight,dlgScroll:a.scrollHeight-a.clientHeight,choose:[Math.round(ch.top),Math.round(ch.bottom)],vh:innerHeight,clipped,minH:Math.min(...b.map(x=>q(x).height))}});
    if(out)await p.screenshot({path:path.join(out,'atlas.png')});
    // Etkin süzgeci tek ismi bırakır (gizli isimler görünmez kalır).
    await p.selectOption('#r1215AtlasFilter','active').catch(()=>{});await p.waitForTimeout(250);
    const vis=await p.evaluate(()=>[...document.querySelectorAll('#r920AtlasNodes > button')].filter(x=>x.getClientRects().length).length);
    await p.selectOption('#r1215AtlasFilter','all').catch(()=>{});await p.keyboard.press('Escape');await p.waitForTimeout(300);
    assert(r.n===28&&Math.abs(r.row[0]-r.row[2])<2&&r.row[3]>r.row[0]+20,JSON.stringify(r));assert(r.listScroll<=1&&r.dlgScroll<=1,'scroll '+JSON.stringify(r));
    assert(r.choose[1]<=r.vh&&r.choose[0]>0&&!r.clipped.length&&r.minH>=40,JSON.stringify(r));assert(vis===1,'active filter visible '+vis);return {...r,activeFilter:vis}});
  await check('sürüm rozetinin iki ucundaki süs çerçevesi tam',async()=>{await p.locator('#surumEtiket').scrollIntoViewIfNeeded();await p.waitForTimeout(500);
    const r=await p.evaluate(()=>{const e=document.getElementById('surumEtiket'),c=getComputedStyle(e);return {biw:c.borderImageWidth,ex:window.SukunJewelFit?.explain?.(e)||null,text:e.textContent.trim()}});
    if(out)await p.locator('#surumEtiket').screenshot({path:path.join(out,'badge.png')});
    const ends=r.biw.split(/\s+/).map(parseFloat);const side=ends.length>1?ends[1]:ends[0];
    assert(side>=10,JSON.stringify(r));return r});
  await check('Seans günlüğü kapatma işareti düğmenin ortasında ve açık renkte',async()=>{await p.evaluate(()=>document.getElementById('logBtn').click());await p.waitForTimeout(500);
    const r=await p.evaluate(()=>{const b=document.getElementById('lsClose'),i=b.querySelector('svg')||b.querySelector('.ico');const q=b.getBoundingClientRect(),w=i.getBoundingClientRect();
      return {dx:Math.round((w.left+w.width/2)-(q.left+q.width/2)),dy:Math.round((w.top+w.height/2)-(q.top+q.height/2)),color:getComputedStyle(i).color,w:Math.round(w.width)}});
    if(out)await p.screenshot({path:path.join(out,'journal.png')});
    await p.evaluate(()=>document.getElementById('lsClose').click());
    assert(Math.abs(r.dx)<=1.5&&Math.abs(r.dy)<=1.5&&r.w>=14&&/255, 243, 220/.test(r.color),JSON.stringify(r));return r});
  await check('sayfa hatası yok',async()=>{assert(!errors.length,errors.join('\n'));return 0});
  await ctx.close();
 }finally{await browser.close();server.close()}
 const passed=results.filter(r=>r.passed).length;for(const r of results)console.log((r.passed?'PASS ':'FAIL ')+r.name+(r.passed?'':': '+r.error));
 const summary={passed,total:results.length,results};if(out){fs.mkdirSync(out,{recursive:true});fs.writeFileSync(path.join(out,'summary.json'),JSON.stringify(summary,null,2))}
 console.log(JSON.stringify({passed,total:results.length}));process.exit(passed===results.length?0:1);
})().catch(e=>{console.error(e);process.exit(1)});
