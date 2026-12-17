"""Joins the printed pieces of one course book (tools/maths-pdf.cjs) into one PDF and wires it up from the hidden
"QZ" markers the pages carry: QZA<id> is a link target, QZT<id>_<kind> a button or contents row that links to it,
QZP<id> where the contents page number of <id> goes. Then the markers are removed, page numbers stamped and
bookmarks added (chapter > subtopic > level).
python tools/maths-pdf-links.py '["piece0.pdf", ...]' out.pdf '{"c1": "Chapter 1: ...", ...}'"""
import fitz, sys, json, re

parts, dest, NAMES = json.loads(sys.argv[1]), sys.argv[2], json.loads(sys.argv[3])
doc = fitz.open()
for p in parts: doc.insert_pdf(fitz.open(p))
MM = 72 / 25.4
A, T, P, ALL = {}, [], [], []
for i, pg in enumerate(doc):
    for b in pg.get_text('dict')['blocks']:
      for l in b.get('lines', []):
       for sp in l['spans']:
        tok = sp['text'].strip()
        if sp['size'] > 2 or not tok.startswith('QZ'): continue
        r = fitz.Rect(sp['bbox']); ALL.append((i, r)); k, v = tok[2], tok[3:]
        if k == 'A': A.setdefault(v, (i, r))
        elif k == 'T': T.append((i, r, v))
        elif k == 'P': P.append((i, r, v))

def title(i, r):
    t = doc[i].get_textbox(fitz.Rect(r.x0 - 2, r.y0 - 2, doc[i].rect.width - 40, r.y0 + 22))
    return ' '.join(x for x in t.split() if not x.startswith('QZ')).strip()

for i, r in ALL: doc[i].add_redact_annot(r)
for pg in doc: pg.apply_redactions(images=0, graphics=0)
W = doc[0].rect.width
n = 0
for i, r, v in T:
    tid, kind = v.rsplit('_', 1)
    if tid not in A: continue
    w = {'n': 6 * MM, 'w': 16 * MM}.get(kind, (W - 2 * 16 * MM - 30 * MM) if re.fullmatch(r'c\d+', tid) else 100 * MM)
    rect = fitz.Rect(r.x0 - 1, r.y0 - 1, r.x0 + w, r.y0 + 5.2 * MM)
    ti, tr = A[tid]
    doc[i].insert_link({'kind': fitz.LINK_GOTO, 'from': rect, 'page': ti, 'to': fitz.Point(0, max(0, tr.y0 - 14))}); n += 1
for i, r, v in P:
    if v not in A: continue
    s = str(A[v][0] + 1); fs = 10.5
    doc[i].insert_text((W - 16 * MM - fitz.get_text_length(s, 'tiro', fs), r.y0 + (12.2 if 's' in v else 10)), s, fontsize=fs, fontname='tiro')
toc = []
for v, (i, r) in sorted(A.items(), key=lambda kv: (kv[1][0], kv[1][1].y0)):
    if v not in NAMES: continue
    lvl = 1 if v == 'toc' or re.fullmatch(r'c\d+', v) else 2 if re.fullmatch(r'c\d+s\d+', v) or re.fullmatch(r'c\d+l\d+', v) else 3
    toc.append([lvl, NAMES[v], i + 1])
for i, pg in enumerate(doc):
    if i: pg.insert_text((pg.rect.width / 2 - 8, pg.rect.height - 22), str(i + 1), fontsize=10, fontname='tiro')
doc.set_toc(toc); doc.save(dest, garbage=3, deflate=True)
print(len(doc), 'pages,', n, 'links,', len(P), 'page numbers,', len(toc), 'bookmarks')
