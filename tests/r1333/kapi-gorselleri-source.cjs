'use strict';
// r1333: r1330 temizliği Berhetiyye kapısının guardian/welcome/palace görsellerini sildi; kapı kodu bu adları
// uzantısız tutup sonradan '.webp' ekliyordu. Kapı görsel listesindeki her ad pakette ve site envanterinde olmalı.
const fs=require('node:fs'),path=require('node:path');
const root=path.resolve(process.argv[2]||path.join(__dirname,'../..'));const out=process.argv[3]?path.resolve(process.argv[3]):null;
const results=[];const assert=(ok,msg)=>{if(!ok)throw new Error(msg)};
function check(name,fn){try{results.push({name,passed:true,evidence:fn()})}catch(e){results.push({name,passed:false,error:String(e&&e.stack||e).slice(0,1200)})}}
const oku=f=>fs.readFileSync(path.join(root,f),'utf8');
check('Berhetiyye kapısının bütün görselleri pakette ve envanterde',()=>{
  const js=oku('assets/berhetiyye-gate/portal-r1080.js');const m=/\[((?:\s*'[a-z]+'\s*,?)+)\]\.forEach\(function \(name\) \{\s*assets\[name\] = new URL\(name \+ '\.webp'/.exec(js);
  assert(m,'görsel listesi bulunamadı');const adlar=[...m[1].matchAll(/'([a-z]+)'/g)].map(x=>x[1]);
  const v=oku('version.txt').trim(),env=JSON.parse(oku('sukun-site-assets-'+v+'.json')).files.map(x=>x.path);
  const eksik=adlar.filter(a=>!fs.existsSync(path.join(root,'assets/berhetiyye-gate',a+'.webp'))||!env.includes('assets/berhetiyye-gate/'+a+'.webp'));
  assert(adlar.length>=6&&!eksik.length,'eksik kapı görseli: '+eksik.join(', '));return adlar});
const passed=results.filter(r=>r.passed).length;
if(out){fs.mkdirSync(path.dirname(out),{recursive:true});fs.writeFileSync(out,JSON.stringify({passed,total:results.length,results},null,1))}
console.log(JSON.stringify({passed,total:results.length,failures:results.filter(r=>!r.passed).map(r=>[r.name,r.error.slice(0,400)])}));
process.exitCode=passed===results.length?0:1;
