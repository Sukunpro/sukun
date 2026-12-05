'use strict';
// r1310: Yâ Serîu silsilesi — başlık esmâ terkibi (formül adı/ebced başlıkta yok), ne için bilgisi açıklamada;
// çarkta terkibin her ismine dokununca anlamı görünür.
const path=require('path'),fs=require('fs'),assert=require('assert/strict');
const {fixture}=require('../r1064/browser-fixture.cjs');
const root=path.resolve(process.argv[2]||'.'),out=path.resolve(process.argv[3]||'/tmp/r1310/report.json');
fs.mkdirSync(path.dirname(out),{recursive:true});
const report={checks:[],limitations:['Disposable Chromium at a phone width.']};
const ok=(n,e)=>report.checks.push({name:n,passed:true,evidence:e});let f;
(async()=>{try{
 f=await fixture(root,{width:393,height:852,seed:{'sukun.onboardSeen':'1','sukun.obDone':'1','sukun.r920.focus':'0'}});const p=f.page;
 await p.evaluate(()=>{window.obClose?.();document.getElementById('dcClose')?.click();document.querySelector('.tab[data-t=zkr]').click();});await p.waitForTimeout(500);
 const data=await p.evaluate(()=>ZIKIR.terkip.items.filter(x=>x.grup==='seriu').map(x=>({tr:x.tr,oku:x.oku,konu:x.konu,hikmet:!!x.hikmet})));
 for(const d of data){assert(!/Formül|\(\d+\)|—|Feth/.test(d.tr),d.tr);assert(/^Yâ /.test(d.tr),d.tr);assert.equal(d.tr,d.oku);assert(d.konu&&d.hikmet,d.tr);}
 assert(data.some(d=>/^Formül 1/.test(d.konu)));
 ok('Yâ Serîu silsilesinde başlıklar esmâ terkibi; formül adı ve sayı başlıkta yok, konu/hikmet ayrı',data);
 const idx=await p.evaluate(()=>ZIKIR.terkip.items.findIndex(x=>/^Formül 1/.test(x.konu||'')));
 await p.evaluate(i=>SukunTabOwner.run('manual',()=>SukunSessionState.command('select',{mode:'terkip',index:i,journeyKind:'single'}),{prime:false,releaseAfter:true}),idx);
 await p.waitForTimeout(700);
 const sel=await p.evaluate(()=>({tr:document.getElementById('r920ActiveName').textContent,zTr:document.getElementById('zTr').textContent,btns:[...document.querySelectorAll('#r920ActiveName .zTrAd')].map(b=>b.textContent),oku:document.getElementById('zOku').hidden,niyet:document.getElementById('zNiyet').innerText,list:[...document.querySelectorAll('#zList .zItem')].filter(b=>b.querySelector('.zItemKonu')).map(b=>b.innerText.replace(/\n/g,' | ')).slice(0,4)}));
 assert.equal(sel.tr,'Yâ Serîu • Yâ Fettâh • Yâ Rezzâk • Yâ Vehhâb • Yâ Latîf • Yâ Kerîm • Yâ Vekîl');
 assert.equal(sel.btns.length,7);assert.equal(sel.oku,true);assert(/Ne için:/.test(sel.niyet)&&/Formül 1/.test(sel.niyet),sel.niyet);
 ok('Seçince başlık 7 isim; her isim dokunulabilir; «Ne için» açıklamada; okunuş satırı tekrar etmiyor',sel);
 await p.locator('#r920ActiveName .zTrAd',{hasText:'Yâ Rezzâk'}).click();
 const m1=await p.evaluate(()=>({t:document.getElementById('r920ActiveNameMana').innerText,h:document.getElementById('r920ActiveNameMana').hidden}));
 assert.equal(m1.h,false);assert(/Rezzâk/.test(m1.t),m1.t);
 await p.locator('#r920ActiveName .zTrAd',{hasText:'Yâ Serîu'}).click();
 const m2=await p.evaluate(()=>document.getElementById('r920ActiveNameMana').innerText);assert(/süratli/.test(m2),m2);
 await p.locator('#r920ActiveName .zTrAd',{hasText:'Yâ Serîu'}).click();
 const m3=await p.evaluate(()=>document.getElementById('r920ActiveNameMana').hidden);assert.equal(m3,true);
 await p.evaluate(()=>document.getElementById('r920ActiveName').scrollIntoView({block:'center'}));
 await p.locator('#r920ActiveName .zTrAd',{hasText:'Yâ Vekîl'}).click();await p.waitForTimeout(200);
 await p.screenshot({path:path.join(path.dirname(out),'terkip-mana.png')});
 const cnt=await p.evaluate(()=>({c:Z.count,sheet:[...document.querySelectorAll('[role=dialog]')].filter(d=>d.getBoundingClientRect().height>0&&!d.hidden&&getComputedStyle(d).display!=='none').map(d=>d.id)}));assert.equal(cnt.c,0,'isme dokunmak sayaç artırmamalı');
 ok('İsme dokununca anlamı çıkar (Rezzâk, Serîu); tekrar dokununca kapanır; sayaç artmaz',{m1,m2});
 // Yâ Karîb (99 dışı) ve üçlü
 const i2=await p.evaluate(()=>ZIKIR.terkip.items.findIndex(x=>x.grup==='seriu'&&x.n===3));
 await p.evaluate(i=>SukunTabOwner.run('manual',()=>SukunSessionState.command('select',{mode:'terkip',index:i,journeyKind:'single'}),{prime:false,releaseAfter:true}),i2);await p.waitForTimeout(500);
 await p.locator('#r920ActiveName .zTrAd',{hasText:'Yâ Karîb'}).click();
 const m4=await p.evaluate(()=>document.getElementById('r920ActiveNameMana').innerText);assert(/yakın/i.test(m4),m4);
 ok('Yâ Karîb’e dokununca anlamı görünür',m4);
 assert.deepEqual(f.errors,[]);
}catch(e){report.fatal=e.stack;process.exitCode=1}finally{if(f)await f.close();report.total=report.checks.length;report.allPassed=!report.fatal;fs.writeFileSync(out,JSON.stringify(report,null,2));console.log(JSON.stringify({total:report.total,allPassed:report.allPassed,fatal:report.fatal?.slice(0,900)}))}})();
