'use strict';
// r1286: adjacent inline <style> blocks were merged (tools/merge-styles-r1286.py).
// Guards: every merged block is still a well-formed sheet that cannot leak into
// a neighbour, the code-read r530 authority block and the disabled counter
// core keep their own elements, and no new run of directly adjacent plain
// <style> blocks appears (each costs a separate style-sheet update at start-up).
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(process.argv[2]||path.join(__dirname,'../..'));
const html=fs.readFileSync(path.join(root,'nero.html'),'utf8');
const results=[];const test=(name,fn)=>{try{fn();results.push({name,passed:true});console.log('PASS',name)}catch(e){results.push({name,passed:false,error:String(e&&e.message||e)});console.log('FAIL',name,e&&e.message)}};
// top-level scan: skip raw-text and template contents
function scan(h){const out=[];const closers={};/* no toLowerCase(): 'İ' changes length and shifts offsets */const re=/<!--|<(\/?)([a-zA-Z][\w-]*)\b([^>]*)>/g;let m;
  while((m=re.exec(h))){if(m[0]==='<!--'){const j=h.indexOf('-->',re.lastIndex);re.lastIndex=j<0?h.length:j+3;continue}
    const close=m[1],name=m[2].toLowerCase(),attrs=m[3];
    if(!close&&['script','style','textarea','title','noscript','xmp','iframe'].includes(name)){const cr=closers[name]||(closers[name]=new RegExp('</'+name,'gi'));cr.lastIndex=re.lastIndex;const cm=cr.exec(h);if(!cm)break;const end=cm.index;const gt=h.indexOf('>',end);if(gt<0)break;out.push({kind:name,start:m.index,cstart:re.lastIndex,cend:end,end:gt+1,attrs:attrs.trim()});re.lastIndex=gt+1;continue}
    if(!close&&name==='template'){let d=1;const tr=/<(\/?)template\b[^>]*>/gi;tr.lastIndex=re.lastIndex;let t;while(d&&(t=tr.exec(h)))d+=t[1]?-1:1;re.lastIndex=t?tr.lastIndex:h.length;continue}
    if(!close&&name==='link')out.push({kind:'link',start:m.index,end:re.lastIndex,attrs:attrs.trim()})}
  return out}
function healthy(css){let i=0,q=null;const st=[],P={'{':'}','(':')','[':']'};let last=0;
  while(i<css.length){const c=css[i];if(q){if(c==='\\'){i+=2;continue}if(c===q)q=null;else if(c==='\n')return 'newline in string';i++;continue}
    if(css.startsWith('/*',i)){const j=css.indexOf('*/',i+2);if(j<0)return 'open comment';i=j+2;continue}
    if(c==='"'||c==="'")q=c;else if(P[c])st.push(P[c]);else if('})]'.includes(c)){if(st.pop()!==c)return 'unbalanced '+c;if(c==='}'&&!st.length)last=i+1}else if(c===';'&&!st.length)last=i+1;i++}
  if(q)return 'open string';if(st.length)return 'unclosed '+st.join('');
  const tail=css.slice(last).replace(/\/\*[\s\S]*?\*\//g,'').trim();return tail?'trailing: '+tail.slice(0,40):''}
const items=scan(html);const styles=items.filter(x=>x.kind==='style');
const idOf=x=>(x.attrs.match(/\bid=["']([^"']+)["']/)||[])[1]||'';
test('merged blocks are well-formed sheets',()=>{const merged=styles.filter(x=>/data-merged=/.test(x.attrs));assert(merged.length>=30,'expected the r1286 merged blocks, found '+merged.length);
  for(const x of merged){const css=html.slice(x.cstart,x.cend);const parts=css.split(/\n\/\* r1286: <style id="[^"]*"> \*\/\n/);const n=(x.attrs.match(/data-merged="([^"]*)"/)[1].split(' ').length)+1;
    assert.equal(parts.length,n,idOf(x)+': part markers do not match data-merged');for(const p of parts){const h=healthy(p);assert.equal(h,'',idOf(x)+': '+h)}}});
test('code-read and attributed blocks keep their own elements',()=>{for(const id of ['r530-critical-ui-style','sukun-r819-counter-core']){const x=styles.find(s=>idOf(s)===id);assert(x,id+' missing');assert(!/data-merged=/.test(x.attrs),id+' must stay unmerged')}});
test('no new run of directly adjacent plain <style> blocks',()=>{const runs=[];for(let k=1;k<items.length;k++){const a=items[k-1],b=items[k];if(a.kind!=='style'||b.kind!=='style')continue;
    const plain=x=>!x.attrs.replace(/\bid=["'][^"']+["']/,'').replace(/\bdata-merged="[^"]*"/,'').trim()&&!['r530-critical-ui-style'].includes(idOf(x));
    if(!plain(a)||!plain(b))continue;if(html.slice(a.end,b.start).replace(/<!--[\s\S]*?-->/g,'').trim()==='')runs.push(idOf(a)+' + '+idOf(b))}
  assert.deepEqual(runs,[],'merge these with tools/merge-styles-r1286.py');});
// r1286 left 177 blocks; r1287 adds the separate Berhetiyye menu-stone block (sukun-r1287-berhet-tab-gems).
test('top-level inline style count stays at or below the r1287 level',()=>{assert(styles.length<=178,'styles: '+styles.length)});
const passed=results.filter(r=>r.passed).length;
console.log(JSON.stringify({passed,total:results.length,failures:results.filter(r=>!r.passed),scope:'nero.html source structure; CSSOM order equality was proven once in the browser for r1286.'}));
process.exitCode=passed===results.length?0:1;
