'use strict';
// r1287: Berhetiyye main-menu gemstones. Each heading has its own stone; the
// label and icon stay on the stone face (never on the ornamented gold ends);
// hover/press/focus glow in the stone's own colour; other themes are untouched.
const fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const {chromium}=require('playwright');
const root=path.resolve(process.argv[2]||path.join(__dirname,'../..'));
const out=process.argv[3]?path.resolve(process.argv[3]):null;
const TOUR=JSON.stringify((/const OB_BUILD='([^']+)'/.exec(fs.readFileSync(path.join(root,'nero.html'),'utf8'))||[])[1]||'');
const mime={'.html':'text/html; charset=utf-8','.js':'application/javascript','.json':'application/json','.css':'text/css','.png':'image/png','.webp':'image/webp','.svg':'image/svg+xml','.woff2':'font/woff2','.mp3':'audio/mpeg','.wav':'audio/wav','.webmanifest':'application/manifest+json'};
const GEMS={amb:'sapphire',frq:'ruby',zkr:'emerald',rx:'topaz',ntf:'diamond',tekke:'amethyst'};
const GLOW={amb:'120, 170, 255',frq:'255, 104, 118',zkr:'104, 255, 166',rx:'255, 190, 96',ntf:'226, 238, 255',tekke:'204, 140, 255'};
const results=[];const assert=(ok,msg)=>{if(!ok)throw new Error(msg)};
async function check(name,fn){try{results.push({name,passed:true,evidence:await fn()})}catch(e){results.push({name,passed:false,error:String(e&&e.stack||e).slice(0,1500)})}}
(async()=>{
 const server=http.createServer((q,r)=>{let n;try{n=decodeURIComponent(new URL(q.url,'http://x').pathname)}catch(_){r.writeHead(400).end();return}
  const f=path.resolve(root,'.'+(n==='/'?'/index.html':n));if(!f.startsWith(root+path.sep)){r.writeHead(403).end();return}
  fs.readFile(f,(e,b)=>{if(e){r.writeHead(404).end();return}r.writeHead(200,{'Content-Type':mime[path.extname(f)]||'application/octet-stream','Cache-Control':'no-store'});r.end(b)})});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/tmp/sukun-browser/chromium',headless:true,args:['--no-sandbox','--disable-gpu']});
 const open=async(width,lang)=>{
  const ctx=await browser.newContext({viewport:{width,height:844},serviceWorkers:'block',locale:'tr-TR'});
  await ctx.route('**/*',r=>r.request().url().startsWith(origin+'/')||/^(data|blob):/.test(r.request().url())?r.continue():r.abort());
  await ctx.addInitScript(([tour,lang])=>{try{localStorage.setItem('sukun.obSeenBuild',tour);localStorage.setItem('sukun.onboardSeen','1');if(lang==='en')localStorage.setItem('sukun.lang',JSON.stringify('en'))}catch(_){}},[TOUR,lang]);
  const p=await ctx.newPage();const errors=[];p.on('pageerror',e=>errors.push(String(e)));
  await p.goto(origin+'/nero.html',{waitUntil:'load',timeout:300000});
  await p.waitForTimeout(1500);await p.keyboard.press('Escape').catch(()=>{});
  return {ctx,p,errors};
 };
 const berhet=async p=>{await p.evaluate(()=>{window.KLT_AC?.('LABELLED-r1287-tab-gems');document.querySelector('.wrap > nav.tabs .tab[data-t="zkr"]').click()});
  await p.waitForFunction(()=>!!document.getElementById('r920ModeBerhet'),null,{timeout:20000});
  await p.evaluate(()=>document.getElementById('r920ModeBerhet').click());
  await p.waitForFunction(()=>document.documentElement.getAttribute('data-r1074-theme')==='berhet',null,{timeout:20000});
  await p.waitForFunction(()=>window.SukunTabGemFit&&SukunTabGemFit.snapshot().end,null,{timeout:20000});
  await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));};
 const measure=p=>p.evaluate(()=>[...document.querySelectorAll('.wrap > nav.tabs > :is(button,.tabTekke)')].map(t=>{
   const key=t.dataset.t||(t.classList.contains('tabTekke')?'tekke':'?');const cs=getComputedStyle(t);const R=t.getBoundingClientRect();
   const face={l:R.left+parseFloat(cs.borderLeftWidth),r:R.right-parseFloat(cs.borderRightWidth),t:R.top+parseFloat(cs.borderTopWidth),b:R.bottom-parseFloat(cs.borderBottomWidth)};
   let lr=Infinity,tb=Infinity;for(const el of t.querySelectorAll('.tbL,.tbIc,.tbRub,svg,b')){const q=el.getBoundingClientRect();const c=getComputedStyle(el);if(!q.width||c.display==='none'||c.visibility==='hidden')continue;lr=Math.min(lr,q.left-face.l,face.r-q.right);tb=Math.min(tb,q.top-face.t,face.b-q.bottom)}
   return {key,src:cs.borderImageSource,end:parseFloat(cs.borderLeftWidth),w:Math.round(R.width),lr:+lr.toFixed(1),tb:+tb.toFixed(1),fs:parseFloat(getComputedStyle(t.querySelector('.tbL')).fontSize)}}));
 try{
  // Turkish keeps the full 8 px target; long English labels may push ornaments to their 4 px floor,
 // and CI fonts render ~1 px wider than local ones.
 for(const [width,lang,minLR] of [[390,'tr',8],[390,'en',6],[360,'tr',7],[360,'en',4],[320,'en',2]]){
   const {ctx,p,errors}=await open(width,lang);
   await check(`${width}px ${lang}: default theme keeps the existing tabs`,async()=>{const m=await measure(p);assert(m.every(x=>!/r1287/.test(x.src)),JSON.stringify(m.map(x=>x.src)));
     const v=await p.evaluate(()=>document.querySelector('.wrap > nav.tabs').style.getPropertyValue('--r1287-end'));assert(!v,'fit var outside Berhetiyye: '+v);return m.length});
   const before=await p.evaluate(()=>(()=>{const ts=[...document.querySelectorAll('.wrap > nav.tabs > :is(button,.tabTekke)')];const tops=[...new Set(ts.map(t=>Math.round(t.offsetTop)))].sort((a,b)=>a-b);return ts.map(t=>tops.indexOf(Math.round(t.offsetTop)))})());
   await berhet(p);
   await check(`${width}px ${lang}: every heading has its own stone`,async()=>{const m=await measure(p);for(const x of m)assert(x.src.includes('/r1287/tab-'+GEMS[x.key]+'.webp'),x.key+' -> '+x.src);return m.map(x=>x.key+':'+GEMS[x.key])});
   await check(`${width}px ${lang}: label and icon stay on the stone face (min side gap ${minLR}px)`,async()=>{const m=await measure(p);const bad=m.filter(x=>!(x.lr>=minLR&&x.tb>=1.5));assert(!bad.length,JSON.stringify(bad));
     assert(m.every(x=>x.fs>=13-.02),'labels must never shrink below 13px: '+m.map(x=>x.fs));assert(new Set(m.map(x=>x.end)).size===1,'one ornament width per menu: '+m.map(x=>x.end));return m.map(x=>[x.key,x.lr,x.tb,x.fs,x.end])});
   await check(`${width}px ${lang}: each heading stays on the same row as before`,async()=>{const after=await p.evaluate(()=>(()=>{const ts=[...document.querySelectorAll('.wrap > nav.tabs > :is(button,.tabTekke)')];const tops=[...new Set(ts.map(t=>Math.round(t.offsetTop)))].sort((a,b)=>a-b);return ts.map(t=>tops.indexOf(Math.round(t.offsetTop)))})());
     assert(JSON.stringify(after)===JSON.stringify(before),JSON.stringify({before,after}));return after});
   if(width===390&&lang==='tr'){
    await check('hover, press and focus glow in the stone colour',async()=>{const ev={};
      for(const key of ['frq','rx']){const el=await p.$(`.wrap > nav.tabs > [data-t="${key}"]`);const b=await el.boundingBox();await p.mouse.move(b.x+b.width/2,b.y+b.height/2);await p.waitForTimeout(300);
        const hov=await el.evaluate(e=>getComputedStyle(e).filter);assert(hov.includes(`rgba(${GLOW[key]}`),key+' hover: '+hov);
        await p.mouse.down();await p.waitForTimeout(450);const pr=await el.evaluate(e=>[getComputedStyle(e).filter,getComputedStyle(e).transform]);await p.mouse.move(2,2);await p.mouse.up();
        assert(pr[0].includes(`rgba(${GLOW[key]}`)&&/matrix\(0\.9[6-8]/.test(pr[1]),key+' press: '+pr);ev[key]={hover:hov.slice(0,60),press:pr[1]}}
      await p.evaluate(()=>document.getElementById('tekkeTab').focus({focusVisible:true}));await p.keyboard.press('Shift');
      const f=await p.evaluate(()=>{const t=document.getElementById('tekkeTab');const c=getComputedStyle(t);return [t.matches(':focus-visible'),c.outlineStyle,c.outlineColor]});
      assert(f[0]&&f[1]==='solid'&&f[2].includes(GLOW.tekke),'focus: '+f);ev.focus=f;return ev});
    await check('selected heading glows in its own colour',async()=>{const f=await p.evaluate(()=>getComputedStyle(document.querySelector('.wrap > nav.tabs > .tab.act')).filter);assert(f.includes('rgba('+'104, 255, 166'),f);return f.slice(0,60)});
    await check('longer labels narrow the ornaments, never the text',async()=>{const before=(await measure(p))[0].end;await p.evaluate(()=>{const l=document.querySelector('.wrap > nav.tabs [data-t="frq"] .tbL');l.textContent=l.textContent+'xx'});await p.waitForTimeout(300);
      const m=await measure(p);assert(m[0].end<before,'ornaments did not narrow: '+before+' -> '+m[0].end);assert(m.every(x=>x.fs>=13-.02&&x.lr>=3),JSON.stringify(m));return {before,after:m[0].end}});
   }
   await check(`${width}px ${lang}: no page errors`,async()=>{assert(!errors.length,errors.join('\n'));return true});
   await ctx.close();
  }
 }finally{await browser.close();server.close()}
 const passed=results.filter(r=>r.passed).length;
 const report={passed,total:results.length,results,scope:'Native Chromium geometry and computed styles for the Berhetiyye main-menu stones; no pixel claim.'};
 if(out){fs.mkdirSync(path.dirname(out),{recursive:true});fs.writeFileSync(out,JSON.stringify(report,null,1))}
 console.log(JSON.stringify({passed,total:results.length,failures:results.filter(r=>!r.passed).map(r=>[r.name,r.error.slice(0,300)])},null,1));process.exitCode=passed===results.length?0:1;
})().catch(e=>{console.error(e);process.exitCode=1});
