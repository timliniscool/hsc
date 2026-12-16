# Booklet figures (\input{fig/*.tikz.tex}) cut out of the compiled "Problems in HSC Physics.pdf" as vector SVG.
# Each is found by the question text printed just under it: the run of vector drawing directly above that text.
import sys, os, json, fitz
pdf, refs, out = sys.argv[1], sys.argv[2], sys.argv[3]
doc = fitz.open(pdf); made = []; miss = []
def svg(pn, box, dest):
    nd = fitz.open(); nd.insert_pdf(doc, from_page=pn, to_page=pn); pg = nd[0]; R = pg.rect; box = box & R
    for r in (fitz.Rect(R.x0, R.y0, R.x1, box.y0), fitz.Rect(R.x0, box.y1, R.x1, R.y1), fitz.Rect(R.x0, box.y0, box.x0, box.y1), fitz.Rect(box.x1, box.y0, R.x1, box.y1)):
        if r.width > 0 and r.height > 0: pg.add_redact_annot(r)
    pg.apply_redactions(images=0, graphics=1, text=0); pg.set_cropbox(box)
    open(dest, 'w', encoding='utf-8').write(pg.get_svg_image(text_as_path=True))
for f in json.load(open(refs, encoding='utf-8')):
    best = None
    if f['n'] == 'u903_q1p23f1': f['after'] = 'Determine the gradient from the fitted line'
    keys = [k for k in (f['after'], ' '.join(f['after'].split()[2:5]), ' '.join(f['after'].split()[:3]), ' '.join(f['before'].split()[-3:])) if k]
    for pn in range(doc.page_count):
        pg = doc[pn]
        for hit in [h for k in keys for h in pg.search_for(k)]:
            top = max([b[3] for b in pg.get_text('blocks') if b[3] <= hit.y0 + 1 and ('NSBHS' in b[4] or b[4].startswith('Problem ') or 'solution' in b[4])] + [0])
            dr = [d['rect'] for d in pg.get_drawings() if d['rect'].y0 >= top + 1 and d['rect'].y1 <= hit.y0 + 2 and d['rect'].y1 > hit.y0 - 450 and d['rect'].width < pg.rect.width * .98]
            if not dr: continue
            dr.sort(key=lambda r: -r.y1); box = fitz.Rect(dr[0]); edge = box.y0
            if hit.y0 - box.y1 > 70: continue
            for r in dr[1:]:
                if r.y1 < edge - 30: break
                box |= r; edge = min(edge, r.y0)
            for b in pg.get_text('blocks'):   # labels inside the drawing
                tb = fitz.Rect(b[:4])
                if tb.intersects(box + (-3, -2, 3, 2)) and tb.y1 < hit.y0 - 1 and tb.height < 30 and not any(w in b[4] for w in ('NSBHS', 'Problem ', 'solution')): box |= tb
            if box.height > 25 and (best is None or box.height > best[1].height): best = (pn, box)
    if best: svg(best[0], best[1] + (-4, -4, 4, 4), os.path.join(out, 'bk-' + f['n'] + '.svg')); made.append(f['n'])
    else: miss.append(f['n'])
print(len(made), 'cut; missed', miss)
