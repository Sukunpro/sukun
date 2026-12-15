'use strict';
// r1358: Tekke görünürken altındaki ana sayfa (arka plan tuvalleri, sahne, sayfa) görünmez — telefon yalnız
// Tekke'yi çizer; görünmeyen sayfadaki animasyonlar durur, nefes parıltısı yalnız Hû'ya yazılır. SÜKÛN'a dönünce ana sayfa yine görünür; Tekke'ye geri girince yine gizlenir. Tekke görüntüsü aynı.
const path=require('path'),fs=require('fs'),assert=require('assert/strict');
const root=path.resolve(process.argv[2]||'.'),out=path.resolve(process.argv[3]||'/tmp/r1358/report.json');
const {fixture}=require(path.join(root,'tests/r1064/browser-fixture.cjs'));
fs.mkdirSync(path.dirname(out),{recursive:true});
const report={checks:[],limitations:['Disposable Chromium 411×800; telefon GPU yükü ölçülemez, yalnız alttaki katmanların çizilmediği doğrulanır.']};
const ok=(n,e)=>report.checks.push({name:n,passed:true,evidence:e});
(async()=>{const f=await fixture(root,{width:411,height:800,hasTouch:true,seed:{'sukun.onboardSeen':'1','sukun.obDone':'1','sukun.r920.focus':'0'}});const p=f.page;try{
 const gor=()=>p.evaluate(()=>{const v=id=>{const e=document.getElementById(id);return e?getComputedStyle(e).visibility:null};const wrap=[...document.body.children].find(c=>c.tagName==='DIV'&&!c.id&&c.getBoundingClientRect().height>2000);
   return {sinif:document.body.classList.contains('r1358-tekke-ust'),ebru:v('bgEbru'),parca:v('bgParticles'),sahne:v('r717Scene'),sayfa:wrap?getComputedStyle(wrap).visibility:null,tk:v('tk'),tkHidden:document.getElementById('tk').hidden}});
 await p.evaluate(()=>{window.obClose?.();document.getElementById('dcClose')?.click();KLT_KABUL?.()});
 let a=await gor();assert.equal(a.sinif,false);assert.equal(a.sayfa,'visible');assert.equal(a.ebru,'visible');
 await p.evaluate(()=>SukunTabOwner.run('manual',()=>SukunSessionState.command('select',{mode:'sure',index:0,journeyKind:'single'}),{prime:false,releaseAfter:true}));await p.waitForTimeout(400);
 await p.evaluate(()=>document.getElementById('tekkeBtn').click());await p.waitForTimeout(1000);
 a=await gor();assert.equal(a.sinif,true,JSON.stringify(a));for(const k of ['ebru','parca','sahne','sayfa'])assert.equal(a[k],'hidden',k+' '+JSON.stringify(a));assert.equal(a.tk,'visible');
 ok('Tekke kapısında ana sayfa ve arka plan tuvalleri çizilmiyor',a);
 await p.evaluate(()=>document.getElementById('gBtn').click());await p.waitForTimeout(1500);
 a=await gor();assert.equal(a.sinif,true);assert.equal(a.sayfa,'hidden');assert.equal(a.tk,'visible');
 const gorsel=await p.evaluate(()=>{const b=document.getElementById('huZone').getBoundingClientRect();return {hu:b.height>100,el:document.elementFromPoint(205,200)?.closest('#tk')!=null}});assert(gorsel.hu&&gorsel.el);
 ok('Seansta da yalnız Tekke çiziliyor; halka ve sahne yerinde',{...a,...gorsel});
 await p.waitForTimeout(1200);
 const yuk=await p.evaluate(()=>{const tk=document.getElementById('tk'),hu=document.getElementById('hu');
   const anim=document.getAnimations().filter(x=>x.playState==='running'&&x.effect?.target&&!tk.contains(x.effect.target)&&!['kandil','dailyCard'].some(id=>document.getElementById(id)?.contains(x.effect.target)));
   return {tkGlow:tk.style.getPropertyValue('--glow'),huGlow:hu?.style.getPropertyValue('--glow'),disCalisan:anim.length}});
 assert.equal(yuk.tkGlow,'',JSON.stringify(yuk));assert(yuk.huGlow!=='',JSON.stringify(yuk));assert.equal(yuk.disCalisan,0,JSON.stringify(yuk));
 ok('Parıltı yalnız Hû\'da; görünmeyen ana sayfada çalışan animasyon yok',yuk);
 await p.evaluate(()=>document.getElementById('backSukun').click());await p.waitForTimeout(1200);
 a=await gor();assert.equal(a.sinif,false,JSON.stringify(a));assert.equal(a.sayfa,'visible');assert.equal(a.ebru,'visible');
 const akis=await p.evaluate(()=>window.Tekke?.sessionState?.()?.active===true);
 ok('SÜKÛN\'a dönünce ana sayfa görünür (akış sürüyor: '+akis+')',a);
 await p.evaluate(()=>document.getElementById('tekkeBtn').click());await p.waitForTimeout(1200);
 a=await gor();assert.equal(a.sinif,true,JSON.stringify(a));assert.equal(a.sayfa,'hidden');
 ok('Tekke\'ye geri girince yine gizli',a);
 assert.deepEqual(f.errors||[],[]);
}catch(e){report.checks.push({name:'fail',passed:false,error:e.stack})}finally{await f.close()}
report.passed=report.checks.filter(c=>c.passed).length;report.total=report.checks.length;fs.writeFileSync(out,JSON.stringify(report,null,1));
console.log(JSON.stringify({passed:report.passed,failed:report.checks.filter(c=>!c.passed).map(c=>c.error?.slice(0,700))}));process.exit(report.checks.every(c=>c.passed)?0:1);})();
