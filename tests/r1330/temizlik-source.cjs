'use strict';
// r1330: Hiçbir yerden yüklenmeyen eski görseller (eski Berhetiyye düğme/sahne takımları, eski sığınak arka planları,
// eski logolar) ve yerini yenisine bırakmış üç eski çalışma dosyası kaldırıldı. Geri gelmemeleri ve uygulamanın
// var olmayan bir dosyaya başvurmaması denetlenir.
const fs=require('node:fs'),path=require('node:path');
const root=path.resolve(process.argv[2]||path.join(__dirname,'../..'));const out=process.argv[3]?path.resolve(process.argv[3]):null;
const SILINEN=[
"assets/berhetiyye-premium/scene-08-ayasofya-billur.png",
"assets/berhetiyye-premium/scene-03-selale.png",
"assets/sukun-nur-sanctuary-r757.png",
"assets/sukun-nur-ring-r757.png",
"assets/berhetiyye-premium/control-primary-r788.png",
"assets/berhetiyye-premium/control-nav-sapphire-r788.png",
"assets/berhetiyye-premium/btn-secondary-sapphire-r864.png",
"assets/berhetiyye-premium/r873-controls/again-r873.png",
"assets/berhetiyye-premium/r873-controls/stop-r873.png",
"assets/berhetiyye-premium/r873-controls/prev-r873.png",
"assets/berhetiyye-premium/r873-controls/next-r873.png",
"assets/berhetiyye-premium/scene-r887-03.webp",
"assets/berhetiyye-premium/r873-controls/start-r873.png",
"assets/berhetiyye-premium/scene-r887-04.webp",
"assets/berhetiyye-premium/scene-r887-02.webp",
"assets/berhetiyye-premium/scene-r887-01.webp",
"assets/berhetiyye-premium/r873-controls/reset-r873.png",
"assets/berhetiyye-premium/scene-r887-05.webp",
"assets/branding/sukun-selected-logo-r1028.png",
"assets/berhetiyye-premium/premium-set/btn-start-amethyst.png",
"assets/berhetiyye-premium/premium-set/btn-pause-amethyst.png",
"assets/berhetiyye-premium/premium-set/btn-reset-all-topaz.png",
"assets/berhetiyye-premium/btn-stop-ruby-r875.png",
"assets/berhetiyye-premium/btn-primary-wide-r872.png",
"assets/berhetiyye-premium/btn-secondary-ruby-r872.png",
"assets/berhetiyye-premium/btn-secondary-amethyst-r872.png",
"assets/berhetiyye-premium/btn-secondary-emerald-r872.png",
"assets/sukun-sanctuary-r717.webp",
"assets/berhetiyye-gate/palace.webp",
"assets/berhetiyye-premium/control-nav-emerald-r788.png",
"assets/berhetiyye-premium/premium-set/btn-prev-sapphire.png",
"assets/berhetiyye-premium/premium-set/btn-next-sapphire.png",
"assets/berhetiyye-premium/premium-set/btn-restart-emerald.png",
"assets/berhetiyye-premium/control-nav-amethyst-r788.png",
"assets/berhetiyye-premium/premium-set/btn-stop-ruby.png",
"assets/berhetiyye-gate/guardian.webp",
"assets/berhetiyye-gate/welcome.webp",
"assets/tefekkur-sanctuary-r710.webp",
"assets/feyz-flame-ring-r718.webp",
"assets/sukun-sanctuary-r717-small.webp",
"assets/feyz-flame-ring.webp",
"assets/berhetiyye-premium/control-round-plus-r788.png",
"assets/berhetiyye-premium/control-round-minus-r788.png",
"assets/tefekkur-sanctuary.webp",
"assets/tefekkur-sanctuary-r710-small.webp",
"assets/feyz-flame-ring.svg",
"assets/branding/sukun-logo-existing.png",
"assets/feyz-mark.svg",
"assets/runtime/site-backup-r1019.js",
"assets/runtime/studio-batch-r1019.js",
"assets/runtime/background-mix-r1121.js"
];
const results=[];const assert=(ok,msg)=>{if(!ok)throw new Error(msg)};
function check(name,fn){try{results.push({name,passed:true,evidence:fn()})}catch(e){results.push({name,passed:false,error:String(e&&e.stack||e).slice(0,1500)})}}
const oku=f=>fs.readFileSync(path.join(root,f),'utf8');
check('Kaldırılan dosyalar pakette yok',()=>{const kalan=SILINEN.filter(f=>fs.existsSync(path.join(root,f)));assert(!kalan.length,'geri gelmiş: '+kalan.join(', '));return SILINEN.length});
check('Uygulama kaldırılan dosyalara başvurmuyor',()=>{
  const v=oku('version.txt').trim();const env=JSON.parse(oku('sukun-site-assets-'+v+'.json'));
  const kaynak=env.files.map(x=>x.path).filter(p=>/\.(css|js|html|json|webmanifest|svg)$/.test(p)&&!/^sukun-site-assets|image-pack-manifest/.test(p)).map(oku).join('\n');
  const anilan=SILINEN.filter(f=>kaynak.includes(path.basename(f)));assert(!anilan.length,'hâlâ anılıyor: '+anilan.join(', '));return true});
check('Site envanteri kaldırılan dosyaları listelemiyor',()=>{const v=oku('version.txt').trim();const env=oku('sukun-site-assets-'+v+'.json');
  const kalan=SILINEN.filter(f=>env.includes(f));assert(!kalan.length,'envanterde: '+kalan.join(', '));return v});
const passed=results.filter(r=>r.passed).length;
if(out){fs.mkdirSync(path.dirname(out),{recursive:true});fs.writeFileSync(out,JSON.stringify({passed,total:results.length,results},null,1))}
console.log(JSON.stringify({passed,total:results.length,failures:results.filter(r=>!r.passed).map(r=>[r.name,r.error.slice(0,500)])}));
process.exitCode=passed===results.length?0:1;
