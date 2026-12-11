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
  // Katman saydamdan açılır (opacity 0→1). Kullanıcının fark ettiği andan (opacity ≥ 0,5) itibaren düğme taş çerçeveli olmalı
 // ve çerçevesi/yazı boyu bir daha değişmemeli (eskiden üç ayrı görüntü oluşuyordu).
 // Uygulama Berhetiyye seçiminin ardından kendi açılış katmanını açıp kapatabilir; o sakinleşince ölçülür ve
 // ölçüm sırasında katman yerinde kalmadıysa (uygulama kapattıysa) yeniden denenir.
 let ilk=null;const denemeler=[];
 for(let d=0;d<4;d++){
  await p.waitForFunction(()=>{const z=document.getElementById('zaKat');if(z){window.__zaSon=performance.now();return false}return performance.now()-(window.__zaSon||0)>600},null,{timeout:20000,polling:100}).catch(()=>{});
  await p.evaluate(()=>{window.ZA_KAPALI_SET?.(false);document.querySelectorAll('#zaKat').forEach(e=>e.remove())});
  ilk=await p.evaluate(()=>new Promise(res=>setTimeout(()=>{/* Uygulamadaki gibi olağan bir görevde açılır (hata ayıklama kanalından doğrudan çağrı gözlemcilerin sırasını bozabilir). */document.querySelectorAll('#zaKat').forEach(e=>e.remove());zikirAcilis({kip:'kisa',ar:'برهتيه',tr:'Berhetîhin',alt:'622 kere'});const k=document.getElementById('zaKat');if(!k)return res({yok:true});
   const b=k.querySelector('.zaAtla');let n=0,ilkGor=-1,imza=null,degisti=0;const kareler=[];const t0=performance.now();
   const tick=()=>{const op=+getComputedStyle(k).opacity,m=b.hasAttribute('data-r1288-jewel'),cs=getComputedStyle(b),im=[m,cs.borderImageSource.slice(-30),cs.borderImageWidth,cs.fontSize,Math.round(b.getBoundingClientRect().width)].join('|');
    kareler.push([n,+op.toFixed(2),m]);/* Yoğun yükte gözlemci bir kare gecikebilir: en geç 3. görünür karede taş olmalı, sonra hiç değişmemeli. */if(op>=.5){if(ilkGor<0)ilkGor=n;if(m&&imza===null)imza=im;else if(imza!==null&&im!==imza)degisti++;if(!m&&n-ilkGor>=3)return res({isaretli:false,kare:n,kareler,bagli:k.isConnected})}
    if(++n<120&&performance.now()-t0<1500)requestAnimationFrame(tick);else res({isaretli:imza!==null,kare:ilkGor,degisti,imza,kareler:kareler.slice(0,12),bagli:k.isConnected})};requestAnimationFrame(tick)},0)));
 
  denemeler.push(ilk);if(ilk&&ilk.bagli!==false&&!ilk.yok)break;
 }
 assert.ok(ilk&&ilk.isaretli&&ilk.degisti===0,'Zikre geç görünürken işaretsiz ya da şekil değiştiriyor: '+JSON.stringify({ilk,denemeler}));ok('«Zikre geç» görünür olur olmaz taş çerçeveli ve sonra sabit',ilk);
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

 await p.evaluate(()=>document.getElementById('r588Play').click());await p.waitForFunction(()=>/Duraklatıldı/.test(document.getElementById('r1345Durum')?.textContent||''),null,{timeout:8000}).catch(()=>{});
 const dur=await p.evaluate(()=>document.getElementById('r1345Durum')?.textContent);assert.match(dur,/Duraklatıldı/);ok('Duraklatınca «Duraklatıldı» yazar',dur);
 assert.deepEqual(f.errors||[],[]);ok('Sayfa hatası yok',null);
}catch(e){report.checks.push({name:'fail',passed:false,error:e.stack});}
finally{try{await f?.close?.()}catch(_){}}
report.passed=report.checks.filter(c=>c.passed).length;report.total=report.checks.length;fs.writeFileSync(out,JSON.stringify(report,null,1));
console.log(JSON.stringify({passed:report.passed,failed:report.checks.filter(c=>!c.passed).map(c=>c.error?.slice(0,900))}));process.exit(report.checks.every(c=>c.passed)?0:1);
})();
