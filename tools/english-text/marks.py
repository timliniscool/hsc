"""marks of every short answer, read from the question's own box (above the bank's 'Stimulus:' label)"""
import json,re,warnings,sys
warnings.filterwarnings('ignore')
import fitz
from concurrent.futures import ProcessPoolExecutor
sys.stdout.reconfigure(encoding='utf8')
def go(a):
  i,b,n=a;p=fitz.open(f'src/batch-{b}-source-pages.pdf')[int(n)-1];top=json.load(open(f'pg/{b}-{n}.json',encoding='utf8'))['top'];Y=None;L=[]
  for bl in p.get_text('dict')['blocks']:
    for l in bl.get('lines',[]):
      t=''.join(s['text'] for s in l['spans']);
      if re.match(r'\s*Stimulus\s*:',t) and Y is None:Y=l['bbox'][1]
      L.append((l['bbox'],t))
  W=json.load(open(f'wd/{b}-{n}.json',encoding='utf8'));H=Y or 0;r=None
  if not Y:return i,None,0,None
  ln={}
  for w in W:
    if w[3]<Y:ln.setdefault(w[6],[]).append(w)
  T=[' '.join(x[0] for x in v) for v in ln.values()];full='\n'.join(T)
  m=[int(x) for x in re.findall(r'\(?\b(\d{1,2})\s*marks?\b',full,re.I)]
  S={(int(w[0]),round(w[2])) for w in W if re.fullmatch(r'\d{1,2}',w[0]) and w[2]>375 and top<w[3]<Y+3}
  for q,t in L:
    if re.fullmatch(r'\s*\d{1,2}\s*',t) and q[0]>375 and top<q[1]<Y+3:
      x=p.get_pixmap(clip=fitz.Rect(q),colorspace=fitz.csGRAY,matrix=fitz.Matrix(2,2)).samples
      if x and max(x)-min(x)>90:S.add((int(t),round(q[0])))
  s={v for v,_ in S if 0<v<=10}
  if m and m[0]<=10:r=m[0]
  elif len(s)==1:r=s.pop()
  return i,r,(m,sorted(S)),(f'b{b}-p{n}',Y)
if __name__=='__main__':
  Q=json.load(open('out.json',encoding='utf8'))['questions'];J=[]
  for q in Q:
    if q['topic']=='Short answer':b,n=re.search(r'fig/b(\d)-p(\d+)\.webp',q['body'].split('<details')[1]).groups();J.append((q['id'],b,n))
  with ProcessPoolExecutor(4) as ex:R=list(ex.map(go,J,chunksize=20))
  by={q['id']:q for q in Q};M={}
  for i,r,w,_ in R:
    if r:M[i]=r
    if r and r!=by[i]['marks']:print('CHG',i[:5],by[i]['marks'],'->',r,w)
    elif not r and w and (len(w[1])>1 or not by[i]['marks']):print('??',i[:5],by[i]['marks'],w)
  for k,v in {'047ab':4,'20053':5,'f3556':7,'9be5d':3,'7c857':4,'8cf4d':4,'8df0d':5,'df004':4,'e1612':4,'d9942':6,'29697':6,'db323':6,'b161e':2,'0f217':8,'8d46d':5,'46926':3,'2b0fd':4,'95ecb':7,'c4dab':5,'af7eb':0,'20e43':0,'9d50c':0,'3ce06':0}.items():
    M[next(i for i in by if i.startswith(k))]=v
  json.dump({i:y for i,_,_,y in R if y},open('stim.json','w'))
  json.dump(M,open('marks.json','w'));print(len(M),'read; none',sum(not(M.get(i) or by[i]['marks']) for i,_,_,_ in R))
