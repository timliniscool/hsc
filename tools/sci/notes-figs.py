"""python tools/sci/notes-figs.py <notes .tex> <chem|bio> <work folder>: every \\defig picture of the notes to <subject>/fig/<name>.svg"""
import sys, re, os
sys.path.insert(0, os.path.dirname(__file__)); import texfigs
src, sub, work = sys.argv[1:4]; t = open(src, encoding='utf-8').read(); pre = t[:t.index('\\begin{document}')]
names = [n for n in dict.fromkeys(re.findall(r'\\defig\{([^}]*)\}', pre))]
o = os.path.join(os.path.dirname(__file__), '..', '..', sub, 'fig'); os.makedirs(o, exist_ok=True)
pre = re.sub(r'(\\defig\{c-irtab\}\{\\small)\\begin\{longtable\}(.*?)\\end\{longtable\}', lambda m: m[1] + '\\begin{tabular}' + m[2] + '\\end{tabular}', pre, flags=re.S)  # one picture: a plain table
out, bad = texfigs.run(pre, [(n, '\\hsize=15cm\\linewidth=15cm\\usefig{' + n + '}' if n == 'c-irtab' else '\\usefig{' + n + '}') for n in names if not os.path.exists(os.path.join(o, n + '.svg'))], work, sub, cwd=os.path.dirname(src))
for n, s in out.items(): open(os.path.join(o, n + '.svg'), 'w', encoding='utf-8', newline='\n').write(s)
print(sub, len(names), 'pictures,', len(out), 'drawn,', sum(map(len, out.values())) // 1024, 'KB', 'failed', bad)
