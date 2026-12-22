"""python tools/sci/bank-figs.py <Problems .tex> <bio|chem> <work folder>: the question bank's TikZ drawings to <subject>/fig/<name>.svg, 80 at a time"""
import sys, re, os, glob
sys.path.insert(0, os.path.dirname(__file__)); import texfigs
src, sub, work = sys.argv[1:4]; t = open(src, encoding='utf-8').read(); p = t.index('\\begin{document}'); pre = re.sub(r'% diagram size log\n\\makeatletter.*?\\makeatother\n', '', t[:p], flags=re.S)
names = list(dict.fromkeys(re.findall(r'\\input\{fig/([^}]*)\.tikz(?:\.tex)?\}', t[p:]))); o = os.path.join(os.path.dirname(__file__), '..', '..', sub, 'fig'); os.makedirs(o, exist_ok=True)
F = os.path.join(os.path.dirname(src), 'fig'); names = [n for n in names if not os.path.exists(os.path.join(o, n + '.svg'))]; print(len(names), 'to draw', flush=True); tot = 0; fail = []
for i in range(0, len(names), 80):
    part = [(n, open(os.path.join(F, n + '.tikz.tex'), encoding='utf-8').read().split('\n', 1)[-1] if open(os.path.join(F, n + '.tikz.tex'), encoding='utf-8').read().startswith('%') else open(os.path.join(F, n + '.tikz.tex'), encoding='utf-8').read()) for n in names[i:i + 80]]
    out, bad = texfigs.run(pre, part, work, f'{sub}{i}'); fail += bad
    for n, s in out.items(): open(os.path.join(o, n + '.svg'), 'w', encoding='utf-8', newline='\n').write(s); tot += len(s)
    print(i + len(part), len(out), 'drawn', tot // 1024, 'KB', 'failed', bad, flush=True)
print('done; failed', len(fail), fail)
