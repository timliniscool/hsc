"""python tools/sci/photos.py <.tex> <picture folder> <bio|chem>: the photos a file uses to <subject>/fig/<name>.webp (at most 1300 px wide)"""
import sys, re, os
from PIL import Image
src, d, sub = sys.argv[1:4]; t = open(src, encoding='utf-8').read(); o = os.path.join(os.path.dirname(__file__), '..', '..', sub, 'fig'); os.makedirs(o, exist_ok=True)
names = dict.fromkeys(os.path.basename(x) for x in re.findall(r'\\(?:pfigfile|pfigtall|includegraphics(?:\[[^\]]*\])?)\{([^}]*\.(?:png|jpe?g))\}', t)); names.update(dict.fromkeys(n + '.png' for n in re.findall(r'\\(?:usefig|nfig|begin\{sidefig\})\{([\w-]+)\}', t)))
n = b = 0; miss = []
for f in names:
    s = os.path.splitext(f)[0]; q = os.path.join(o, s + '.webp')
    if os.path.exists(os.path.join(o, s + '.svg')) and not os.path.exists(os.path.join(d, f)): continue
    p = next((os.path.join(d, x) for x in (f, s + '.png', s + '.jpg', s + '.jpeg') if os.path.exists(os.path.join(d, x))), None)
    if not p: miss.append(f); continue
    if not os.path.exists(q) or os.path.getmtime(q) < os.path.getmtime(p):
        im = Image.open(p); im = im.convert('RGBA') if im.mode in ('P', 'LA', 'RGBA') else im.convert('RGB')
        if im.mode == 'RGBA': w = Image.new('RGB', im.size, 'white'); w.paste(im, mask=im.split()[3]); im = w
        if im.width > 1300: im = im.resize((1300, round(im.height * 1300 / im.width)), Image.LANCZOS)
        im.save(q, 'WEBP', quality=78, method=4)
    n += 1; b += os.path.getsize(q)
print(sub, n, 'photos', b // 1024, 'KB', 'missing', miss[:10])
