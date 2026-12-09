'use strict';
// r1328: Uygulama açılışında (1) ikili bas vuruşlu açılış sesi, zikir çalarken kapatılan uygulamadan kalan
// «başka sekme çalıyor» işareti yüzünden susuyordu; (2) günlük hadis/söz kartı logo açılışının altında açılıp
// kendiliğinden kapandığı için görünmüyordu. İşaret erken temizlenir; kart logo solarken açılır.
const path=require('path'),fs=require('fs'),vm=require('vm'),assert=require('assert/strict');
const root=path.resolve(process.argv[2]||'.'),out=path.resolve(process.argv[3]||'/tmp/r1328/report.json');
const {fixture}=require(path.join(root,'tests/r1064/browser-fixture.cjs'));
fs.mkdirSync(path.dirname(out),{recursive:true});
const report={checks:[],limitations:['Disposable Chromium; Android origin branch is exercised in a VM sandbox. Audible output needs a phone.']};
const ok=(name,evidence)=>report.checks.push({name,passed:true,evidence});let f;
const MIRROR='sukun.tab.owner.r981';
(async()=>{try{
 const html=fs.readFileSync(path.join(root,'nero.html'),'utf8');
 const m=/<script id="sukun-r1328-eski-kilit">([\s\S]*?)<\/script>/.exec(html);assert(m,'temizlik betiği yok');
 const sira=html.indexOf('<script id="sukun-r1328-eski-kilit">'),owner=html.indexOf('assets/runtime/tab-owner-r981.js');
 assert(sira>0&&owner>sira,'temizlik, sekme sahipliği betiğinden önce çalışmalı');
 // Android kökeni: tek sayfa olduğu için duran işaret eşzamanlı silinir.
 const depo=new Map([[MIRROR,JSON.stringify({v:1,id:'eski',method:'web-locks'})]]);
 const ls={getItem:k=>depo.has(k)?depo.get(k):null,removeItem:k=>depo.delete(k),setItem:(k,v)=>depo.set(k,String(v))};
 const sb={localStorage:ls,location:{origin:'https://appassets.androidplatform.net'},navigator:{},document:{documentElement:{dataset:{}}},JSON};sb.window=sb;sb.top=sb;
 vm.runInNewContext(m[1],sb);assert(!depo.has(MIRROR),'Android: eski işaret silinmedi');
 const depo2=new Map([[MIRROR,'x']]);const sb2={...sb,localStorage:{...ls,getItem:k=>depo2.get(k)??null,removeItem:k=>depo2.delete(k)},location:{origin:'https://sukunpro.github.io'}};sb2.window=sb2;sb2.top=sb2;
 vm.runInNewContext(m[1],sb2);assert(depo2.has(MIRROR),'webde kilit sorgusu olmadan işaret silinmemeli');
 ok('Android uygulamasında eski «başka sekme» işareti sekme sahipliği yüklenmeden silinir; webde yalnız kilit boşsa',null);

 const OB=/OB_BUILD='([^']+)'/.exec(html)[1];
 f=await fixture(root,{width:393,height:852,seed:{'sukun.onboardSeen':'1','sukun.obDone':'1','sukun.obSeenBuild':JSON.stringify(OB),[MIRROR]:JSON.stringify({v:1,id:'kapanmis-sekme',method:'web-locks'})}});const p=f.page;
 await p.waitForFunction(k=>localStorage.getItem(k)===null,MIRROR,{timeout:8000});
 const sahip=await p.evaluate(()=>SukunTabOwner.snapshot());
 ok('Webde Web Lock kimsede değilse eski işaret silinir',{blocked:sahip.blocked});

 // Söz kartı: logo açılışı solmaya başlamadan açılmaz, açıldığında görünürdür.
 await p.addInitScript(()=>{window.__r1328=[];new MutationObserver(()=>{const d=document.getElementById('dailyCard'),i=document.getElementById('sukun-auto-intro');
   if(d&&d.classList.contains('daily-active')&&!window.__r1328.length){const a=i?.getAnimations?.().find(x=>x.animationName==='sukunIntroExit');
     const kayit={t:performance.now(),introHidden:!!i?.hidden,introOpacity:i?Number(getComputedStyle(i).opacity):0,animTime:a?Number(a.currentTime):null,animState:a?.playState||null};window.__r1328.push(kayit);
     setTimeout(()=>{kayit.sonra={aktif:d.classList.contains('daily-active'),vis:getComputedStyle(d).visibility,metin:document.getElementById('dcText').textContent,
       introUstte:!!i&&!i.hidden&&getComputedStyle(i).visibility!=='hidden'&&Number(getComputedStyle(i).opacity)>.5};},1300);}})
   .observe(document,{attributes:true,subtree:true,attributeFilter:['class']});});
 await p.evaluate(()=>localStorage.removeItem('sukun.dailyseen'));
 await p.reload({waitUntil:'load'});
 await p.waitForFunction(()=>window.__r1328&&window.__r1328.length>0,null,{timeout:15000});
 const an=await p.evaluate(()=>window.__r1328[0]);
 assert(an.introHidden||an.animState==='finished'||an.animTime===null||an.animTime>=1000+4800*.76-50,'kart logo solmadan açıldı: '+JSON.stringify(an));
 await p.waitForFunction(()=>window.__r1328[0].sonra,null,{timeout:5000});
 const gor=await p.evaluate(()=>window.__r1328[0].sonra);
 assert(gor.aktif&&gor.vis==='visible'&&gor.metin.length>4&&!gor.introUstte,'kart görünür değil: '+JSON.stringify(gor));
 ok('Günlük söz kartı logo solarken açılır ve üstte görünür',{acilis:an,gorunum:gor});

 // Kullanıcı açılışta uygulamayı kullanmaya başladıysa kart araya girmez.
 await p.evaluate(()=>localStorage.removeItem('sukun.dailyseen'));
 await p.reload({waitUntil:'commit'});
 await p.waitForFunction(()=>document.documentElement.dataset.r1328Soz==='bekliyor',null,{timeout:20000});
 await p.mouse.move(200,800);await p.mouse.down();await p.mouse.up();
 await p.waitForFunction(()=>document.documentElement.dataset.r1328Soz!=='bekliyor',null,{timeout:15000});
 await p.waitForTimeout(500);
 assert.equal(await p.evaluate(()=>document.documentElement.dataset.r1328Soz),'atlandi');
 assert.equal(await p.evaluate(()=>window.__r1328.length),0,'dokunulduğu hâlde kart açıldı');
 ok('Açılışta dokunan kullanıcının önüne kart çıkmaz',null);

 assert.deepEqual(f.errors,[]);
 report.passed=report.checks.length;report.total=report.checks.length;
}catch(e){report.fatal=String(e&&e.stack||e);}
finally{try{await f?.close()}catch(_){}fs.writeFileSync(out,JSON.stringify(report,null,1));console.log(JSON.stringify({passed:report.checks.length,fatal:report.fatal?.slice(0,600)}));process.exitCode=report.fatal?1:0;}})();
