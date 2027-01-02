# サイトで使っている文字だけのフォント（woff2）を作り直す。
# 文を書き足して新しい漢字が増えたら、これを動かすと assets/fonts と styles.css の @font-face が更新される。
# 新しいページを足したときは、先に git add してから動かす（追跡済みのファイルだけを数えるため）。
# 入っていない文字は、今まで通り Google Fonts から自動で読まれる（styles.css の後ろの候補）。
# 使い方: python _tools/build_fonts.py <元フォントの置き場>
#   置き場に次の3つを置く（無料・SIL OFL 1.1）:
#   noto.ttf  = https://github.com/google/fonts/raw/main/ofl/notosansjp/NotoSansJP%5Bwght%5D.ttf
#   sm400.ttf = https://github.com/google/fonts/raw/main/ofl/shipporimincho/ShipporiMincho-Regular.ttf
#   sm500.ttf = https://github.com/google/fonts/raw/main/ofl/shipporimincho/ShipporiMincho-Medium.ttf
import sys, io, os, re, html, subprocess
from fontTools.ttLib import TTFont
from fontTools import subset
from fontTools.varLib import instancer

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = sys.argv[1]
OUT = os.path.join(ROOT, 'assets', 'fonts')
os.makedirs(OUT, exist_ok=True)

files = subprocess.run(['git', 'ls-files', '*.html', '*.js', '*.css'], cwd=ROOT, capture_output=True, text=True).stdout.split()
chars = set()
for p in files:
    chars |= set(html.unescape(io.open(os.path.join(ROOT, p), encoding='utf-8', errors='ignore').read()))
cps = {ord(c) for c in chars if ord(c) >= 0x20}
cps |= set(range(0x20, 0x7f))        # ASCII
cps |= set(range(0x3000, 0x3100))    # 和文の記号・ひらがな・カタカナ
cps |= set(range(0xff01, 0xff5f))    # 全角英数・記号
cps |= {0x2014, 0x2015, 0x2018, 0x2019, 0x201c, 0x201d, 0x2026, 0x2025, 0x30fb, 0x00b7, 0x2192, 0x2197, 0x00d7, 0x2160, 0x2161, 0x2162}

def build(src_font, out_name):
    opts = subset.Options()
    opts.flavor = 'woff2'
    opts.layout_features = ['*']
    opts.name_IDs = ['*']
    opts.notdef_outline = True
    sub = subset.Subsetter(opts)
    sub.populate(unicodes=sorted(cps))
    sub.subset(src_font)
    have = set(src_font.getBestCmap().keys())
    src_font.flavor = 'woff2'
    src_font.save(os.path.join(OUT, out_name))
    return have

def ranges(cs):
    cs = sorted(cs); out = []; i = 0
    while i < len(cs):
        j = i
        while j + 1 < len(cs) and cs[j + 1] == cs[j] + 1: j += 1
        out.append('U+%X' % cs[i] if i == j else 'U+%X-%X' % (cs[i], cs[j])); i = j + 1
    return ','.join(out)

faces = []
for w in (300, 400):
    f = instancer.instantiateVariableFont(TTFont(os.path.join(SRC, 'noto.ttf')), {'wght': w})
    have = build(f, 'noto-%d.woff2' % w)
    faces.append(('Noto Sans JP W', w, 'noto-%d.woff2' % w, have))
for w, fn in ((400, 'sm400.ttf'), (500, 'sm500.ttf')):
    have = build(TTFont(os.path.join(SRC, fn)), 'shippori-%d.woff2' % w)
    faces.append(('Shippori Mincho W', w, 'shippori-%d.woff2' % w, have))

css = '/* fonts:start (_tools/build_fonts.py が作る。手で直さない) */\n'
for fam, w, fn, have in faces:
    css += '@font-face{font-family:"%s";font-style:normal;font-weight:%d;font-display:swap;src:url(assets/fonts/%s) format("woff2");unicode-range:%s}\n' % (fam, w, fn, ranges(have))
css += '/* fonts:end */\n'
p = os.path.join(ROOT, 'styles.css')
s = io.open(p, encoding='utf-8', newline='').read()
if '/* fonts:start' in s:
    s = re.sub(r'/\* fonts:start.*?/\* fonts:end \*/\r?\n', lambda m: css, s, flags=re.S)
else:
    s = css + s
io.open(p, 'w', encoding='utf-8', newline='').write(s)
for fam, w, fn, have in faces:
    print(fn, os.path.getsize(os.path.join(OUT, fn)) // 1024, 'KB', len(have), 'chars')
missing = [chr(c) for c in cps if c > 0x7f and all(c not in h for _, _, _, h in faces[:1])]
print('Noto に無い文字:', ascii(''.join(sorted(missing))[:80]))
