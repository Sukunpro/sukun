'use strict';
// r1348: Okuma kaydı arka plan (yerel) oynatıcısında çalamazsa ekran açıkken aynı kayıt bir kez ön planda denenir.
// Aynı kayda ikinci dokunuş (toggle-stop) hata sayılmaz. Ekran kapalıyken ön plan denemesi yapılmaz.
// Gerçek yayın modülü (assets/runtime/reading-audio-r1064.js) denetimli bir bağlamda çalıştırılır.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(process.argv[2]||path.join(__dirname,'../..')),out=process.argv[3];
const src=fs.readFileSync(path.join(root,'assets/runtime/reading-audio-r1064.js'),'utf8');
function reader(play,hidden=false){
 const events=new Map(),calls=[],warnings=[],diag=[];
 const c={console,Promise,Map,Set,Array,Object,Number,String,Math,Date,Blob,setTimeout,clearTimeout,CustomEvent:class{constructor(type,opt){this.type=type;this.detail=opt?.detail}},SES:{ad:''},document:{hidden}};c.window=c;
 c.addEventListener=(k,fn)=>{if(!events.has(k))events.set(k,[]);events.get(k).push(fn)};c.dispatchEvent=e=>{if(e.type==='sukun:diagnostic')diag.push(e.detail);for(const fn of events.get(e.type)||[])fn(e)};
 c.SukunReadingSourcesR1064={get:id=>({id,title:'Seyyidü’l-İstiğfâr',kind:'seyyid',recordingKeys:['seyyid']})};
 c.SukunReadingPolicy={permissions:()=>({personal:true,generic:true}),unavailable:r=>{warnings.push(r);return{ok:false,reason:r}}};
 c.SukunBundledArabicR1065={find:async e=>({blob:new Blob([e.id]),key:e.id,generic:false})};
 c.playRecording=async(blob,id,opt)=>{calls.push(!!opt.backgroundNative);return play(calls.length,opt)};
 c.sesDurdur=()=>{};
 vm.createContext(c);vm.runInContext(src,c);return{api:c.SukunReadingAudioR1064,calls,warnings,diag};
}
const checks=[];const ok=(name,evidence)=>checks.push({name,passed:true,evidence});
(async()=>{try{
 {const f=reader(n=>n===1?{ok:false,reason:'native-failed'}:{ok:true});const r=await f.api.play({id:'reading:seyyid',content:'arabic',source:'auto'});
  assert.equal(r.ok,true,JSON.stringify(r));assert.deepEqual(f.calls,[true,false]);assert.deepEqual(f.warnings,[]);assert.equal(f.diag.length,1);
  ok('Yerel oynatıcı çalamazsa aynı kayıt ön planda çalınır, uyarı çıkmaz',{calls:f.calls,r});}
 {const f=reader(()=>({ok:false,reason:'native-failed'}));const r=await f.api.play({id:'reading:seyyid',content:'arabic',source:'auto'});
  assert.equal(r.ok,false);assert.deepEqual(f.calls,[true,false]);assert.deepEqual(f.warnings,['recording-playback-failed']);
  ok('İki yol da başarısızsa tek denemeden sonra uyarı verilir (sonsuz deneme yok)',{calls:f.calls,warnings:f.warnings});}
 {const f=reader(()=>({ok:false,reason:'toggle-stop'}));const r=await f.api.play({id:'reading:seyyid',content:'arabic',source:'auto'});
  assert.equal(r.cancelled,true);assert.deepEqual(f.calls,[true]);assert.deepEqual(f.warnings,[]);
  ok('Aynı kayda ikinci dokunuş durdurmadır, hata uyarısı çıkmaz',r);}
 {const f=reader(()=>({ok:false,reason:'native-failed'}),true);const r=await f.api.play({id:'reading:seyyid',content:'arabic',source:'auto'});
  assert.equal(r.ok,false);assert.deepEqual(f.calls,[true]);
  ok('Ekran kapalıyken ön plan denemesi yapılmaz',f.calls);}
}catch(e){checks.push({name:'fail',passed:false,error:e.stack})}
const report={passed:checks.filter(c=>c.passed).length,total:checks.length,checks};if(out){fs.mkdirSync(path.dirname(out),{recursive:true});fs.writeFileSync(out,JSON.stringify(report,null,1))}
console.log(JSON.stringify({passed:report.passed,failed:checks.filter(c=>!c.passed).map(c=>c.error?.slice(0,600))}));process.exit(checks.every(c=>c.passed)?0:1)})();
