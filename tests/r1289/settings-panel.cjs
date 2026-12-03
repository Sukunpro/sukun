'use strict';
// r1289: Sükûn Kumandası yalnız dinleme denetimlerini taşır; görünüm, dil, performans,
// bildirimler, ses kaydı ve yedek kategorili ve aranabilir Ayarlar panelindedir.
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
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/tmp/sukun-browser/chromium',headless:true,args:['--no-sandbox','--disable-gpu','--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream']});
 try{
  for(const berhet of [false,true]){
   const ctx=await browser.newContext({viewport:{width:390,height:844},serviceWorkers:'block',locale:'tr-TR',reducedMotion:'reduce'});
   await ctx.route('**/*',r=>r.request().url().startsWith(origin+'/')||/^(data|blob):/.test(r.request().url())?r.continue():r.abort());
   await ctx.addInitScript(tour=>{try{localStorage.setItem('sukun.obSeenBuild',tour);localStorage.setItem('sukun.onboardSeen','1')}catch(_){}},TOUR);
   const p=await ctx.newPage();const errors=[];p.on('pageerror',e=>errors.push(String(e)));
   await p.goto(origin+'/nero.html',{waitUntil:'load',timeout:300000});
   await p.waitForTimeout(1500);await p.keyboard.press('Escape').catch(()=>{});
   const tag=berhet?'Berhetiyye':'varsayılan';
   if(berhet){await p.evaluate(()=>{window.KLT_AC?.('LABELLED-r1289-settings');document.querySelector('.wrap > nav.tabs .tab[data-t="zkr"]').click()});
    await p.waitForFunction(()=>!!document.getElementById('r920ModeBerhet'),null,{timeout:20000});await p.evaluate(()=>document.getElementById('r920ModeBerhet').click());
    await p.waitForFunction(()=>document.documentElement.getAttribute('data-r1074-theme')==='berhet',null,{timeout:20000});}
   await p.evaluate(()=>{for(const t of ['amb','zkr','frq']){document.querySelector('.wrap > nav.tabs .tab[data-t="'+t+'"]').click();if(document.getElementById('dock').getClientRects().length)break}document.getElementById('dock').scrollIntoView({block:'center'})});
   await p.waitForTimeout(500);
   await check(`${tag}: kumanda yalnız dinleme denetimlerini gösterir, adları açık`,async()=>{const d=await p.evaluate(()=>[...document.getElementById('dock').children].filter(e=>e.getClientRects().length&&e.id!=='dockTip').map(e=>[e.id,e.innerText.replace(/\s+/g,' ').trim().toLocaleLowerCase('tr-TR')]));
     const ids=d.map(x=>x[0]);for(const id of ['dockTimer','stopAll','temaBtn','langBtn','logBtn','r1289SettingsBtn'])assert(ids.includes(id),'missing '+id+' '+JSON.stringify(d));
     for(const id of ['uiBtn','r617ModeBtn','recBtn'])assert(!ids.includes(id),'still in kumanda '+id);
     const txt=Object.fromEntries(d);assert(/uyku/.test(txt.dockTimer)&&/durdur/.test(txt.stopAll)&&/tema/.test(txt.temaBtn)&&/dil/.test(txt.langBtn)&&/türkçe/.test(txt.langBtn)&&/seans günlüğü/.test(txt.logBtn)&&/ayarlar/.test(txt.r1289SettingsBtn),JSON.stringify(d));return d});
   await check(`${tag}: Ayarlar paneli kategorili, her ayarda açıklama var`,async()=>{await p.click('#r1289SettingsBtn');await p.waitForTimeout(300);
     const r=await p.evaluate(()=>({open:SukunSettings.isOpen(),cats:[...document.querySelectorAll('#r1289Settings .r1289Cat')].map(e=>e.textContent),rows:[...document.querySelectorAll('#r1289Settings .r1289Row')].map(r=>[r.dataset.setting,(r.querySelector('small')?.textContent||'').length]),focus:document.activeElement?.className}));
     assert(r.open&&r.cats.length===5,JSON.stringify(r));assert(r.rows.length>=10&&r.rows.every(x=>x[1]>20),JSON.stringify(r.rows));return r.cats});
   await check(`${tag}: arama süzer, eşleşme yoksa söyler`,async()=>{await p.fill('#r1289SettingsSearch','bellek');await p.waitForTimeout(100);const a=await p.evaluate(()=>[...document.querySelectorAll('#r1289Settings .r1289Row')].map(r=>r.dataset.setting));
     await p.fill('#r1289SettingsSearch','webm');await p.waitForTimeout(100);const b=await p.evaluate(()=>[...document.querySelectorAll('#r1289Settings .r1289Row')].map(r=>r.dataset.setting));
     await p.fill('#r1289SettingsSearch','zzzz');await p.waitForTimeout(100);const c=await p.evaluate(()=>!!document.querySelector('#r1289Settings .r1289Empty'));await p.fill('#r1289SettingsSearch','');
     assert(JSON.stringify(a)==='["lite"]'&&JSON.stringify(b)==='["record"]'&&c,JSON.stringify({a,b,c}));return {a,b}});
   await check(`${tag}: ayrıntı düzeyi ve dil panelden değişir, seçim işaretli`,async()=>{await p.click('#r1289Settings [data-setting="density"] button[data-value="mini"]');await p.waitForTimeout(150);
     const m=await p.evaluate(()=>[UIM.m,document.querySelector('#r1289Settings [data-setting="density"] [aria-checked="true"]')?.dataset.value]);assert(m[0]==='mini'&&m[1]==='mini',JSON.stringify(m));
     await p.click('#r1289Settings [data-setting="lang"] button[data-value="en"]');await p.waitForTimeout(500);const l=await p.evaluate(()=>[I18N.lang,document.getElementById('r1289SettingsTitle').textContent,document.querySelector('#langBtn .dl').textContent,document.querySelector('#stopAll .dl').textContent]);
     assert(l[0]==='en'&&l[1]==='Settings'&&l[2]==='English'&&l[3]==='Stop',JSON.stringify(l));
     await p.click('#r1289Settings [data-setting="lang"] button[data-value="tr"]');await p.waitForTimeout(500);await p.click('#r1289Settings [data-setting="density"] button[data-value="midi"]');return {m,l}});
   await check(`${tag}: kayıt satırı asıl kayıt düğmesini çağırır`,async()=>{const r=await p.evaluate(()=>{let n=0;const b=document.getElementById('recBtn');const old=b.onclick;b.onclick=()=>{n++};document.querySelector('#r1289Settings [data-setting="record"] button').click();b.onclick=old;return n});assert(r===1,'calls '+r);return r});
   await check(`${tag}: Escape paneli kapatır, odak Ayarlar düğmesine döner`,async()=>{await p.keyboard.press('Escape');await p.waitForTimeout(100);const r=await p.evaluate(()=>[SukunSettings.isOpen(),document.activeElement?.id]);assert(!r[0]&&r[1]==='r1289SettingsBtn',JSON.stringify(r));return r});
   if(!berhet){
    await check('uzun dinlemede "Hepsini durdur" önce sorar, ikinci dokunuşta durdurur; kısa denemede tek dokunuş',async()=>{const r=await p.evaluate(async()=>{
       let stops=0;const spy=e=>{if(e.target.closest?.('#stopAll'))stops++};document.addEventListener('click',spy);
       const b=document.getElementById('stopAll');
       dispatchEvent(new CustomEvent('sukun:audiotruthchange',{detail:{state:'playing'}}));b.click();const short=stops;
       dispatchEvent(new CustomEvent('sukun:audiotruthchange',{detail:{state:'idle'}}));dispatchEvent(new CustomEvent('sukun:audiotruthchange',{detail:{state:'playing'}}));
       const realNow=Date.now;Date.now=()=>realNow()+61000;b.click();const armed=[b.classList.contains('r1289Armed'),b.querySelector('.dl').textContent,stops];b.click();Date.now=realNow;
       document.removeEventListener('click',spy);dispatchEvent(new CustomEvent('sukun:audiotruthchange',{detail:{state:'idle'}}));
       return {short,armed,after:stops,cls:b.classList.contains('r1289Armed'),label:b.querySelector('.dl').textContent}});
     assert(r.short===1&&r.armed[0]&&/Emin misin/.test(r.armed[1])&&r.armed[2]===1&&r.after===2&&!r.cls&&r.label==='Durdur',JSON.stringify(r));return r});
   }
   if(!berhet){
    await check('mikrofon kaydı başlayınca "Kayıt sürüyor" şeridi ve Bitir düğmesi görünür',async()=>{await ctx.grantPermissions(['microphone'],{origin});const r=await p.evaluate(async()=>{
       const st=await navigator.mediaDevices.getUserMedia({audio:true});const mr=new MediaRecorder(st);mr.start(250);await new Promise(r=>setTimeout(r,1300));
       const bar=document.getElementById('r1289RecBanner');const on={hidden:bar.hidden,text:bar.innerText.replace(/\s+/g,' ')};
       const stopped=new Promise(r=>mr.addEventListener('stop',r,{once:true}));bar.querySelector('button').click();await stopped;await new Promise(r=>setTimeout(r,50));
       st.getTracks().forEach(t=>t.stop());
       const dest=new AudioContext().createMediaStreamDestination();const m2=new MediaRecorder(dest.stream);m2.start();await new Promise(r=>setTimeout(r,200));const other=bar.hidden;m2.stop();
       return {on,offAfter:bar.hidden,state:mr.state,other}});
     assert(!r.on.hidden&&/Kayıt sürüyor · 0:01/.test(r.on.text)&&/Bitir/.test(r.on.text)&&/İptal/.test(r.on.text),JSON.stringify(r));assert(r.offAfter&&r.state==='inactive','banner/stop '+JSON.stringify(r));assert(r.other,'non-microphone recorder must not show the banner');return r});
   }
   if(!berhet){
    await check('İptal: süren kayıt saklanmadan biter, önceki kayıt korunur',async()=>{const r=await p.evaluate(async()=>{
       const key='hu:sonu',sample='onceki kayit',b=document.getElementById('huKayit');const rc=window.confirm;window.confirm=()=>true;
       try{await REC_DB.set(key,new Blob([sample],{type:'audio/webm'}));b.onclick();
        const t0=Date.now();while(!SukunRecBanner.active()&&Date.now()-t0<8000)await new Promise(r=>setTimeout(r,50));const started=SukunRecBanner.active();
        await new Promise(r=>setTimeout(r,1500));document.querySelector('#r1289RecBanner .r1289RecCancel').click();
        await new Promise(r=>setTimeout(r,1500));const kept=await (await REC_DB.get(key)).text();
        return {started,active:SukunRecBanner.active(),kept:kept===sample,hidden:document.getElementById('r1289RecBanner').hidden,toast:document.getElementById('sukunToast')?.textContent||''}}
       finally{window.confirm=rc}});
     assert(r.started===1&&r.active===0&&r.kept&&r.hidden&&/iptal/i.test(r.toast),JSON.stringify(r));return r});
   }
   await check(`${tag}: Vakit Farkındalığı satırları okunur (açıklama ≥12 px, alt satırda)`,async()=>{const r=await p.evaluate(()=>{const v=document.getElementById('vakitBox');v.open=true;const body=document.getElementById('vkBody');
       const row=document.createElement('div');row.className='vkRow';row.innerHTML='<span class="vkT">08:55</span><b>İşrak <span>Duhâ</span></b><i>kuşluk · şükür ve rızık demi</i>';body.appendChild(row);
       const i=row.querySelector('i'),b=row.querySelector('b'),ci=getComputedStyle(i);const out={fs:parseFloat(ci.fontSize),below:i.getBoundingClientRect().top>=b.getBoundingClientRect().bottom-1,op:parseFloat(ci.opacity),bg:getComputedStyle(body).backgroundColor,bgi:getComputedStyle(body).backgroundImage.slice(0,60),manLabel:getComputedStyle(document.getElementById('vkManBtn'),'::after').content};row.remove();return out});
     assert(r.fs>=12&&r.below&&r.op>=.75&&/Elle gir/.test(r.manLabel),JSON.stringify(r));if(berhet)assert(/rgba\(4, 10, 28/.test(r.bg)||/gradient/.test(r.bgi),'berhet backing '+r.bg+' '+r.bgi);return r});
   if(berhet){
    await check('Tefekkürden çık düğmesi işlemeli uçlarını korur (dışarıdaki ipucu yazısı sayılmaz)',async()=>{await p.evaluate(()=>{document.querySelector('.wrap > nav.tabs .tab[data-t="zkr"]').click()});await p.waitForTimeout(600);
      await p.evaluate(()=>document.getElementById('r920TefEnter')?.click());await p.waitForTimeout(2000);
      const r=await p.evaluate(async()=>{const e=document.getElementById('r920TefExit');e.scrollIntoView({block:'center'});await new Promise(r=>setTimeout(r,400));return {hidden:e.hidden,inline:e.style.getPropertyValue('border-image-width'),biw:getComputedStyle(e).borderImageWidth}});
      await p.evaluate(()=>document.getElementById('r920TefExit')?.click());await p.waitForTimeout(600);
      assert(!r.hidden&&!r.inline&&!/\b0px\b/.test(r.biw),JSON.stringify(r));return r});
   }
   await check(`${tag}: sayfa hatası yok`,async()=>{assert(!errors.length,errors.join('\n'));return true});
   await ctx.close();
  }
 }finally{await browser.close();server.close()}
 const passed=results.filter(r=>r.passed).length;
 const report={passed,total:results.length,results,scope:'Native Chromium DOM and computed state for the r1289 kumanda and Settings panel; no pixel claim.'};
 if(out){fs.mkdirSync(path.dirname(out),{recursive:true});fs.writeFileSync(out,JSON.stringify(report,null,1))}
 console.log(JSON.stringify({passed,total:results.length,failures:results.filter(r=>!r.passed).map(r=>[r.name,r.error.slice(0,400)])},null,1));process.exitCode=passed===results.length?0:1;
})().catch(e=>{console.error(e);process.exitCode=1});
