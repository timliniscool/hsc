"""Step 1b: every scanned page again, keeping where each word stands (wd/<batch>-<page>.json), so columns can be told apart."""
import fitz,json,os,subprocess,io,csv,sys,time,glob
from concurrent.futures import ProcessPoolExecutor
from PIL import Image,ImageDraw
os.environ['OMP_THREAD_LIMIT']='1'
def page(k):
  out=f'wd/{k}.json'
  if os.path.exists(out):return
  b,n=k.split('-');d=json.load(open(f'pg/{k}.json',encoding='utf-8'));p=fitz.open(f'src/batch-{b}-source-pages.pdf')[int(n)-1];z=300/72
  x=p.get_pixmap(matrix=fitz.Matrix(z,z));g=Image.frombytes('RGB',(x.width,x.height),x.samples).convert('L');dr=ImageDraw.Draw(g)
  dr.rectangle([0,int(g.height*.955),g.width,g.height],fill=255)
  if d['top']:dr.rectangle([0,0,g.width,int((d['top']+3)*z)],fill=255)
  f=f'wd/t{k}.png';g.save(f)
  r=subprocess.run(['C:/Program Files/Tesseract-OCR/tesseract.exe',f,'-','--dpi','300','--psm','3','tsv'],capture_output=True,creationflags=0x4000);os.remove(f);W=[]
  for q in csv.reader(io.StringIO(r.stdout.decode('utf-8','replace')),delimiter='\t',quoting=csv.QUOTE_NONE):
    if len(q)<12 or q[0]!='5' or not q[11].strip():continue
    X,Y,w,h=map(int,q[6:10]);W.append([q[11],round(float(q[10])),round(X/z,1),round(Y/z,1),round((X+w)/z,1),round((Y+h)/z,1),f'{q[2]}.{q[3]}.{q[4]}'])
  json.dump(W,open(out,'w',encoding='utf-8'),ensure_ascii=False)
if __name__=='__main__':
  os.makedirs('wd',exist_ok=True);import re
  used=set(re.findall(r'b(\d+)-p(\d+)',open('bank0.json',encoding='utf-8').read()));K=[f'{a}-{b}' for a,b in sorted(used)]
  K=[k for k in K if json.load(open(f'pg/{k}.json',encoding='utf-8'))['kind']!='text'];t=time.time()
  with ProcessPoolExecutor(5) as ex:
    for i,_ in enumerate(ex.map(page,K,chunksize=3)):
      if i%150==0:print(i,round(time.time()-t),flush=True)
  print('done',len(K),round(time.time()-t))
