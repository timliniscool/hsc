import json,os,re,sys,warnings
warnings.filterwarnings('ignore')
import fitz
from concurrent.futures import ProcessPoolExecutor
def go(k):
  f=f'png/{k}.png'
  if os.path.exists(f) or os.path.exists(f'wo/{k}.json'):return
  b,n=k.split('-');p=fitz.open(f'src/batch-{b}-source-pages.pdf')[int(n)-1];p.get_pixmap(matrix=fitz.Matrix(250/72,250/72),colorspace=fitz.csGRAY).save(f)
if __name__=='__main__':
  K=[f'{a}-{b}' for a,b in sorted(set(re.findall(r'b(\d+)-p(\d+)',open('bank0.json',encoding='utf-8').read())))]
  K=[k for k in K if json.load(open(f'pg/{k}.json',encoding='utf-8'))['kind']!='text']
  with ProcessPoolExecutor(3) as ex:list(ex.map(go,K,chunksize=8))
  print(len(os.listdir('png')))
