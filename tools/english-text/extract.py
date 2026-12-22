"""Step 1 of the English text: reads every source page into pg/<batch>-<page>.json (the PDF's own text where it has any, else OCR).
Work in a folder holding src/batch-N-source-pages.pdf, then: python extract.py   (needs PyMuPDF, Pillow, numpy and Tesseract)"""
import fitz,re,json,os,sys,subprocess,io,csv,warnings
from concurrent.futures import ProcessPoolExecutor
warnings.filterwarnings('ignore')
from PIL import Image,ImageDraw
import numpy as np
os.environ['OMP_THREAD_LIMIT']='1'
def lab(t):return re.search(r'Source PDF page|Original stimulus|original question|\|\s*(PAPER|Paper)|\b(trial|HSC)\s*\||VERBATIM BANK|^NESA\s+.*HSC.*PAPER',t)
def page(a):
  b,k=a;out=f'pg/{b}-{k:04d}.json'
  if os.path.exists(out):return
  d=fitz.open(f'src/batch-{b}-source-pages.pdf');p=d[k-1];W,H=p.rect.width,p.rect.height
  lines=[];mask=[];top=0
  for bl in p.get_text('dict',flags=fitz.TEXT_PRESERVE_LIGATURES|fitz.TEXT_PRESERVE_WHITESPACE)['blocks']:
    if bl['type']:continue
    for l in bl['lines']:
      t=''.join(s['text'] for s in l['spans'])
      if not t.strip():continue
      x0,y0,x1,y1=l['bbox']
      if y0>H*.955 or (y0<H*.3 and lab(t)):
        if y0<H*.3:top=max(top,y1)
        continue
      if re.match(r'\s*Stimulus\s*:',t):mask.append((x0,y0,x1,y1));continue
      if y1<0 or x1<0:continue
      sp=[[s['text'],bool(s['flags']&16) or 'Bold' in s['font'],bool(s['flags']&2) or 'Ital' in s['font'],s['size'],bool(s['flags']&1)] for s in l['spans']]
      lines.append({'t':t,'b':[x0,y0,x1,y1],'s':sp,'c':100})
  if top:lines=[l for l in lines if l['b'][1]>=top-1 or l['b'][3]>top+2]
  im=[list(i['bbox']) for i in p.get_image_info() if abs(fitz.Rect(i['bbox']).get_area())>.02*W*H]
  big=max((abs(fitz.Rect(i).get_area())/(W*H) for i in im),default=0)
  n=sum(len(l['t']) for l in lines);kind='text'
  mix=im and not(n<350 or big>.45)
  if im:
    # a scan (or a page with pictures): read it
    z=300/72;pix=p.get_pixmap(matrix=fitz.Matrix(z,z));g=Image.frombytes('RGB',(pix.width,pix.height),pix.samples).convert('L')
    dr=ImageDraw.Draw(g);dr.rectangle([0,int(g.height*.955),g.width,g.height],fill=255)
    if top:dr.rectangle([0,0,g.width,int((top+3)*z)],fill=255)
    for m in mask:dr.rectangle([m[0]*z-6,m[1]*z-6,m[2]*z+6,m[3]*z+6],fill=255)
    f=f'pg/t{b}-{k}.png';g.save(f)
    r=subprocess.run(['C:/Program Files/Tesseract-OCR/tesseract.exe',f,'-','--dpi','300','--psm','3','tsv'],capture_output=True);tsv=r.stdout.decode('utf-8','replace')
    L={}
    for row in csv.reader(io.StringIO(tsv),delimiter='\t',quoting=csv.QUOTE_NONE):
      if len(row)<12 or row[0]!='5' or not row[11].strip():continue
      key=(row[2],row[3],row[4]);x,y,w,h=map(int,row[6:10]);L.setdefault(key,[]).append((row[11],float(row[10]),x,y,x+w,y+h))
    ol=[]
    for key,ws in L.items():
      c=sum(w[1]*len(w[0]) for w in ws)/sum(len(w[0]) for w in ws)
      ol.append({'t':' '.join(w[0] for w in ws),'b':[min(w[2] for w in ws)/z,min(w[3] for w in ws)/z,max(w[4] for w in ws)/z,max(w[5] for w in ws)/z],'c':c,'p':key[0]+'.'+key[1],'w':[[w[0],round(w[1])] for w in ws]})
    # what is drawn but isn't read text: a picture
    good=[l for l in ol if l['c']>=55 and re.search(r'\w',l['t'])]
    a=np.array(g)<200
    for l in good:
      x0,y0,x1,y1=[int(v*z) for v in l['b']];a[max(0,y0-8):y1+8,max(0,x0-12):x1+12]=False
    q=24;hh,ww=a.shape[0]//q,a.shape[1]//q;cell=a[:hh*q,:ww*q].reshape(hh,q,ww,q).mean((1,3))>.06
    # regions of dark cells, joined
    seen=np.zeros_like(cell);regs=[]
    for i in range(hh):
      for j in range(ww):
        if cell[i,j] and not seen[i,j]:
          st=[(i,j)];seen[i,j]=1;c=[]
          while st:
            y,x=st.pop();c.append((y,x))
            for dy in(-2,-1,0,1,2):
              for dx in(-2,-1,0,1,2):
                u,v=y+dy,x+dx
                if 0<=u<hh and 0<=v<ww and cell[u,v] and not seen[u,v]:seen[u,v]=1;st.append((u,v))
          ys=[t[0] for t in c];xs=[t[1] for t in c];r=[min(xs)*q/z,min(ys)*q/z,(max(xs)+1)*q/z,(max(ys)+1)*q/z]
          if (r[2]-r[0])>70 and (r[3]-r[1])>50 and len(c)>40:regs.append(r+[len(c)])
    os.remove(f);kind='ocr';native=lines;lines=good
    if mix:
      # real text around pasted-in scans: the text is kept, only the scans are read
      ins=lambda b:any(r[0]-2<(b[0]+b[2])/2<r[2]+2 and r[1]-2<(b[1]+b[3])/2<r[3]+2 for r in im)
      kind='mix';lines=[l for l in native if not ins(l['b'])]+[l for l in good if ins(l['b'])];regs=[r for r in regs if ins(r)]
    json.dump({'kind':kind,'W':W,'H':H,'lines':lines,'native':native,'im':im,'regs':regs,'top':top,'bad':[l['t'] for l in ol if l not in good]},open(out,'w',encoding='utf-8'),ensure_ascii=False);return
  json.dump({'kind':kind,'W':W,'H':H,'lines':lines,'im':im,'regs':[],'top':top},open(out,'w',encoding='utf-8'),ensure_ascii=False)
if __name__=='__main__':
  import time;t=time.time()
  jobs=[(b,k+1) for b in(1,2,3) for k in range(len(fitz.open(f'src/batch-{b}-source-pages.pdf')))]
  with ProcessPoolExecutor(2) as ex:
    for i,_ in enumerate(ex.map(page,jobs,chunksize=4)):
      if i%200==0:print(i,round(time.time()-t),flush=True)
  print('done',len(jobs),round(time.time()-t))
