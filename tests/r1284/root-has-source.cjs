'use strict';
// r1284: html/body/:root üzerindeki :has() bütün sayfanın stilini her DOM
// değişiminde yeniden hesaplatıyordu (açılışta ~5 sn). Bu koşullar artık
// sukun-r1284-has-flags betiğindeki tabloyla izlenir ve data-hx* bayrağı olur.
// Bu test, etkin CSS'te yeni bir kök :has() kalmadığını ve CSS ile tablonun
// aynı koşulları anlattığını denetler.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(process.argv[2]||path.join(__dirname,'../..'));
const html=fs.readFileSync(path.join(root,'nero.html'),'utf8');
const results=[];const test=(name,fn)=>{try{fn();results.push({name,passed:true});console.log('PASS',name)}catch(e){results.push({name,passed:false,error:String(e&&e.message||e)});console.log('FAIL',name,'\n',e&&e.message)}};
const sheets=[];
for(const m of html.matchAll(/<link\b[^>]*rel="stylesheet"[^>]*>/g)){const h=(m[0].match(/href="\.\/([^"?#]+)/)||[])[1];if(h&&fs.existsSync(path.join(root,h)))sheets.push([h,fs.readFileSync(path.join(root,h),'utf8')])}
let inline='';for(const m of html.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/g))inline+=m[1]+'\n';sheets.push(['nero.html<style>',inline]);
const strip=s=>s.replace(/\/\*[\s\S]*?\*\//g,'');
function rootHas(css){const out=[];let i=0;for(;;){const j=css.indexOf(':has(',i);if(j<0)break;let a=j;while(a>0&&!' >~+\n\t\r(,{}'.includes(css[a-1]))a--;
  let comp=css.slice(a,j);
  // :not(:has(X)) belongs to the compound that owns the :not().
  if(a===j&&css.slice(a-5,a)===':not('){let b=a-5,d=0;while(b>0){const c=css[b-1];if(c===')')d++;else if(c==='('){if(!d)break;d--}else if(!d&&' >~+\n\t\r,{}'.includes(c))break;b--}comp=css.slice(b,j)}
  if(/^(html|body|:root)(?![\w-])/.test(comp))out.push(css.slice(Math.max(0,a-40),j+60).replace(/\s+/g,' '));i=j+5}return out}
const m=html.match(/<script id="sukun-r1284-has-flags">[\s\S]*?const C=(\[[\s\S]*?\]);\n/);
test('flag script is the first script in <head>',()=>{assert(m,'flag script missing');const first=html.match(/<script\b[^>]*>/)[0];assert.match(first,/sukun-r1284-has-flags/)});
const table=m?JSON.parse(m[1]):[];
test('active CSS has no :has() anchored on html, body or :root',()=>{const bad=[];for(const [f,s] of sheets)for(const x of rootHas(strip(s)))bad.push(f+': '+x);assert.deepEqual(bad,[])});
test('CSS flags and the condition table describe the same conditions',()=>{
  const used=new Map();
  for(const [f,s] of sheets)for(const x of strip(s).matchAll(/(html|body|:root)(?:[.#\[][^\s:,{>~+]*)*(?:\[[^\]]*\])*[^\s,{>~+]*?:is\(:where\(\[data-(hx[0-9a-f]{6})\]\),\s*([\s\S]*?):where\(:not\(\*\)\)\)/g)){
    const anchor=x[1]===':root'?'html':x[1];const key=x[2];const pad=x[3].replace(/\s+/g,' ').trim();
    const prev=used.get(key);if(prev)assert.deepEqual(prev,{anchor,pad},'inconsistent '+key);used.set(key,{anchor,pad});}
  assert(used.size>0,'no flag rules found');
  const keys=new Set(table.map(r=>r[0]));
  assert.deepEqual([...used.keys()].filter(k=>!keys.has(k)),[],'CSS uses flags missing from the table');
  assert.deepEqual([...keys].filter(k=>!used.has(k)),[],'table has flags unused by CSS');
  for(const r of table){const u=used.get(r[0]);assert.equal(r[1]?'html':'body',u.anchor,r[0]+' anchor');
    const sel=r[2]==='child'?r[3].replace(/^:scope\s*>\s*/,''):r[3];assert.equal(sel.replace(/\s+/g,' ').replace(/\s*>\s*/g,'>'),u.pad.replace(/\s*>\s*/g,'>'),r[0]+' selector')}
});
const passed=results.filter(r=>r.passed).length;
console.log(JSON.stringify({passed,total:results.length,failures:results.filter(r=>!r.passed),scope:'Active stylesheet text and the inline flag table; no rendering claim.'}));
process.exitCode=passed===results.length?0:1;
