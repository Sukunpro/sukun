'use strict';
// r1334: Berhetiyye kapısının muhafız (kollar göğüste) ve karşılama (avuç açık) melekleri yenilendi.
// Görseller 2:3 ve kenarları saydam; karşılamadaki avuç çokgeni yeni görseldeki ele oturur, el animasyonu
// bilekten döner; iki aşamada da görseller yüklenir.
const path=require('path'),fs=require('fs'),assert=require('assert/strict');
const root=path.resolve(process.argv[2]||'.'),out=path.resolve(process.argv[3]||'/tmp/r1334/report.json');
const {fixture}=require(path.join(root,'tests/r1064/browser-fixture.cjs'));
fs.mkdirSync(path.dirname(out),{recursive:true});
const report={checks:[],limitations:['Disposable Chromium; visual judgement of the art itself was made by the user.']};
const ok=(n,e)=>report.checks.push({name:n,passed:true,evidence:e});let f;
(async()=>{try{
 const css=fs.readFileSync(path.join(root,'assets/berhetiyye-gate/portal-r1080.css'),'utf8');
 const el=/\.sbg-welcome-hand\{display:block;clip-path:polygon\(([^)]*)\);transform-origin:([\d.]+)% ([\d.]+)%/.exec(css);assert(el,'avuç çokgeni yok');
 const poly=el[1].split(',').map(s=>s.trim().split(/\s+/).map(v=>parseFloat(v)));const ox=+el[2],oy=+el[3];
 assert(poly.length>=12&&poly.every(p=>p.length===2&&p.every(Number.isFinite)),'çokgen biçimi');
 const base=/\.sbg-welcome-base\{clip-path:polygon\(evenodd,0 0,100% 0,100% 100%,0 100%,0 0,([^)]*)\)\}/.exec(css);assert(base,'gövde deliği yok');
 assert(base[1].startsWith(el[1]),'gövde deliği ile el katmanı aynı çokgeni kullanmalı');
 f=await fixture(root,{width:390,height:852,seed:{'sukun.onboardSeen':'1','sukun.obDone':'1','sukun.r920.focus':'0'}});const p=f.page;
 await p.evaluate(()=>{window.obClose?.();document.getElementById('dcClose')?.click();});await p.waitForTimeout(500);
 const olc=await p.evaluate(async({poly,ox,oy})=>{
   const yukle=u=>new Promise((res,rej)=>{const i=new Image();i.onload=()=>res(i);i.onerror=rej;i.src=u});
   const sonuc={};
   for(const ad of ['guardian','welcome']){
     const i=await yukle('assets/berhetiyye-gate/'+ad+'.webp');const c=document.createElement('canvas');c.width=i.naturalWidth;c.height=i.naturalHeight;
     const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(i,0,0);const d=x.getImageData(0,0,c.width,c.height).data;
     const A=(px,py)=>d[(py*c.width+px)*4+3];let kenar=0,top=0;
     for(let k=0;k<c.width;k+=4){top+=2;kenar+=(A(k,0)<10)+(A(k,c.height-1)<10)}for(let k=0;k<c.height;k+=4){top+=2;kenar+=(A(0,k)<10)+(A(c.width-1,k)<10)}
     sonuc[ad]={w:c.width,h:c.height,koseler:[A(0,0),A(c.width-1,0),A(0,c.height-1),A(c.width-1,c.height-1)],kenarSaydam:kenar/top};
     if(ad==='welcome'){
       const P=poly.map(([px,py])=>[px/100*c.width,py/100*c.height]);
       const ic=(X,Y)=>{let r=false;for(let a=0,b=P.length-1;a<P.length;b=a++){const[xa,ya]=P[a],[xb,yb]=P[b];if(((ya>Y)!==(yb>Y))&&(X<(xb-xa)*(Y-ya)/(yb-ya)+xa))r=!r}return r};
       const xs=P.map(q=>q[0]),ys=P.map(q=>q[1]);let n=0,ten=0;
       for(let Y=Math.min(...ys);Y<=Math.max(...ys);Y+=2)for(let X=Math.min(...xs);X<=Math.max(...xs);X+=2){if(!ic(X,Y))continue;n++;const o=((Y|0)*c.width+(X|0))*4,r=d[o],g=d[o+1],b=d[o+2],al=d[o+3];
         if(al>200&&r>120&&r>=g&&g>=b*0.9&&g<r*1.0)ten++}
       sonuc.el={ornek:n,tenOrani:ten/n,pivotIcinde:ox>=Math.min(...poly.map(q=>q[0]))-3&&ox<=Math.max(...poly.map(q=>q[0]))+3&&oy>=Math.min(...poly.map(q=>q[1]))-3&&oy<=Math.max(...poly.map(q=>q[1]))+3};
     }
   }
   return sonuc;},{poly,ox,oy});
 for(const ad of ['guardian','welcome']){const g=olc[ad];assert(g.w===800&&g.h===1200,ad+' boyut '+g.w+'x'+g.h);assert(g.koseler.every(v=>v===0),ad+' köşeler saydam değil');assert(g.kenarSaydam>0.97,ad+' kenar saydamlığı '+g.kenarSaydam);}
 assert(olc.el.ornek>300&&olc.el.tenOrani>0.85,'avuç çokgeni ele oturmuyor: '+JSON.stringify(olc.el));assert(olc.el.pivotIcinde,'pivot elin dışında');
 ok('Yeni melek görselleri 800×1200, kenarları saydam; avuç çokgeni yeni görseldeki ele oturuyor',olc);

 await p.evaluate(()=>SukunBerhetGate.open({fullAnimation:false}));await p.waitForTimeout(400);
 const g=p.locator('#sukunBerhetGate');await g.locator('#sbgKnock').click();
 await p.waitForFunction(()=>SukunBerhetGate.snapshot().phase==='challenge',null,{timeout:12000});
 await p.waitForFunction(()=>{const i=document.querySelector('#sukunBerhetGate .sbg-guardian');return i&&i.complete&&i.naturalWidth===800},null,{timeout:8000});
 await p.waitForTimeout(600);await p.screenshot({path:path.join(path.dirname(out),'muhafiz.png')});
 ok('Beyan aşamasında yeni muhafız meleği yükleniyor',{});
 await g.locator('#sbgKabul').check();await g.locator('#sbgPasswordForm button[type=submit]').click();
 await p.waitForFunction(()=>SukunBerhetGate.snapshot().phase==='ready',null,{timeout:15000});
 await p.waitForFunction(()=>[...document.querySelectorAll('#sukunBerhetGate .sbg-welcome-figure>img')].every(i=>i.complete&&i.naturalWidth===800),null,{timeout:8000});
 const hz=await p.evaluate(()=>{const h=document.querySelector('#sukunBerhetGate .sbg-welcome-hand'),cs=getComputedStyle(h);return{goster:cs.display,clip:cs.clipPath.slice(0,40),origin:cs.transformOrigin,anim:cs.animationName}});
 assert(hz.goster==='block'&&/polygon/.test(hz.clip)&&hz.anim==='sbgPalmInvite',JSON.stringify(hz));
 await p.waitForTimeout(300);await p.screenshot({path:path.join(path.dirname(out),'karsilama.png')});
 await p.waitForTimeout(1300);await p.screenshot({path:path.join(path.dirname(out),'karsilama-el.png')});
 ok('Hazır aşamasında karşılama meleği yükleniyor; avuç katmanı bilekten dönen animasyonla çalışıyor',hz);
 assert.deepEqual(f.errors,[]);
 report.passed=report.checks.length;report.total=report.checks.length;
}catch(e){report.fatal=String(e&&e.stack||e);}
finally{try{await f?.close()}catch(_){}fs.writeFileSync(out,JSON.stringify(report,null,1));console.log(JSON.stringify({passed:report.checks.length,fatal:report.fatal?.slice(0,800)}));process.exitCode=report.fatal?1:0;}})();
