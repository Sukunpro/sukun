'use strict';
// r1329: Kitabın 113. sayfası geldi; 3. hizbin Türkçesi «…Otorite cihetiyle de en zâhir olan … üzerine olsun.»
// ile bitiyor, 4. hizib (s. 114) Salavât-ı Şerife 85 ile başlıyor. «s. 113'te devam ediyor» notu kaldırıldı.
const fs=require('node:fs'),path=require('node:path');
const root=path.resolve(process.argv[2]||path.join(__dirname,'../..'));const out=process.argv[3]?path.resolve(process.argv[3]):null;
const results=[];const assert=(ok,msg)=>{if(!ok)throw new Error(msg)};
function check(name,fn){try{results.push({name,passed:true,evidence:fn()})}catch(e){results.push({name,passed:false,error:String(e&&e.stack||e).slice(0,1200)})}}
const s=fs.readFileSync(path.join(root,'nero.html'),'utf8');
check('3. hizbin Türkçesi kitaptaki son satırla biter, devam notu kalmaz',()=>{
  const a=s.indexOf('"h3": {"ar": "'),b=s.indexOf('"h4": {"ar": "',a);assert(a>0&&b>a,'h3/h4 yok');
  const h3=s.slice(a,b).replace(/\\n/g,'\n');
  assert(!/s\. 113/.test(h3)&&!/devam ediyor/.test(h3),'devam notu duruyor');
  const son=h3.replace(/[\s\-"}]+,?\s*$/,'').trim().split('\n').filter(x=>x.trim()).pop();
  assert(/^Otorite cihetiyle de en zâhir olan Efendimiz Hazret-i Muhammed .*üzerine olsun\.$/.test(son),'son satır: '+son);
  for(const x of ['En güzel selâm vereni','Mukarreb Melekler nezdinde en çok anılanı','Terazi kefesi en ağır geleni','En fasih lisân sahibi'])assert(h3.includes(x),'eksik: '+x);
  const h4=s.slice(b,b+20000);const t=h4.indexOf('"tr": "');assert(h4.slice(t,t+40).includes('Salavât-ı Şerife 85'),'4. hizib 85 ile başlamıyor');
  return son;
});
const passed=results.filter(r=>r.passed).length;
if(out){fs.mkdirSync(path.dirname(out),{recursive:true});fs.writeFileSync(out,JSON.stringify({passed,total:results.length,results},null,1))}
console.log(JSON.stringify({passed,total:results.length,failures:results.filter(r=>!r.passed).map(r=>[r.name,r.error.slice(0,400)])}));
process.exitCode=passed===results.length?0:1;
