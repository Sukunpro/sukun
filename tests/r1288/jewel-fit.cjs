'use strict';
// r1288: Berhetiyye taş kontrolleri (ana menü dışında). İşlemeli uçlar yazının altına
// girmez; taş kontrollerde yazı tek ailede, tek kalınlıkta; açılır özetler ortalı.
// Ayrıca Android'in sayfayı kapatması "Ses neden durdu?" penceresinde adıyla görünür.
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
 await check('düşük bellek kopyaları tam yarı boyutta; taş kesimleri yüzde ile',async()=>{const dims=f=>{const b=fs.readFileSync(f);const i=b.indexOf('VP8X');if(i<0)throw new Error('no VP8X '+f);return [1+b.readUIntLE(i+12,3),1+b.readUIntLE(i+15,3)]};
   const dir=path.join(root,'assets/berhetiyye-premium/r1133'),lite=path.join(root,'assets/berhetiyye-premium/r1288-lite');const ev=[];
   for(const f of fs.readdirSync(dir).filter(f=>/^gem-.*\.webp$/.test(f))){const a=dims(path.join(dir,f)),b=dims(path.join(lite,f));assert(Math.abs(b[0]-a[0]/2)<=1&&Math.abs(b[1]-a[1]/2)<=1,f+' '+a+' '+b);ev.push(f)}
   const css=[...fs.readdirSync(path.join(root,'css')).map(f=>path.join(root,'css',f)),path.join(root,'assets/runtime/tekke-ux-r992.css'),path.join(root,'nero.html')].filter(f=>/\.(css|html)$/.test(f));
   for(const f of css)assert(!/\b210 540\b/.test(fs.readFileSync(f,'utf8')),'pixel slice left in '+f);return ev});
 try{
  for(const width of [390,360]){
   const ctx=await browser.newContext({viewport:{width,height:844},serviceWorkers:'block',locale:'tr-TR',reducedMotion:'reduce'});
   await ctx.route('**/*',r=>r.request().url().startsWith(origin+'/')||/^(data|blob):/.test(r.request().url())?r.continue():r.abort());
   await ctx.addInitScript(tour=>{try{localStorage.setItem('sukun.obSeenBuild',tour);localStorage.setItem('sukun.onboardSeen','1')}catch(_){}},TOUR);
   const p=await ctx.newPage();const errors=[];p.on('pageerror',e=>errors.push(String(e)));
   await p.goto(origin+'/nero.html',{waitUntil:'load',timeout:300000});
   await p.waitForTimeout(1500);await p.keyboard.press('Escape').catch(()=>{});
   await p.evaluate(()=>{window.KLT_AC?.('LABELLED-r1288-jewel-fit');document.querySelector('.wrap > nav.tabs .tab[data-t="zkr"]').click()});
   await p.waitForFunction(()=>!!document.getElementById('r920ModeBerhet'),null,{timeout:20000});
   await p.evaluate(()=>document.getElementById('r920ModeBerhet').click());
   await p.waitForFunction(()=>document.documentElement.getAttribute('data-r1074-theme')==='berhet'&&window.SukunJewelFit&&SukunJewelFit.snapshot().marked>0,null,{timeout:20000});
   await p.waitForTimeout(1500);
 const scan=label=>p.evaluate(async label=>{const raf=()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
  const out=[];const seen=new Set();
  for(const el of document.querySelectorAll('button,[role="button"],select,summary,input[type=button],input[type=submit],a.btn,.tabTekke')){
   const cs=getComputedStyle(el);if(!/r1133|r1287|gem-/.test(cs.borderImageSource))continue;
   if(el.getClientRects().length&&window.__scroll!==false){{const r0=el.getBoundingClientRect();if(r0.top<0||r0.bottom>innerHeight){scrollTo(0,scrollY+r0.top-innerHeight/2);await raf();await raf();await raf();await raf();}}}
   if(el.checkVisibility&&!el.checkVisibility({contentVisibilityAuto:true,visibilityProperty:true}))continue;
   const R=el.getBoundingClientRect();if(R.width<20||R.height<16||cs.visibility==='hidden'||!el.getClientRects().length)continue;
   if(R.bottom<0||R.top>innerHeight)continue;
   // ornament end width as painted
   const toks=cs.borderImageWidth.match(/min\([^)]*\)|\S+/g)||['0'];const sideTok=toks[1]||toks[0];
   const ev=t=>{t=t.trim();if(t.startsWith('min('))return Math.min(...t.slice(4,-1).split(',').map(ev));if(t.endsWith('%'))return R.width*parseFloat(t)/100;if(t.endsWith('px'))return parseFloat(t);return parseFloat(t)*parseFloat(cs.borderLeftWidth)};
   let end=ev(sideTok);const endLeft=ev(toks[3]||sideTok);
   // text extents
   let l=Infinity,r=-Infinity;
   if(el.tagName==='SELECT'){const c=document.createElement('canvas').getContext('2d');c.font=cs.font;const t=el.options[el.selectedIndex]?.text||'';const w=c.measureText(t).width;const pl=parseFloat(cs.paddingLeft)+parseFloat(cs.borderLeftWidth);
     const al=cs.textAlignLast==='center'||cs.textAlign==='center';const inner=R.width-pl-parseFloat(cs.paddingRight)-parseFloat(cs.borderRightWidth)-20;
     const tw=Math.min(w,inner);l=R.left+pl+(al?Math.max(0,(inner-tw)/2):0);r=l+tw;}
   else{const wk=document.createTreeWalker(el,NodeFilter.SHOW_TEXT);let n;while((n=wk.nextNode())){if(!n.textContent.trim())continue;const rg=document.createRange();rg.selectNodeContents(n);for(const q of rg.getClientRects()){if(q.width<1)continue;l=Math.min(l,q.left);r=Math.max(r,q.right)}}}
   if(!isFinite(l))continue;
   const gapL=l-R.left-endLeft,gapR=R.right-r-end;const gap=Math.min(gapL,gapR);
   const centerOff=Math.abs(((l+r)/2)-(R.left+R.width/2));
   const key=(el.id?'#'+el.id:el.tagName.toLowerCase()+(el.className&&typeof el.className==='string'?'.'+el.className.split(' ')[0]:''))+' "'+(el.tagName==='SELECT'?(el.options[el.selectedIndex]?.text||''):el.textContent.trim()).slice(0,28)+'"';
   if(seen.has(key))continue;seen.add(key);
   out.push({key,w:Math.round(R.width),end:+end.toFixed(1),endL:+endLeft.toFixed(1),gapL:+gapL.toFixed(1),gapR:+gapR.toFixed(1),gap:+gap.toFixed(1),off:+centerOff.toFixed(1),fw:cs.fontWeight,fs:cs.fontSize,ls:cs.letterSpacing,ff:cs.fontFamily.split(',')[0].slice(0,20),ta:cs.textAlign,mk:el.hasAttribute('data-r1288-jewel'),sel:el.tagName==='SELECT',sum:el.tagName==='SUMMARY'})}
  return {label,count:out.length,bad:out.filter(x=>x.gapL<2&&x.endL>.5||x.gapR<2&&x.end>.5),offc:out.filter(x=>x.off>6&&x.gap>=2),marked:out.filter(x=>x.mk&&!x.sel).map(x=>[x.key,x.ff,x.fw,x.ls])};
 },label);
   const states=[];
   const openAll=()=>p.evaluate(()=>{for(const d of document.querySelectorAll('details'))d.open=true});
   await openAll();await p.waitForTimeout(800);states.push(await scan('zikir'));
   for(const t of ['amb','frq','rx','ntf']){await p.evaluate(t=>document.querySelector('.wrap > nav.tabs .tab[data-t="'+t+'"]').click(),t);await p.waitForTimeout(900);await openAll();await p.waitForTimeout(500);states.push(await scan('tab-'+t))}
   await p.evaluate(()=>document.getElementById('tekkeTab').click());await p.waitForTimeout(1500);states.push(await scan('tekke'));
   await p.evaluate(()=>{const b=document.getElementById('r992GateSettings')||[...document.querySelectorAll('button')].find(b=>/Mihrap/.test(b.textContent)&&b.getClientRects().length);b&&b.click()});await p.waitForTimeout(1200);
   await openAll();await p.waitForTimeout(400);states.push(await scan('mihrap-ayarlar'));
   await check(`${width}px: işlemeli uçlar hiçbir taş kontrolde yazıya binmiyor`,async()=>{const bad=states.flatMap(s=>s.bad.map(x=>s.label+' '+x.key+' gap '+x.gap));assert(states.reduce((a,s)=>a+s.count,0)>150,'too few controls scanned: '+states.map(s=>s.label+':'+s.count));assert(!bad.length,bad.join('\n'));return states.map(s=>[s.label,s.count])});
   await check(`${width}px: taş düğmelerde tek yazı ailesi ve kalınlığı (açılır listeler kendi yazısında)`,async()=>{const m=states.flatMap(s=>s.marked);const fams=new Set(m.map(x=>x[1])),w=new Set(m.map(x=>x[2])),ls=new Set(m.map(x=>x[3]));assert(m.length>150,'marked '+m.length);
     assert(fams.size===1&&w.size===1&&ls.size===1,JSON.stringify({fams:[...fams],w:[...w],ls:[...ls]}));return [m.length,[...fams][0],[...w][0]]});
   await check(`${width}px: açılır özet başlıkları ortalı`,async()=>{const all=states.flatMap(s=>s.offc.concat(s.bad));const left=[];
     for(const s of states)for(const x of s.offc)if(x.sum&&x.ta!=='center')left.push(x.key+' '+x.ta);assert(!left.length,left.join('\n'));
     const mic=await p.evaluate(()=>{const e=document.getElementById('r1029MicNotesSummary');return e?getComputedStyle(e).textAlign:'center'});assert(mic==='center','mic notes summary '+mic);return true});
   if(width===390){
    await check('yazı değişince uçlar yeniden ölçülür ve yazıya binmez',async()=>{const r=await p.evaluate(async()=>{const el=[...document.querySelectorAll('[data-r1288-jewel]')].find(e=>e.tagName==='BUTTON'&&e.getClientRects().length&&e.getBoundingClientRect().width>120&&e.children.length===0);
       const R=el.getBoundingClientRect();const before=getComputedStyle(el).borderImageWidth;el.textContent=el.textContent+' uzun uzun yazı';await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>requestAnimationFrame(r))));
       const ex=window.SukunJewelFit.explain(el);return {id:el.id,before,after:getComputedStyle(el).borderImageWidth,w0:Math.round(R.width),w1:Math.round(el.getBoundingClientRect().width),ex}});
     assert(r.ex&&r.ex.w===r.w1,'not re-measured after text change: '+JSON.stringify(r));assert(r.ex.nl<=Math.max(0,r.ex.roomL)+.01&&r.ex.nr<=Math.max(0,r.ex.roomR)+.01,'ends over text: '+JSON.stringify(r));return r});
    await check('Android sayfayı kapatınca "Ses neden durdu?" nedeni adıyla söyler',async()=>{const r=await p.evaluate(()=>{const at=Date.now()-5000;
       window.dispatchEvent(new CustomEvent('sukun:playbackstopped',{detail:{code:'renderer-gone',scope:'all',at}}));const a=window.SukunPlaybackStopReason?.snapshot?.()||null;
       window.dispatchEvent(new CustomEvent('sukun:playbackstopped',{detail:{code:'renderer-crash',scope:'all',at:at+1}}));
       let raw=null;try{raw=JSON.parse(sessionStorage.getItem('sukun.playback-stop.r1263'))}catch(_){}
       const btn=document.getElementById('r1263StopReasonNotifications');btn&&btn.click();const msg=document.getElementById('r1263StopReasonMessage')?.textContent||'';return {raw,msg}});
     assert(r.raw&&r.raw.code==='renderer-crash','stored '+JSON.stringify(r.raw));assert(/çöktü/.test(r.msg),'message '+r.msg);return r.msg.slice(0,80)});
   }
   if(width===390){
    await check('düşük bellek modu: isteğe bağlı, yarı çözünürlüklü dokular, kapatınca tam kalite',async()=>{const r=await p.evaluate(async()=>{
       document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true}));document.querySelector('.wrap > nav.tabs .tab[data-t="zkr"]').click();await new Promise(r=>setTimeout(r,1200));scrollTo(0,0);await new Promise(r=>setTimeout(r,300));
       const vis=re=>[...document.querySelectorAll('button,summary,select,[role="button"]')].filter(e=>e.getClientRects().length&&re.test(getComputedStyle(e).borderImageSource)).length;
       const box=document.querySelector('#r1042PerfHelp #r1288LiteGems input[type=checkbox]');const def=window.SukunLiteGems.enabled();
       const full0=vis(/r1133\/gem-/);window.SukunLiteGems.set(true);await new Promise(r=>setTimeout(r,300));
       const lite=vis(/r1288-lite\/gem-/),full1=vis(/r1133\/gem-/),stored=localStorage.getItem('sukun.liteGems.r1288'),checked=box&&box.checked;
       window.SukunLiteGems.set(false);await new Promise(r=>setTimeout(r,300));
       return {box:!!box,def,full0,lite,full1,stored,checked,full2:vis(/r1133\/gem-/),lite2:vis(/r1288-lite\/gem-/),sheet:!!document.getElementById('sukun-r1288-lite-gems-sheet')}});
     assert(r.box&&r.def===false,'option missing or on by default '+JSON.stringify(r));assert(r.full0>=1&&r.lite>=r.full0&&r.full1===0&&r.stored==='1'&&r.checked,'lite on '+JSON.stringify(r));
     assert(r.full2===r.full0&&r.lite2===0&&!r.sheet,'lite off '+JSON.stringify(r));return r});
   }
   await check(`${width}px: sayfa hatası yok`,async()=>{assert(!errors.length,errors.join('\n'));return true});
   await check(`${width}px: başka temada satır içi uç genişliği yok`,async()=>{await p.keyboard.press('Escape').catch(()=>{});const n=await p.evaluate(async()=>{document.documentElement.setAttribute('data-r1074-theme','esma');await new Promise(r=>setTimeout(r,100));return document.querySelectorAll('[data-r1288-jewel],[style*="border-image-width"]').length});assert(n===0,'left '+n);return n});
   await ctx.close();
  }
 }finally{await browser.close();server.close()}
 const passed=results.filter(r=>r.passed).length;
 const report={passed,total:results.length,results,scope:'Native Chromium geometry and computed styles for Berhetiyye jewel controls outside the main menu, plus the renderer-gone stop reason; no pixel claim.'};
 if(out){fs.mkdirSync(path.dirname(out),{recursive:true});fs.writeFileSync(out,JSON.stringify(report,null,1))}
 console.log(JSON.stringify({passed,total:results.length,failures:results.filter(r=>!r.passed).map(r=>[r.name,r.error.slice(0,400)])},null,1));process.exitCode=passed===results.length?0:1;
})().catch(e=>{console.error(e);process.exitCode=1});
