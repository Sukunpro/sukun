'use strict';
// r1345: Midi/Max oynatıcı yeni düzeni. Üst sırada logo, zikir adı ve «Ses neden durdu?» istatistik
// sütunlarıyla aynı hizada. Adın altında Çalıyor / Duraklatıldı yazısı var. Max'te ses satırının başında
// susturma düğmesi var ve her şey kaydırmadan sığıyor. Gereksiz Öğe/Ses/kayıt rozeti gizli. HEDEF kutucuğu
// yöntemi ve sayıyı gösteriyor. «Zikre geç» düğmesi ilk karede taş çerçevesini almış oluyor.
const path=require('path'),fs=require('fs'),assert=require('assert/strict');
const root=path.resolve(process.argv[2]||'.'),out=path.resolve(process.argv[3]||'/tmp/r1345/report.json');
const {fixture}=require(path.join(root,'tests/r1064/browser-fixture.cjs'));
fs.mkdirSync(path.dirname(out),{recursive:true});
const report={checks:[],limitations:['Disposable Chromium at 360x780; phone fonts can differ by a pixel.']};
const ok=(n,e)=>report.checks.push({name:n,passed:true,evidence:e});let f;
(async()=>{try{
 f=await fixture(root,{width:360,height:780,hasTouch:true,seed:{'sukun.onboardSeen':'1','sukun.obDone':'1','sukun.r920.focus':'0'}});const p=f.page;
 await p.emulateMedia({reducedMotion:'reduce'});
 await p.evaluate(()=>{window.obClose?.();document.getElementById('dcClose')?.click();KLT_KABUL();SukunTabOwner.run('manual',()=>SukunSessionState.command('select',{mode:'berhet',index:0,journeyKind:'single'}),{prime:false,releaseAfter:true});});
 await p.waitForFunction(()=>document.documentElement.dataset.r1074Theme==='berhet'&&window.SukunDockSize&&window.SukunOynaticiDuzen,null,{timeout:10000});
 assert.match(await p.evaluate(()=>SukunOynaticiDuzen.version),/^r13(4[5-9]|[5-9][0-9])$/);

 // «Zikre geç» ilk boyandığı karede taş olarak işaretli.
 await p.evaluate(()=>{window.ZA_KAPALI_SET?.(false);try{zaKapat(false)}catch(_){}document.querySelectorAll('#zaKat').forEach(e=>e.remove())});await p.waitForTimeout(150);
 // Katman ilk karede saydamdır (opacity 0); kullanıcının gördüğü ilk kare «.acik» sınıfının geldiği karedir.
 const ilk=await p.evaluate(()=>new Promise(res=>{document.querySelectorAll('#zaKat').forEach(e=>e.remove());zikirAcilis({kip:'kisa',ar:'برهتيه',tr:'Berhetîhin',alt:'622 kere'});const k=document.getElementById('zaKat');if(!k)return res({yok:true});
  const b=k.querySelector('.zaAtla'),cs=getComputedStyle(b),D0={kaynak:cs.borderImageSource.slice(-40),tema:document.documentElement.getAttribute('data-r1074-theme')};let n=0;const kareler=[];
  const tick=()=>{const gor=k.classList.contains('acik')&&b.getClientRects().length>0&&+getComputedStyle(k).opacity>0;kareler.push([n,k.classList.contains('acik'),b.hasAttribute('data-r1288-jewel')]);
   if(gor)return res({isaretli:b.hasAttribute('data-r1288-jewel'),kare:n,D0,kareler});if(++n<90)requestAnimationFrame(tick);else res({zaman:true,D0,kareler})};requestAnimationFrame(tick)}));
 assert.ok(ilk&&ilk.isaretli,'Zikre geç görünür olduğu ilk karede işaretsiz: '+JSON.stringify(ilk));ok('«Zikre geç» görünür olduğu ilk karede taş çerçeveli',ilk);
 await p.evaluate(()=>{document.querySelector('#zaKat .zaAtla')?.click();window.ZA_KAPALI_SET?.(true)});await p.waitForTimeout(400);

 await p.locator('.tab[data-t="zkr"]').click();await p.waitForTimeout(500);
 await p.evaluate(()=>{window.ZA_KAPALI_SET?.(true);const b=document.getElementById('r920Play');b?.scrollIntoView();b?.click()});
 await p.waitForFunction(()=>document.getElementById('r170Now')?.getClientRects().length,null,{timeout:15000});
 const olc=()=>p.evaluate(()=>{const R=e=>{const r=e.getBoundingClientRect();return {l:r.left,r:r.right,t:r.top,b:r.bottom,w:r.width,h:r.height}};const b=document.getElementById('r659DockBody');const vis=e=>!!e&&e.getClientRects().length>0&&getComputedStyle(e).visibility!=='hidden';
  return {grip:R(document.querySelector('#r633DockGrip>span')),main:R(document.querySelector('#r659DockBody>.r588Main')),q:R(document.getElementById('r1263StopReasonButton')),stats:[...document.querySelectorAll('#r659DockBody .r588Stats>.r588Stat.core')].map(R),scroll:[b.scrollHeight,b.clientHeight],
   durum:document.getElementById('r1345Durum')?.textContent||'',mute:vis(document.getElementById('r1345Mute')),
   oge:vis(document.getElementById('r588Item')?.closest('span')),ses:vis(document.getElementById('r588Volume')?.closest('span')),rozet:vis(document.getElementById('r697VoiceBadge')),
   hedef:[document.getElementById('r588Calc')?.previousElementSibling?.textContent,document.getElementById('r588Calc')?.textContent]}});

 const sonuc={};
 for(const mode of ['mini','midi','max']){await p.evaluate(v=>SukunDockSize.set(v,true),mode);await p.waitForFunction(v=>document.body.classList.contains('r588-mode-'+v),mode);await p.waitForTimeout(900);sonuc[mode]=await olc();}
 assert.equal(sonuc.mini.mute,false);ok('Mini görünüm değişmedi (susturma düğmesi yalnız Midi/Max)',null);
 for(const mode of ['midi','max']){const m=sonuc[mode];const s=m.stats;assert.equal(s.length,3);
  const hiz=[[m.grip,s[0]],[m.main,s[1]],[m.q,s[2]]].map(([a,b])=>[Math.round(a.l-b.l),Math.round(a.r-b.r)]);
  for(const [dl,dr] of hiz){assert.ok(Math.abs(dl)<=3&&Math.abs(dr)<=3,mode+' üst sıra sütun dışı '+JSON.stringify(hiz))}
  const tops=[m.grip.t,m.main.t,m.q.t].map(Math.round);assert.ok(Math.max(...tops)-Math.min(...tops)<=3,mode+' üst sıra aynı hizada değil '+tops);
  assert.ok(m.main.b<=s[0].t+1,mode+' üst sıra istatistiklere biniyor');
  assert.match(m.durum,/Çalıyor/);assert.equal(m.mute,true);
  ok(mode+': logo, ad ve «Ses neden durdu?» istatistik sütunlarıyla hizalı; altında «Çalıyor»',{hiz,tops});}
 const mx=sonuc.max;assert.ok(mx.scroll[0]<=mx.scroll[1]+1,'Max kaydırma istiyor '+mx.scroll);ok('Max kaydırmadan sığıyor',mx.scroll);
 assert.equal(mx.oge,false);assert.equal(mx.ses,false);assert.equal(mx.rozet,false);ok('Max: Öğe, Ses kutucuğu ve kayıt rozeti gizli',null);
 assert.equal(mx.hedef[0],'HEDEF');assert.match(mx.hedef[1],/^(Ebced|Sabit) · \d+$|^(Serbest|Süreli)$/);ok('HEDEF kutucuğu yöntem ve sayıyı gösterir',mx.hedef);

 const m=await p.evaluate(async()=>{const i=document.getElementById('r920DockVolume'),d=document.getElementById('r1345Mute');const a=i.value;d.click();await new Promise(r=>setTimeout(r,250));const b=i.value,l1=d.getAttribute('aria-label');d.click();await new Promise(r=>setTimeout(r,250));return {a,b,c:i.value,min:i.min,l1,l2:d.getAttribute('aria-label')}});
 assert.equal(m.b,m.min);assert.equal(m.c,m.a);assert.notEqual(m.l1,m.l2);ok('Susturma düğmesi sesi kapatıp eski düzeye geri açar',m);

 await p.evaluate(()=>document.getElementById('r588Play').click());await p.waitForTimeout(900);
 const dur=await p.evaluate(()=>document.getElementById('r1345Durum')?.textContent);assert.match(dur,/Duraklatıldı/);ok('Duraklatınca «Duraklatıldı» yazar',dur);
 assert.deepEqual(f.errors||[],[]);ok('Sayfa hatası yok',null);
}catch(e){report.checks.push({name:'fail',passed:false,error:e.stack});}
finally{try{await f?.close?.()}catch(_){}}
report.passed=report.checks.filter(c=>c.passed).length;report.total=report.checks.length;fs.writeFileSync(out,JSON.stringify(report,null,1));
console.log(JSON.stringify({passed:report.passed,failed:report.checks.filter(c=>!c.passed).map(c=>c.error?.slice(0,900))}));process.exit(report.checks.every(c=>c.passed)?0:1);
})();
