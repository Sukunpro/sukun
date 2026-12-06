'use strict';
// r1314: Berhetiyye taşlarında simgeler ortada; okuyucularda Duraklat ↔ Devam ettir tek düğme, ■ Durdur ayrı.
const path=require('path'),fs=require('fs'),assert=require('assert/strict');
const root=path.resolve(process.argv[2]||'.'),out=path.resolve(process.argv[3]||'/tmp/r1314/report.json');
const {fixture}=require(path.join(root,'tests/r1064/browser-fixture.cjs'));
fs.mkdirSync(path.dirname(out),{recursive:true});
const report={checks:[],limitations:['Disposable Chromium; controlled device speech. No physical Android rendering.']};
const ok=(name,evidence)=>report.checks.push({name,passed:true,evidence});let f;
(async()=>{try{
 f=await fixture(root,{width:390,height:852,seed:{'sukun.onboardSeen':'1','sukun.obDone':'1','sukun.r920.focus':'0'}});const p=f.page;
 await p.evaluate(()=>{window.obClose?.();document.getElementById('dcClose')?.click();KLT_AC('LABELLED-r1314');SukunTabOwner.run('manual',()=>SukunSessionState.command('select',{mode:'berhet',index:0,journeyKind:'single'}),{prime:false,releaseAfter:true});});
 await p.waitForTimeout(700);
 await p.evaluate(()=>window.SukunDiscoveryR1158?.open?.('okumalar',document.querySelector('[data-discovery=okumalar]')));await p.waitForTimeout(500);
 await p.evaluate(()=>{const d=document.getElementById('dlBox');d.open=true;d.scrollIntoView()});await p.waitForTimeout(900);
 const ic=await p.evaluate(()=>[...document.querySelectorAll('#dlBox .dlRow .dlB')].slice(0,9).map(b=>{const r=b.getBoundingClientRect(),g=document.createRange();g.selectNodeContents(b);const t=g.getBoundingClientRect();return{t:b.textContent.trim()||'ico',ikon:b.hasAttribute('data-r1314-ikon'),jewel:b.hasAttribute('data-r1288-jewel'),off:Math.round((t.x+t.width/2-(r.x+r.width/2))*10)/10}}));
 assert(ic.length>=6,JSON.stringify(ic));
 for(const x of ic){assert(x.jewel&&x.ikon,JSON.stringify(x));assert(Math.abs(x.off)<=1.5,'simge ortada değil: '+JSON.stringify(x));}
 ok('Delâil hizb satırlarında ▶, 🎙 ve ✎ taşın ortasında',ic);
 const words=await p.evaluate(()=>[...document.querySelectorAll('[data-r1288-jewel][data-r1314-ikon]')].filter(b=>/[A-Za-zçğışöüÇĞİŞÖÜ]{2}/.test(b.textContent)).map(b=>b.textContent.trim()).slice(0,5));
 assert.deepEqual(words,[],'yazılı düğmeler simge sayılmaz');
 ok('Yazılı taş düğmeler dolgusunu korur',{});

 // Târık: tek düğme
 await p.evaluate(()=>{const d=document.getElementById('surah-tarik');d.open=true;d.scrollIntoView();window.__r1064SpeechFixture.reset();window.__r1064SpeechFixture.setAuto(false);});
 await p.waitForTimeout(300);
 // r1315: eski düğme satırı gizli; okuma kartı tek «▶ Oku» → ⏮ ❚❚ ⏭ ■
 await p.waitForTimeout(500);await p.evaluate(()=>window.SukunDuzen?.yenile?.());
 const kart=p.locator('#surah-tarik .r1315Kart');
 const resumeHidden=await p.evaluate(()=>{const a=document.querySelector('#surah-tarik .r1064-content > .r1064-actions');return getComputedStyle(a).display==='none'&&[...a.querySelectorAll('button')][3].hidden});assert(resumeHidden,'eski satır ve ayrı Devam düğmesi gizli');
 const idle=await kart.evaluate(k=>({oku:!k.querySelector('.r1315Oku').hidden,kum:!k.querySelector('.r1315Kum').hidden}));assert.deepEqual(idle,{oku:true,kum:false});
 await kart.locator('[data-cip="meaning"]').click();await kart.locator('.r1315Oku').click();
 await p.waitForFunction(()=>SukunReadingAudioR1064.snapshot().phase==='playing',null,{timeout:10000});
 await p.waitForTimeout(200);
 const pause=kart.locator('[data-kum="toggle"]'),stop=kart.locator('[data-kum="stop"]');
 const s1={t:await pause.textContent(),oku:await kart.locator('.r1315Oku').isVisible(),stop:await stop.isVisible(),lang:await p.evaluate(()=>window.__r1064SpeechFixture.log.at(-1)?.lang)};
 assert(/Duraklat/.test(s1.t)&&!s1.oku&&s1.stop&&/^tr/i.test(s1.lang),JSON.stringify(s1));
 await pause.click();await p.waitForFunction(()=>SukunReadingAudioR1064.snapshot().phase==='paused',null,{timeout:5000});await p.waitForTimeout(150);
 const s2={t:await pause.textContent()};assert(/Devam ettir/.test(s2.t),JSON.stringify(s2));
 await pause.click();await p.waitForFunction(()=>SukunReadingAudioR1064.snapshot().phase==='playing',null,{timeout:5000});await p.waitForTimeout(150);
 const s3=await pause.textContent();assert(/Duraklat/.test(s3),s3);
 await stop.click();await p.waitForFunction(()=>!['playing','paused'].includes(SukunReadingAudioR1064.snapshot().phase),null,{timeout:5000});await p.waitForTimeout(150);
 const s4={oku:await kart.locator('.r1315Oku').isVisible(),kum:await kart.locator('.r1315Kum').isVisible()};assert(s4.oku&&!s4.kum,JSON.stringify(s4));
 ok('Târık okuma kartı: ▶ Oku → ❚❚ Duraklat ⇄ ▶ Devam ettir → ■ Durdur → yeniden ▶ Oku',{s1,s2,s3,s4});

 const yz=await p.evaluate(()=>({yasin:document.getElementById('r1064YasinResume')?.hidden??null,reader:document.getElementById('r1064ReadingResume')?.hidden??null}));
 assert(yz.yasin!==false&&yz.reader!==false,JSON.stringify(yz));
 ok('Yâsîn ve ana okuyucuda ayrı Devam düğmesi gizli',yz);
 assert.deepEqual(f.errors,[]);
}catch(e){report.fatal=e.stack;process.exitCode=1}finally{if(f)await f.close();report.total=report.checks.length;report.allPassed=!report.fatal;fs.writeFileSync(out,JSON.stringify(report,null,2));console.log(JSON.stringify({total:report.total,allPassed:report.allPassed,fatal:report.fatal?.slice(0,900)}))}})();
