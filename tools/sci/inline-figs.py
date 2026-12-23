"""python tools/sci/inline-figs.py <Problems .tex> chem <work folder>: draws the formulas tools/sci-bank.cjs found in the running text (run that first,
then this, then that again)"""
import sys, re, os, json, tempfile
sys.path.insert(0, os.path.dirname(__file__)); import texfigs
src, sub, work = sys.argv[1:4]; t = open(src, encoding='utf-8').read(); pre = re.sub(r'% diagram size log\n\\makeatletter.*?\\makeatother\n', '', t[:t.index('\\begin{document}')], flags=re.S)
F = json.load(open(os.path.join(tempfile.gettempdir(), f'inline-{sub}.json'), encoding='utf-8')); o = os.path.join(os.path.dirname(__file__), '..', '..', sub, 'fig'); n = 0; bad = []
for i in range(0, len(F), 80):
    out, b = texfigs.run(pre, [(a, x) for a, x in F[i:i + 80]], work, f'{sub}in{i}'); bad += b
    for k, s in out.items(): open(os.path.join(o, k + '.svg'), 'w', encoding='utf-8', newline='\n').write(s); n += 1
print(len(F), 'asked', n, 'drawn', 'failed', bad)
