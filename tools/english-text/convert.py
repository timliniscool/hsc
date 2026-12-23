"""Step 2 of the English text: turns pg/*.json into paragraphs, verse, headings and pictures, and writes english/bank-eng.json.
Run in the same folder, with fixes.py, fix.json (corrections made by proofreading), unread.json (pages kept as pictures) and
bank0.json (the bank as tools/english-bank.py writes it, one image a page): python convert.py. The original pages stay under
"Original page" on each question."""
import json,re,os,sys,html,collections,statistics as st,warnings
warnings.filterwarnings('ignore')
from fixes import auto
import fitz
from PIL import Image
HSC='T:/RecallHSC/hsc/english/'
esc=lambda t:html.escape(t,quote=False)
DROP=re.compile(r'^\W*(blank page|please turn over|(end of|the end of) (question|section|paper|exam|examination|task|test).*|(examination|question|text|section)\s*\w*\s*(continues|is continued).*|office use only.*|do not write.*|student (number|name).*|.{0,40}continues (on|over).*|see next page|turn over|this page (is|has been).*blank.*|page \d+( of \d+)?|\W*\d{1,3}\W*|start (your )?answer.*|.{0,30}(copyright|©).{0,60}|answer (box|space).*|extra writing.*|lOMoAR.*|downloaded by .*|stimulus for question.*|\d{4} trial.{0,60}examination.{0,40}|.{0,60}(trial|higher school certificate) examination.{0,40})\W*$',re.I)
RULE=re.compile(r'^[\s._…·\-–—|=~\'`,:]*$')
def clean(t):
  t=t.replace('\u200b','').replace('\xad','').replace('\xa0',' ').replace('\u202f',' ').replace('\uf0b7','•').replace('\uf0a7','•').replace('∙','•')
  t=re.sub('(?<=[\\w.,!?])\ufffd','’',t).replace('\ufffd','•')
  return re.sub(r'[ \t]+',' ',t)
FIX={}
if os.path.exists('fix.json'):FIX=json.load(open('fix.json',encoding='utf-8'))
def remap(t,key):
  # one paper's font swaps its quotes and dashes for digits
  if key in('3-0391','3-0392','3-0393','3-0394'):t=t.replace('<','“').replace('=','”');t={'8':'‘','9':'’','4':'—'}.get(t,t);t=re.sub(r'(?<!\d)8(?=[A-Za-z])','‘',t);t=re.sub(r'(?<=[A-Za-z.,!?])9','’',t);t=re.sub(r'(?<=[A-Za-z,’])4(?=\s|$|[A-Za-z])','—',t)
  return t
def lines_of(d,key):
  L=[]
  for l in d['lines']:
    if 's' in l:
      h='';p=''
      zm=max((s[3] for s in l['s'] if s[0].strip()),default=10)
      for t,b,i,z,sup in l['s']:
        sup=sup or z<.8*zm
        t=remap(t,key)
        t=clean(t);p+=t;e=esc(t)
        if e.strip():
          lead=e[:len(e)-len(e.lstrip())];tail=e[len(e.rstrip()):];c=e.strip()
          if sup and re.fullmatch(r'[\d*†]+',c):c='<sup>'+c+'</sup>'
          if i:c='<i>'+c+'</i>'
          if b:c='<b>'+c+'</b>'
          e=lead+c+tail
        h+=e
      z=max((s[3] for s in l['s'] if s[0].strip()),default=10);bold=all(s[1] for s in l['s'] if s[0].strip())
    else:
      p=auto(clean(l['t']))
      for a,b in FIX.get(key,[])+FIX.get('*',[]):p=p.replace(a,b)
      h=esc(p);z=0;bold=False
    p=p.strip();h=h.strip()
    # answer lines, page furniture
    h2=re.sub(r'(\s*[._…]){6,}\s*$','',h);p2=re.sub(r'(\s*[._…]){6,}\s*$','',p)
    if h2!=h and not re.search(r'<[bi]>[^<]*$',h2):h,p=h2,p2
    if not p or RULE.match(p) or DROP.match(p):continue
    if len(re.findall(r'[A-Za-z]',p))<2 and not re.match(r'^[(\d•*]',p) and not(re.match(r'^[A-Za-z][?.,!’”]*$',p) and ('s' in l or l['c']>85)):continue
    L.append({'p':p,'h':h,'b':l['b'],'z':z,'bold':bold,'sc':'s' in l,**({'wi':l['wi']} if 'wi' in l else {})})
  return L
def rows(L):
  # pieces on one baseline become one line
  L.sort(key=lambda l:((l['b'][1]+l['b'][3])/2,l['b'][0]));out=[]
  for l in L:
    m=(l['b'][1]+l['b'][3])/2;q=None
    for o in reversed(out[-4:]):
      if re.match(r'^[A-Z][A-Z’.\- ]{5,40}$',l['p']) and l['b'][0]-o['b'][2]>30 or re.match(r'^[A-Z][A-Z’.\- ]{5,40}$',o['p']) and o['b'][0]-l['b'][2]>30:continue
      if o['b'][1]<m<o['b'][3] and min(o['b'][3],l['b'][3])-max(o['b'][1],l['b'][1])>.55*min(o['b'][3]-o['b'][1],l['b'][3]-l['b'][1]) and (l['b'][0]>=o['b'][2]-3 or l['b'][2]<=o['b'][0]+3):q=o;break
    if q:
      a,b=(q,l) if q['b'][0]<=l['b'][0] else (l,q);sp='' if b['b'][0]-a['b'][2]<.8 else ' '
      if re.fullmatch(r'\d{1,2}',b['p']) and b['b'][0]-a['b'][2]>30:b=dict(b,p='',h='') # the marks in the margin
      q.update(p=(a['p']+sp+b['p']).strip(),h=(a['h']+sp+b['h']).strip(),b=[min(q['b'][0],l['b'][0]),min(q['b'][1],l['b'][1]),max(q['b'][2],l['b'][2]),max(q['b'][3],l['b'][3])],z=max(q['z'],l['z']),bold=a['bold'] and b['bold'],wi=a.get('wi',[])+b.get('wi',[]))
    else:out.append(dict(l,b=list(l['b'])))
  return out
def columns(L,W):
  # two columns side by side: a clear gutter near the middle that at least 6 lines on each side respect
  for g in range(int(W*.4),int(W*.6),3):
    a=[l for l in L if l['b'][2]<=g];b=[l for l in L if l['b'][0]>=g];x=[l for l in L if l['b'][0]<g<l['b'][2]]
    a=[l for l in a if len(l['p'])>18];b2=[l for l in b if len(l['p'])>18]
    if len(a)>=6 and len(b2)>=6:
      y0=max(min(l['b'][1] for l in a),min(l['b'][1] for l in b2));y1=min(max(l['b'][3] for l in a),max(l['b'][3] for l in b2))
      if y1-y0>60 and not any(y0-4<(l['b'][1]+l['b'][3])/2<y1 for l in x):return g
  return None
def paras(L,W):
  out=[];
  if not L:return out
  # clusters: by the space between lines
  P=[L[i+1]['b'][1]-L[i]['b'][1] for i in range(len(L)-1)];P=[v for v in P if 5<v<40];pitch=st.median(P) if P else 14
  cl=[[L[0]]]
  for a,b in zip(L,L[1:]):
    d=b['b'][1]-a['b'][1];hh=max(a['b'][3]-a['b'][1],b['b'][3]-b['b'][1])
    new=d>pitch*1.45 and d>hh*1.3 or a['bold']!=b['bold'] and (a['z'] or b['z']) or a['z'] and b['z'] and abs(a['z']-b['z'])>1.6 or re.match(r'^(•|●|▪|■|➢|\([a-zivx]{1,4}\)\s|Question \d|Text \d+\s*[–—:-])',b['p'])
    if new:cl.append([b])
    else:cl[-1].append(b)
  for c in cl:
    R=max(l['b'][2] for l in c);X=min(l['b'][0] for l in c);cw=st.median([(l['b'][2]-l['b'][0])/max(1,len(l['p'])) for l in c])
    full=[l['b'][2]+(len(n['p'].split(' ')[0])+.5)*cw>=R-cw*1.5 for l,n in zip(c,c[1:])]
    prose=len(c)==1 or sum(full)/len(full)>=.68 and R-X>150 or len(c)==2 and full[0] and R-X>200
    if not prose and any(full):
      ok=[f or bool(re.search(r'[.!?:”’"\')\]]$',l['p']) and re.match(r'^[^a-z]',n['p'])) for f,l,n in zip(full,c,c[1:])]
      prose=sum(ok)/len(ok)>=.75 and st.median([len(l['p']) for l,f in zip(c,full) if f])>55
    seg=[[c[0]]]
    if prose:
      for l,n,f in zip(c,c[1:],full):
        ind=n['b'][0]-X>cw*2 and l['b'][0]-X<cw*1.5
        if (ind and re.match(r'^[^a-z]',n['p'])) or not f and re.search(r'[.!?”’"\':]$',l['p']) and re.match(r'^[^a-z]',n['p']):seg.append([n])
        else:seg[-1].append(n)
      for s in seg:
        h=''
        for l in s:h+=l['h'] if not h else (l['h'] if re.search(r'\w-$',h) else ' '+l['h'])
        out.append({'h':h,'c':s,'v':False})
    else:out.append({'h':'<br>'.join(('&emsp;' if l['b'][0]-X>cw*2.5 else '')+l['h'] for l in c),'c':c,'v':True})
  # verse split by stanza spaces stays separate; centred short lines are headings
  for q in out:
    c=q['c'];q['mid']=len(c)<=3 and all(abs((l['b'][0]+l['b'][2])/2-W/2)<W*.03 and l['b'][2]-l['b'][0]<W*.6 and l['b'][0]>W*.2 for l in c);q['bold']=all(l['bold'] for l in c)
  return out
pdfs={}
def crop(b,k,r,name):
  f=HSC+'fig/'+name
  if not os.path.exists(f):
    d=pdfs.get(b) or pdfs.setdefault(b,fitz.open(f'src/batch-{b}-source-pages.pdf'));p=d[k-1];R=fitz.Rect(*r)&p.rect;z=min(2.4,1100/max(1,R.width));x=p.get_pixmap(matrix=fitz.Matrix(z,z),clip=R);im=Image.frombytes('RGB',(x.width,x.height),x.samples);im.save(f,'WEBP',quality=78,method=6)
  with Image.open(f) as im:w,h=im.size
  R=r[2]-r[0];w1=round(R*96/72*1.05);return f'<p class="eq-fig"><img src="english/fig/{name}" width="{w1}" height="{round(w1*h/w)}" alt="Picture from the paper" loading="lazy"></p>'
def merge(rs):
  rs=[list(r[:4]) for r in rs];ch=True
  while ch:
    ch=False
    for i in range(len(rs)):
      for j in range(i+1,len(rs)):
        a,b=rs[i],rs[j]
        if a[0]-14<b[2] and b[0]-14<a[2] and a[1]-14<b[3] and b[1]-14<a[3]:rs[i]=[min(a[0],b[0]),min(a[1],b[1]),max(a[2],b[2]),max(a[3],b[3])];rs.pop(j);ch=True;break
      if ch:break
  return rs
UNREAD=set(json.load(open('unread.json')))
stat=collections.Counter()
def page_html(name,first,ref):
  b,k=re.match(r'b(\d+)-p(\d+)',name).groups();key=f'{b}-{k}';d=json.load(open(f'pg/{key}.json',encoding='utf-8'));W,H=d['W'],d['H']
  if d['kind']=='mix':
    # a pasted-in scan that has no readable text stays a picture
    for r in d['im']:
      ins=lambda b:r[0]-2<(b[0]+b[2])/2<r[2]+2 and r[1]-2<(b[1]+b[3])/2<r[3]+2
      o=[l for l in d['lines'] if 'w' in l and ins(l['b'])];n=sum(len(l['t']) for l in o)
      if n<40 or sum(l['c']*len(l['t']) for l in o)/n<86:d['lines']=[l for l in d['lines'] if not('w' in l and ins(l['b']))];d['regs']=[g for g in d['regs'] if not ins(g)]+[r]
  L=lines_of(d,key);n=sum(len(l['p']) for l in L);conf=sum(l['c']*len(l['t']) for l in d['lines'])/max(1,sum(len(l['t']) for l in d['lines']))
  regs=merge(d['regs'] if d['kind']!='text' else d['im'])
  if key in UNREAD or d['kind']=='ocr' and conf<84 or len(re.findall(r'[A-Za-z]',''.join(l['p'] for l in L)))<12 and (regs or d['kind']=='ocr'):
    stat['kept as a picture']+=1;return None
  regs=[r for r in regs if (r[2]-r[0])*(r[3]-r[1])>.022*W*H and r[2]-r[0]>60 and r[3]-r[1]>50]
  regs=[[max(0,r[0]-4),max(d['top']+3,r[1]-4),min(W,r[2]+4),min(H*.955,r[3]+4)] for r in regs]
  regs=[r for r in regs if r[2]-r[0]>55 and r[3]-r[1]>45]
  if any((r[2]-r[0])*(r[3]-r[1])>.5*W*H for r in regs) and d['kind']=='ocr':stat['kept as a picture']+=1;return None
  inside=lambda l:any(r[0]<(l['b'][0]+l['b'][2])/2<r[2] and r[1]<(l['b'][1]+l['b'][3])/2<r[3] for r in regs)
  L=[l for l in L if not inside(l)]
  g=columns(L,W);parts=[]
  if g:
    a=[l for l in L if l['b'][2]<=g];c=[l for l in L if l['b'][0]>=g];y0=min(l['b'][1] for l in a+c if len(l['p'])>18);x=[l for l in L if l['b'][0]<g<l['b'][2]];up=[l for l in x if l['b'][1]<y0];dn=[l for l in x if l['b'][1]>=y0]
    parts=[rows(up),rows(a),rows(c),rows(dn)]
  else:parts=[rows(L)]
  # pictures split the lines where they stand
  figs=sorted(regs,key=lambda r:r[1]);out=[];fi=0
  def fig():
    nonlocal fi
    fi+=1;stat['pictures']+=1;return crop(int(b),int(k),figs[fi-1],f'b{b}-p{k}-{fi}.webp')
  for pi,pt in enumerate(parts):
    buf=[]
    def flush():
      for q in paras(buf,W):
        p=re.sub(r'<[^>]+>','',q['h']).strip()
        if first[0] and re.match(r'^Question\s+\d+\s*(\([a-z]\)\s*)?(\(\d+ marks?\))?\s*$',p) :continue
        h=re.sub(r'</b>(\s*)<b>',r'\1',re.sub(r'</i>(\s*)<i>',r'\1',q['h']));h=re.sub(r'</i>(\s*)<i>',r'\1',h)
        cls=' '.join(c for c in(q['v'] and 'eq-v',q['mid'] and 'eq-c') if c);out.append(f'<p{" class="+chr(34)+cls+chr(34) if cls else ""}>{h}</p>')
      buf.clear()
    for l in pt:
      while fi<len(figs) and not (g and pi in(1,2)) and figs[fi][1]<l['b'][1]:flush();out.append(fig())
      buf.append(l)
    flush()
  while fi<len(figs):out.append(fig())
  stat[d['kind']]+=1;return ''.join(out)
def body(q):
  names=re.findall(r'english/fig/(b\d+-p\d+)\.webp" width="(\d+)" height="(\d+)"',q['body']);first=[True];out=[]
  for i,(n,w,h) in enumerate(names):
    t=page_html(n,first,q['ref']);img=f'<img src="english/fig/{n}.webp" width="{w}" height="{h}" alt="Page {i+1} of the original question" loading="lazy">'
    out.append(t if t is not None else f'<p class="mq-img mq-page">{img}</p>')
  # a paragraph that runs over the page end is joined
  s='';
  for t in out:
    if s and re.search(r'[a-z,;–—-]</p>$',s) and re.match(r'<p>[a-z]',t):s=s[:-4]+' '+t[3:]
    else:s+=t
  s=re.sub(r'([a-z0-9,;])</p><p>(?=[a-z])',r'\1 ',s)
  orig=''.join(f'<p class="mq-img mq-page"><img src="english/fig/{n}.webp" width="{w}" height="{h}" alt="Page {i+1} of the original question" loading="lazy"></p>' for i,(n,w,h) in enumerate(names))
  return f'<div class="eq">{s}</div><details class="mx-sol eq-orig"><summary>Original page{"s" if len(names)>1 else ""}</summary><div class="mx-body">{orig}</div></details>'
def one(q):
  stat.clear();b=body(q);return b,dict(stat)
if __name__=='__main__':
  B=json.load(open('bank0.json',encoding='utf-8'))
  from concurrent.futures import ProcessPoolExecutor
  with ProcessPoolExecutor(2) as ex:
    for q,(b,c) in zip(B['questions'],ex.map(one,B['questions'],chunksize=20)):q['body']=b;stat.update(c)
  json.dump(B,open(HSC+'bank-eng.json','w',encoding='utf-8'),ensure_ascii=False,separators=(',',':'));print(stat,os.path.getsize(HSC+'bank-eng.json')//1024,'KB')
