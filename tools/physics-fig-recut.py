"""Recuts theory diagrams whose automatic crop went wrong (part of the figure missing, or a heading or a line of text
caught in it). Each figure is found by the text just before and just after it in the Cognito notes: everything drawn
between the two on the PDF page (strokes, fills, shadings, images and labels) is cut out as vector SVG, as
tools/physics-theory-figs.py does. Run tools/physics-fig-colour.py afterwards.
python tools/physics-fig-recut.py "<Problems in HSC Physics folder>" t196_11 t196_12 ..."""
import fitz, os, re, sys

SRC, NAMES = sys.argv[1], sys.argv[2:]
TEX = open(os.path.join(SRC, 'Cognito theory', 'Cognito HSC Physics - Homework Theory.tex'), encoding='utf-8').read()
doc = fitz.open(os.path.join(SRC, 'Cognito theory', 'Cognito HSC Physics - Homework Theory.pdf'))
OUT = os.environ.get('RECUT_OUT') or os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'physics', 'fig')

def plain(s):
    s = re.sub(r'\\(begin|end)\{[^}]*\}(\[[^\]]*\])?', ' ', s)
    s = re.sub(r'\$[^$]*\$|\\\(.*?\\\)|\\\[.*?\\\]', ' ', s)
    for _ in range(3): s = re.sub(r'\\[a-zA-Z]+\*?(\[[^\]]*\])?\{([^{}]*)\}', r'\2', s)
    s = re.sub(r'\\[a-zA-Z]+\*?', ' ', s).replace('{', '').replace('}', '').replace('~', ' ')
    return re.sub(r'\s+', ' ', s).strip()

def words(s, n, tail):
    w = [x for x in s.split(' ') if re.fullmatch(r"[A-Za-z][A-Za-z,.'()-]*", x)]
    w = [x.strip(".,:;'()") for x in (w[-n:] if tail else w[:n])]
    return ' '.join(x for x in w if "'" not in x)

def find(phrase, pages):
    for pn in pages:
        r = doc[pn].search_for(phrase)
        if r: return pn, r
    return None, None

for name in NAMES:
    i = TEX.find('{tikz/' + name + '}')
    before = [p for p in re.split(r'\n\s*\n', TEX[:TEX.rfind('\n', 0, i)]) if words(plain(p), 4, True)][-1]
    after = [p for p in re.split(r'\n\s*\n', TEX[i:].split('\n', 1)[1]) if words(plain(p), 4, False)][0]
    est = int(i / len(TEX) * len(doc)); order = sorted(range(len(doc)), key=lambda k: abs(k - est))  # the same sentence can appear in two modules
    for n in (4, 3, 2):  # a formula or a line break can split a longer phrase
        b = words(plain(before), n, True); pn, rb = find(b, order)
        if pn is not None: break
    a = words(plain(after), 3, False)
    if pn is None: print(name, 'not found:', b); continue
    top = max(r.y1 for r in rb)
    def region(pg, y0, y1):
        """the drawing between y0 and y1: strokes, fills, shadings and images, then the text labels touching it"""
        H = pg.rect.height; y0 = max(y0, 40); y1 = min(y1, H - 45)  # never the running head or the page number
        box = None
        for kind, r in pg.get_bboxlog():
            r = fitz.Rect(r)
            if 'text' in kind or r.is_empty or r.width > pg.rect.width * .95: continue
            if r.y0 >= y0 - .5 and r.y1 <= y1 + .5: box = r if box is None else box | r
        if box is None: return None
        for _ in range(2):
            for b in pg.get_text('dict')['blocks']:
                for l in b.get('lines', []):
                    r = fitz.Rect(l['bbox'])
                    if r.y0 >= y0 - .5 and r.y1 <= y1 + .5 and r.intersects(box + (-14, -10, 14, 10)) and r.width < 260: box |= r
        return box
    pg = doc[pn]; ra = [r for r in pg.search_for(a) if r.y0 > top]
    if ra: box = region(pg, top, min(r.y0 for r in ra))
    else:  # the next paragraph is over the page: the figure ends this page or starts the next one
        box = region(pg, top, pg.rect.y1)
        if pn + 1 < len(doc):
            nx = doc[pn + 1]; rn = nx.search_for(a)
            if rn:
                b2 = region(nx, 0, min(r.y0 for r in rn))
                if b2 is not None and (box is None or b2.height * b2.width > box.height * box.width): pg, pn, box = nx, pn + 1, b2
    if box is None: print(name, 'nothing between', repr(b), 'and', repr(a)); continue
    box = (box + (-4, -4, 4, 4)) & pg.rect
    nd = fitz.open(); nd.insert_pdf(doc, from_page=pn, to_page=pn); p = nd[0]; R = p.rect
    for r in (fitz.Rect(R.x0, R.y0, R.x1, box.y0), fitz.Rect(R.x0, box.y1, R.x1, R.y1), fitz.Rect(R.x0, box.y0, box.x0, box.y1), fitz.Rect(box.x1, box.y0, R.x1, box.y1)):
        if r.width > 0 and r.height > 0: p.add_redact_annot(r)
    p.apply_redactions(images=0, graphics=1, text=0); p.set_cropbox(box)
    open(os.path.join(OUT, 'tikz-' + name + '.svg'), 'w', encoding='utf-8').write(p.get_svg_image(text_as_path=True))
    print(name, 'page', pn + 1, 'box', [round(x) for x in box])
