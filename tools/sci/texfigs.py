"""LaTeX pictures to SVG, one page each: Tectonic makes a PDF, PyMuPDF the SVG (letters as outlines).
used by notes-figs.py and bank-figs.py;  TECTONIC = the program, TECTONIC_CACHE_DIR = its packages"""
import os, re, subprocess, hashlib, warnings
warnings.filterwarnings('ignore')
import pymupdf
TEC = os.environ.get('TECTONIC', 'tectonic')
SHIP = r'''
\pagestyle{empty}\hoffset=-1in\voffset=-1in\topskip=0pt\parindent=0pt
\newbox\figbox
\long\def\shipfig#1{\setbox\figbox\hbox{\kern2pt#1\kern2pt}\ifdim\wd\figbox<8pt\setbox\figbox\hbox to 20pt{}\fi\pdfpagewidth=\wd\figbox\pdfpageheight=\dimexpr\ht\figbox+\dp\figbox+4pt\relax
  \shipout\vbox{\kern2pt\box\figbox}}
'''
FONTS = r'\DeclareFontFamily{T1}{lmss}{}\DeclareFontShape{T1}{lmss}{m}{n}{<->ec-lmss10}{}\DeclareFontFamily{T1}{lmtt}{}\DeclareFontShape{T1}{lmtt}{m}{n}{<->ec-lmtt10}{}\DeclareFontFamily{TS1}{lmr}{}\DeclareFontShape{TS1}{lmr}{m}{n}{<->ts1-lmr10}{}\DeclareFontShape{TS1}{lmr}{m}{it}{<->ssub*lmr/m/n}{}' + '\n'  # the sizes that aren't installed
def run(pre, figs, work, tag, cwd=None, scale=1.35):
    """figs: [(name, latex)] -> {name: svg text}; a figure that fails alone is reported and left out"""
    os.makedirs(work, exist_ok=True); out = {}; bad = []
    def go(part, t):
        f = os.path.join(work, t + '.tex')
        open(f, 'w', encoding='utf-8').write(pre + SHIP + '\\begin{document}\n' + FONTS + '\n'.join('\\typeout{FIG ' + n + '}\\shipfig{' + (put(work, n, x) if '\\matrix' in x or re.search(r'\btable\b[^{;]*\{', x) or '\\schemestart' in x or '\\polymerdelim' in x or '\\text{ }' in x or 'matrix of' in x else x) + '}' for n, x in part) + '\n\\end{document}\n')
        r = subprocess.run([TEC, '-X', 'compile', '--only-cached', '--keep-logs', '-o', work, f], cwd=cwd, capture_output=True, text=True, errors='replace', creationflags=0x4000)
        p = os.path.join(work, t + '.pdf'); ok = r.returncode == 0 and os.path.exists(p)
        if ok:
            d = pymupdf.open(p)
            if len(d) == len(part):
                for (n, _), pg in zip(part, d): out[n] = clean(pg.get_svg_image(text_as_path=True), n, scale)
                return
        if len(part) == 1: bad.append((part[0][0], [l for l in (r.stderr or '').split('\n') if 'error' in l.lower()][:3])); return
        h = len(part) // 2; go(part[:h], t + 'a'); go(part[h:], t + 'b')
    go(figs, tag); return out, bad
def put(work, n, x):  # a matrix's & only works read from a file
    open(os.path.join(work, 'in-' + n + '.tex'), 'w', encoding='utf-8').write(x.replace('\r\n', '\n')); return '\\input{in-' + n + '}'
def clean(s, n, scale):
    s = re.sub(r'<\?xml.*?\?>|<!DOCTYPE[^>]*>|<!--.*?-->', '', s, flags=re.S).strip()
    u = 'f' + hashlib.sha1(n.encode()).hexdigest()[:5]  # ids of its own: several pictures can be put in one page
    s = re.sub(r'\bid="([^"]+)"', lambda m: f'id="{u}{m[1]}"', s); s = re.sub(r'(href=")#', rf'\1#{u}', s); s = re.sub(r'url\(#', f'url(#{u}', s)
    s = re.sub(r' (xmlns:inkscape|inkscape:\w+|data-text)="[^"]*"', '', s); s = re.sub(r'(\d+\.\d{2})\d+', r'\1', s)
    return re.sub(r'(width|height)="([\d.]+)"', lambda m: f'{m[1]}="{float(m[2])*scale:.1f}"', s, count=2)
