"""The English text, from the source pages. In one work folder holding src/batch-N-source-pages.pdf, bank0.json (from tools/english-bank.py)
and the files next to this one, run in order:
  extract.py    each page's own text, or a first reading of a scan        -> pg/
  words.py      scans again, with where each word stands                  -> wd/
  words_t.py    typed pages as they look, to drop text that is masked out -> wd/
  render.py + winocr.ps1 <folder> 0 1   a second reading of every scan    -> wo/
  marks.py      marks and the question box of each short answer (needs a first out.json from conv2.py)
  conv2.py out.json, then copy out.json to english/bank-eng.json
wfix.json holds the words the two readings disagreed on, settled by looking at the page; fix.json older corrections; pageovr.py pages
that are mostly a picture. What is asked comes first (eq-q), then each text under its heading, prose as paragraphs, poems line by line.
Paper furniture (rubrics, booklet instructions, other questions on the page) is left to "Original page"."""
import json,re,os,sys,html,collections,statistics as st,hashlib
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import convert as C
def clean(t):
  # a dash or an opening quote the PDF's font lost comes out as U+FFFD
  t=re.sub(r'(?<=\S) \ufffd (?=\S)',' – ',t);t=re.sub(r'(?<=[\w.,!?])\ufffd','’',t);t=re.sub(r'(?:(?<=\s)|(?<=[(–—]))\ufffd(?=\w)','‘',t);t=re.sub(r'\s•\s(?=\S)',lambda m:' – ',t) if re.match(r'\s*[^•\s]',t) and t.count('•')==1 and re.search(r'[a-z] • [a-z(A-Z]',t) else t
  return CL(t)
CL=C.clean;C.clean=clean
from convert import esc,rows,columns,merge,crop
from pageovr import P as PO,TEXT
from PIL import Image,ImageOps
strip=lambda h:html.unescape(re.sub(r'<[^>]+>','',h))
NUM={'one':1,'two':2,'three':3,'four':4,'five':5,'six':6,'seven':7,'eight':8,'nine':9,'i':1,'ii':2,'iii':3}
OVR=json.load(open('ovr.json',encoding='utf-8')) if os.path.exists('ovr.json') else {}
QH=re.compile(r'^\W*Question\s*(\d+|one|two|three|four|five|six|seven|eight|nine)\b\s*[.:]?\s*(?:\(\s*([a-m])\s*\))?(?!\s*(?:and|or|is|to|refers)\b)',re.I)
TH=re.compile(r'^\W{0,2}(?:Text|Stimulus|Extract|Source|Image)\s*(\d+|One|Two|Three|Four|Five|Six|[A-F]|I{1,3})\b\s*(?:\(\s*[a-z]\s*\)|[a-c]\b)?\s*(?:$|[-–—−─:.,|(\[]|(?=(?:Visual|Poem|Prose|Poetry|Non|Image|Fiction|Feature|Article|Memoir|Extract|Photo)))',re.I)
JUNK=re.compile(r'''^\W*(?:
 (?:knox\ ?)?grammar(?:\ school)?|knox|\W{0,3}|\(20\ marks\s*[-–—]\s*40\ minutes\)|(?:the\ )?module\ [abc]\ prescribed\ texts?\ (?:are|is)\ (?:listed\ )?on.*|prescribed\ text\ list.*page.*|paper\ [12]\s*[-–—]\s*texts\ and\ human\ experiences?|©\ ?state\ of\ new\ south\ wales.*|this\ material\ may\ be\ used.*|.{0,45}practice\ paper.{0,30}|the\ brain\ .*www.*|name\ and\ teacher.*|source\ note:.*|(?:are\ )?available\.|(?:and\ )?form|meaning|name\ of\ your\ prescribed.*|(?:end\ of\ |the\ end\ of\ |end\ )(?:page|texts?|questions?|section|paper|exam|examination|task|test|stimulus|booklet|poem|extract)\b.{0,40}|note:?|spend\ \d+\ minutes.*|(?:the\ )?prescribed\ texts?\ (?:set\ for\ study\ )?(?:are|is)\ listed\ in.*
|(?:text|question|stimulus|extract|source)\s*\w+(?:\s*\(\w\))?\s*[-–—:]?\s*\(?\s*(?:is\s+)?(?:continued|continues|cont\W?d?)\b.{0,60}
|.{0,50}\bcontinue[sd]?\ (?:on|over|next).{0,30}|please\ turn\ over.*|turn\ over.*|see\ (?:next|over).*|blank\ page
|or|and/or|section\s+(?:i{1,3}|l{1,3}|1|2|3|\||a|b|c|one|two|three)\b.{0,70}|\d{1,3}\s*marks?|total\ marks.*|\(?\d{1,2}\ marks?\)?
|attempt\ (?:all\ |either\ |one\ |any\ |the\ )?(?:question|one|either)s?\b.{0,60}|allow\ (?:about|approx|yourself).{0,60}
|answer\ (?:the|all|each|both|this|your|question|either|one)\b.{0,60}(?:booklet|space|provided|separate|section|paper|lines|page).{0,90}|(?:extra|additional)\ writing\ .*|writing\ booklets?\ .{0,40}available.*
|(?:these|the)\ (?:spaces|lines)\ provide.*|.{0,30}guidance\ for\ the\ expected\ length.*
|(?:examination|exam|section|question|text|test)\s*(?:i+|\d+)?\s*continue.*|use\ (?:a|the|your)\ (?:separate\ |\w+\ )?(?:writing\ )?booklet.*|begin\ (?:a|each|this)\ .{0,40}(?:booklet|page).*
|(?:the\ )?prescribed\ texts?\ (?:for\ .{0,40}\ )?(?:are|is)\ (?:listed\ )?on\ (?:the\ )?(?:page|pages|next|following|p)\b.*|a\ list\ of\ prescribed\ texts.*
|(?:name|student|candidate|teacher|class|centre)\s*(?:number|name|no)?\s*(?:[:_…]|\.{3}).*|(?:the\ )?questions?\ below\.?|question\ booklet.*|page\s*\d+.*|\d+\s*\|\s*page.*|-\s*\d+\s*-
|office\ use.*|do\ not\ write.*|.{0,40}\btrial\b.{0,40}\bexam(?:ination)?\b.{0,40}|\d{4}\ .{0,20}higher\ school\ certificate.*|lOMoAR.*|downloaded\ by.*|this\ page\ (?:is|has).*
|if\ you\ need\ (?:additional|more|extra)\ space.*|(?:a\ )?(?:separate\ )?(?:writing\ )?booklets?\ used\..*|.{0,60}extra\ writing\ booklets?\ .*|prescribed\ texts\ in\ module\ .{0,30}page.*|[•●▪■§*-]?\s*(?:demonstrate\ understanding\ of\ human\ experiences?\ in\ texts|analyse,\ explain\ and\ assess\ the\ ways?\ human\ experiences?\ (?:are|is)\ represented\ in\ texts)|marks?|start\ (?:your\ )?(?:answer|here).*|question\ \d+\ continues.*|refer\ to\ the\ stimulus\ booklet.{0,30}|english\ (?:advanced|standard|paper).{0,50}|(?:module\ [abc]|common\ module)\b\W{0,3}(?:textual\ conversations|critical\ study\ of\ literature|(?:the\ )?craft\ of\ writing|texts\ and\ human\ experiences)?\W*
)\W*$''',re.I|re.X)
RUB=re.compile(r'\b(?:you(?:r answer|r response|r responses|r answers)? (?:you )?will be (?:assessed|marked|judged)|assessed on (?:how well|your ability)|in (?:your|this) (?:answers?|section),? (?:you )?will be assessed)',re.I)
RUBV=re.compile(r'^\W*(?:demonstrate|analyse|organi[sz]e|craft|use language|evaluate|express|select|compose|explain|assess|describe|compare|explore|respond|write|sustain|communicate|reflect|engage|form|and form|purpose|context|audience|concepts|texts?|experiences|shape|deliberately)\b',re.I)
drops=collections.Counter()
VOC=set()
def load(name):
  b,k=re.match(r'b(\d+)-p(\d+)',name).groups();key=f'{b}-{k}';d=json.load(open(f'pg/{key}.json',encoding='utf-8'));return b,k,key,d
import difflib
nz=lambda t:re.sub(r'[^a-z0-9]','',t.lower())
second=[];odd=[];used={}
WF=json.load(open('wfix.json',encoding='utf-8')) if os.path.exists('wfix.json') else {}
bare=lambda t:re.sub(r"^[^A-Za-zÀ-ÿ]+|[^A-Za-zÀ-ÿ]+$",'',t.replace("'",'’'))
def known(t):
  b=bare(t).lower()
  if b in('i','a','o'):return True
  P=[p for p in re.split(r'[-–—’/…]|\.{2,}',b) if p]
  return len(b)>1 and bool(P) and all(p in VOC or p in('s','t','d','m','ll','re','ve') or any(p.endswith(e) and (p[:-len(e)] in VOC or p[:-len(e)]+'e' in VOC) for e in('s','ed','ing','ly','es','d','er','ness','est')) for p in P)
def match(a,b):
  # keep the first reading's punctuation round the word where the second dropped it
  m=re.match(r'^([‘“"(]*).*?([.,;:!?’”")]*)$',a);b=b.replace("'",'’')
  if m[1] and not re.match(r'\W',b):b=m[1]+b
  if m[2] and not re.search(r'\W$',b):b=b+m[2]
  return b
added=[]
def second_read(f):
  V=[]
  for q in open(f,encoding='utf-8').read().split('\n'):
    q=q.rstrip('\r').split('\t')
    if len(q)==5:x,y,w,h=(float(v)*72/250 for v in q[:4]);V.append((x,y,x+w,y+h,q[4]))
  return V
def scan_lines(key,z=0):
  """a scan's lines from its words: split where the space between two words is a gutter"""
  W=json.load(open(f'wd/{key}.json',encoding='utf-8'));G={};sure=set()
  for i,w in enumerate(W):w.append(i)
  for i,t in WF.get(key,{}).items():
    if int(i)<len(W):W[int(i)][0]=t;W[int(i)][1]=99;sure.add(int(i))
  W=[w for w in W if w[0]]
  # little words the first reading stepped over, that the second one saw in a gap of the line
  f=f'wo/{key}.json';ln={}
  for w in W:ln.setdefault(w[6],[]).append(w)
  for v in (second_read(f) if os.path.exists(f) else []):
    if not re.fullmatch(r"[A-Za-z’']{1,5}[,.;]?",v[4]) or not known(v[4]):continue
    if any(min(v[2],w[4])-max(v[0],w[2])>.2*(v[2]-v[0]) and min(v[3],w[5])-max(v[1],w[3])>.25*(v[3]-v[1]) for w in W):continue
    for g,ws in ln.items():
      a=max((w for w in ws if w[4]<=v[0]+1.5),key=lambda w:w[4],default=None);b=min((w for w in ws if w[2]>=v[2]-1.5),key=lambda w:w[2],default=None)
      if a and b and (a[0].split()[-1]==v[4] or b[0].split()[0]==v[4] or v[4]=='I' and (re.match(r'[|\[I1]',b[0]) or re.search(r'[|I]$',a[0]))):break
      if a and b and v[0]-a[4]<9 and b[2]-v[2]<9 and min(v[3],a[5])-max(v[1],a[3])>.5*(v[3]-v[1]):
        added.append((key,a[0],v[4],b[0]));nw=[v[4],95,v[0],v[1],v[2],v[3],g,100000+len(added)];W.append(nw);sure.add(nw[7]);break
  for w in W:G.setdefault(w[6],[]).append(w)
  out=[]
  for k,ws in G.items():
    ws.sort(key=lambda w:w[2]);h=st.median([w[5]-w[3] for w in ws]);cur=[ws[0]];P=[cur]
    for a,b in zip(ws,ws[1:]):
      if b[2]-a[4]>max(h*1.9,13):cur=[b];P.append(cur)
      else:cur.append(b)
    for c in P:
      n=sum(len(w[0]) for w in c);cf=sum(max(0,w[1])*len(w[0]) for w in c)/n
      out.append({'t':' '.join(w[0] for w in c),'b':[c[0][2],min(w[3] for w in c),c[-1][4],max(w[5] for w in c)],'c':cf,'w':[[w[0],w[1]] for w in c],'ws':c,'wi':[w[7] for w in c]})
  f=f'wo/{key}.json'
  if os.path.exists(f):
    V=[]
    for q in open(f,encoding='utf-8').read().split('\n'):
      q=q.rstrip('\r').split('\t')
      if len(q)==5:x,y,w,h=(float(v)*72/250 for v in q[:4]);V.append((x,y,x+w,y+h,q[4]))
    for k,ws in G.items():
      for w in ws:
        t=w[0]
        if w[7] in sure:continue
        if known(t) and w[1]>=60 or not re.search(r'[A-Za-z]',t) and w[1]>=80:continue
        c=[v for v in V if min(v[2],w[4])-max(v[0],w[2])>.6*max(v[2]-v[0],w[4]-w[2]) and min(v[3],w[5])-max(v[1],w[3])>.4*(w[5]-w[3])]
        if len(c)==1 and c[0][4]!=t and known(c[0][4]) and not known(t):second.append((key,t,c[0][4],w[1]));w[0]=match(t,c[0][4])
        elif not known(t) and len(bare(t))>2:odd.append((key,t,c[0][4] if c else '',w[1],' '.join(z[0] for z in ws)))
    for l in out:l['t']=' '.join(w[0] for w in l['ws'])
  for l in out:
    if re.fullmatch(r'[Il1|]{2,3}\.?',l['t']) or re.fullmatch(r'I?V|VI{1,3}',l['t']):l['t']=re.sub(r'[l1|]','I',l['t']);l['c']=99
    l['t']=re.sub(r'^I (?=[A-Z]\w+: |A small town)','¹ ',l['t'])
    if key=='2-0405':l['t']=l['t'].replace('solstice*','solstice²').replace('* Solstice','² Solstice')
  for l in out:l['t']=re.sub(r'[’\']? <[’\']?(?=\w)','’',l['t'])
  return [l for l in out if l['c']>=55 and re.search(r'\w',l['t'])]
hidden=[]
INK={tuple(x) for x in json.load(open('ink.json',encoding='utf-8')) if x[0] in('3-0163','3-0172','3-0472')} if os.path.exists('ink.json') else set()
def ink(key,q):
  import numpy as np
  b,n=key.split('-');d=C.pdfs.get(b) or C.pdfs.setdefault(b,C.fitz.open(f'src/batch-{b}-source-pages.pdf'));x=d[int(n)-1].get_pixmap(matrix=C.fitz.Matrix(2,2),colorspace=C.fitz.csGRAY,clip=C.fitz.Rect(*q));a=np.frombuffer(x.samples,np.uint8)
  return a.size>0 and int(a.max())-int(a.min())>60 and (a<int(a.max())-60).mean()>.03
def visible(d,key):
  """a typed page can carry text that is masked out or cropped away: only lines that can be seen on the page stay"""
  f=f'wd/{key}.json'
  if not os.path.exists(f):return
  W=json.load(open(f,encoding='utf-8'));keep=[]
  if sum(len(w[0]) for w in W)<30:return
  for l in d['lines']:
    x0,y0,x1,y1=l['b'];t=nz(l['t'])
    if len(t)<4:
      # short pieces: something must be printed there
      s=[nz(w[0]) for w in W if w[2]<x1+3 and w[4]>x0-3 and w[3]<y1-1 and w[5]>y0+1]
      if re.fullmatch(r'\W*(?:[IVX]+|[A-Z]|\d{1,2})\W*',l['t']) and any(w[2]<x1+3 and w[4]>x0-3 and w[3]<y1-1 and w[5]>y0+1 and w[4]-w[2]<1.8*(x1-x0)+4 for w in W):keep.append(l);continue
      if not t or any(t in v or v and v in t for v in s) or not s and ink(key,l['b']):keep.append(l)
      continue
    s=nz(' '.join(w[0] for w in sorted((w for w in W if w[2]<x1+4 and w[4]>x0-4 and (w[3]+w[5])/2>y0-3 and (w[3]+w[5])/2<y1+3),key=lambda w:(w[6],w[2]))))
    m=difflib.SequenceMatcher(None,t,s,False);r=sum(b.size for b in m.get_matching_blocks() if b.size>2 or b.size==len(t))/len(t)
    if r>=(.88 if TH.match(l['t'].strip()) and len(l['t'])<70 or re.match(r'\W*(?:Use|Question)\b',l['t']) else .66) or (key,l['t'][:80]) in INK:keep.append(l)
    else:hidden.append((key,round(r,2),l['t'][:80],s[:50]))
  d['lines']=keep
def cut(L,W,dep=0):
  """reading order: bands across the page, and inside each band its columns, left to right"""
  if len(L)<6 or dep>4:return [L]
  best=None;xs=sorted({round(l['b'][0]) for l in L})
  for x in xs:
    g=x-2
    a=[l for l in L if l['b'][2]<=g];b=[l for l in L if l['b'][0]>=g];c=[l for l in L if l['b'][0]<g<l['b'][2]]
    if len(a)<4 or len(b)<4:continue
    # bands between the lines that cross
    ys=sorted((l['b'][1]+l['b'][3])/2 for l in c);E=[-1e9]+ys+[1e9]
    for y0,y1 in zip(E,E[1:]):
      mid=lambda l:(l['b'][1]+l['b'][3])/2
      A=[l for l in a if y0<mid(l)<y1];B=[l for l in b if y0<mid(l)<y1]
      if len(A)<4 or len(B)<4:continue
      ln=lambda V:st.median([len(l['p']) for l in V])
      if ln(A)<13 or ln(B)<13:continue
      o0=max(min(map(mid,A)),min(map(mid,B)));o1=min(max(map(mid,A)),max(map(mid,B)))
      if o1-o0<32:continue
      s=(min(len(A),len(B)),len(A)+len(B))
      gw=min(l['b'][0] for l in B)-max(l['b'][2] for l in A)
      if gw<5:continue
      if not best or s>best[0]:best=(s,A,B,min(map(mid,A+B)),max(map(mid,A+B)),g)
  if not best:return [L]
  # a clear band of white across the page ends the columns: what is under it is read after them
  z=sorted(L,key=lambda l:l['b'][1]);hs=st.median([l['b'][3]-l['b'][1] for l in L]);g=best[5];bot=z[0]['b'][3];sp=None
  for i in range(1,len(z)):
    if z[i]['b'][1]-bot>max(24,2.2*hs) and i>=6:sp=i
    if sp and z[i]['b'][0]<g<z[i]['b'][2] and best[3]<z[sp]['b'][1]<best[4]+1:return cut(z[:sp],W,dep+1)+cut(z[sp:],W,dep+1)
    bot=max(bot,z[i]['b'][3])
  _,A,B,y0,y1,_=best;ids={id(l) for l in A+B};up=[l for l in L if id(l) not in ids and l['b'][1]<y0];dn=[l for l in L if id(l) not in ids and l['b'][1]>=y0]
  out=[]
  for V in(up,A,B,dn):
    if V:out+=cut(V,W,dep+1)
  return out
TRIM=set();DONE=json.load(open('trimmed.json')) if os.path.exists('trimmed.json') else []
def page_items(name):
  """the page as a list of rows and pictures, top to bottom"""
  b,k,key,d=load(name);W,H=d['W'],d['H']
  if key in('1-0080','1-0081','1-0083'):d.update(kind='ocr',lines=scan_lines(key)) # a broken font: read from the page instead
  if key in PO:
    a,y0,y1,z=PO[key];f=f'b{b}-p{k}-pic.webp';im=Image.open(C.HSC+'fig/'+name+'.webp').convert('RGB');t=im.copy();t.thumbnail((335,425));q=im.height/t.height
    im=im.crop((0,int(y0*q),im.width,min(im.height,int(y1*q))));box=ImageOps.invert(im.convert('L')).point(lambda v:255 if v>25 else 0).getbbox();im=im.crop(box);im.save(C.HSC+'fig/'+f,'WEBP',quality=80,method=6)
    w=min(640,im.width);y=[0]
    def row(t):
      y[0]+=14
      return dict(p=t,h=esc(t),b=[50,y[0],50+min(480,len(t)*5),y[0]+11],z=0,bold=False,pg=(name,0),W=W,ocr=False,sm=11)
    def many(L):
      o=[]
      for t in L:
        if t:o.append(row(t))
        else:y[0]+=16
      return o
    return many(a)+[{'fig':f'<p class="eq-fig"><img src="english/fig/{f}" width="{w}" height="{round(w*im.height/im.width)}" alt="Picture from the paper" loading="lazy"></p>'}]+many(z)
  if d['kind']!='text' and os.path.exists(f'wd/{key}.json'):
    w=scan_lines(key);ins0=lambda q:any(r[0]-2<(q[0]+q[2])/2<r[2]+2 and r[1]-2<(q[1]+q[3])/2<r[3]+2 for r in d['im'])
    d['lines']=[l for l in d['lines'] if 's' in l]+([l for l in w if ins0(l['b'])] if d['kind']=='mix' else w)
  if d['kind']!='ocr':visible(d,key)
  if d['kind']=='mix':
    for r in d['im']:
      ins=lambda q:r[0]-2<(q[0]+q[2])/2<r[2]+2 and r[1]-2<(q[1]+q[3])/2<r[3]+2
      o=[l for l in d['lines'] if 'w' in l and ins(l['b'])];n=sum(len(l['t']) for l in o)
      if n<40 or sum(l['c']*len(l['t']) for l in o)/n<86:d['lines']=[l for l in d['lines'] if not('w' in l and ins(l['b']))];d['regs']=[g for g in d['regs'] if not ins(g)]+[r]
  L=C.lines_of(d,key);tot=sum(len(l['t']) for l in d['lines']);conf=sum(l['c']*len(l['t']) for l in d['lines'])/max(1,tot)
  regs=merge(d['regs'] if d['kind']!='text' else d['im'])
  if key in TEXT:regs=[];conf=100
  if key=='2-0361':regs=[[126.7,455,412,674]]
  if key in C.UNREAD or d['kind']=='ocr' and conf<84 or len(re.findall('[A-Za-z]',''.join(l['p'] for l in L)))<12 and (regs or d['kind']=='ocr'):return [{'full':name}]
  regs=[r for r in regs if (r[2]-r[0])*(r[3]-r[1])>.022*W*H and r[2]-r[0]>60 and r[3]-r[1]>50]
  regs=[[max(0,r[0]-4),max(d['top']+3,r[1]-4),min(W,r[2]+4),min(H*.955,r[3]+4)] for r in regs];regs=[r for r in regs if r[2]-r[0]>55 and r[3]-r[1]>45]
  if any((r[2]-r[0])*(r[3]-r[1])>.5*W*H for r in regs) and d['kind']=='ocr':return [{'full':name}]
  # a picture's edge doesn't cut through a line of text
  for i,q in enumerate(regs):
    o=list(q)
    for l in L:
      if min(l['b'][2],q[2])-max(l['b'][0],q[0])<20:continue
      m=(l['b'][1]+l['b'][3])/2
      if q[3]-7<=m and l['b'][1]<q[3]:q[3]=max(q[1]+40,l['b'][1]-1)
      if m<=q[1]+7 and l['b'][3]>q[1]:q[1]=min(q[3]-40,l['b'][3]+1)
    if o!=q:TRIM.add((key,round(q[1]),round(q[3])))
  L=[l for l in L if not any(r[0]<(l['b'][0]+l['b'][2])/2<r[2] and r[1]+7<(l['b'][1]+l['b'][3])/2<r[3]-7 for r in regs)]
  # a big first letter belongs to the word beside it
  L=[l for l in L if not(re.fullmatch(r'\W*marks?\W*',l['p'],re.I) and l['b'][0]>430)]
  for l in [l for l in L if re.fullmatch(r'[‘“]?[A-Z]',l['p']) and l['b'][3]-l['b'][1]>18]:
    c=[m for m in L if m is not l and -4<m['b'][0]-l['b'][2]<16 and l['b'][1]-6<(m['b'][1]+m['b'][3])/2<l['b'][3]]
    if c:
      m=min(c,key=lambda m:m['b'][1]);w=re.match(r"[A-Za-z’']+",m['p']);sp='' if w and (l['p'][-1]+w[0]).lower() in VOC else ' '
      if m['b'][3]-m['b'][1]<.75*(l['b'][3]-l['b'][1]):m['p']=l['p']+sp+m['p'];m['h']=l['p']+sp+m['h'];L=[x for x in L if x is not l]
  parts=[rows(v) for v in cut(L,W)];g=len(parts)>1
  # a narrow column of text beside a picture is a column, not a row of signatures
  P2=[]
  for pt in parts:
    if len(pt)<8:P2.append(pt);continue
    l0=min(l['b'][0] for l in pt);r0=max(l['b'][2] for l in pt);far=[l['b'][0]>l0+(r0-l0)*.42 for l in pt];i=0;st0=0
    while i<len(pt):
      if far[i]:
        j=i
        while j<len(pt) and far[j]:j+=1
        if j-i>=5 and st.median([len(l['p']) for l in pt[i:j]])>9 and sum(bool(re.match(r'\W*[a-z]',l['p'])) for l in pt[i:j])>=2:
          if i>st0:P2.append(pt[st0:i])
          P2.append(pt[i:j]);st0=j
        i=j
      else:i+=1
    P2.append(pt[st0:])
  parts=[x for x in P2 if x]
  figs=sorted(regs,key=lambda r:r[1]);out=[];fi=0
  for t in [t for t in TRIM if t[0]==key and list(t) not in DONE]:
    for i in range(len(figs)):
      f=C.HSC+f'fig/b{b}-p{k}-{i+1}.webp'
      if os.path.exists(f):os.remove(f)
    DONE.append(list(t))
  fig=lambda i:{'fig':crop(int(b),int(k),figs[i],f'b{b}-p{k}-{i+1}.webp')}
  for pi,pt in enumerate(parts):
    for l in pt:
      while fi<len(figs) and figs[fi][1]<l['b'][1] and (not g or min(figs[fi][2],l['b'][2])>max(figs[fi][0],l['b'][0])):out.append(fig(fi));fi+=1
      if 'wi' in l:used.setdefault(key,[]).extend(l['wi'])
      out.append(dict(l,pg=(name,pi),W=W,ocr=d['kind']!='text',sm=(l['b'][3]-l['b'][1])))
  while fi<len(figs):out.append(fig(fi));fi+=1
  return out
def isrow(i):return 'p' in i
def geom(R):
  """per page: left edge, right edge, line pitch"""
  G={}
  for k,v in __import__('itertools').groupby(R,key=lambda r:r['pg']):
    v=list(v);G.setdefault(k,[]).extend(v)
  o={}
  for k,v in G.items():
    big=[r for r in v if len(r['p'])>25] or v
    xs=sorted(r['b'][2] for r in big);R1=xs[int(len(xs)*.9)] if len(xs)>9 else xs[-1]
    if len(xs)>4 and xs[-1]-R1>30:pass
    xc=collections.Counter(round(r['b'][0]/4) for r in big);X=min(k for k,n in xc.items() if n>=.45*max(xc.values()) and k*4>=xc.most_common(1)[0][0]*4-60)*4
    dy=[(b['b'][1]-a['b'][1]+b['b'][3]-a['b'][3])/2 for a,b in zip(v,v[1:])];dy=[y for y in dy if 6<y<45]
    # the commonest spacing, not the median: poems are full of stanza gaps
    P=st.median(sorted(dy)[:max(1,int(len(dy)*.7))]) if dy else 14
    o[k]=(X,R1 if len(v)>2 else R1+60,P,st.median([(r['b'][2]-r['b'][0])/max(1,len(r['p'])) for r in big]))
  return o
BUL=re.compile(r'^\s*(?:[•●▪■➢◦*]\s*\S|[–—-]\s+[A-Z‘“]|\(?[a-eivx]{1,3}\)\s|[a-e]\.\s|(?:i{1,3}|iv|v)\.\s)|^\s*[A-Z][A-Z’]{2,}(?:\s[A-Z]{2,})?(?:\.|:|\s\(|\s(?=[A-Z][a-z]))')
BY=re.compile(r"^[A-ZÀ-Þ’'.\-& ]{6,60}$")
NOTE=re.compile(r'^(?:\*|†|\d\s|[¹²³])')
TITLE=re.compile(r'(?:Emma|Great Expectations|Floating World|Doll.s House|Under Milk ?Wood|Amber Eyes|Speak,? Memory|and Good Luck\.?|Unfolding Florence|Henry IV,? Part (?:1|I)|Earth Hour|Selected Poems)\W{0,2}$')
GEN=r'(?:shakespear\w*|poetry|prose|drama|non-?\s?fiction|fiction|film|media|verse|common module|module [abc]|the craft|textual|literature|visual|image)'
def HEADY(p,h):
  p=p.strip();return not re.search(r'[.?!]$',p) and bool(re.match(r'^\W*'+GEN+r'\b',p,re.I) or strip(h)==strip(re.sub(r'^<b>(.*)</b>$',r'\1',h)) and re.match(r'^<b>[^<]*</b>$',h))
def isfull(a,b,g):
  X,R,P,cw=g;return a['b'][2]+(len(b['p'].split(' ')[0])+.6)*cw>=R-cw*2
def join(a,b):
  if re.search(r'\w[-‐]$',strip(a)) and re.match(r'[a-z]',strip(b)):
    w=re.search(r'(\w+)[-‐]$',strip(a))[1];n=re.match(r'\w+',strip(b))[0]
    if (w+n).lower() in VOC or len(w)>2 and w.lower() not in VOC and w.islower():return re.sub(r'[-‐]((?:</\w+>)*)$',r'\1',a)+b
    return a+b
  if a.endswith(('—','–')) and not a.endswith((' —',' –')):return a+b
  return a+' '+b
def even(h):
  # every tag that opens closes, inside its own paragraph
  o='';st0=[]
  for t in re.split(r'(</?(?:b|i|sup)>)',h):
    m=re.fullmatch(r'<(/?)(\w+)>',t)
    if not m:o+=t;continue
    if not m[1]:st0.append(m[2]);o+=t
    elif m[2] in st0:
      while st0:
        k=st0.pop();o+=f'</{k}>'
        if k==m[2]:break
  o+=''.join(f'</{k}>' for k in reversed(st0))
  return re.sub(r'<(b|i|sup)>(\s*)</\1>',r'\2',o)
def tidy(h):
  for t in 'bi':h=re.sub(rf'</{t}>(\s*)<{t}>',r'\1',h)
  h=re.sub(r'</b></i>(\s*)<i><b>|</i></b>(\s*)<b><i>',lambda m:m[1] or m[2] or ' ',h)
  h=re.sub(r'\s+([,;!?])(?=\s|$|<)',r'\1',h);h=re.sub(r'(?<!\.)\s+\.(?=\s*$|\s[A-Z])','.',h)
  return re.sub(r'(?:\s*[._…]){7,}',' …',re.sub(r' {2,}',' ',h)).strip()
LONG=[False]
def layout(R,label,stem=False):
  """rows of one section -> html blocks"""
  if not R:return ''
  G=geom(R);n=[(a,b) for a,b in zip(R,R[1:]) if a['pg']==b['pg'] and b['b'][1]-a['b'][1]<G[a['pg']][2]*1.35 and len(a['p'])>3]
  fr=sum(isfull(a,b,G[a['pg']]) for a,b in n)/len(n) if n else 1
  wide=st.median([len(r['p']) for r in R])
  poem=bool(re.search(r'\b(poem|poetry|verse|sonnet|song|lyrics)\b',label or '',re.I));prose=bool(re.search(r'\b(prose|article|essay|memoir|non-?\s?fiction|nonfiction|fiction|speech|novel|autobiograph\w*|blog|feature|interview|biograph\w*|opinion|discursive|transcript)\b',label or '',re.I))
  if re.search(r'\bprose poe',label or '',re.I):poem=False;prose=True
  verse=not stem and (poem and not(fr>.78 and wide>62) or not poem and not prose and fr<.42 and len(R)>5 and wide<60)
  vs=set();run=[]
  def shut():
    c=[b for a,b in zip(run,run[1:]) if not re.search(r'[.!?:]\W*$',a['p'])]
    mx=max(x['b'][2] for x in run) if run else 0;fu=[a['b'][2]+(len(b['p'].split(' ')[0])+.6)*G[a['pg']][3]>=mx-G[a['pg']][3]*2 for a,b in zip(run,run[1:])]
    if (not stem or LONG[0]) and len(run)>=6 and sum(fu)/len(fu)<.34 and max(len(x['p']) for x in run)<75 and not any(BUL.match(x['p']) for x in run) and not any(TITLE.search(x['p']) for x in run):vs.update(id(x) for x in run)
    elif (not stem or LONG[0]) and len(run)>=(3 if stem else 4) and len(c)>=(2 if stem else 3) and sum(fu)/len(fu)<.7 and sum(bool(re.match(r'\W*[A-Z]',b['p'])) for b in c)/len(c)>=.8 and st.median([len(x['p']) for x in run])<66:vs.update(id(x) for x in run)
    run.clear()
  for i,x in enumerate(R):
    if run and (R[i-1]['pg']!=x['pg'] or not 0<x['b'][1]-R[i-1]['b'][1]<G[x['pg']][2]*1.9 or BUL.match(x['p'])):shut()
    run.append(x)
  shut()
  # lines that all end at the same edge are justified prose, whatever the heading says
  ed=collections.Counter(round(x['b'][2]/3) for x in R if len(x['p'])>25)
  if verse and sum(ed.values())>=5:
    k=ed.most_common(1)[0][0]
    if sum(ed[k+i] for i in(-1,0,1))/sum(ed.values())>=.72:verse=False
  WT=max(78,1.7*wide)
  # a poem set on a centre line: no indents
  vl=[x for x in R if 6<len(x['p'])<70];cen=False
  if verse and len(vl)>7:
    cs=[(x['b'][0]+x['b'][2])/2 for x in vl];cm=st.median(cs);cen=sum(abs(c-cm)<7 for c in cs)/len(cs)>.75 and st.pstdev([x['b'][0] for x in vl])>10
  out=[]  # [kind, html, lastrow]
  for i,r in enumerate(R):
    X,Rt,P,cw=G[r['pg']];q=R[i-1] if i else None;same=q is not None and q['pg']==r['pg'];x0,y0,x1,y1=r['b'];t=r['p'];h=r['h']
    W=r['W'];mid=abs((x0+x1)/2-(X+Rt)/2)<14 and x0>X+30 and x1-x0<(Rt-X)*.75;right=x0>X+(Rt-X)*.45 and x1>Rt-25
    gap=(y0-q['b'][1]+y1-q['b'][3])/2/P if same else 1
    by=right and len(t)<70 or bool(BY.match(t)) and len(t)<60 and right
    if out:k,ph,pr,_=out[-1]
    if re.fullmatch(r'\W*and\W*',t,re.I) and not verse:
      out.append(['a',h,r,False]);continue
    if verse:
      if any(o[0]=='by' for o in out) and x0>X+(Rt-X)*.25 and not NOTE.match(t):by=True
      elif by and gap<1.42 and not BY.match(t):by=False
      if cen:mid=not by
      elif mid and gap<1.3 and out:mid=out[-1][3]
      note=NOTE.match(t) or r['sm']<.0
      wide2=len(t)>WT
      if not out or gap>1.42 and not(by and out[-1][0]=='by') or by!=(out[-1][0]=='by') or mid!=out[-1][3] or (wide2 or not re.match(r'[a-z]',t)) and wide2!=(len(pr['p'])>WT) or r['bold']!=pr['bold'] or not same and gap==1 and re.search(r'[.!?]\W*$',pr['p']):
        out.append(['by' if by else 'p' if wide2 else 'v',h,r,mid])
      else:
        f=isfull(pr,r,G[r['pg']]) if same else False
        # a line too long for the page carries on, indented, on the next
        ind=x0-pr['b'][0]>cw*2
        if k=='p' and wide2:out[-1][1]=join(ph,h)
        elif by:out[-1][1]=ph+'<br>'+h
        elif k=='p' and re.match(r'[a-z]',t) and not re.search(r'[.!?]\W*$',pr['p']):out[-1][1]=join(ph,h)
        elif f and re.match(r'[a-z]',t) and ind and len(t)<30:out[-1][1]=join(ph,h)
        else:
          lv=0 if mid else max(0,min(14,round((x0-X)/(cw*2.2))));out[-1][1]=ph+'<br>'+'&emsp;'*lv+h
        out[-1][2]=r
      continue
    if id(r) in vs and not verse and not mid and not by:
      if out and out[-1][0]=='v' and same and gap<1.42:
        lv=max(0,min(6,round((x0-X)/(cw*2.6))));out[-1][1]=ph+'<br>'+'&emsp;'*lv+h;out[-1][2]=r
      else:out.append(['v',h,r,False])
      continue
    if (mid and not(len(t)>70) or by) and not(out and re.match(r'[a-z]',t) and not re.search(r'[.!?]\W*$',pr['p']) and out[-1][0] not in('c','by')):
      if out and out[-1][0]==('by' if by else 'c') and gap<1.6 and same:out[-1][1]=ph+(' ' if re.search(r'[a-z,]$',strip(ph)) and re.match('[a-z]',t) else '<br>')+h;out[-1][2]=r
      else:out.append(['by' if by else 'c',h,r,True])
      continue
    new=not out or out[-1][0] in('by','c','a','v')
    if not new:
      f=isfull(pr,r,G[pr['pg']]);endp=re.search(r'[.!?:”’"\')\]…]\W*$',pr['p']);low=re.match(r'[^A-Za-z]{0,2}[a-z]',t)
      ind=same and x0-X>cw*1.6 and pr['b'][0]-X<cw*1.2 and not BUL.match(pr['p'])
      if BUL.match(t):new=True
      elif low and same and gap<1.4 and not ind and re.match(r'[^A-Za-z]{0,1}[a-z]{2}|a ',t):new=False
      elif low and not endp and gap<2.6:new=False
      elif stem and same and gap<1.4 and not endp and not pr.get('hd') and r['bold']==pr['bold'] and len(pr['p'])>45:new=False
      elif gap>1.38:new=not(low and gap<2) or bool(endp)
      elif ind and not low:new=True
      elif r['bold']!=pr['bold'] and not low:new=True
      elif not f and (endp or not low):new=True
      elif not same:new=bool(endp) and not f
      elif r['z'] and pr['z'] and abs(r['z']-pr['z'])>1.6:new=True
    if out and pr.get('hd') and HEADY(pr['p'],ph) and not(r['bold'] and pr['bold'] and same and gap<1.4 and len(t)<40 and not TITLE.search(pr['p'])):new=True
    if out and stem and TITLE.search(pr['p']) and len(strip(ph))<100 and re.match(r'^\W*(?:\([a-m]\)\s*)?(?:[A-Z][\w.’\']*[ ,]+){1,4}|^(?:'+GEN+')',strip(ph)) and re.match(r'[A-Z‘“"]',t) and not re.search(r'\b(?:how|does|has|is|your|to what)\b',strip(ph)):new=True
    if new:out.append(["l" if BUL.match(t) else "p",h,r,mid])
    else:out[-1][1]=join(ph,h);out[-1][2]=r
  # a sentence broken by a footnote at the foot of the page: joined, the notes go after it
  i=1
  while not verse and i<len(out):
    if out[i][0]=='p' and re.match(r'[a-z]',strip(out[i][1])) and len(strip(out[i][1]))>25:
      for j in range(i-1,max(-1,i-9),-1):
        e=strip(out[j][1])
        if out[j][0]=='p' and len(e)>60 and re.search(r'[a-z,;’—–-]$',e) and out[j][2]['pg']!=out[i][2]['pg']:
          if j<i-1:out[j][1]=join(out[j][1],out[i][1]);out.pop(i);i-=1
          break
    i+=1
  # many one-line paragraphs in a row are a list or a title, not prose: kept, one line each
  s=''
  for k,h,r,m in out:
    c={'v':'eq-v','by':'eq-by','c':'eq-c','l':'eq-l'}.get(k,'')
    if m and k=='v':c+=' eq-c'
    h=tidy(h)
    if k=='l':h=re.sub(r'^[•●▪■➢◦*]\s*(?=\S)','• ',h)
    h=even(h)
    if strip(h).strip():s+=f'<p{f" class={chr(34)}{c}{chr(34)}" if c else ""}>{h}</p>'
  return s
def key_of(m):
  n=m[1].lower();return (int(n) if n.isdigit() else NUM.get(n),(m[2] or '').lower())
EXAM=re.compile(r'^\W*(?:\d+\s+)?(?:examine|read)\s+(?:the\s+)?texts?\b.*(?:carefully|then answer|pages)|^\W*carefully label',re.I)
CUT=re.compile(r'^(?:(?:Part [AB]:\s*)?Criteria\W*$|Marilyn Pretorius)')
def furniture(I):
  out=[];rub=None
  # "Examine Texts 1-4 carefully and then answer the questions on page 7."
  J=[];skip=None
  for x in I:
    if isrow(x) and EXAM.match(x['p']):skip=x;drops[x['p'][:70]]+=1;continue
    if isrow(x) and skip is not None:
      if x['pg']==skip['pg'] and x['b'][1]-skip['b'][1]<24 and not re.search(r'[.?]\W*$',skip['p']) and not TH.match(x['p']):drops[' > '+x['p'][:70]]+=1;skip=x;continue
      skip=None
    J.append(x)
  I=J
  for x in I:
    if not isrow(x):out.append(x);rub=None;continue
    t=x['p'].strip()
    if RUB.search(t):rub=x;drops[t[:70]]+=1;continue
    if rub is not None:
      gap=x['b'][1]-rub['b'][1] if x['pg']==rub['pg'] else 99
      if not QH.match(t) and not TH.match(t) and '?' not in t and (re.match(r'^\W*[•●▪■➢*-]',t) or RUBV.match(t) and (re.match(r'^\W*[a-z]',t) or gap<26) or re.match(r'^[a-z]',t) and gap<24):rub=x;drops['   '+t[:70]]+=1;continue
      rub=None
    if CUT.match(t):break
    q=out[-1] if out and isrow(out[-1]) and out[-1]['pg']==x['pg'] else None
    if re.fullmatch(r'\W*OR\W*',t):
      out.append(x);continue
    if q and re.search(r'\b(?:in|from|of|and|the|for|to|with|by|studied in)$',q['p'].strip()) and x['b'][1]-q['b'][1]<30 and re.match(r'^\W*(?:Module [ABC]|Text \w+|\w{1,3})\b.{0,30}$',t) and not re.search('continu|page',t,re.I):out.append(x);continue
    if JUNK.match(t) and not(len(t)<3 and re.search(r'\w',t)):drops[t[:70]]+=1;continue
    out.append(x)
  return out
def margin_marks(name):
  b,k,key,d=load(name)
  if d['kind']!='ocr':visible(d,key)
  # a heading cut in half at the top of the page still says the marks
  for l in json.load(open(f'pg/{key}.json',encoding='utf-8'))['lines']:
    m=re.search(r'\((\d{1,2})\s*marks?\)',l['t'],re.I)
    if m and d['top']-28<l['b'][1]<d['top']+4 and l['b'][3]>d['top']-3:return int(m[1])
  L=sorted(d['lines'],key=lambda l:l['b'][1]);th=next((l['b'][1] for l in L if TH.match(l['t'].strip()) and len(l['t'])<60 and l['b'][1]>d['top']+45),d['top']+140)
  for l in L:
    if l['b'][1]>th:break
    m=re.fullmatch(r'\W*(\d{1,2})\W*(?:marks?)?\W*',l['t'],re.I)
    if m and l['b'][0]>380 and 0<int(m[1])<=20:return int(m[1])
    if l is not L[0] or True:
      m=re.search(r'[?.a-z]\s+(\d{1,2})\s*$',l['t'])
      if m and l['b'][2]>500 and 2<=int(m[1])<=10 and not re.search(r'(?:texts?|and|or|,|question)\s+\d{1,2}\s*$',l['t'],re.I):return int(m[1])
def marks_in(I):
  for x in I:
    if isrow(x):
      m=re.search(r'\(?\b(\d{1,2})\s*marks?\b\)?',x['p'],re.I)
      if m and 0<int(m[1])<=25:return int(m[1])
def full(n,i=0):return f'<p class="mq-img mq-page"><img src="english/fig/{n}.webp" {SIZE[n]} alt="Page of the question" loading="lazy"></p>'
SIZE={}
MK=re.compile(r'(?<=[.?])\d{1,2}\s*marks?\s*$|\s*[\[(]\s*\d{1,2}\s*marks?\s*[\])]\s*|\s+\d{1,2}\s*marks?\s*$',re.I)
TAIL=re.compile(r'(?<!text)(?<!texts)(?<!and)(?<!or)(?<!to)(?<!,)(?<!question)(?<!part)(?<!page)(?<!\d)\s+\(?(\d{1,2})\s*(?:marks?)?\)?\s*$',re.I)
def notail(x):
  m=TAIL.search(x['p'])
  if m and 0<int(m[1])<=20 and x['b'][2]>380:x=dict(x,p=x['p'][:m.start()],h=re.sub(r'\s*\(?'+m[1]+r'\s*(?:marks?)?\)?((?:</\w>)*)\s*$',r'\1',x['h']))
  return x
def nomarks(x):
  # the marks are on the card already
  h=x['h']
  if re.search(r'\d\s*marks?',x['p'],re.I):
    h=MK.sub(' ',h);p=MK.sub(' ',x['p']);x=dict(x,h=re.sub(r'<(\w)>\s*</\1>','',h).strip(),p=p.strip())
  return x
DIR=re.compile(r'^(?:\d{1,2}[.)]\s*)?(?:compare|how (?:do|does|has|is|are)|explain|analyse|evaluate|in what|what|assess|discuss|describe|to what|explore|identify|use texts?)\b.{12,}',re.I)
def render(I,stem_only=False,marks=None,own=(),long=False):
  LONG[0]=long
  for x in I:
    if isrow(x) and x['p'].strip()=='Part':x['p']='Part B';x['h']=x['h'].replace('Part','Part B')
  while long and I and isrow(I[0]) and re.fullmatch(r'\W*OR\W*',I[0]['p']):I=I[1:]
  while long and I and isrow(I[-1]) and re.fullmatch(r'\W*OR\W*',I[-1]['p']):I=I[:-1]
  """stem, then texts"""
  secs=[['stem','',[]]]
  for x in I:
    if isrow(x) and x['p'].strip().endswith('the speaker’s emotional connection'):x['p']+=' to';x['h']+=' to'
  for x in I:
    if isrow(x):
      t=x['p'].strip()
      if ' · ' in t and re.match(r'^Text',t) or re.match(r'^(?:Stimulus|Combination)\s*:\s*(?:-|Text)',t) or re.fullmatch(r'\W*marks?\W*',t,re.I):continue
      if re.search(r'\sStimulus:\s*Text\b.*$',t):x=dict(x,p=re.sub(r'\s*Stimulus:\s*Text\b.*$','',x['p']),h=re.sub(r'\s*(?:<b>)?Stimulus:(?:</b>)?\s*Text\b.*$','',x['h']))
      m=TH.match(t) if len(t)<130 else None
      if x.get('st'):
        if m and len(t)<(60 if not ASK.search(' '.join(i.get('p','') for i in secs[0][2])) else 100) and not t.endswith('?') and not re.search(r'\b(use|answer|how|refer)\b',t,re.I):
          if not secs[0][2] and not secs[0][1]:secs[0][1]=t
          elif ASK.search(' '.join(i.get('p','') for i in secs[0][2])) and not re.search(r'(?:in|and|of|with|to|or|both|from|either|,)$',secs[0][2][-1].get('p','').strip()):drops['NEXTQ '+t]+=1
          else:secs[0][2].append(x)
        else:secs[0][2].append(x)
        continue
      if len(secs)==1 and secs[0][2] and isrow(secs[0][2][-1]) and secs[0][2][-1].get('st') and not m:secs.append(['text','',[],None])
      if m and not stem_only and not (re.search(r'^Text \w+ and\b|\b(answer|refer|support)\b',t,re.I) or t.endswith('?') and not re.match(r'^\W*Text \w+\s*[—–-]',t)):
        no=str(NUM.get(m[1].lower(),m[1]));prev=secs[-1]
        # "… his earlier experiences in / Text 1." is the end of a sentence
        if secs[-1][2] and isrow(secs[-1][2][-1]) and len(t)<9 and re.search(r'\b(?:in|and|of|with|to|or|both|from|either|,)$',secs[-1][2][-1]['p'].strip()):secs[-1][2].append(x);continue
        if prev[0]=='text' and prev[3]==no and nz(t)==nz(prev[1]):continue
        if prev[0]=='text' and not prev[2] and prev[3]==no:
          if len(t)>len(prev[1]):prev[1]=t
          continue
        asked=len(secs)>1 or bool(ASK.search(' '.join(i.get('p','') for i in secs[0][2]))) or not isrow(x) or x['pg'][0]!=(secs[0][2][0]['pg'][0] if secs[0][2] and isrow(secs[0][2][0]) else x['pg'][0])
        if (secs[0][2] or len(secs)>1) and asked:
          if prev[0]=='text' and prev[3]==no and len(t)<14:continue
          secs.append(['text',t,[],no]);continue
        secs[0][1]=t;continue
    if isrow(x) and secs[-1][0]=='text' and not secs[-1][2] and secs[-1][1] and x['bold'] and re.match(r'[a-z]',x['p']) and len(x['p'])<90 and not re.match(r'(?:from|by)\b',x['p']):secs[-1][1]+=' '+x['p'];continue
    if not stem_only and isrow(x) and len(secs)==1 and secs[0][2] and isrow(secs[0][2][0]) and x['pg'][0]!=secs[0][2][0]['pg'][0] and ASK.search(' '.join(i.get('p','') for i in secs[0][2])):secs.append(['text',secs[0][1] if len(secs[0][1])<90 else '',[],None])
    secs[-1][2].append(x)
  while secs[0][2] and isrow(secs[0][2][0]) and re.match(r'[a-z]{2,}',secs[0][2][0]['p']) and not ASK.match(re.sub(r'^\W*(?:[a-m]\W+)?','',secs[0][2][0]['p'])) and len(secs[0][2])>1:drops['LEAD '+secs[0][2][0]['p'][:60]]+=1;secs[0][2].pop(0)
  if len(secs)>1 and secs[0][2] and len(secs[0][2])>2:
    Z=secs[0][2];a=max([i for i,x in enumerate(Z) if isrow(x) and ASK.search(x['p'])] or [99])
    n=next((i for i in range(1,len(Z)) if isrow(Z[i]) and isrow(Z[i-1]) and re.match('[a-z]',Z[i]['p']) and re.search(r'[.?]\W*$',Z[i-1]['p'])),None)
    if n and all(isrow(x) for x in Z[n:]):secs[-1][2]+=Z[n:];secs[0][2]=Z[:n]
  if not long and sum(isrow(x) for x in secs[0][2])>12 and len(secs)>1:
    V=secs[-1][2];w=[i for i,x in enumerate(V) if isrow(x) and i>=len(V)-7 and DIR.match(x['p'].strip())]
    if w and not DIR.match(next((x['p'] for x in secs[0][2] if isrow(x)),'')):
      i=w[0];q0=V[i:];secs[-1][2]=V[:i];secs[0][0]='text';secs[0].append(None);secs.insert(0,['stem','',q0])
  # some papers print the question under the text
  Z=secs[0][2]
  if not long and sum(isrow(x) for x in Z)>12:
    st0=[i for i,x in enumerate(Z) if isrow(x) and DIR.match(x['p'].strip())]
    if st0 and st0[-1]>=len(Z)*.6:
      i=st0[-1]
      while i-1 in st0:i-=1
      j=i+1
      while j<len(Z) and isrow(Z[j]) and Z[j]['pg']==Z[i]['pg'] and j-i<5:j+=1
      secs[0][2]=Z[i:j];secs.insert(1,['text',secs[0][1],Z[:i]+Z[j:],None]);secs[0][1]=''
  # the stem: a text label above the question only says which text; keep it if that text isn't headed below
  out=''
  for s in secs:
    body='';buf=[]
    def flush():
      nonlocal body
      body+=layout(buf,s[1]+' '+(buf[0]['p'] if buf and s[0]=='text' and len(buf[0]['p'])<60 else ''),s[0]=='stem');buf.clear()
    for x in s[2]:
      if isrow(x):
        if s[0]=='stem':
          x=nomarks(x) if not long or re.search(r'\b20\s*marks',x['p'],re.I) else x
          x=notail(x) if not long else x
          if marks and re.search(r'\s'+str(marks)+'$',x['p']):x=dict(x,p=x['p'][:-len(str(marks))].strip(),h=re.sub(r'\s'+str(marks)+r'((?:</\w>)*)$',r'\1',x['h']))
          x=dict(x,p=re.sub(r'(?<=[a-z.]) Marks$','',x['p']),h=re.sub(r'(?<=[a-z.>]) (?:<b>)?Marks(?:</b>)?$','',x['h']))
          if own and not body and len(buf)<4:
            m=re.match(r'^\W{0,2}(\d{1,2}|[a-m])\s*[.):]+\s+(?=\S)',x['p'])
            if m and m[1] in own:x=dict(x,p=x['p'][m.end():],h=re.sub(r'^((?:<\w>)*)\W{0,2}'+m[1]+r'(?:</?\w>)*\s*[.):]+(?:</\w>)*\s*',r'\1',x['h'],count=1))
          if marks and x['b'][2]>470 and re.search(r'\s'+str(marks)+r'\W*$',x['p']):x=dict(x,p=re.sub(r'\s+\d+\W*$','',x['p']),h=re.sub(r'\s+\d+((?:</\w>)*)\W*$',r'\1',x['h']))
          if not x['p']:continue
        buf.append(x)
      else:flush();body+=x.get('fig') or full(x['full'])
    flush()
    if s[0]=='stem':
      lab=s[1] if s[1] and not any(k[0]=='text' and k[3]==str(NUM.get(TH.match(s[1])[1].lower(),TH.match(s[1])[1])) for k in secs[1:]) else ''
      lab='<p class="eq-for">'+esc(tidy(MK.sub(' ',lab)))+'</p>' if lab else ''
      out+='<div class="eq-q">'+lab+body+'</div>'
    else:out+=(f'<h4 class="eq-t"{" data-o" if any(isrow(x) and x.get("ocr") for x in s[2]) else ""}>{esc(tidy(MK.sub(" ",s[1])))}</h4>' if s[1] else '<hr class="eq-hr">')+body
  out=re.sub(r'(<h4 class="eq-t">Text 1 —)</h4><p[^>]*>Poem At</p><p[^>]*>the</p><p[^>]*>Funeral</p>',r'\1 Poem</h4><p><b>At the Funeral</b></p>',out)
  # one sentence, two paragraphs: joined
  for _ in range(6):
    out=re.sub(r'(<p>(?:(?!</p>).){30,}?[a-z,;])((?:</\w>)*)</p><p>(?!(?:<\w>)*and</p>)(?=(?:<\w>)*[a-z]{2,}[ ,])(?!(?:<\w>)*(?:from|by|with|adapted|extract|www)\b)',r'\1\2 ',out)
  # a picture set into the middle of a sentence goes after it
  for _ in range(4):
    out=re.sub(r'(<p>(?:(?!</p>).){40,}?[a-z,;])((?:</\w>)*)</p>((?:<p class="eq-fig">(?:(?!</p>).)*</p>)+)<p>((?:<\w>)*[a-z](?:(?!</p>).)*)</p>',r'\1\2 \4</p>\3',out)
  return out
ASK=re.compile(r'\?|\b(explain|analy[sz]e|compare|discuss|evaluate|describe|assess|explore|identify|outline|justify|account for|examine|how|what|why|to what extent)\b',re.I)
def headless(x):
  """'Question 5 (6 marks) How does…' -> the words after the number"""
  m=QH.match(x['p']);rest=x['p'][m.end():].strip(' .:–—-|');rest=re.sub(r'^\(?\d{1,2}\s*marks?\)?\W*','',rest,flags=re.I).strip()
  if not re.search('[A-Za-z]{2}',rest):return None
  h=x['h'];i=h.find(rest[:12]) if rest[:12] in h else -1
  if i<0:return dict(x,p=rest,h=esc(rest),hd=1)
  pre=re.findall(r'<(/?)([bi])>',h[:i]);op=[]
  for c,t in pre:
    if c:op and op.pop()
    else:op.append(t)
  return dict(x,hd=1,p=rest,h=''.join(f'<{t}>' for t in op)+h[i:])
def orig(names):return f'<details class="mx-sol eq-orig"><summary>Original page{"s" if len(names)>1 else ""}</summary><div class="mx-body">'+''.join(f'<p class="mq-img mq-page"><img src="english/fig/{n}.webp" {SIZE[n]} alt="Page {i+1} of the original question" loading="lazy"></p>' for i,n in enumerate(names))+'</div></details>'
def names_of(q):
  r=re.findall(r'english/fig/(b\d+-p\d+)\.webp" width="(\d+)" height="(\d+)"',q['body'])
  for n,w,h in r:SIZE[n]=f'width="{w}" height="{h}"'
  return [n for n,_,_ in r]
def items_of(names):
  I=[]
  for n in names:I+=page_items(n)
  return furniture(I)
def segs(I):
  S=[[None,[]]]
  for x in I:
    m=QH.match(x['p']) if isrow(x) and x['pg'][0]!='b3-p0356' else None
    if m and not re.match(r'^\W*Questions',x['p']) and not re.search(r'\bcontinu',x['p']):
      k=key_of(m);r=headless(x)
      if S[-1][0]==k and not S[-1][1]:pass
      elif S[-1][0]==k and S[-1][1]:
        # the bank printed its own heading over the paper's
        if sum(len(i.get('p','')) for i in S[-1][1])<90:
          have=' '.join(i.get('p','') for i in S[-1][1])
          if r and r['p'][:20] in have:continue
        if r:S[-1][1].append(r)
        continue
      else:S.append([k,[]])
      if r:S[-1][1].append(r)
    else:S[-1][1].append(x)
  return S
MARKS=json.load(open('marks.json')) if os.path.exists('marks.json') else {}
STIM=json.load(open('stim.json')) if os.path.exists('stim.json') else {}
NOQ={'3ce06','0976c'}
def convert(B):
  Q=[];extra=[];note=[]
  starts=collections.defaultdict(set)
  for q in B:
    if q['topic']=='Short answer':continue
    I=items_of(names_of(q));q['_s']=segs(I);paper=re.sub(r'(trial|HSC|assessment).*','',q['source'])
    ks=[k for k,s in q['_s'] if k]
    if ks:starts[paper].add(ks[0])
    m=re.search(r'Q(\d+)\((\w)\)$',q['source'])
    if m:starts[paper].add((int(m[1]),m[2]))
  want_all=collections.defaultdict(list)
  for q in B:
    m=re.search(r'Q(\d+)\((\w)\)$',q['source'])
    if m:want_all[re.sub(r'(trial|HSC|assessment).*','',q['source'])].append((m[2],int(m[1])))
  for q in B:
    names=names_of(q);o=orig(names);long=q['topic']!='Short answer'
    if long:
      S=q.pop('_s');paper=re.sub(r'(trial|HSC|assessment).*','',q['source']);m=re.search(r'Q(\d+)\((\w)\)$',q['source']);want=(int(m[1]),m[2]) if m else None
      if want:
        # options set out as (a), (b)… under one heading: only the one asked for
        for j,(k,s) in enumerate(S):
          at=[(n,m[1].lower()) for n,x in enumerate(s) if isrow(x) for m in [re.match(r'^\W{0,2}([a-m])\)',x['p'])] if m]
          if any(l==want[1] for _,l in at) and len(at)>1:
            for n0,l0 in at:
              if l0!=want[1] and (want[0],l0) not in starts[paper] and l0 not in[a for a,_ in want_all[paper]]and at[0][1]=='a' and at[1][1]=='b':
                e0=next((q for q,l in at if q>n0),len(s));starts[paper].add((want[0],l0));extra.append((q,(want[0],l0),s[:at[0][0]]+s[n0:e0],o))
            n=next(n for n,l in at if l==want[1]);e=next((q for q,l in at if q>n),len(s));S[j][1]=s[:at[0][0]]+s[n:e]
      H=[i for i,(k,s) in enumerate(S) if k]
      if not H:pick=list(range(len(S)));use=S[0][1]
      else:
        i=next((i for i in H if S[i][0]==want),H[0]);use=S[i][1]
        pre=S[0][1]
        if pre and i==H[0]:use=pre+use
        base=S[i][0]
        # "Question 1" then "Question 1 (a)", "(b)": the options of one question stay together
        if want is None and not base[1]:
          for j in H:
            if j>i and S[j][0][0]==base[0]:
              h={'p':f'({S[j][0][1]})','h':f'<b>({S[j][0][1]})</b>'};use=use+([dict(S[j][1][0],p=h['p']+' '+S[j][1][0]['p'],h=h['h']+' '+S[j][1][0]['h'])]+S[j][1][1:] if S[j][1] and isrow(S[j][1][0]) else S[j][1])
        if q['source'].endswith('2022 trial Q2(a)') and 'An Artist' in ' '.join(x.get('p','') for x in use)[:140] or q['id'].startswith('2fad7'):
          t='“Literature is the lie through which we tell the truth.”';use=[dict(use[0],p='Kazuo Ishiguro, An Artist of the Floating World',h='Kazuo Ishiguro, <i>An Artist of the Floating World</i>',b=[50,60,300,72]),dict(use[0],p=t,h=t,b=[50,90,330,102])]+[dict(x,b=[x['b'][0],x['b'][1]+60,x['b'][2],x['b'][3]+60]) for x in use]
        for j in H:
          k=S[j][0]
          if j!=i and k!=base and not(want is None and not base[1] and k[0]==base[0]) and k not in starts[paper]:
            starts[paper].add(k);extra.append((q,k,S[j][1],o));
      mk=marks_in(use) or q['marks'] or 20
      pm=[int(m) for x in use if isrow(x) for m in re.findall(r'\b(\d{1,2})\s*marks?\b',x['p'],re.I)];q['marks']=20 if 20 in pm or 40 in pm or sum(pm)==20 or not pm else q['marks'] or mk
      if len(pm)>1 and sum(pm)<=25 and 20 not in pm:q['marks']=sum(pm)
      q['body']='<div class="eq">'+render(use,marks=q['marks'],own=re.findall(r'(?<=\()\w(?=\)$)',q['source']),long=True)+'</div>'+o
      Q.append(q)
      for e in [e for e in extra if e[0] is q]:
        k=e[1];n=dict(q);n['source']=re.sub(r'\s*Q\d+(\(\w\))?$|\s*(Module [ABC] )?Question \w+$','',q['source'])+f' Q{k[0]}'+(f'({k[1]})' if k[1] else '');n['marks']=20
        n['id']=hashlib.sha1(('eng2'+n['source']+names[0]).encode()).hexdigest()[:12];n['body']='<div class="eq">'+render(e[2],marks=n['marks'],long=True)+'</div>'+o;n['_new']=1;Q.append(n)
    else:
      I=items_of(names);S=segs(I);
      num=re.search(r'Question (\d+)(?:\((\w)\))?',q['ref']);use=S[0][1]
      raw=[];[raw.extend(page_items(n)) for n in names[:1]]
      n=marks_in([x for x in raw if isrow(x) and not re.search(r'\b20\s*marks|section',x['p'],re.I)])
      z=[int(m[1]) for x in use[:14] if isrow(x) and not TH.match(x['p']) for m in [TAIL.search(x['p'])] if m and x['b'][2]>470 and 0<int(m[1])<=10]
      if q['marks']==20:q['marks']=None
      q['marks']=MARKS[q['id']] or None if q['id'] in MARKS else n or (z[0] if z else None) or q['marks'] or margin_marks(names[0])
      y=STIM.get(q['id'])
      if y:
        # the bank prints "Stimulus: Text n" under the question: what is above it is the question, nothing else
        st=[x for x in use if isrow(x) and x['pg'][0]==y[0] and x['b'][1]<y[1]]
        if ASK.search(' '.join(x['p'] for x in st)) and re.sub(r'b(\d+)-p(\d+)',r'\1-\2',y[0]) not in PO:
          for x in st:x['st']=1
      first=True
      for k,s in S[1:]:
        if num and k[0]!=int(num[1]) and not first:
          note.append((q['source'],q['ref'],k));s=[x for x in s if not isrow(x)] if len(' '.join(x.get('p','') for x in s))<400 else s
        use=use+s;first=False
      q['body']='<div class="eq">'+render(use,marks=q['marks'],own=re.findall(r'\d+|(?<=\()\w(?=\))',q['ref']))+'</div>'+o;Q.append(q)
  return Q,note
if __name__=='__main__':
  for f in os.listdir('pg'):
    if f.endswith('.json'):
      d=json.load(open('pg/'+f,encoding='utf-8'))
      if d['kind']=='text':
        for l in d['lines']:VOC.update(re.findall(r'[a-z]{2,}',l['t'].lower()))
  B=json.load(open('bank0.json',encoding='utf-8'));old={q['id'] for q in B['questions']}
  Q,note=convert(B['questions'])
  Q=[q for q in Q if q['id'][:5] not in NOQ]
  # a text printed in two questions, typed in one and scanned in the other: the typed copy serves both
  BL=re.compile(r'(<h4 class="eq-t"( data-o)?>)([^<]*</h4>)(.*?)(?=<h4|</div><details)',re.S);TY=collections.defaultdict(list);sw=0
  wd=lambda t:re.sub(r'\W+',' ',html.unescape(re.sub(r'<[^>]+>',' ',t))).lower().split()
  sr=lambda q:re.sub(r' (trial|HSC|mock).*','',q['source'])
  for q in Q:
    for m in BL.finditer(q['body']):
      if not m[2] and len(m[4])>200:TY[sr(q)].append((m[4],wd(m[4])))
  def typed(q):
    def f(m):
      global sw
      if not m[2]:return m[0]
      w=wd(m[4])
      for t,x in TY[sr(q)]:
        if len(w)>25 and abs(len(x)-len(w))<=max(6,.03*len(w)) and difflib.SequenceMatcher(None,x,w,False).ratio()>.955:SW.append(q['id']);return m[1].replace(' data-o','')+m[3]+t
      return m[1].replace(' data-o','')+m[3]+m[4]
    return f
  from nesa import E as NE
  i0=next(i for i,q in enumerate(Q) if q['id'].startswith('d5f0c'));src=Q[i0];tw=['b1-p0523','b1-p0524'];keep=[n for n in names_of(dict(src,body=src['body'].split('<details',1)[1])) if n not in tw]
  src['body']=src['body'].split('<details',1)[0]+orig(keep);k=next(i for i,q in enumerate(Q) if q['topic']!='Short answer');add=[]
  for a,t,b,c in NE:
    n=tw[1] if a[:4] in('2025','2026') else tw[0]
    add.append(dict(src,id=hashlib.sha1(('nesa'+a).encode()).hexdigest()[:12],topic='Extended response',subtopic='Texts and Human Experiences',marks=20,source='NESA '+a,ref='Extended response',shape='long',body='<div class="eq"><div class="eq-q">'+(f'<p><b>{t}</b></p>' if t else '')+f'<p>{b}</p>'+(f'<p>{c}</p>' if c else '')+'</div></div>'+orig([n])))
  Q[k:k]=add
  # the last few, found by comparing copies of one text
  TW=[('5c784','feet’. suddenly','feet’. It suddenly'),('5c784','learned on visit','learned on a visit'),('bec84','furious business and ','furious business and a '),('4a087','Murdoch, Newcastle,','Murdoch, Newcastle.'),('29697','ob take it Satan','oh take it Satan'),('3196e','thatfake','that fake')]
  for q in Q:
    for i,a,b in TW:
      if q['id'].startswith(i):
        if a not in q['body']:print('not found:',i,a)
        q['body']=q['body'].replace(a,b)
    if q['id'].startswith('d5f0c'):q['body']=re.sub(r'<p[^>]*>(?:<\w>)*Amanda Lohrey, .*?(?=</div><details)','',q['body'],flags=re.S)
    if q['id'].startswith('a3cc2'):q['body']=re.sub(r'<p[^>]*>(?:<\w>)*(?:Explain how the poet conveys the importance|How does the photographer convey).*?</p>','',q['body'])
  SW=[]
  for q in Q:q['body']=BL.sub(typed(q),q['body']).replace('<h4 class="eq-t" data-o>','<h4 class="eq-t">')
  print('typed copies used',len(SW))
  json.dump(DONE,open('trimmed.json','w'));print('pictures trimmed',len(DONE));json.dump(note,open('note.json','w'));json.dump({'second':sorted(set(second)),'odd':[list(x) for x in dict.fromkeys(map(tuple,odd))]},open('odd.json','w',encoding='utf-8'),ensure_ascii=False,indent=0);json.dump(sorted(set(added)),open('added.json','w',encoding='utf-8'),ensure_ascii=False);json.dump({k:sorted(set(v)) for k,v in used.items()},open('used.json','w'));json.dump(hidden,open('hidden.json','w',encoding='utf-8'),ensure_ascii=False,indent=0);new=[q for q in Q if q.pop('_new',0)]
  B['questions']=Q;out=sys.argv[1] if len(sys.argv)>1 else 'out.json'
  json.dump(B,open(out,'w',encoding='utf-8'),ensure_ascii=False,separators=(',',':'))
  json.dump(drops.most_common(),open('drops.json','w',encoding='utf-8'),ensure_ascii=False,indent=0)
  print(len(Q),'new',len(new),'no marks',sum(not q['marks'] for q in Q),'dup ids',len(Q)-len({q['id'] for q in Q}),'other-q heads in SAQ',len(note),os.path.getsize(out)//1024,'KB')
