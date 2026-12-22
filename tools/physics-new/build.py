"""The new syllabus's additions to the physics theory (additions.txt, figures.tex) put into physics/theory.json.
Only ever adds: each addition is a <div class="mq-new"> after a named section, and taking them all out must give back the
text as it was, letter for letter, or nothing is written.   python tools/physics-new/build.py [--figs]   (--figs: LaTeX and dvisvgm)"""
import json, re, os, sys, html, subprocess, tempfile, glob
H = os.path.dirname(os.path.abspath(__file__)); R = os.path.join(H, '..', '..'); T = os.path.join(R, 'physics', 'theory.json')
LAB = 'New syllabus (2025)'
MATH = re.compile(r'(\$\$.*?\$\$|\$[^$]*\$|\\\[.*?\\\])', re.S)
def inline(s):
    out = ''
    for i, p in enumerate(MATH.split(s)):
        if i % 2:
            if p.startswith('$$'): p = '\\[ ' + p[2:-2].strip() + ' \\]'
            out += html.escape(p, quote=False)
        else:
            p = html.escape(p, quote=False).replace("'", '’')
            p = re.sub(r'(?<![_\w])____(?!_)', '<span class="mq-blank"></span>', p); 
            out += p
    out = re.sub(r'\*\*(.+?)\*\*', r'<b>\1</b>', out)
    return re.sub(r'__(.+?)__', r'<u>\1</u>', out)
CALL = {'N': 'note', 'E': 'example', 'W': 'warning', 'T': 'tip'}
def conv(body, focus):
    out, L, i = [], body.strip().split('\n'), 0
    while i < len(L):
        l = L[i].strip(); i += 1
        if not l: continue
        if l.startswith('# ') or l.startswith('## '): out.append('<h4 class="mq-h">' + inline(l.split(' ', 1)[1]) + '</h4>')
        elif l.startswith('> '): out.append(f'<p class="mq-dp"><span class="mq-tag">{LAB}</span>{inline(l[2:])}</p>')
        elif l.startswith('$$ '): out.append('<p>\\[ ' + html.escape(l[3:], quote=False) + ' \\]</p>')
        elif l.startswith('FIG '): out.append(f'<p class="mq-img"><img src="physics/fig/{l[4:]}.svg" alt="{ALT[l[4:]]}" loading="lazy"></p>')
        elif re.match(r'[NEWT]: ', l): k = CALL[l[0]]; out.append(f'<p class="mq-call mq-{k}"><span class="mq-tag">{k.title()}</span>{inline(l[3:])}</p>')
        elif l.startswith(('- ', '1. ', '| ')):
            k = l[0]; rows = [l]
            while i < len(L) and L[i].startswith(k): rows.append(L[i].strip()); i += 1
            if k == '|':
                cells = [[c.strip() for c in re.split(r'(?<!\\)\|', r[1:-1])] for r in rows]; assert len({len(c) for c in cells}) == 1, rows
                cells[0] = [f'**{c}**' if c else c for c in cells[0]]
                out.append('<div class="mq-c" tabindex="0"><table class="mq-tab">' + ''.join('<tr>' + ''.join(f'<td>{inline(c)}</td>' for c in r) + '</tr>' for r in cells) + '</table></div>')
            else: out.append(f'<ol class="mq-{"bullets" if k == "-" else "parts"}">' + ''.join('<li>' + inline(r.split(' ', 1)[1]) + '</li>' for r in rows) + '</ol>')
        else: out.append('<p>' + inline(l) + '</p>')
    return ''.join(out)
ALT = {'ns-woomera': 'A woomera lengthens the arm, so the end of the spear moves in a larger circle', 'ns-vectors': 'Velocity vectors at two points of a circle, and their difference pointing to the centre',
 'ns-orbits': 'A satellite moves from a lower to a higher circular orbit along half an ellipse', 'ns-escape': 'Kinetic energy falls to zero and potential energy rises to zero as r increases; the total stays zero',
 'ns-gun': 'Electrons accelerated from a heated cathode through a hole in the anode', 'ns-spec': 'Ions accelerated by an electric field and bent by a magnetic field onto a detector',
 'ns-catapult': 'An external field and the field of a current add to a stronger field below the wire', 'ns-bldc': 'A permanent magnet rotor inside three pairs of stator coils switched by a controller',
 'ns-microwave': 'A standing wave with melted spots at its antinodes, half a wavelength apart', 'ns-slits': 'Double slit intensity peaks under a single slit envelope', 'ns-kinetic': 'The kinetic energies of particles at a lower and a higher temperature',
 'ns-metals': 'Parallel lines of maximum kinetic energy against frequency for sodium, aluminium and gold', 'ns-solar': 'Light frees an electron and a hole at the p-n junction of a solar cell',
 'ns-simultaneity': 'Light reaches both ends together inside the train, but the back first as seen from outside', 'ns-weak': 'A down quark becomes an up quark, releasing a W boson that becomes an electron and an antineutrino',
 'ns-decay': 'The amount of a radioisotope halves each half-life while the daughter grows', 'ns-pet': 'Two gamma rays leave an annihilation in opposite directions and reach a ring of detectors', 'ns-hr': 'The paths of a one solar mass star and a heavier star on the H-R diagram'}
STRIP = re.compile(r'<div class="mq-new".*?<!--/new--></div>', re.S)
def figs():
    src = open(os.path.join(H, 'figures.tex'), encoding='utf-8').read(); parts = re.findall(r'%% (ns-\w+)\n(.*?\\end\{tikzpicture\})', src, re.S)
    pre = open(os.path.join(H, 'figures-pre.tex'), encoding='utf-8').read(); W = tempfile.mkdtemp(); B = os.environ.get('TEXBIN', os.path.expanduser('~/TinyTeX/bin/windows')) + '/'
    open(W + '/f.tex', 'w', encoding='utf-8').write(pre + '\\begin{document}\n' + '\n'.join('\\setbox0\\hbox{' + p + '}\\shipbox' for _, p in parts) + '\n\\end{document}\n')
    r = subprocess.run([B + 'latex', '-interaction=nonstopmode', 'f.tex'], cwd=W, capture_output=True, text=True, errors='replace', timeout=100)
    errs = re.findall(r'^! .*(?:\n.*){0,6}', r.stdout, re.M); print(len(parts), 'figures,', len(errs), 'errors'); [print(e[:400]) for e in errs[:6]]
    subprocess.run([B + 'dvisvgm', '--page=1-', '--no-fonts', '--exact-bbox', '--precision=2', '-o', '%3p.svg', 'f.dvi'], cwd=W, capture_output=True, timeout=100)
    out = sorted(glob.glob(W + '/*.svg')); assert len(out) == len(parts), (len(out), len(parts))
    for (n, _), f in zip(parts, out):
        s = open(f, encoding='utf-8').read(); s = re.sub(r"(width|height)='([\d.]+)pt'", lambda m: f"{m[1]}='{float(m[2])*1.45:.1f}'", s, count=2)
        open(os.path.join(R, 'physics', 'fig', n + '.svg'), 'w', encoding='utf-8', newline='\n').write(s)
if __name__ == '__main__':
    if '--figs' in sys.argv: figs()
    d = json.load(open(T, encoding='utf-8')); L = d['lessons']; was = [STRIP.sub('', l['html']) for l in L]; new = list(was); n = 0; ins = {}
    for m in re.finditer(r'@@ (\d+)\.(\d+) \| ([\w-]+) \| ([^\n]*)\n(.*?)(?=\n@@ |\Z)', open(os.path.join(H, 'additions.txt'), encoding='utf-8').read(), re.S):
        ins.setdefault(int(m[1]), []).append((int(m[2]), m[3], m[4].strip(), m[5]))
    for i, a in ins.items():
        P = [x for x in re.split(r'(?=<h4 class="mq-h">)', was[i]) if x]; assert ''.join(P) == was[i]
        for j, key, focus, body in a:
            P[j] += f'<div class="mq-new" data-ns="{key}"><p class="mq-newlab">{LAB}: {focus}</p>' + conv(body, focus) + '<!--/new--></div>'; n += 1
        new[i] = ''.join(P)
    assert [STRIP.sub('', x) for x in new] == was, 'something other than the additions changed'
    for l, x in zip(L, new): l['html'] = x
    open(T, 'w', encoding='utf-8', newline='').write(json.dumps(d, ensure_ascii=False, separators=(',', ':')))
    print(n, 'additions in', len(ins), 'lessons; the rest is unchanged')
