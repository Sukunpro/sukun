'use strict';
// r1319: Delâil'in her bölümünde yerleşik Arapça metin — açılış (Tanzil sûreleri + Esmâ + Esmâ-i Nebî),
// sekiz hizb ve kapanış duâsı. ✎ düzenleme kutusunda görünür; eskiden boş kaydedilmiş Arapça onu gizlemez.
const path=require('path'),fs=require('fs'),assert=require('assert/strict');
const root=path.resolve(process.argv[2]||'.'),out=path.resolve(process.argv[3]||'/tmp/r1319/report.json');
const {fixture}=require(path.join(root,'tests/r1064/browser-fixture.cjs'));
fs.mkdirSync(path.dirname(out),{recursive:true});
const report={checks:[],limitations:['Disposable Chromium. Text identity is checked against fixed anchors, not a full edition collation.']};
const ok=(name,evidence)=>report.checks.push({name,passed:true,evidence});let f;
(async()=>{try{
 // h2 için eski sürümlerde olduğu gibi Arapçası boş kaydedilmiş bir kullanıcı düzenlemesi.
 f=await fixture(root,{width:411,height:900,seed:{'sukun.onboardSeen':'1','sukun.obDone':'1','sukun.r920.focus':'0','sukun.delail':JSON.stringify({h2:{ar:'',tr:'Kendi notum'}})}});const p=f.page;
 await p.evaluate(()=>{window.obClose?.();document.getElementById('dcClose')?.click();});
 const m=await p.evaluate(()=>DELAIL_HIZB.map((h,i)=>({id:h.id,ar:dlMetin(i).ar,tr:dlMetin(i).tr.slice(0,20)})));
 assert.equal(m.length,10);
 for(const x of m){assert(x.ar.length>3000,x.id+' Arapça kısa: '+x.ar.length);assert(!/[A-Za-z&;#]/.test(x.ar),x.id+' Latin/entity karakteri');}
 // Hareke sırası nüshadan nüshaya değişebilir; sınırlar harekesiz karşılaştırılır.
 const N=t=>t.normalize('NFC').replace(/[\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g,'').replace(/[ٱأإآ]/g,'ا').trim();
 const A=Object.fromEntries(m.map(x=>[x.id,N(x.ar)]));
 assert(A.acilis.includes(N('قُلْ أَعُوذُ بِرَبِّ الْفَلَقِ'))&&A.acilis.includes(N('أَسْمَاءُ اللَّهِ الْحُسْنَى'))&&A.acilis.includes(N('أَسْمَاءُ سَيِّدِنَا مُحَمَّدٍ')));
 assert(A.h1.startsWith(N('بِسْمِ اللَّهِ'))&&A.h1.endsWith(N('عَلَيَّ سُلْطَانٌ.')),'h1 sınırı');
 assert(A.h2.startsWith(N('اللَّهُمَّ إِنِّي أَسْأَلُكَ مِنْ خَيْرِ مَا تَعْلَمُ')),'h2 başı');
 assert(A.h3.startsWith(N('اللَّهُمَّ صَلِّ عَلَى رُوحِ سَيِّدِنَا مُحَمَّدٍ')),'h3 başı');
 // r1333: kitapta (s. 327) duanın önünde «bu duâ Delâil'in akabinde okunur» başlığı ve besmele var.
 assert(A.kapanis.startsWith(N('— هَذَا الدُّعَاءُ يُقْرَأُ عَقِيبَ دَلَائِلِ الخَيْرَاتِ —'))&&A.kapanis.slice(0,200).includes(N('اللَّهُمَّ اشْرَحْ بِالصَّلَاةِ عَلَيْهِ صُدُورَنَا')),'kapanış başı');
 assert.equal(m[2].tr.slice(0,11),'Kendi notum');
 const par=await p.evaluate(()=>({h1:dlParcala(1).filter(x=>x.ar).length,h1tr:dlParcala(1).length}));assert.equal(par.h1,0,'yerleşik Arapça cihaz sesiyle okunmaz');assert(par.h1tr>10);
 ok('On bölümün hepsinde Arapça; hizb sınırları Türkçe meâlle aynı yerde; boş kaydedilmiş Arapça yerleşiği gizlemez',m.map(x=>x.id+':'+x.ar.length));

 await p.locator('.tab[data-t="zkr"]').click();await p.waitForTimeout(500);
 await p.evaluate(()=>{SukunPracticeUI.openSection('zmgOkumalar',{reveal:false});document.getElementById('dlBox').open=true});await p.waitForTimeout(500);
 await p.locator('[data-dlmore="1"]').click();await p.locator('#dlList [data-duzen="1"]').click();await p.waitForTimeout(400);
 const box=await p.evaluate(()=>({ar:document.getElementById('dlAr').value,dir:document.getElementById('dlAr').dir,vis:!document.getElementById('dlEditSheet').hidden,not:document.querySelector('#dlBox .dlNot').textContent}));
 assert(box.vis&&box.dir==='rtl'&&N(box.ar).startsWith(N('بِسْمِ اللَّهِ')),JSON.stringify({vis:box.vis,dir:box.dir,ar:box.ar.slice(0,30)}));
 assert.match(box.not,/Arapça metin dalailalkhayrat\.com nüshasının harekeli metnidir/);
 ok('✎ düzenleme kutusunda Birinci Hizb\'in Arapçası dolu gelir; not kaynağı söyler',{ar:box.ar.slice(0,40)});
 assert.deepEqual(f.errors,[]);
}catch(e){report.fatal=e.stack;process.exitCode=1}finally{if(f)await f.close();report.total=report.checks.length;report.allPassed=!report.fatal;fs.writeFileSync(out,JSON.stringify(report,null,2));console.log(JSON.stringify({total:report.total,allPassed:report.allPassed,fatal:report.fatal?.slice(0,900)}))}})();
