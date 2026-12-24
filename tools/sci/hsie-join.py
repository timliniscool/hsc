"""python tools/sci/hsie-join.py <HSIE/tex folder of the books> <the books' working folder> <out folder>
The HSIE books come as many files (one for each topic, essay and set of notes). This puts them together again, a few whole books for each subject, as
tools/hsie.cjs and hsie-figs.py read them. No word is changed. The marking criteria that several History questions share are missing from
the separate files, so they are taken from the whole book in the working folder."""
import sys, re, os, glob, shutil
SRC, WF, OUT = sys.argv[1:4]
rd = lambda p: open(p, encoding='utf-8').read().replace('\r\n', '\n')
def cut(p):
    s = rd(p); i = s.index('\\begin{document}'); return s[:i], s[i + 16:s.rindex('\\end{document}')]
def put(folder, name, pre, body):
    os.makedirs(os.path.join(OUT, folder), exist_ok=True); open(os.path.join(OUT, folder, name), 'w', encoding='utf-8', newline='\n').write(pre + '\\begin{document}\n\\mainmatter\n' + body + '\n\\end{document}\n')
def tex(d): return sorted(glob.glob(glob.escape(d) + '/**/*.tex', recursive=True))
num = lambda s: [int(x) if x.isdigit() else x.lower() for x in re.split(r'(\d+)', s)]
def figs(folder, d):
    o = os.path.join(OUT, folder, 'fig'); os.makedirs(o, exist_ok=True); n = 0
    for r, ds, fs in os.walk(d):
        for f in fs:
            if re.search(r'\.(png|jpe?g|webp)$|\.tikz\.tex$', f, re.I):
                q = os.path.join(o, f)
                if not os.path.exists(q): shutil.copy2(os.path.join(r, f), q); n += 1
    return n
clean = lambda b: re.sub(r'\\clearpage\\section\*\{Answers to the summaries\}\s*\{\\raggedright\\printanswers\\par\}', '', b)
def shelf(folder, name, groups):  # groups: [(chapter, [files])]
    pre = None; out = []
    for ch, files in groups:
        if not files: continue
        out.append('\\chapter{%s}' % ch)
        for f in files: p, b = cut(f); pre = pre or p; out.append(re.sub(r'\\sectionmark\{(?:[^{}]|\{[^{}]*\})*\}', '', b))
    if pre: put(folder, name, pre, '\n\n'.join(out))
    return sum(len(f) for _, f in groups)
ORDER = {'Legal Studies': ['Whole course', 'Crime', 'Human rights', 'Consumers', 'Global environmental protection', 'Family', 'Indigenous peoples', 'Shelter', 'Workplace', 'World order'],
         'Economics': ['Whole course', 'The Global Economy', "Australia's Place in the Global Economy", 'Economic Issues', 'Economic Policies and Management'], 'Business Studies': ['Whole course', 'Operations', 'Marketing', 'Finance', 'Human Resources']}
for sub, order in ORDER.items():
    d = os.path.join(SRC, sub); q = os.path.join(d, 'Questions', sub + ' questions.tex'); os.makedirs(os.path.join(OUT, sub), exist_ok=True); shutil.copy2(q, os.path.join(OUT, sub, 'Problems in HSC %s.tex' % sub))
    th = sorted(glob.glob(d + '/Theory notes/*.tex'), key=lambda p: num(os.path.basename(p))); parts = [cut(f) for f in th]; put(sub, 'HSC %s Notes - Full Syllabus.tex' % sub, parts[0][0], '\n\n'.join(clean(b) for _, b in parts))
    n = {}
    for k, name in (('Essays', 'Exemplar Essays'), ('Notes', 'Notes Library')):
        g = {}
        for f in tex(os.path.join(d, k)): g.setdefault(os.path.relpath(f, os.path.join(d, k)).split(os.sep)[0], []).append(f)
        n[k] = shelf(sub, 'HSC %s %s.tex' % (sub, name), [(c, sorted(g[c], key=lambda p: num(os.path.basename(p)))) for c in sorted(g, key=lambda c: (order.index(c) if c in order else 50, c))])
    print(sub, len(th), 'theory files,', n, 'pictures', figs(sub, d))
# History: three courses and a school's Year 11 practice
H = os.path.join(SRC, 'History'); PART = {'Ancient History': 'Ancient', 'Modern History': 'Modern', 'History Extension': 'Extension'}
SEC = ['Whole course', 'Core', 'Constructing History', 'Societies', 'National Studies', 'Personalities', 'Peace and Conflict', 'Historical Periods', 'Change in the Modern World', 'Case studies', 'History Project']
def rank(p, course):
    r = os.path.relpath(p, os.path.join(H, course)).split(os.sep); return (90 if 'Former' in r[0] else SEC.index(r[0]) if r[0] in SEC else 40, num(r[0]), num(os.sep.join(r[1:])))
Q, SOL, pre = [], [], None
for course in ['Ancient History', 'Modern History', 'History Extension', 'Year 11 practice (one school)']:
    Q.append('\\part{%s}' % course)
    for f in sorted([f for f in tex(os.path.join(H, course)) if os.path.basename(f) == 'Questions.tex'], key=lambda p: int(re.search(r'\\begin\{(?:written)?problem\}\{(\d+)\}', rd(p))[1])):  # the whole book's order: its numbers run on
        p, b = cut(f); pre = pre or p; i = b.find('\\hypertarget{s:'); j = b.rfind('\\section*{Solutions}', 0, i) if i > 0 else len(b); Q.append(b[:j].replace('\\clearpage', '')); SOL.append(b[j:].replace('\\section*{Solutions}', ''))
book = rd(os.path.join(WF, 'History', 'Problems in HSC History (with AI questions).tex')); i = book.index('\\chapter{Shared marking criteria}'); m = re.search(r'\\chapter\*?\{|\\end\{document\}', book[i + 10:]); shared = book[i:i + 10 + m.start()]
put('History', 'Problems in HSC History.tex', pre, '\n'.join(Q) + '\n\\chapter{Solutions}\n' + '\n'.join(SOL) + '\n' + shared)
print('History questions', sum(x.count('\\begin{problem}') + x.count('\\begin{writtenproblem}') for x in Q), 'shared criteria', shared.count('\\hypertarget{cr:'))
for course, short in PART.items():
    d = os.path.join(H, course); T = sorted([f for f in tex(d) if os.path.basename(f) == 'Theory notes.tex'], key=lambda p: int((re.search(r'\\setcounter\{chapter\}\{(\d+)\}', rd(p)) or [0, 99])[1])); P = [cut(f) for f in T]
    body = '\n\n'.join(re.sub(r'(?<!\\)%.*', '', clean(b)).replace('\\section*{', '\\subsection*{') for _, b in P); put('History', 'HSC %s History Notes - Full Syllabus.tex' % short, P[0][0], body)
    R = {}
    for k, name in (('Essays', 'Exemplar Essays'), ('Notes', 'Notes Library')):
        g = []
        for f in tex(d):
            r = os.path.relpath(f, d).split(os.sep)
            if os.path.basename(f) in ('Questions.tex', 'Theory notes.tex') or (k == 'Essays') != ('Essays' in r[:-1]): continue
            c = r[-3] if len(r) > 2 else 'Analysing sources'; c = c.replace(' - ', ' -- ') if len(r) > 2 else c
            h = next((x for x in g if x[0] == c), None)
            if not h: h = (c, []); g.append(h)
            h[1].append(f)
        g.sort(key=lambda x: (0 if x[0] == 'Analysing sources' else 1, rank(x[1][0], course))); R[k] = shelf('History', 'HSC %s History %s.tex' % (short, name), g)
    print(course, len(T), 'theory files', R)
f = os.path.join(H, 'Source Analysis Table.tex')
print('History pictures', figs('History', H))
