"""r1286: nero.html'de yalnızca boşluk/yorumla ayrılmış komşu <style> bloklarını birleştirir.

Kurallar (dikkatli mod):
- Bloklar asla bir <script>, <link>, HTML öğesi ya da </head> ötesine taşınmaz; yalnız
  doğrudan komşular tek <style> olur. Belge sırası, dolayısıyla CSS sıralaması aynı kalır.
- id dışında özniteliği olan (media/disabled vb.) ya da kimliği uygulama kodunda
  okunan bloklar dokunulmaz kalır ve grubu böler.
- Her blokta {} () [] dengesi, kapanmamış dize/yorum ve son kuraldan sonra kalan
  yarım seçici/ifade denetlenir; şüpheli blok birleştirilmez (sonraki bloğa yapışmasın).
- Birleşen bloğun kimliği ilk bloğunki olur; diğer kimlikler data-merged özniteliğinde
  ve her parçanın başındaki yorumda korunur.
Kullanım: merge-styles-r1286.py KÖK [--write]
"""
import re,sys,json,glob,pathlib
sys.path.insert(0,str(pathlib.Path(__file__).resolve().parent))
from importlib import util
root=pathlib.Path(sys.argv[1]);write='--write' in sys.argv

def scan(html):
  i=0;n=len(html);items=[]
  tag=re.compile(r'<(/?)([a-zA-Z][a-zA-Z0-9-]*)\b([^>]*)>|<!--',re.S)
  while True:
    m=tag.search(html,i)
    if not m:break
    if m.group(0)=='<!--':
      j=html.find('-->',m.end());i=(j+3) if j>=0 else n;continue
    close,name,attrs=m.group(1),m.group(2).lower(),m.group(3)
    if not close and name in ('script','style','textarea','title','noscript','xmp','iframe'):
      mm=re.compile('</'+name,re.I).search(html,m.end());end=mm.start() if mm else n
      gt=html.find('>',end);items.append(dict(kind=name,start=m.start(),cstart=m.end(),cend=end,end=gt+1,attrs=attrs.strip()));i=gt+1;continue
    if not close and name=='template':
      depth=1;k=m.end();tr=re.compile(r'<(/?)template\b[^>]*>',re.I)
      while depth:
        t=tr.search(html,k)
        if not t:k=n;break
        depth+=-1 if t.group(1) else 1;k=t.end()
      items.append(dict(kind='template',start=m.start(),end=k));i=k;continue
    if not close and name=='link':items.append(dict(kind='link',start=m.start(),end=m.end(),attrs=attrs.strip()))
    i=m.end()
  return items

def healthy(css):
  """True when the sheet ends at top level with nothing that could join the next sheet."""
  i=0;n=len(css);q=None;stack=[];last_top=0
  pairs={'{':'}','(':')','[':']'}
  while i<n:
    c=css[i]
    if q:
      if c=='\\':i+=2;continue
      if c==q:q=None
      elif c=='\n':return False,'newline in string'
      i+=1;continue
    if css.startswith('/*',i):
      j=css.find('*/',i+2)
      if j<0:return False,'open comment'
      i=j+2;continue
    if c in '"\'':q=c
    elif c in pairs:stack.append(pairs[c])
    elif c in '})]':
      if not stack or stack.pop()!=c:return False,'unbalanced '+c
      if c=='}' and not stack:last_top=i+1
    elif c==';' and not stack:last_top=i+1
    i+=1
  if q:return False,'open string'
  if stack:return False,'unclosed '+''.join(stack)
  tail=re.sub(r'/\*[\s\S]*?\*/','',css[last_top:]).strip()
  if tail:return False,'trailing text: '+tail[:40]
  return True,''

html=(root/'nero.html').read_text(encoding='utf-8')
items=scan(html)
# Kimliği uygulama kodunda okunan bloklar
code=''.join(html[x['cstart']:x['cend']] for x in items if x['kind']=='script')
for f in glob.glob(str(root/'assets/**/*.js'),recursive=True)+glob.glob(str(root/'js/*.js')):
  if pathlib.Path(f).name in html:code+=pathlib.Path(f).read_text(encoding='utf-8',errors='ignore')
def sid(x):m=re.search(r'\bid=["\']([^"\']+)["\']',x['attrs']);return m.group(1) if m else None
def mergeable(x):
  if x['kind']!='style':return False,'not style'
  rest=re.sub(r'\bid=["\'][^"\']+["\']','',x['attrs']).strip()
  if rest:return False,'attributes: '+rest
  i=sid(x)
  if i and any(t in code for t in ("'"+i+"'",'"'+i+'"','#'+i,'`'+i+'`')):return False,'id read by code: '+i
  ok,why=healthy(html[x['cstart']:x['cend']])
  return ok,why
groups=[];cur=[];skipped=[]
for k,x in enumerate(items):
  ok,why=mergeable(x)
  if x['kind']=='style' and not ok:skipped.append((sid(x),why))
  if ok and cur:
    gap=re.sub(r'<!--[\s\S]*?-->','',html[items[cur[-1]]['end']:x['start']]).strip()
    if gap=='':cur.append(k);continue
  if cur:groups.append(cur)
  cur=[k] if ok else []
if cur:groups.append(cur)
groups=[g for g in groups if len(g)>1]
out=[];pos=0;merged_blocks=0
for g in groups:
  first=items[g[0]];last=items[g[-1]]
  ids=[sid(items[k]) for k in g]
  parts=[]
  for k,i in zip(g,ids):
    css=html[items[k]['cstart']:items[k]['cend']]
    parts.append(('' if k==g[0] else '\n/* r1286: <style id="%s"> */\n'%(i or '')) + css)
  open_tag='<style'+(' id="%s"'%ids[0] if ids[0] else '')+' data-merged="%s">'%' '.join(i or '-' for i in ids[1:])
  out.append(html[pos:first['start']]);out.append(open_tag+''.join(parts)+'</style>');pos=last['end'];merged_blocks+=len(g)
out.append(html[pos:]);new=''.join(out)
styles_before=sum(1 for x in items if x['kind']=='style');styles_after=sum(1 for x in scan(new) if x['kind']=='style')
report={'styles_before':styles_before,'styles_after':styles_after,'groups':len(groups),'merged_blocks':merged_blocks,'skipped':skipped,'bytes_delta':len(new)-len(html)}
if write:
  (root/'nero.html').write_text(new,encoding='utf-8');(root/'index.html').write_text(new,encoding='utf-8')
print(json.dumps(report,ensure_ascii=False,indent=1))
