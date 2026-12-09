'use strict';
// r1331: Sayfaya yalnız son 20 sürüm notu gömülür (435 KB → ~15 KB); tam geçmiş surumler.json'da kalır ve
// «Neler yenilendi» penceresinde «Tüm sürüm geçmişini göster» ile yüklenir. Elle yazılmış eski r529–r572
// notları kaldırıldı; artık listenin en üstüne fırlamaz.
const path=require('path'),fs=require('fs'),assert=require('assert/strict');
const root=path.resolve(process.argv[2]||'.'),out=path.resolve(process.argv[3]||'/tmp/r1331/report.json');
const {fixture}=require(path.join(root,'tests/r1064/browser-fixture.cjs'));
fs.mkdirSync(path.dirname(out),{recursive:true});
const report={checks:[],limitations:['Disposable Chromium.']};const ok=(name,evidence)=>report.checks.push({name,passed:true,evidence});let f;
(async()=>{try{
 const html=fs.readFileSync(path.join(root,'nero.html'),'utf8'),ark=JSON.parse(fs.readFileSync(path.join(root,'surumler.json'),'utf8'));
 const gomulu=JSON.parse(/<script id="surumNotlari" type="application\/json">([\s\S]*?)<\/script>/.exec(html)[1]);
 const v=fs.readFileSync(path.join(root,'version.txt'),'utf8').trim();
 assert.equal(gomulu.length,Math.min(20,ark.length));assert.deepEqual(gomulu,ark.slice(0,20));assert.equal(gomulu[0].v,v);
 assert(ark.length>200,'tam geçmiş arşivde kalmalı');
 assert(!/\{v:'r572',t:'30 Ağustos 2026'/.test(html),'elle yazılmış eski notlar duruyor');
 const fin=fs.readFileSync(path.join(root,'tools/release_finalize.py'),'utf8');assert(/EMBEDDED_NOTES = 20/.test(fin)&&/notes\[:EMBEDDED_NOTES\]/.test(fin),'sürüm aracı sınırı yok');
 ok('Sayfada yalnız son 20 not; tam geçmiş arşivde; sürüm aracı sınırı koruyor',{gomulu:gomulu.length,arsiv:ark.length,kb:Math.round(Buffer.byteLength(JSON.stringify(gomulu))/1024)});

 f=await fixture(root,{width:393,height:852,seed:{'sukun.onboardSeen':'1','sukun.obDone':'1'}});const p=f.page;
 await p.evaluate(()=>{window.obClose?.();document.getElementById('dcClose')?.click();window.SukunSecretPolicy={unlocked:()=>true,containsSecretText:()=>false};neYenilendi()});
 await p.waitForSelector('#nyKat .nyKayit');
 const ilk=await p.evaluate(()=>[...document.querySelectorAll('#nyKat .nyKayit .nySur b')].map(b=>b.textContent));
 assert.equal(ilk.length,20);assert.equal(ilk[0],v);assert(!ilk.includes('r572')&&!ilk.includes('r529'));
 await p.click('#nyKat .nyDaha');
 await p.waitForFunction(()=>!document.querySelector('#nyKat .nyDaha'),null,{timeout:10000});
 const tum=await p.evaluate(()=>[...document.querySelectorAll('#nyKat .nyKayit .nySur b')].map(b=>b.textContent));
 assert.equal(new Set(tum).size,tum.length,'yinelenen sürüm var');assert.equal(tum.length,ark.length);assert.deepEqual(tum,ark.map(x=>x.v));
 ok('Neler yenilendi: önce son 20 sürüm, istenince tüm geçmiş sırasıyla ve tekrarsız',{ilk:ilk.length,tum:tum.length});
 assert.deepEqual(f.errors,[]);
 report.passed=report.checks.length;report.total=report.checks.length;
}catch(e){report.fatal=String(e&&e.stack||e);}
finally{try{await f?.close()}catch(_){}fs.writeFileSync(out,JSON.stringify(report,null,1));console.log(JSON.stringify({passed:report.checks.length,fatal:report.fatal?.slice(0,600)}));process.exitCode=report.fatal?1:0;}})();
