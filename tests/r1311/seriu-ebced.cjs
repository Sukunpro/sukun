'use strict';
// r1311: Yâ Serîu silsilesinde tekrar seti — varsayılan ebced (340, 707, 451, formüllerde isim ebcedleri toplamı),
// «Önerilen» derleme adedi (212, 579, 1060). Seçim çark başlığının altında, kalıcı.
const path=require('path'),fs=require('fs'),assert=require('assert/strict');
const {fixture}=require('../r1064/browser-fixture.cjs');
const root=path.resolve(process.argv[2]||'.'),out=path.resolve(process.argv[3]||'/tmp/r1311/report.json');
fs.mkdirSync(path.dirname(out),{recursive:true});
const report={checks:[],limitations:['Disposable Chromium at a phone width.']};
const ok=(n,e)=>report.checks.push({name:n,passed:true,evidence:e});let f;
(async()=>{try{
 f=await fixture(root,{width:393,height:852,seed:{'sukun.onboardSeen':'1','sukun.obDone':'1','sukun.r920.focus':'0'}});const p=f.page;
 await p.evaluate(()=>{window.obClose?.();document.getElementById('dcClose')?.click();document.querySelector('.tab[data-t=zkr]').click();});await p.waitForTimeout(500);
 const eb=await p.evaluate(()=>ZIKIR.terkip.items.filter(x=>x.grup==='seriu').map(x=>({tr:x.tr,eb:x.eb,adet:x.adet||0,calc:(()=>{let t=0;for(const w of x.ar.split(/\s+/)){const b=stripHarake(w);if(b!=='يا')t+=ebced(w)}return t})()})));
 for(const e of eb)assert.equal(e.eb,e.calc,e.tr);
 assert.deepEqual(eb.slice(0,3).map(e=>e.eb),[340,707,451]);
 ok('Ebced değerleri isimlerin (Yâ hariç) ebcedleri toplamı: Serîu 340, Serîu+Karîb+Mucîb 707, Serîu+Kâfî 451',eb);
 const sel=async i=>{await p.evaluate(i=>SukunTabOwner.run('manual',()=>SukunSessionState.command('select',{mode:'terkip',index:i,journeyKind:'single'}),{prime:false,releaseAfter:true}),i);await p.waitForTimeout(700);};
 const idx=await p.evaluate(()=>({s:ZIKIR.terkip.items.findIndex(x=>x.grup==='seriu'),k:ZIKIR.terkip.items.findIndex(x=>x.grup==='seriu'&&x.n===3),f1:ZIKIR.terkip.items.findIndex(x=>/^Formül 1/.test(x.konu||''))}));
 await sel(idx.s);
 const a=await p.evaluate(()=>({t:Z.target,hero:document.getElementById('r1311TerkipBilgi')?.innerText,vis:document.getElementById('r1311TerkipBilgi')?.getBoundingClientRect().height>0}));
 assert.equal(a.t,340);assert(a.vis);assert(/✓ Ebced · 340/.test(a.hero)&&/Önerilen · 212/.test(a.hero),a.hero);
 ok('Yâ Serîu seçilince varsayılan hedef ebced 340; çark altında Ebced · 340 / Önerilen · 212',a);
 await p.locator('#r1311TerkipBilgi [data-seriu-set="oneri"]').click();await p.waitForTimeout(300);
 const b=await p.evaluate(()=>({t:Z.target,set:JSON.parse(localStorage.getItem('sukun.seriu.set')||'null')||S.get('sukun.seriu.set')}));
 assert.equal(b.t,212);
 await sel(idx.k);const c=await p.evaluate(()=>Z.target);assert.equal(c,579);
 await sel(idx.f1);const d=await p.evaluate(()=>({t:Z.target,hero:document.getElementById('r1311TerkipBilgi').innerText}));assert.equal(d.t,1616);assert(/Önerilen adet yok/.test(d.hero),d.hero);
 ok('Önerilen seti seçilince 212 / 579; önerilen adedi olmayan Formül 1 ebcede (1616) düşer; seçim kalıcı',{b,c,d});
 await p.locator('#r1311TerkipBilgi [data-seriu-set="ebced"]').click();await p.waitForTimeout(200);
 await sel(idx.k);const e=await p.evaluate(()=>Z.target);assert.equal(e,707);
 await p.locator('#r1311TerkipBilgi .r1311Konu').click();const h=await p.evaluate(()=>!document.querySelector('#r1311TerkipBilgi .r1311Hikmet').hidden);assert(h);
 await p.evaluate(()=>document.getElementById('r920ActiveName').scrollIntoView({block:'center'}));await p.waitForTimeout(200);
 await p.screenshot({path:path.join(path.dirname(out),'seriu-set.png')});
 ok('Ebced setine dönünce 707; konuya dokununca «Ne için» açılır',{e});
 assert.deepEqual(f.errors,[]);
}catch(e){report.fatal=e.stack;process.exitCode=1}finally{if(f)await f.close();report.total=report.checks.length;report.allPassed=!report.fatal;fs.writeFileSync(out,JSON.stringify(report,null,2));console.log(JSON.stringify({total:report.total,allPassed:report.allPassed,fatal:report.fatal?.slice(0,900)}))}})();
