'use strict';
// r1285: the accessible-name pass replaced temiz(textContent).length>1 with an
// early-exit counter and el.labels with a per-task label[for] set. The counter
// must give the same answer as the original expression for any text.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(process.argv[2]||path.join(__dirname,'../..'));
const html=fs.readFileSync(path.join(root,'nero.html'),'utf8');
const results=[];const test=(name,fn)=>{try{fn();results.push({name,passed:true});console.log('PASS',name)}catch(e){results.push({name,passed:false,error:String(e&&e.message||e)});console.log('FAIL',name,e&&e.message)}};
const pick=re=>{const m=html.match(re);assert(m,'missing '+re);return m[0]};
test('fast path equals temiz(text).length>1 for 200k random strings',()=>{
  const src=[pick(/const EMOJI=\/[^\n]+;/),pick(/const temiz=s=>[^\n]+;/),pick(/const EMOJI_TEK=[^\n]+;/),pick(/function ikiAnlamliKarakter\(t\)\{[\s\S]*?\n  \}/)].join('\n');
  const {temiz,ikiAnlamliKarakter}=new Function(src+'\nreturn {temiz,ikiAnlamliKarakter};')();
  const al=['',' ','a','ab','a b',' a ','🙂','🙂a','a🙂b',' x ','x‍y','️️','۞','۞ ',' ✦ x','⟲','⟲⟲','\n\t z','é','é́','𝔸','𝔸𝔹',' a ','a b','\ud800','\udc00x','　','﻿','᠎','٣','ـ'];
  let seed=1284;const rnd=()=>(seed=(seed*1103515245+12345)%2147483648)/2147483648;
  for(let i=0;i<200000;i++){let s='';const L=rnd()*6|0;for(let k=0;k<L;k++)s+=al[rnd()*al.length|0];assert.equal(ikiAnlamliKarakter(s),temiz(s).length>1,JSON.stringify(s))}
});
test('el.labels is no longer called per element; label[for] ids are collected once per task',()=>{
  const body=pick(/function adiVar\(el\)\{[\s\S]*?\n  \}/);assert(!/\.labels\b/.test(body),'adiVar must not use el.labels');
  assert.match(html,/for\(const l of document\.querySelectorAll\('label\[for\]'\)\)etiketKimlikleri\.add\(l\.htmlFor\);\s*queueMicrotask\(\(\)=>\{etiketKimlikleri=null\}\);/);
});
const passed=results.filter(r=>r.passed).length;
console.log(JSON.stringify({passed,total:results.length,failures:results.filter(r=>!r.passed),scope:'Production source functions in Node; no DOM or assistive-technology claim.'}));
process.exitCode=passed===results.length?0:1;
