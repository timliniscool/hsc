"""Cuts the theory notes' TikZ diagrams out of the compiled PDF (no LaTeX needed): physics/fig/tikz-<name>.png.
Each diagram is matched, in reading order, to a drawn region by its labels (the TikZ source's text vs the words inside).
python tools/physics-theory-figs.py "<Cognito theory folder>" """
import sys, os, re, warnings; warnings.filterwarnings('ignore')
import fitz
src = sys.argv[1]; out = os.path.join(os.path.dirname(__file__), '..', 'physics', 'fig')
tex = open(os.path.join(src, 'Cognito HSC Physics - Homework Theory.tex'), encoding='utf-8').read()
names = re.findall(r'\\input\{tikz/([^}]*)\}', tex)
def labels(n):
    t = open(os.path.join(src, 'tikz', n + '.tex'), encoding='utf-8').read()
    ws = set()
    for m in re.findall(r'node[^{;]*\{((?:[^{}]|\{[^{}]*\})*)\}', t):
        m = re.sub(r'\\[a-zA-Z]+|[${}^_\\]', ' ', m)
        ws |= {w.lower() for w in re.findall(r'[A-Za-z]{3,}|\d+(?:\.\d+)?', m)}
    return ws
doc = fitz.open(os.path.join(src, 'Cognito HSC Physics - Homework Theory.pdf'))
regions = []
for pn, p in enumerate(doc):
    rs = [fitz.Rect(g['rect']) for g in p.get_drawings() if g['rect'].width >= 1 or g['rect'].height >= 1]
    cl = []
    for r in rs:
        r = r + (-6, -6, 6, 6)
        for c in [c for c in cl if c.intersects(r)]: cl.remove(c); r |= c
        cl.append(r)
    merged = True
    while merged:
        merged = False
        for i in range(len(cl)):
            for j in range(i + 1, len(cl)):
                if cl[i].intersects(cl[j]): cl[i] |= cl[j]; del cl[j]; merged = True; break
            if merged: break
    words = p.get_text('words')
    lines = [fitz.Rect(l['bbox']) for b in p.get_text('dict')['blocks'] for l in b.get('lines', [])]
    for c in sorted(cl, key=lambda c: (round(c.y0 / 24), c.x0)):
        if c.height <= 36 or c.width <= 50: continue
        box = fitz.Rect(c); near = c + (-14, -14, 14, 14)
        # labels: whole lines that touch the drawing (so none is clipped), but never a line of body text (long)
        for l in lines:
            if l.intersects(near) and l.width < 200 and not (l.y1 < c.y0 - 2 and l.width > 120): box |= l
        inside = [w for w in words if fitz.Rect(w[:4]).intersects(box)]
        regions.append((pn, box, {re.sub(r'\W', '', w[4]).lower() for w in inside}, len(inside)))
# the best order-keeping match of diagrams to regions (dynamic programming): label overlap scores most; a diagram
# with maths-only labels may take a region with few words (not a table)
Ls = [labels(n) for n in names]; N, M = len(names), len(regions)
def score(i, j):
    L, R = Ls[i], regions[j]
    if L:
        s = len(L & R[2]) / len(L)
        return s if s > 0 else (0.05 if R[3] <= 24 else -1)
    return 0.3 if R[3] <= 24 else -1
NEG = -1e9; dp = [[0.0] * (M + 1) for _ in range(N + 1)]; bt = [[0] * (M + 1) for _ in range(N + 1)]
for i in range(1, N + 1): dp[i][0] = dp[i - 1][0] - 0.2; bt[i][0] = 1
for i in range(1, N + 1):
    for j in range(1, M + 1):
        c = [(dp[i - 1][j - 1] + score(i - 1, j - 1), 0), (dp[i][j - 1], 2), (dp[i - 1][j] - 0.2, 1)]
        dp[i][j], bt[i][j] = max(c)
pairs = {}; i, j = N, M
while i > 0 and j >= 0:
    m = bt[i][j]
    if j == 0 or m == 1: i -= 1
    elif m == 2: j -= 1
    else:
        if score(i - 1, j - 1) > 0: pairs[i - 1] = j - 1
        i -= 1; j -= 1
# a diagram as vector SVG: everything outside it is redacted away, then the page is cropped to it
def svg(pn, box, dest):
    nd = fitz.open(); nd.insert_pdf(doc, from_page=pn, to_page=pn); pg = nd[0]; R = pg.rect; box = box & R
    for r in (fitz.Rect(R.x0, R.y0, R.x1, box.y0), fitz.Rect(R.x0, box.y1, R.x1, R.y1), fitz.Rect(R.x0, box.y0, box.x0, box.y1), fitz.Rect(box.x1, box.y0, R.x1, box.y1)):
        if r.width > 0 and r.height > 0: pg.add_redact_annot(r)
    pg.apply_redactions(images=0, graphics=1, text=0); pg.set_cropbox(box)
    open(dest, 'w', encoding='utf-8').write(pg.get_svg_image(text_as_path=True))
made = 0; miss = []
for i, n in enumerate(names):
    if i not in pairs: miss.append(n); continue
    pn, box = regions[pairs[i]][0], regions[pairs[i]][1]
    svg(pn, box + (-4, -4, 4, 4), os.path.join(out, 'tikz-' + n + '.svg')); made += 1
print(len(names), 'diagrams', made, 'cut', 'unmatched', len(miss), miss[:10])
