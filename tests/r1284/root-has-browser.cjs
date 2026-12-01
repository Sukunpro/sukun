'use strict';
// r1284: the data-hx* root flags must always equal what the replaced :has()
// would have matched. Native Chromium still evaluates :has() in matches(), so
// each flag is compared with the original condition at several real app states,
// including an unlocked Berhetiyye session and the Tekke overlay.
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
  const ctx=await browser.newContext({viewport:{width:390,height:844},serviceWorkers:'block',locale:'tr-TR'});
  await ctx.route('**/*',r=>r.request().url().startsWith(origin+'/')||/^(data|blob):/.test(r.request().url())?r.continue():r.abort());
  await ctx.addInitScript(tour=>{try{localStorage.setItem('sukun.obSeenBuild',tour);localStorage.setItem('sukun.onboardSeen','1')}catch(_){}},TOUR);
  const p=await ctx.newPage();const errors=[];p.on('pageerror',e=>errors.push(String(e)));
  await p.goto(origin+'/nero.html',{waitUntil:'load',timeout:300000});
  const compare=()=>p.evaluate(()=>{
   const api=window.SukunHasFlags;if(!api)return {missing:true};
   const rows=JSON.parse(document.getElementById('sukun-r1284-has-flags').textContent.match(/const C=(\[[\s\S]*?\]);\n/)[1]);
   const bad=[],on=[];
   for(const [key,html,mode,sel] of rows){
    const el=html?document.documentElement:document.body;
    const arg=mode==='child'?sel.replace(/^:scope\s*/,''):(mode==='self-body'&&html?'body'+sel.slice(4):sel);
    const original=html?(mode==='self-body'?document.documentElement.matches(':has(> '+sel+')')||document.documentElement.matches(':has('+sel+')'):document.documentElement.matches(':has('+arg+')')):document.body.matches(':has('+arg+')');
    const flag=el.hasAttribute('data-'+key);if(flag)on.push(key);if(flag!==original)bad.push({key,sel,flag,original});
   }
   return {bad,on,conditions:rows.length};
  });
  const settle=()=>p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
  const step=async(name,act)=>check('flags equal native :has() — '+name,async()=>{await p.evaluate(act).catch(()=>{});await p.waitForTimeout(600);await settle();const c=await compare();assert(!c.missing,'SukunHasFlags missing');assert(c.bad.length===0,JSON.stringify(c.bad));return {on:c.on.length,conditions:c.conditions}});
  await step('after load',()=>0);
  await step('Zikir tab',()=>document.querySelector('.wrap > nav.tabs .tab[data-t="zkr"]').click());
  await step('Frekanslar tab',()=>document.querySelector('.wrap > nav.tabs .tab[data-t="frq"]').click());
  await step('Ambiyans tab',()=>document.querySelector('.wrap > nav.tabs .tab[data-t="amb"]').click());
  await step('Tekke open',()=>document.getElementById('tekkeTab').click());
  await check('Tekke close',async()=>{await p.keyboard.press('Escape');await p.waitForTimeout(600);const c=await compare();assert(c.bad.length===0,JSON.stringify(c.bad));return c.on.length});
  await step('unlocked Berhetiyye practice',()=>{window.KLT_AC?.('LABELLED-r1284-root-has');document.querySelector('.wrap > nav.tabs .tab[data-t="zkr"]').click();document.getElementById('r920ModeBerhet')?.click()});
  await step('session hub open',()=>{const h=document.getElementById('r170SessionHub');if(h)h.open=true});
  await step('atlas open',()=>{const a=document.getElementById('r920Atlas');if(a&&'open' in a)a.open=true});
  await step('hub and atlas closed',()=>{for(const id of ['r170SessionHub','r920Atlas']){const n=document.getElementById(id);if(n&&'open' in n)n.open=false}});
  await check('synthetic body class flip updates html-anchored flags in the same task boundary',async()=>{
   const r=await p.evaluate(async()=>{const b=document.body,had=b.classList.contains('r431-dock-visible');b.classList.toggle('r431-dock-visible');await Promise.resolve();await new Promise(r=>setTimeout(r));
    const rows=JSON.parse(document.getElementById('sukun-r1284-has-flags').textContent.match(/const C=(\[[\s\S]*?\]);\n/)[1]);const row=rows.find(x=>x[3]==='body.r431-dock-visible');
    const flag=document.documentElement.hasAttribute('data-'+row[0]);b.classList.toggle('r431-dock-visible');await Promise.resolve();await new Promise(r=>setTimeout(r));
    return {had,flag,after:document.documentElement.hasAttribute('data-'+row[0])}});
   assert(r.flag===!r.had&&r.after===r.had,JSON.stringify(r));return r});
  await check('no page errors',async()=>{assert(errors.length===0,errors.join('\n'));return true});
 }finally{await browser.close();server.close()}
 const passed=results.filter(r=>r.passed).length;
 const report={passed,total:results.length,results,scope:'Native Chromium :has() oracle versus the r1284 root flags across real app states; no pixel claim.'};
 if(out){fs.mkdirSync(path.dirname(out),{recursive:true});fs.writeFileSync(out,JSON.stringify(report,null,1))}
 console.log(JSON.stringify(report,null,1));process.exitCode=passed===results.length?0:1;
})().catch(e=>{console.error(e);process.exitCode=1});
