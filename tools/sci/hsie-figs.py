"""python tools/sci/hsie-figs.py <upload folder> <the books' working folder> <work folder> [subject]
The pictures of the HSIE books (Legal Studies, Economics, Business Studies, History) to <subject>/fig: photos as webp, at most 1300 px wide,
and drawings as svg. The question books name some drawings by file (fig/x.tikz.tex); those come from the working folder."""
import sys, re, os, glob, hashlib
from PIL import Image
sys.path.insert(0, os.path.dirname(__file__)); import texfigs
UP, WF, WORK = sys.argv[1:4]; ONLY = sys.argv[4:]
R = os.path.join(os.path.dirname(__file__), '..', '..')
SUB = {'legal': 'Legal Studies', 'economics': 'Economics', 'business': 'Business Studies', 'history': 'History'}
idx = {}
for r, d, fs in os.walk(WF):
    for f in fs:
        if f.endswith('.tikz.tex'): idx.setdefault(f, os.path.join(r, f))
for sub, folder in SUB.items():
    if ONLY and sub not in ONLY: continue
    o = os.path.join(R, sub, 'fig'); os.makedirs(o, exist_ok=True); n = b = 0; miss = []
    book = open(glob.glob(os.path.join(UP, folder, 'Problems*.tex'))[0], encoding='utf-8').read()
    notes = [open(f, encoding='utf-8').read() for f in sorted(glob.glob(os.path.join(UP, folder, '*Full Syllabus.tex')))]
    for f in dict.fromkeys(re.findall(r'\{fig/([^}]*\.(?:png|jpe?g))\}', book + ''.join(notes))):
        p = os.path.join(UP, folder, 'fig', f); q = os.path.join(o, re.sub(r'\.[a-z]+$', '', f, flags=re.I) + '.webp')
        if not os.path.exists(p): miss.append(f); continue
        if not os.path.exists(q):
            im = Image.open(p); im = im.convert('RGBA') if im.mode in ('P', 'LA', 'RGBA') else im.convert('RGB')
            if im.mode == 'RGBA': w = Image.new('RGB', im.size, 'white'); w.paste(im, mask=im.split()[3]); im = w
            if im.width > 1300: im = im.resize((1300, round(im.height * 1300 / im.width)), Image.LANCZOS)
            im.save(q, 'WEBP', quality=76, method=4)
        n += 1; b += os.path.getsize(q)
    print(sub, n, 'photos', b // 1024, 'KB, missing', miss[:6], flush=True)
    pre = book[:book.index('\\begin{document}')]; figs = []
    for f in dict.fromkeys(re.findall(r'\\input\{fig/([^}]*\.tikz\.tex)\}', book)):
        k = f[:-len('.tikz.tex')]
        if f not in idx: print('  no drawing', f); continue
        if not os.path.exists(os.path.join(o, k + '.svg')): figs.append((k, '\\hsize=14cm\\linewidth=14cm ' + open(idx[f], encoding='utf-8').read().strip()))
    jobs = [(pre, figs, 'b')]
    for i, t in enumerate(notes):
        figs = []
        for x in re.findall(r'\\begin\{theoryfig\}(.*?)\\end\{theoryfig\}', t, flags=re.S):
            k = 'n-' + hashlib.sha1(x.strip().encode()).hexdigest()[:10]
            if not os.path.exists(os.path.join(o, k + '.svg')): figs.append((k, '\\hsize=16cm\\linewidth=16cm\\textwidth=16cm ' + x.strip()))
        jobs.append((t[:t.index('\\begin{document}')], figs, 'n%d' % i))
    for f in glob.glob(os.path.join(UP, folder, '*Essays.tex')) + glob.glob(os.path.join(UP, folder, '*Library.tex')):
        t = open(f, encoding='utf-8').read(); figs = []
        for x in re.findall(r'\\begin\{tikzpicture\}.*?\\end\{tikzpicture\}', t, flags=re.S):
            k = 'n-' + hashlib.sha1(x.strip().encode()).hexdigest()[:10]
            if not os.path.exists(os.path.join(o, k + '.svg')): figs.append((k, x.strip()))
        jobs.append((t[:t.index('\\begin{document}')], figs, 'e'))
    for pre, figs, tag in jobs:
        if not figs: continue
        pre = pre.replace('\\usepackage{framed}', '\\def\\MakeFramed#1{}\\def\\endMakeFramed{}\\def\\FrameRestore{}\\def\\FrameCommand{}')  # only the page needs it, not a drawing
        pre = re.sub(r'\\AtBeginDocument\{\\immediate\\openout\\ansfile[^\n]*\}', '', pre)
        out, bad = texfigs.run(pre, figs, os.path.join(WORK, sub), sub + tag)
        for k, s in out.items(): open(os.path.join(o, k + '.svg'), 'w', encoding='utf-8', newline='\n').write(s)
        print(sub, tag, len(figs), 'drawings,', len(out), 'done,', sum(map(len, out.values())) // 1024, 'KB, failed', bad[:4], flush=True)
