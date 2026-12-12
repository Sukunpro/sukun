'use strict';
// r1351: Nasuh sonrası «Zikre geç» ve listede ikili «Yâ Mezcelin • Yâ Bezcelin» dokunuşu Mezcelin'e özel gönderimi kullanır:
// her zaman ikili (tek zikir: «Yâ Mezcelin, Yâ Bezcelin» birlikte; kartta «Terkip» seçili olsa da), kart tekrar sayısı
// varsa o, yoksa 33. Önceki ismin hedefi (ör. Berhetîhin 622) taşınmaz.
const path=require('path'),fs=require('fs'),assert=require('assert/strict');
const root=path.resolve(process.argv[2]||'.'),out=path.resolve(process.argv[3]||'/tmp/r1351/report.json');
const {fixture}=require(path.join(root,'tests/r1064/browser-fixture.cjs'));
fs.mkdirSync(path.dirname(out),{recursive:true});
const report={checks:[],limitations:['Disposable Chromium; tövbe okuması sona sarılarak tamamlanır.']};
const ok=(n,e)=>report.checks.push({name:n,passed:true,evidence:e});
async function kur(kart){
 const f=await fixture(root,{width:360,height:780,hasTouch:true,seed:{'sukun.onboardSeen':'1','sukun.obDone':'1','sukun.r920.focus':'0','sukun.mzbz.bicim':JSON.stringify('terkip'),...(kart?{'sukun.mzbz.hedef':JSON.stringify(kart)}:{})}});const p=f.page;
 await p.evaluate(()=>{window.obClose?.();document.getElementById('dcClose')?.click();KLT_KABUL?.();SukunTabOwner.run('manual',()=>SukunSessionState.command('select',{mode:'berhet',index:0,journeyKind:'28'}),{prime:false,releaseAfter:true})});
 await p.waitForFunction(()=>SukunSessionState.snapshot().journeyKind==='28',null,{timeout:15000});
 await p.locator('.tab[data-t="zkr"]').click();await p.waitForTimeout(400);
 await p.evaluate(()=>{ZA_KAPALI_SET?.(true);document.getElementById('r920Play')?.click()});await p.waitForFunction(()=>SukunSessionState.snapshot().playing,null,{timeout:10000}).catch(()=>{});
 return f;
}
const durum=p=>p.evaluate(()=>{const s=SukunSessionState.snapshot(),it=ZIKIR[s.activeMode]?.items?.[s.activeIndex];return {mode:s.activeMode,kind:s.journeyKind,ad:it?.tr,terkip:!!it?.mzbzTerkip,hedef:Z.target,eski:ZIKIR[Z.cat]?.items?.[Z.idx]?.tr}});
const bekle=p=>p.waitForFunction(()=>{const s=SukunSessionState.snapshot();return s.activeMode==='arinma'&&/Mezcelin/.test(ZIKIR.arinma.items[s.activeIndex]?.tr||'')},null,{timeout:10000}).catch(()=>{}).then(()=>p.waitForTimeout(500));
(async()=>{try{
 for(const kart of [0,99]){
  let f=await kur(kart);const p=f.page;
  try{
   await p.evaluate(()=>{ZA_KAPALI_SET?.(false);window.speechSynthesis.speak=u=>{setTimeout(()=>{u.onstart?.({});setTimeout(()=>u.onend?.({}),30)},10)};tvkSeyirPlay()});
   await p.waitForFunction(()=>TVK.playing,null,{timeout:10000}).catch(()=>{});
   await p.evaluate(()=>{TVK.playing=true;TVK.i=TOVBE_KISIM.length;tvkSeyirNext()});await p.waitForSelector('#zaKat .zaEvet',{timeout:5000});
   await p.evaluate(()=>document.querySelector('#zaKat .zaEvet').click());await bekle(p);
   const a=await durum(p);const h=kart||42; /* r1352: kart boşsa ≈2,5 dk (tempo 1,0 sn → 42) */
   assert.equal(a.mode,'arinma',JSON.stringify(a));assert.equal(a.ad,'Yâ Mezcelin • Yâ Bezcelin');assert.equal(a.terkip,false);assert.equal(a.kind,'single');assert.equal(a.hedef,h);assert.equal(a.eski,a.ad);
   ok('Nasuh sonrası «Zikre geç» ikili, '+h+' tekrar (kart '+(kart||'boş')+', biçim terkip seçiliyken bile)',a);
  }finally{await f.close()}
  f=await kur(kart);const q=f.page;
  try{
   await q.evaluate(()=>document.body.classList.add('r920-details-open'));await q.evaluate(()=>document.querySelector('#zCats [data-c="arinma"]')?.click());await q.waitForTimeout(500);
   await q.evaluate(()=>[...document.querySelectorAll('#zList [data-i]')].find(x=>/Mezcelin/.test(x.textContent))?.click());await bekle(q);
   const b=await durum(q);const h=kart||33;
   assert.equal(b.ad,'Yâ Mezcelin • Yâ Bezcelin',JSON.stringify(b));assert.equal(b.terkip,false);assert.equal(b.hedef,h);assert.equal(b.eski,b.ad);
   assert.deepEqual(f.errors||[],[]);ok('Listede ikili öğeye dokunuş (seyir çalarken) ikili, '+h+' tekrar',b);
  }finally{await f.close()}
 }
}catch(e){report.checks.push({name:'fail',passed:false,error:e.stack})}
report.passed=report.checks.filter(c=>c.passed).length;report.total=report.checks.length;fs.writeFileSync(out,JSON.stringify(report,null,1));
console.log(JSON.stringify({passed:report.passed,failed:report.checks.filter(c=>!c.passed).map(c=>c.error?.slice(0,900))}));process.exit(report.checks.every(c=>c.passed)?0:1);})();
