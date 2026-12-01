"""r1284: html/body/:root üzerindeki :has() koşullarını kök bayraklarına çevirir.
:has(ARG) -> :is(:where([data-hx-K]),ARG':where(:not(*)))  (özgüllük aynı kalır, eşleşme bayrağa bağlanır)
Kullanım: hasconv.py ROOT [--write]  -> stdout'a koşul tablosu JSON'u yazar."""
import re,glob,sys,json,hashlib,os
root=sys.argv[1];write='--write' in sys.argv
os.chdir(root)
html=open('nero.html',encoding='utf-8').read()
files=sorted(f for f in glob.glob('assets/**/*.css',recursive=True)+glob.glob('css/*.css') if f in html)
conds={}  # key -> {anchor,arg}
def key(anchor,arg):
  k='hx'+hashlib.sha1((anchor+'|'+arg).encode()).hexdigest()[:6]
  conds[k]={'anchor':anchor,'arg':arg};return k
def conv_selector(sel):
  out=[];i=0;changed=False
  while True:
    j=sel.find(':has(',i)
    if j<0:out.append(sel[i:]);break
    k=j+5;d=1
    while d and k<len(sel):
      c=sel[k]
      if c=='(':d+=1
      elif c==')':d-=1
      k+=1
    a=j
    while a>0 and sel[a-1] not in ' >~+\n\t\r(,':a-=1
    if sel[a-5:a]==':not(' and a==j:
      # :not(:has(X)) — the anchor is the compound that owns the :not().
      b=a-5;depth=0
      while b>0:
        c=sel[b-1]
        if c==')':depth+=1
        elif c=='(':
          if depth==0:break
          depth-=1
        elif depth==0 and c in ' >~+\n\t\r,':break
        b-=1
      comp=sel[b:j]
    else:comp=sel[a:j]
    m=re.match(r'(html|body|:root)(?![\w-])',comp)
    if not m or (sel[a-1:a]=='(' and not comp.startswith(m.group(0)) ):
      out.append(sel[i:k]);i=k;continue
    anchor='html' if m.group(1) in ('html',':root') else 'body'
    arg=sel[j+5:k-1].strip()
    if ',' in arg: raise SystemExit('list arg not supported: '+arg)
    pad=re.sub(r'^[>~+]\s*','',arg)
    if ':has(' in pad: raise SystemExit('nested has')
    kk=key(anchor,arg)
    out.append(sel[i:j]+':is(:where([data-%s]),%s:where(:not(*)))'%(kk,pad));i=k;changed=True
  return ''.join(out),changed
def conv_css(s):
  n=0;res=[];pos=0
  # skip comments safely: tokenise comments
  parts=re.split(r'(/\*[\s\S]*?\*/)',s)
  for idx,p in enumerate(parts):
    if idx%2==1:res.append(p);continue
    def rep(m):
      nonlocal n
      sel=m.group(1)
      if ':has(' not in sel:return m.group(0)
      new,ch=conv_selector(sel)
      if ch:n+=1
      return new+'{'
    res.append(re.sub(r'([^{}]+)\{',rep,p))
  return ''.join(res),n
total=0;touched=[]
for f in files:
  s=open(f,encoding='utf-8').read();t,n=conv_css(s)
  if n:total+=n;touched.append(f)
  if n and write:open(f,'w',encoding='utf-8').write(t)
def rep_style(m):
  global total
  t,n=conv_css(m.group(2));total+=n;return m.group(1)+t+m.group(3)
nh=re.sub(r'(<style\b[^>]*>)([\s\S]*?)(</style>)',rep_style,html)
if write:
  open('nero.html','w',encoding='utf-8').write(nh);open('index.html','w',encoding='utf-8').write(nh)
json.dump({'rules':total,'files':touched,'conds':conds},sys.stdout,ensure_ascii=False,indent=1)
