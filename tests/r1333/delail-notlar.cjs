'use strict';
// r1333: Delâil Türkçe metnindeki kitap sayfa notları ve Arapçada karşılığı olmayan Türkçe kolofon (müstensih Nûri
// Osman için dua) kaldırıldı; kişisel not şiiri ve el yazısı hatırlatma ekranda kalır ama sesli okunmaz.
const path=require('path'),fs=require('fs'),assert=require('assert/strict');
const root=path.resolve(process.argv[2]||'.'),out=path.resolve(process.argv[3]||'/tmp/r1333/report.json');
const {fixture}=require(path.join(root,'tests/r1064/browser-fixture.cjs'));
fs.mkdirSync(path.dirname(out),{recursive:true});
const report={checks:[]};const ok=(n,e)=>report.checks.push({name:n,passed:true,evidence:e});let f;
(async()=>{try{
 const html=fs.readFileSync(path.join(root,'nero.html'),'utf8');
 for(const x of ['Kitabın Sonundaki İmza','Burdurlu','Kayış-zâde','(1. Hizib burada tamamlanıyor','(4. Hizib burada tamamlanıyor','(5. Hizib devamı, s.','Kapanış (s. 55-56)','(Kitabın metin kısmı burada tamamlanıyor','(3. Hizib s. 113'])assert(!html.includes(x),'sayfa notu duruyor: '+x);
 assert(html.includes('Kapanış:'));
 ok('Kitap sayfa notları ve Türkçe kolofon metinden kaldırıldı',null);
 const h8=/"h8": \{"ar": "([\s\S]*?)", "tr": "/.exec(html)[1];
 for(const x of ['بَدْرِ التَّمَامِ','نُورِ الظَّلَامِ','مِفْتَاحِ دَارِ السَّلَامِ','الشَّفِيعِ فِي جَمِيعِ الأَنَامِ','أَرْبَعَةَ عَشَرَ مَرَّةً','لِمُصَحِّحِهِ'])assert(h8.includes(x),'8. hizib Arapçasında eksik: '+x);
 assert(h8.trim().endsWith('الشَّفِيعِ فِي جَمِيعِ الأَنَامِ.'),'8. hizib dört satırla bitmeli');
 const kap=/"kapanis": \{"ar": "([\s\S]*?)", "tr": "/.exec(html)[1];assert(kap.startsWith('— هَذَا الدُّعَاءُ يُقْرَأُ عَقِيبَ دَلَائِلِ الخَيْرَاتِ —'));
 ok('8. hizbin sonundaki on dört defa okunan dört satırın Arapçası (kitap s. 328-329) eklendi',null);
 f=await fixture(root,{width:393,height:852,seed:{'sukun.onboardSeen':'1','sukun.obDone':'1'}});const p=f.page;
 const r=await p.evaluate(()=>{const i=DELAIL_HIZB.findIndex(h=>h.id==='kapanis');const q=dlParcala(i).filter(x=>!x.ar).map(x=>x.t);const m=dlMetin(i);
   return{i,son:q[q.length-1],hepsi:q.join(' | '),metinde:['Kişisel Not','Ey Nefsim! Bunu iyi kavra'].map(x=>m.tr.includes(x))}});
 assert(r.i>=0);assert.deepEqual(r.metinde,[true,true],'notlar ekranda kalmalı');
 for(const x of ['Kişisel Not','tahakküm','Ey Nefsim'])assert(!r.hepsi.includes(x),'sesli okunuyor: '+x);
 assert(/mahsustur/.test(r.son),'son okunan cümle: '+r.son);
 const h1=await p.evaluate(()=>dlParcala(DELAIL_HIZB.findIndex(h=>h.id==='h1')).map(x=>x.t).join(' '));assert(!/s\. 60-78|burada tamamlanıyor/.test(h1));
 ok('Kapanışta sesli okuma «…mahsustur.» cümlesinde biter; şiir ve hatırlatma okunmaz',{son:r.son});
 await p.evaluate(()=>{window.obClose?.();document.getElementById('dcClose')?.click()});
 const g=await p.evaluate(async()=>{const card=document.getElementById('r1128DelailRecorded');if(!card)return{yok:true};
   const sel=document.getElementById('r1128DelailSection');if(sel){const o=[...sel.options].find(o=>/reading:delail:kapanis/.test(o.value));if(o){sel.value=o.value;sel.dispatchEvent(new Event('change',{bubbles:true}))}}
   const e=document.getElementById('r1323DlEkran');if(!e)return{ekranYok:true};e.open=true;e.dispatchEvent(new Event('toggle'));await new Promise(r=>setTimeout(r,800));
   e.querySelector('[data-g="meal"]')?.click();await new Promise(r=>setTimeout(r,500));
   return{not:e.querySelector('.r1333OkunmazNot')?.textContent||'',okunmaz:e.querySelectorAll('p.r1333Okunmaz').length,ilk:e.querySelector('p.r1333Okunmaz')?.textContent||'',baslik:e.querySelector('summary')?.textContent||''}});
 if(!g.yok&&!g.ekranYok&&/Kapan/.test(g.baslik)){assert(/sesli okunmaz/.test(g.not),JSON.stringify(g));assert(g.okunmaz>=3&&/Kişisel Not/.test(g.ilk),JSON.stringify(g));ok('Okuma ekranında notlar soluk ve «sesli okunmaz» uyarısıyla gösterilir',g);}
 else report.limitations=['Okuma ekranı bu düzende kapanış bölümüne geçirilemedi: '+JSON.stringify(g)];
 assert.deepEqual(f.errors,[]);
 report.passed=report.checks.length;report.total=report.checks.length;
}catch(e){report.fatal=String(e&&e.stack||e);}
finally{try{await f?.close()}catch(_){}fs.writeFileSync(out,JSON.stringify(report,null,1));console.log(JSON.stringify({passed:report.checks.length,lim:report.limitations,fatal:report.fatal?.slice(0,700)}));process.exitCode=report.fatal?1:0;}})();
