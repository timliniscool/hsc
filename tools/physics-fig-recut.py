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

def srch(pg, phrase):
    """search a page for a phrase, also as typeset with ligatures (first is \ufb01rst in the PDF)"""
    if not phrase: return []
    lig = phrase.replace('ffi', '\ufb03').replace('ffl', '\ufb04').replace('ff', '\ufb00').replace('fi', '\ufb01').replace('fl', '\ufb02')
    return pg.search_for(phrase) + (pg.search_for(lig) if lig != phrase else [])

def find(phrase, pages):
    for pn in pages:
        r = doc[pn].search_for(phrase)
        if r: return pn, r
    return None, None

USED = set()  # an anchor already used by an earlier figure (the same sentence before two figures)
for name in NAMES:
    i = TEX.find('{tikz/' + name + '}')
    if i < 0: print(name, 'not in the notes'); continue
    before = [p for p in re.split(r'\n\s*\n', TEX[:TEX.rfind('\n', 0, i)]) if words(plain(p), 4, True)][-1]
    after = [p for p in re.split(r'\n\s*\n', TEX[i:].split('\n', 1)[1]) if words(plain(p), 4, False)][0]
    est = int(i / len(TEX) * len(doc)); order = sorted(range(len(doc)), key=lambda k: abs(k - est))  # the same sentence can appear in two modules
    a = words(plain(after), 3, False)
    pn = rb = None
    for n in (4, 3, 2):  # a formula or a line break can split a longer phrase
        b = words(plain(before), n, True); best = None
        # the same words can occur more than once nearby: take the one the text after the figure follows soonest
        for k in order[:30]:
            for r in srch(doc[k], b):
                nxt = [q.y0 - r.y1 for q in srch(doc[k], a) if q.y0 > r.y1] if a else []
                if not nxt and k + 1 < len(doc): nxt = [1000 + q.y0 for q in srch(doc[k + 1], a)] if a else []
                cost = min(nxt) if nxt else 5000 + abs(k - est) * 10
                if (k, round(r.y1)) in USED: cost += 20000
                if best is None or cost < best[0]: best = (cost, k, r)
        if best: pn, rb = best[1], [best[2]]; USED.add((best[1], round(best[2].y1))); break
    def above():  # fallback: the drawing just above the paragraph after the figure
        a2 = words(plain(after), 4, False)
        for k in order[:30]:
            ra2 = srch(doc[k], a2)
            if ra2:
                y1 = min(r.y0 for r in ra2); pgk = doc[k]
                # its top: the last line of body text (a long line) above it
                tops = [fitz.Rect(l['bbox']).y1 for bl in pgk.get_text('dict')['blocks'] for l in bl.get('lines', []) if fitz.Rect(l['bbox']).width > 300 and fitz.Rect(l['bbox']).y1 < y1 - 8]
                return k, pgk, region(pgk, max(tops) if tops else 0, y1, last=True)
        return None, None, None
    top = max(r.y1 for r in rb) if rb else None
    def region(pg, y0, y1, last=False):
        """the drawing between y0 and y1: strokes, fills, shadings and images, then the text labels touching it"""
        H = pg.rect.height; y0 = max(y0, 40); y1 = min(y1, H - 45)  # never the running head or the page number
        rs = []
        for kind, r in pg.get_bboxlog():
            r = fitz.Rect(r)
            if 'text' in kind or r.is_empty or r.width > pg.rect.width * .95: continue
            if r.y0 >= y0 - .5 and r.y1 <= y1 + .5: rs.append(r)
        if not rs: return None
        # only the first cluster of drawing below the text before it (a second figure or a boxed note further down is not it)
        if last:
            rs.sort(key=lambda r: -r.y1); box = fitz.Rect(rs[0])
            for r in rs[1:]:
                if r.y1 < box.y0 - 22: break
                box |= r
        else:
            rs.sort(key=lambda r: r.y0); box = fitz.Rect(rs[0])
            for r in rs[1:]:
                if r.y0 > box.y1 + 22: break
                box |= r
        for _ in range(2):
            for b in pg.get_text('dict')['blocks']:
                for l in b.get('lines', []):
                    r = fitz.Rect(l['bbox'])
                    if r.y0 >= y0 - .5 and r.y1 <= y1 + .5 and r.intersects(box + (-14, -10, 14, 10)) and r.width < 260: box |= r
        return box
    if pn is None:
        pn, pg, box = above()
        if box is None: print(name, 'not found:', b); continue
    if top is None: pass
    elif (ra := [r for r in srch(doc[pn], a) if r.y0 > top]): pg = doc[pn]; box = region(pg, top, min(r.y0 for r in ra))
    else:  # the next paragraph is over the page: the figure ends this page or starts the next one
        pg = doc[pn]
        box = region(pg, top, pg.rect.y1)
        if pn + 1 < len(doc):
            nx = doc[pn + 1]; rn = srch(nx, a)
            if rn:
                b2 = region(nx, 0, min(r.y0 for r in rn))
                if b2 is not None and (box is None or b2.height * b2.width > box.height * box.width): pg, pn, box = nx, pn + 1, b2
    if box is None:
        pn, pg, box = above()
        if box is None: print(name, 'nothing between', repr(b), 'and', repr(a)); continue
    box = (box + (-4, -4, 4, 4)) & pg.rect
    nd = fitz.open(); nd.insert_pdf(doc, from_page=pn, to_page=pn); p = nd[0]; R = p.rect
    for r in (fitz.Rect(R.x0, R.y0, R.x1, box.y0), fitz.Rect(R.x0, box.y1, R.x1, R.y1), fitz.Rect(R.x0, box.y0, box.x0, box.y1), fitz.Rect(box.x1, box.y0, R.x1, box.y1)):
        if r.width > 0 and r.height > 0: p.add_redact_annot(r)
    p.apply_redactions(images=0, graphics=1, text=0); p.set_cropbox(box)
    open(os.path.join(OUT, 'tikz-' + name + '.svg'), 'w', encoding='utf-8').write(p.get_svg_image(text_as_path=True))
    # how many of the figure's own labels (from its TikZ source) are inside the cut: a check that it is the right figure
    tz = os.path.join(SRC, 'Cognito theory', 'tikz', name + '.tex'); lab = set()
    if os.path.exists(tz):
        for t in re.findall(r'\\node[^;]*?\{([^{};]*)\}\s*;', open(tz, encoding='utf-8').read()):
            lab |= {w.lower() for w in re.findall(r'[A-Za-z]{3,}', plain(t))}
    got = {w.lower() for w in re.findall(r'[A-Za-z]{3,}', pg.get_textbox(box))}
    score = len(lab & got) / len(lab) if lab else -1
    print(name, 'page', pn + 1, 'box', [round(x) for x in box], 'labels %.2f' % score, len(lab), 'extra', len(got - lab))
