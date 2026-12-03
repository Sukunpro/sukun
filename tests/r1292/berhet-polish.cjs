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
  const ctx=await browser.newContext({viewport:{width:+(process.env.R1292_VW||360),height:+(process.env.R1292_VH||800)},hasTouch:true,serviceWorkers:'block',locale:'tr-TR',reducedMotion:'reduce'});
  await ctx.route('**/*',r=>r.request().url().startsWith(origin+'/')||/^(data|blob):/.test(r.request().url())?r.continue():r.abort());
  await ctx.addInitScript(tour=>{try{localStorage.setItem('sukun.obSeenBuild',tour);localStorage.setItem('sukun.onboardSeen','1');localStorage.setItem('sukun.zikir.quickControls.focus.v1','1')}catch(_){}},TOUR);
  const p=await ctx.newPage();const errors=[];p.on('pageerror',e=>errors.push(String(e)));
  await p.goto(origin+'/nero.html',{waitUntil:'load',timeout:300000});
  await p.waitForTimeout(1500);await p.keyboard.press('Escape').catch(()=>{});
  await p.evaluate(()=>{window.KLT_AC?.('LABELLED-r1292-polish');document.querySelector('.wrap > nav.tabs .tab[data-t="zkr"]').click()});
  await p.waitForFunction(()=>!!document.getElementById('r920ModeBerhet'),null,{timeout:20000});await p.evaluate(()=>document.getElementById('r920ModeBerhet').click());
  await p.waitForFunction(()=>document.documentElement.getAttribute('data-r1074-theme')==='berhet',null,{timeout:20000});
  await p.selectOption('#r920JourneyMode','journey').catch(()=>{});await p.waitForTimeout(800);
  await p.evaluate(()=>document.getElementById('r920TefEnter')?.click());
  await p.waitForFunction(()=>document.body.classList.contains('sukun-tefekkur-mode')&&!!document.getElementById('r1290Dock'),null,{timeout:20000});
  await check('r1294: tefekkür boştayken kendi düğmelerini sürekli yeniden yazmaz (ısınma döngüsü yok)',async()=>{
    const r=await p.evaluate(()=>new Promise(res=>{let n=0;const mo=new MutationObserver(l=>{for(const m of l){const t=m.target.nodeType===3?m.target.parentElement:m.target;if(t&&t.closest?.('#r1290Bar,#r1290Dock,#r1290Chips,#r1290Show,#r1290Progress,#r1293WheelSource,.r920Path'))n++}});mo.observe(document.body,{subtree:true,childList:true,attributes:true,characterData:true});setTimeout(()=>{mo.disconnect();res(n)},2000)}));
    assert(r<20,'mutations in 2s: '+r);return {mutations2s:r}});
  await check('r1298: alt şerit yazıları kesilmeden tam görünür (Bu ismi baştan)',async()=>{
    const r=await p.evaluate(()=>[...document.querySelectorAll('#r1290Dock > button:not([hidden])')].map(b=>{const l=b.querySelector('.r1290Lb'),q=l.getBoundingClientRect(),bq=b.getBoundingClientRect(),cs=getComputedStyle(b);
      return {t:l.textContent,fits:l.scrollWidth<=l.clientWidth+1&&q.left>=bq.left+parseFloat(cs.borderLeftWidth)-1&&q.right<=bq.right-parseFloat(cs.borderRightWidth)+1&&q.top>=bq.top&&q.bottom<=bq.bottom,fs:parseFloat(getComputedStyle(l).fontSize)}}));
    assert(r.some(x=>x.t==='Bu ismi baştan')&&r.every(x=>x.fits&&x.fs>=12),JSON.stringify(r));return r});
  await check('r1293: tefekkürde Çık · Atlas · Seyir · Gizle tek satırda, taşmadan',async()=>{await p.waitForTimeout(400);
    const r=await p.evaluate(()=>{const ids=['r1290Exit','r920AtlasOpen','r920JourneyLabel','r1290Hide'];return ids.map(id=>{const e=document.getElementById(id),q=e.getBoundingClientRect();return {id,top:Math.round(q.top),bottom:Math.round(q.bottom),left:Math.round(q.left),right:Math.round(q.right),h:Math.round(q.height),over:e.scrollWidth>e.clientWidth+1}}).concat([{vw:innerWidth}])});
    const [ex,at,sy,hd,{vw}]=r;const same=Math.max(...[ex,at,sy,hd].map(x=>x.top))-Math.min(...[ex,at,sy,hd].map(x=>x.top));
    assert(same<=8&&ex.right<=at.left&&at.right<=sy.left&&sy.right<=hd.left&&ex.left>=0&&hd.right<=vw&&[ex,at,sy,hd].every(x=>!x.over&&x.h>=40),JSON.stringify(r));return r});
  await check('r1293: okuyuş durumu çarkın ortasında Kalan altında, biraz küçük yazıyla',async()=>{
    const r=await p.evaluate(()=>{const w=document.getElementById('r1293WheelSource'),k=document.getElementById('wheelRemainingUX'),c=document.getElementById('r1290Source');const q=w.getBoundingClientRect(),kq=k.getBoundingClientRect(),cs=getComputedStyle(w);
      return {text:w.textContent,inCore:!!w.closest('#r920Counter .r920CounterCore'),below:q.top>=kq.bottom-1,fs:parseFloat(cs.fontSize),kfs:parseFloat(getComputedStyle(k).fontSize),chipW:Math.round(c.getBoundingClientRect().width),chipText:c.textContent}});
    assert(r.text&&r.text===r.chipText&&r.inCore&&r.below&&r.fs>=9.5&&r.fs<=r.kfs&&r.chipW<=4,JSON.stringify(r));return r});
  await p.click('#r1290Exit');await p.waitForFunction(()=>!document.body.classList.contains('sukun-tefekkur-mode'),null,{timeout:20000});await p.waitForTimeout(600);
  await check('r1293: çark ekranında Ebced hedefi/Kalan kartları yok; Kalan ✎ etiketi düzeltme formunu açar',async()=>{
    const r=await p.evaluate(()=>{const st=document.querySelector('#r938Hero .r920Stats'),k=document.getElementById('r1290Remain');return {stats:!!st&&!!st.getClientRects().length,chip:k&&!k.hidden&&!!k.getClientRects().length,text:k?.textContent,target:document.getElementById('r1290Target')?.textContent}});
    assert(!r.stats&&r.chip&&/^Kalan \d+ ✎$/.test(r.text)&&/^Hedef \d+$/.test(r.target),JSON.stringify(r));
    await p.click('#r1290Remain');await p.waitForTimeout(900);
    const f=await p.evaluate(()=>{const f=document.getElementById('r1227CountForm');return {open:!f.hidden&&!!f.getClientRects().length,focus:document.activeElement?.id}});
    await p.evaluate(()=>document.getElementById('r1227CountCancel')?.click());await p.keyboard.press('Escape');await p.waitForTimeout(300);
    await p.evaluate(()=>{document.body.removeAttribute('data-r1290-panel');const t=document.getElementById('r938PanelToggle');if(t?.getAttribute('aria-expanded')==='true')t.click()});await p.waitForTimeout(300);
    assert(f.open&&f.focus==='r1227CountValue',JSON.stringify(f));return {...r,...f}});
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
    const r=await p.evaluate(()=>{const s=document.getElementById('r1290Sheet'),c=getComputedStyle(s),h=getComputedStyle(s.querySelector('h2'));const rows=[...s.querySelectorAll('.r1290Row')].map(r=>getComputedStyle(r).borderImageSource);return {open:!s.hidden,bi:c.borderImageSource,bg:c.backgroundImage.slice(0,40),font:h.fontFamily,rows:rows.length,rowsFramed:rows.every(x=>/panel-emerald|r1133\/gem-/.test(x))}});
    if(out)await p.screenshot({path:path.join(out,'more.png')});
    await p.keyboard.press('Escape');await p.waitForTimeout(200);
    assert(r.open&&/panel-emerald/.test(r.bi)&&/gradient/.test(r.bg)&&/Georgia/.test(r.font)&&r.rows>=3&&r.rowsFramed,JSON.stringify(r));return r});
  await check('Berhetiyye Atlası telefonda üç sütun, iç kaydırma yok, ayrıntı ve Bu isme geç ekranda',async()=>{await p.evaluate(()=>window.SukunPracticeUI?.atlas?.()||document.getElementById('r920AtlasOpen')?.click());
    await p.waitForFunction(()=>document.getElementById('r920Atlas')?.open,null,{timeout:10000});await p.waitForTimeout(700);
    const r=await p.evaluate(()=>{const a=document.getElementById('r920Atlas'),l=a.querySelector('.r1215AtlasList'),b=[...document.querySelectorAll('#r920AtlasNodes > button')].filter(x=>!x.hidden);const q=e=>e.getBoundingClientRect();
      const ch=q(document.getElementById('r920AtlasChoose'));const clipped=b.filter(x=>{const n=x.querySelector('.r1215AtlasName')||x;return n.scrollWidth>n.clientWidth+1||n.getBoundingClientRect().bottom>x.getBoundingClientRect().bottom+1}).map(x=>x.textContent);
      return {n:b.length,row:[q(b[0]).top,q(b[1]).top,q(b[2]).top,q(b[3]).top].map(Math.round),listScroll:l.scrollHeight-l.clientHeight,dlgScroll:a.scrollHeight-a.clientHeight,choose:[Math.round(ch.top),Math.round(ch.bottom)],vh:innerHeight,clipped,minH:Math.min(...b.map(x=>q(x).height))}});
    r.placeholder=await p.evaluate(()=>{const q=document.getElementById('r1215AtlasSearch');return {ph:q.placeholder,fits:(()=>{const c=document.createElement('canvas').getContext('2d');const cs=getComputedStyle(q);c.font=cs.fontWeight+' '+cs.fontSize+' '+cs.fontFamily;return c.measureText(q.placeholder).width<=q.clientWidth-parseFloat(cs.paddingLeft)-parseFloat(cs.paddingRight)})()}});
    if(out)await p.screenshot({path:path.join(out,'atlas.png')});
    // Etkin süzgeci tek ismi bırakır (gizli isimler görünmez kalır).
    await p.selectOption('#r1215AtlasFilter','active').catch(()=>{});await p.waitForTimeout(250);
    const vis=await p.evaluate(()=>[...document.querySelectorAll('#r920AtlasNodes > button')].filter(x=>x.getClientRects().length).length);
    await p.selectOption('#r1215AtlasFilter','all').catch(()=>{});await p.keyboard.press('Escape');await p.waitForTimeout(300);
    assert(r.n===28&&Math.abs(r.row[0]-r.row[2])<2&&r.row[3]>r.row[0]+20,JSON.stringify(r));assert(r.listScroll<=1&&r.dlgScroll<=1,'scroll '+JSON.stringify(r));
    assert(r.choose[1]<=r.vh&&r.choose[0]>0&&!r.clipped.length&&r.minH>=40&&r.placeholder.fits,JSON.stringify(r));assert(vis===1,'active filter visible '+vis);return {...r,activeFilter:vis}});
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
  await check('r1294: Ayarlar Berhetiyye çerçevesinde; tefekkürdeyken Bildirimler satırı Bildirimler sekmesini açar',async()=>{
    await p.evaluate(()=>{document.querySelector('.wrap > nav.tabs .tab[data-t="zkr"]').click()});await p.waitForTimeout(400);
    await p.evaluate(()=>document.getElementById('r920TefEnter')?.click());await p.waitForFunction(()=>document.body.classList.contains('sukun-tefekkur-mode'),null,{timeout:20000});
    await p.evaluate(()=>window.SukunSettings.open());await p.waitForTimeout(500);
    const st=await p.evaluate(()=>{const s=document.getElementById('r1289Settings');const rows=[...s.querySelectorAll('.r1289Row')].map(r=>getComputedStyle(r).borderImageSource);return {bi:getComputedStyle(s).borderImageSource,rows:rows.length,framed:rows.every(x=>/panel-emerald|r1133\/gem-/.test(x)),font:getComputedStyle(s.querySelector('h2')).fontFamily}});
    await p.evaluate(()=>[...document.querySelectorAll('#r1289Settings button')].find(b=>/^Bildirimler/.test(b.textContent.trim())).click());
    await p.waitForFunction(()=>document.querySelector('.wrap > nav.tabs .tab[data-t="ntf"]')?.getAttribute('aria-selected')==='true',null,{timeout:8000}).catch(()=>{});await p.waitForTimeout(300);
    const r=await p.evaluate(()=>({tef:document.body.classList.contains('sukun-tefekkur-mode'),sel:document.querySelector('.wrap > nav.tabs .tab[data-t="ntf"]')?.getAttribute('aria-selected'),vis:!!document.getElementById('tab-ntf')?.getClientRects().length,open:window.SukunSettings.isOpen()}));
    assert(/panel-emerald/.test(st.bi)&&st.rows>5&&st.framed&&/Georgia/.test(st.font),JSON.stringify(st));assert(!r.tef&&r.sel==='true'&&r.vis&&!r.open,JSON.stringify(r));return {...st,...r}});
  await check('r1295: tefekkürde zikir çalarken bildirimler bekler; çıkınca serbest; öneri kartı bildirim ayarlarına götürür',async()=>{
    await p.evaluate(()=>{document.querySelector('.wrap > nav.tabs .tab[data-t="zkr"]').click()});await p.waitForTimeout(300);
    await p.evaluate(()=>document.getElementById('r920TefEnter')?.click());await p.waitForFunction(()=>document.body.classList.contains('sukun-tefekkur-mode'),null,{timeout:20000});
    await p.click('#r1290Play');await p.waitForFunction(()=>document.documentElement.hasAttribute('data-sukun-quiet'),null,{timeout:8000}).catch(()=>{});
    const during=await p.evaluate(()=>({attr:document.documentElement.hasAttribute('data-sukun-quiet'),api:window.SukunQuiet.active(),playing:SukunSessionState.snapshot().playing}));
    await p.click('#r1290Exit');await p.waitForTimeout(500);
    const after=await p.evaluate(()=>document.documentElement.hasAttribute('data-sukun-quiet'));
    await p.evaluate(()=>window.SukunSessionState?.command?.('pause',{})).catch(()=>{});
    const shown=await p.evaluate(()=>{localStorage.removeItem('sukun.r1295.noticeAsk');return window.SukunQuiet.ask()});
    const card=await p.evaluate(()=>{const b=document.getElementById('r1295Ask');return {vis:!!b?.getClientRects().length,sw:b?.querySelector('[role=switch]')?.getAttribute('aria-checked'),h:Math.round(b?.querySelector('[role=switch]')?.getBoundingClientRect().height||0)}});
    if(out)await p.screenshot({path:path.join(out,'ask.png')});
    await p.click('#r1295Ask [role=switch]');await p.waitForTimeout(900);
    const res=await p.evaluate(()=>({gone:!document.getElementById('r1295Ask'),sel:document.querySelector('.wrap > nav.tabs .tab[data-t="ntf"]')?.getAttribute('aria-selected')}));
    assert(during.attr&&during.api&&!after&&shown&&card.vis&&card.sw==='false'&&card.h>=44&&res.gone&&res.sel==='true',JSON.stringify({during,after,shown,card,res}));return {during,after,card,res}});
  await check('r1295: Ayarlar → Bildirimler tefekkür dışında da bildirim ayarlarını açar',async()=>{
    await p.evaluate(()=>{document.querySelector('.wrap > nav.tabs .tab[data-t="amb"]').click()});await p.waitForTimeout(300);
    await p.evaluate(()=>window.SukunSettings.open());await p.waitForTimeout(400);
    await p.evaluate(()=>[...document.querySelectorAll('#r1289Settings button')].find(b=>/^Bildirimler/.test(b.textContent.trim())).click());await p.waitForTimeout(900);
    const r=await p.evaluate(()=>({sel:document.querySelector('.wrap > nav.tabs .tab[data-t="ntf"]')?.getAttribute('aria-selected'),vis:!!document.getElementById('tab-ntf')?.getClientRects().length,open:window.SukunSettings.isOpen()}));
    assert(r.sel==='true'&&r.vis&&!r.open,JSON.stringify(r));return r});
  await check('r1296: Zikirde aramalar ayarı yalnız Android köprüsü varken görünür; varsayılan Gelsin',async()=>{
    const r=await p.evaluate(()=>new Promise(res=>{window.SukunSettings.open();setTimeout(()=>{const none=!document.querySelector('#r1289Settings [data-setting=calls]');window.SukunSettings.close();
      let m='off';window.SukunCallQuiet={mode:()=>m,set:v=>{m=v},access:()=>false};window.SukunSettings.open();setTimeout(()=>{const row=document.querySelector('#r1289Settings [data-setting=calls]');const def=row?.querySelector('[aria-checked=true]')?.dataset.value;
      row?.querySelector('[data-value=all]')?.click();setTimeout(()=>{const now=document.querySelector('#r1289Settings [data-setting=calls] [aria-checked=true]')?.dataset.value;window.SukunSettings.close();delete window.SukunCallQuiet;res({none,def,now,m})},200)},300)},300)}));
    assert(r.none&&r.def==='off'&&r.now==='all'&&r.m==='all',JSON.stringify(r));return r});
  await check('sayfa hatası yok',async()=>{assert(!errors.length,errors.join('\n'));return 0});
  await ctx.close();
 }finally{await browser.close();server.close()}
 const passed=results.filter(r=>r.passed).length;for(const r of results)console.log((r.passed?'PASS ':'FAIL ')+r.name+(r.passed?'':': '+r.error));
 const summary={passed,total:results.length,results};if(out){fs.mkdirSync(out,{recursive:true});fs.writeFileSync(path.join(out,'summary.json'),JSON.stringify(summary,null,2))}
 console.log(JSON.stringify({passed,total:results.length}));process.exit(passed===results.length?0:1);
})().catch(e=>{console.error(e);process.exit(1)});
