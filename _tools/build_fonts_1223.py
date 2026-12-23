# 2026-12-23 の作り直しで使う書体（Zen Kaku Gothic New）を、サイトで使っている文字だけの woff2 にする。
# 文を書き足して新しい漢字が増えたら、これを動かして出てきた @font-face を styles.css の「自前の書体 1223」の所に貼り替える。
# 入っていない文字は Google Fonts から自動で読まれる（--serif / --en の後ろの候補）。
# 使い方: python _tools/build_fonts_1223.py <元フォントの置き場>   （無料・SIL OFL 1.1。google/fonts の ofl/zenkakugothicnew と ofl/ibmplexmono）
import sys, io, os, html
from fontTools.ttLib import TTFont
from fontTools import subset
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = sys.argv[1]
OUT = os.path.join(ROOT, 'assets', 'fonts')
chars = set()
for d, ds, fs in os.walk(ROOT):
    ds[:] = [x for x in ds if x not in ('_an', '_tools', 'assets', '.git', '.wrangler')]
    for n in fs:
        if n.endswith(('.html', '.js', '.css')) and '_before_' not in n:
            chars |= set(html.unescape(io.open(os.path.join(d, n), encoding='utf-8', errors='ignore').read()))
cps = {ord(c) for c in chars if ord(c) >= 0x20}
cps |= set(range(0x20, 0x7f)) | set(range(0x3000, 0x3100)) | set(range(0xff01, 0xff5f))
cps |= {0x2014, 0x2015, 0x2018, 0x2019, 0x201c, 0x201d, 0x2026, 0x2025, 0x30fb, 0x00b7, 0x2192, 0x2197, 0x00d7}
def ranges(cs):
    cs = sorted(cs); out = []; i = 0
    while i < len(cs):
        j = i
        while j + 1 < len(cs) and cs[j + 1] == cs[j] + 1: j += 1
        out.append('U+%X' % cs[i] if i == j else 'U+%X-%X' % (cs[i], cs[j])); i = j + 1
    return ','.join(out)
def build(src, out, fam, w):
    f = TTFont(os.path.join(SRC, src))
    o = subset.Options(); o.flavor = 'woff2'; o.layout_features = ['*']; o.notdef_outline = True
    s = subset.Subsetter(o); s.populate(unicodes=sorted(cps)); s.subset(f)
    have = set(f.getBestCmap().keys()); f.flavor = 'woff2'; f.save(os.path.join(OUT, out))
    return '@font-face{font-family:"%s";font-style:normal;font-weight:%d;font-display:swap;src:url(assets/fonts/%s) format("woff2");unicode-range:%s}' % (fam, w, out, ranges(have))
css = []
for w, n in ((400, 'Regular'), (700, 'Bold'), (900, 'Black')):
    css.append(build('zenkakugothicnew_ZenKakuGothicNew-%s.ttf' % n, 'zen-%d.woff2' % w, 'Zen Kaku Gothic New W', w))
# IBM Plex Mono は予約名（Reserved Font Name "Plex"）があるので削った版を作らず、Google Fonts から読む。
io.open(os.path.join(SRC, 'fontface.css'), 'w', encoding='utf-8').write('\n'.join(css) + '\n')
print('chars', len(cps))
