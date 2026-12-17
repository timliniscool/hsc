"""Colours the physics diagrams (physics/fig/tikz-*.svg and bk-*.svg), which come out of the books in slate greys.
Every grey between near-black and white becomes the same lightness in the site's blue, so fills, shading, field lines and
objects read in colour; black text, white, and the reds and blues the diagrams already use are left as they are.
Safe to run again: a colour already coloured is not grey any more, so it is left alone.
python tools/physics-fig-colour.py"""
import base64, colorsys, glob, io, os, re

FIG = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'physics', 'fig')
HUE = 211 / 360  # the site's blue

def recolour(hexs):
    r, g, b = (int(hexs[i:i + 2], 16) / 255 for i in (0, 2, 4))
    h, l, s = colorsys.rgb_to_hls(r, g, b)
    if s > 0.32 or l < 0.26 or l > 0.975:  # already a colour, text black, or white
        return None
    sat = 0.72 if l < 0.8 else 0.85  # pale tints need more saturation to show
    r, g, b = colorsys.hls_to_rgb(HUE, l * 0.96 if l < 0.8 else l, sat)
    return '#%02x%02x%02x' % (round(r * 255), round(g * 255), round(b * 255))

def run():
    files = glob.glob(os.path.join(FIG, 'tikz-*.svg')) + glob.glob(os.path.join(FIG, 'bk-*.svg'))
    changed = 0
    for f in files:
        t = open(f, encoding='utf-8').read()
        def sub(m):
            c = recolour(m.group(2))
            return m.group(1) + (c if c else '#' + m.group(2))
        n = re.sub(r'((?:fill|stroke|stop-color)\s*[=:]\s*"?)#([0-9a-fA-F]{6})', sub, t)
        if n != t:
            open(f, 'w', encoding='utf-8').write(n); changed += 1
    print(len(files), 'diagrams,', changed, 'coloured')

# ---------- spectra: the light in its own colours ----------
# Spectrum strips are grey shadings (embedded images): each column takes the colour of its wavelength, violet on the
# left to red on the right as the diagrams are drawn, and the grey stays as its brightness, so dark ends and absorption
# lines stay dark. Emission lines (thin strokes on a black strip) take the colour of the wavelength where they sit.
RANGE = {'t207_02': (366, 703), 't196_09': (328, 737)}  # t196_09: its scale reads 7, 6, 5, 4 (x100 nm)  # nm at the strip's two ends, where the drawing's labelled lines put them
FORCE = ['t196_01']
REVERSED = ['t196_04', 't196_08', 't196_09', 't204_05']  # drawn red on the left (700 nm) to violet on the right
STARS = ['t205_08']  # the H-R diagram: hot blue stars on the left to cool red ones on the right  # the prism's fan of light: a near-square picture that is still a spectrum
SPECTRA = ['t196_01', 't196_03', 't196_04', 't196_08', 't196_09', 't204_05', 't196_10', 't196_11', 't196_12', 't196_13', 't196_14', 't196_15', 't196_18', 't196_19',
           't197_08', 't199_04', 't205_02', 't205_03', 't205_04', 't205_05', 't205_06', 't207_02']

def wl_rgb(w):
    """380-750 nm to a display colour (the usual piecewise approximation), 0-1."""
    if w < 440: r, g, b = (440 - w) / 60, 0, 1
    elif w < 490: r, g, b = 0, (w - 440) / 50, 1
    elif w < 510: r, g, b = 0, 1, (510 - w) / 20
    elif w < 580: r, g, b = (w - 510) / 70, 1, 0
    elif w < 645: r, g, b = 1, (645 - w) / 65, 0
    else: r, g, b = 1, 0, 0
    f = .35 + .65 * (w - 380) / 40 if w < 420 else .35 + .65 * (750 - w) / 50 if w > 700 else 1
    return tuple(max(0, min(1, c * f)) for c in (r, g, b))

def colour_strip(data, force=False, rev=False):
    from PIL import Image
    im = Image.open(io.BytesIO(data)).convert('RGB'); w, h = im.size
    if w < 4 or (not force and .85 < w / h < 1.18): return None  # a glow or a dot, not a strip or band
    px = im.load(); grey = all(abs(px[x, y][0] - px[x, y][1]) < 12 and abs(px[x, y][1] - px[x, y][2]) < 12 for x in range(0, w, max(1, w // 20)) for y in range(0, h, max(1, h // 6)))
    if not grey: return None
    for x in range(w):
        f = x / max(1, w - 1); c = wl_rgb(380 + 370 * ((1 - f) if rev else f))
        for y in range(h):
            v = px[x, y][0] / 255
            px[x, y] = tuple(round(255 * min(1, ch * (v * 1.25) + max(0, v - .85) * .9)) for ch in c)
    out = io.BytesIO(); im.save(out, 'PNG'); return out.getvalue()

NUM = re.compile(r'-?(?:\d+\.?\d*|\.\d+)(?:e-?\d+)?')
def bbox(tag):
    m = re.search(r'transform="matrix\(([^)]*)\)"', tag); d = re.search(r' d="([^"]*)"', tag)
    if not d: return None
    a, b, c, dd, e, f = [float(x) for x in NUM.findall(m.group(1))] if m else (1, 0, 0, 1, 0, 0)
    pts, x, y = [], 0, 0
    for cmd, args in re.findall(r'([MLHVCSQTZmlhvcsqtz])([^MLHVCSQTZmlhvcsqtz]*)', d.group(1)):
        v = [float(q) for q in NUM.findall(args)]
        if cmd == 'H': xs_ = v; [pts.append((q, y)) for q in xs_]; x = v[-1] if v else x
        elif cmd == 'V': [pts.append((x, q)) for q in v]; y = v[-1] if v else y
        elif cmd in 'MLCSQT':
            for i in range(0, len(v) - 1, 2): pts.append((v[i], v[i + 1]))
            if len(v) > 1: x, y = v[-2], v[-1]
    pts = [(a * px + c * py + e, b * px + dd * py + f) for px, py in pts]
    if not pts: return None
    xs, ys = [p[0] for p in pts], [p[1] for p in pts]
    return min(xs), min(ys), max(xs), max(ys)

def spectra():
    done = 0
    for name in SPECTRA:
        f = os.path.join(FIG, 'tikz-' + name + '.svg')
        if not os.path.exists(f): continue
        t = open(f, encoding='utf-8').read(); t0 = t
        def img(m):
            new = colour_strip(base64.b64decode(re.sub(r'\s', '', m.group(2))), name in FORCE, name in REVERSED)
            return m.group(1) + base64.b64encode(new).decode() if new else m.group(0)
        t = re.sub(r'(href="data:image/(?:png|jpeg);base64,)\s*([A-Za-z0-9+/=\s]+)', img, t)
        tags = re.findall(r'<path\b[^>]*>', t)
        body = re.sub(r'<clipPath\b.*?</clipPath>|<defs\b.*?</defs>', '', t, flags=re.S)  # a clipping box is not a strip
        strips = [bb for tg in re.findall(r'<path\b[^>]*>', body) if ('fill="#000000"' in tg or ('fill=' not in tg and 'stroke=' not in tg)) and (bb := bbox(tg)) and bb[2] - bb[0] > 60 and (bb[2] - bb[0]) > (2 if name in SPECTRA else 3) * (bb[3] - bb[1]) > 30]
        for tg in tags:
            fillc = re.search(r'fill="(#[0-9a-fA-F]{6})"', tg)
            filled = fillc and fillc.group(1).lower() != '#000000' and (fillc.group(1).lower() != '#ffffff' or name == 't196_09') and 'stroke="' not in tg
            if not filled and ('stroke="' not in tg or 'stroke="#000000"' in tg): continue
            bb = bbox(tg)
            if not bb or bb[2] - bb[0] > (12 if filled else 3): continue
            for x0, y0, x1, y1 in strips:
                if x0 <= bb[0] <= x1 and y0 - 2 <= bb[1] and bb[3] <= y1 + 2 and bb[3] - bb[1] > (.35 if name == 't196_09' else .6) * (y1 - y0):
                    lo, hi = RANGE.get(name, (380, 750))
                    if name in REVERSED: lo, hi = hi, lo
                    r, g, b = wl_rgb(lo + (hi - lo) * ((bb[0] + bb[2]) / 2 - x0) / (x1 - x0))
                    c = '#%02x%02x%02x' % (round(r * 255), round(g * 255), round(b * 255))
                    if filled:
                        t = t.replace(tg, tg.replace(fillc.group(0), 'fill="' + c + '"'), 1); break
                    ntg = re.sub(r'stroke="#[0-9a-fA-F]{6}"', 'stroke="' + c + '"', tg)
                    ntg = re.sub(r'stroke-width="[^"]*"', 'stroke-width="2.6"', ntg) if 'stroke-width' in ntg else ntg.replace('<path', '<path stroke-width="2.6"', 1)
                    t = t.replace(tg, ntg, 1); break
        if t != t0: open(f, 'w', encoding='utf-8').write(t); done += 1
    print(done, 'spectrum diagrams in colour')

# ---------- every other grey picture inside a diagram: balls, spheres, nuclei, glows, plates ----------
# Each takes one colour chosen by how dark its grey is (so particles drawn in different greys stay different), with its
# own shading kept as lightness: dark - red, mid - blue, light - teal, pale - amber. The H-R diagram's background
# becomes the star-colour scale.
def star_rgb(f):
    stops = [(0, (0.45, 0.6, 1)), (.3, (0.75, 0.85, 1)), (.45, (1, 1, 1)), (.65, (1, .9, .55)), (.82, (1, .65, .3)), (1, (.95, .35, .2))]
    for (a, ca), (b, cb) in zip(stops, stops[1:]):
        if f <= b: t = (f - a) / (b - a); return tuple(ca[i] + (cb[i] - ca[i]) * t for i in range(3))
    return stops[-1][1]

def colour_other(data, name):
    from PIL import Image
    im = Image.open(io.BytesIO(data)); mode = im.mode; im = im.convert('RGBA'); w, h = im.size; px = im.load()
    pts = [px[x, y] for x in range(0, w, max(1, w // 12)) for y in range(0, h, max(1, h // 12)) if px[x, y][3] > 40]
    if not pts or any(abs(p[0] - p[1]) > 12 or abs(p[1] - p[2]) > 12 for p in pts): return None
    if name in STARS and w > 60:
        for x in range(w):
            c = star_rgb(x / max(1, w - 1))
            for y in range(h):
                v = px[x, y][0] / 255; px[x, y] = tuple(round(255 * min(1, ch * (.35 + .75 * v))) for ch in c) + (px[x, y][3],)
    else:
        L = sum(p[0] for p in pts) / len(pts) / 255
        hue = 4 if L < .36 else 211 if L < .56 else 172 if L < .76 else 38
        for x in range(w):
            for y in range(h):
                q = px[x, y]
                if q[3] == 0: continue
                l = q[0] / 255
                if l > .97 or l < .04: continue  # pure white highlights and black stay
                rr, gg, bb = colorsys.hls_to_rgb(hue / 360, l, .62 if l < .85 else .75)
                px[x, y] = (round(rr * 255), round(gg * 255), round(bb * 255), q[3])
    out = io.BytesIO(); im.save(out, 'PNG'); return out.getvalue()

def others():
    n = 0
    for f in glob.glob(os.path.join(FIG, 'tikz-*.svg')) + glob.glob(os.path.join(FIG, 'bk-*.svg')):
        name = os.path.basename(f)[5:-4] if os.path.basename(f).startswith('tikz-') else os.path.basename(f)[:-4]
        t = open(f, encoding='utf-8').read()
        def img(m):
            new = colour_other(base64.b64decode(re.sub(r'\s', '', m.group(2))), name)
            return 'href="data:image/png;base64,' + base64.b64encode(new).decode() if new else m.group(0)
        t2 = re.sub(r'(href="data:image/(?:png|jpeg);base64,)\s*([A-Za-z0-9+/=\s]+)', img, t)
        if t2 != t: open(f, 'w', encoding='utf-8').write(t2); n += 1
    print(n, 'diagrams with shaded pictures coloured')

if __name__ == '__main__':
    run()
    spectra()
    others()
