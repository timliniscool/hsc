"""Builds english/bank-eng.json and english/fig/ (one image per source page) from the English Advanced batches.
python tools/english-bank.py <folder with batch-N.tex and batch-N-source-pages.pdf>
It writes page images only; tools/english-text/ then turns them into text."""
import sys, os, re, json, hashlib, warnings
warnings.filterwarnings('ignore')
import fitz
from PIL import Image, ImageDraw, ImageOps
REDO = '--redo' in sys.argv
src = sys.argv[1]; out = os.path.join(os.path.dirname(__file__), '..', 'english'); fig = os.path.join(out, 'fig')
os.makedirs(fig, exist_ok=True)
NAME = {'Common Module': 'Texts and Human Experiences', 'Module A': 'Textual Conversations', 'Module B': 'Critical Study of Literature', 'Module C': 'The Craft of Writing'}
qs = []
for b in sorted(int(m.group(1)) for f in os.listdir(src) for m in [re.match(r'batch-(\d+)\.tex$', f)] if m):
    tex = open(os.path.join(src, f'batch-{b}.tex'), encoding='utf-8').read()
    pdf = fitz.open(os.path.join(src, f'batch-{b}-source-pages.pdf'))
    l0 = l1 = None; cur = None
    for m in re.finditer(r'\\BankPage\{(\d+)\}\{(.*)\}\s*$', tex, re.M):
        n, marks = int(m.group(1)), m.group(2)
        bm = dict(re.findall(r'\\pdfbookmark\[(\d)\]\{([^}]*)\}', marks))
        if '0' in bm: l0 = bm['0']
        if '1' in bm: l1 = bm['1']
        if '2' in bm or ('1' in bm and l0.startswith('Extended')):
            kind, _, where = l0.partition(' · ')
            cur = {'course': 'adv', 'topic': kind, 'subtopic': None if kind == 'Short answer' else NAME.get(where, 'Texts and Human Experiences'), 'level': None, 'marks': None,
                   'source': l1.replace(' · ', ' '), 'ref': bm.get('2') or 'Extended response', 'oos': False, 'pages': [],
                   'shape': 'short' if kind == 'Short answer' else 'long'}
            qs.append(cur)
        if cur is None: continue
        name = f'b{b}-p{n:04d}.jpg'; p = os.path.join(fig, name)
        page = pdf[n - 1]
        if not os.path.exists(p) or REDO:
            # cropped to what's printed (the bank's footer and the page's empty margins go), so the words read at a useful size
            pix = page.get_pixmap(matrix=fitz.Matrix(2, 2)); im = Image.frombytes('RGB', (pix.width, pix.height), pix.samples)
            g = im.convert('L'); W, H = g.size; d = ImageDraw.Draw(g); d.rectangle([0, int(H * .955), W, H], fill=255)
            # the bank's own labels go: the header ("School | 2022 trial | PAPER 1", "Section I / Question 2 / Source PDF page 9") and "Stimulus: …"
            top = 0
            for b0 in page.get_text('blocks'):
                t = b0[4]
                if b0[1] < page.rect.height * .3 and (re.search(r'Source PDF page|Original stimulus|\|\s*(PAPER|Paper)|\b(trial|HSC)\s*\|', t)): top = max(top, b0[3] * 2 + 6)
                if re.match(r'\s*Stimulus\s*:', t): d.rectangle([b0[0] * 2 - 4, b0[1] * 2 - 4, b0[2] * 2 + 4, b0[3] * 2 + 4], fill=255); im.paste((255, 255, 255), (int(b0[0] * 2 - 4), int(b0[1] * 2 - 4), int(b0[2] * 2 + 4), int(b0[3] * 2 + 4)))
            if top: d.rectangle([0, 0, W, int(top)], fill=255)
            box = ImageOps.invert(g).point(lambda v: 255 if v > 40 else 0).getbbox() or (0, 0, W, H)
            m = 10; box = (max(0, box[0] - m), max(0, box[1] - m), min(W, box[2] + m), min(H, box[3] + m))
            im.crop(box).save(p, 'JPEG', quality=84, optimize=True)
        with Image.open(p) as im: w, h = im.size
        cur['pages'].append((name, w, h))
        mk = re.search(r'\((\d{1,2}) marks?\)', page.get_text()) if cur['marks'] is None else None
        if mk: cur['marks'] = int(mk.group(1))
for q in qs:
    q['id'] = hashlib.sha1(('eng' + q['source'] + q['ref'] + q['pages'][0][0]).encode()).hexdigest()[:12]
    q['body'] = ''.join(f'<p class="mq-img mq-page"><img src="english/fig/{n}" width="{w}" height="{h}" alt="Page {i + 1} of the question" loading="lazy"></p>' for i, (n, w, h) in enumerate(q['pages']))
    del q['pages']
json.dump({'v': 1, 'subject': 'english', 'questions': qs}, open(os.path.join(out, 'bank-eng.json'), 'w', encoding='utf-8'), ensure_ascii=False)
from collections import Counter
print(len(qs), Counter((q['topic'], q['subtopic']) for q in qs), 'with marks', sum(1 for q in qs if q['marks']))
