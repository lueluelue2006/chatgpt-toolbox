"""生成“公式手写体”用的字体，输出到 features/reading/formula-fonts/。平时不用运行，成品已纳入 Git。

官网用 KaTeX 排公式。KaTeX 按自己字体的尺寸算好每个符号的位置，直接换成别的字体会错位。
所以这里逐个取 CuteNote 的字形，缩放到 KaTeX 对应字形的高度和基线上，排版就不用动。
手写字形太小、放大会发粗，或者两个字母画得一样时，不收进来，页面会自动用回官网字形。

需要重新生成时（例如官网升级了 KaTeX）：
1. 下载 https://github.com/EmteeWhy/CuteNote 的 fonts/CuteNote-Regular.ttf 和 CuteNote-Bold.ttf，
   当前成品用的是提交 254b7b43bf513600aa39dc1908a84229b5e05f9c。
2. 下载 npm 包 katex，版本和官网一致（页面样式 .katex .katex-version::after 里有），当前是 0.16.45。
3. python build/formula-fonts.py <CuteNote 字体目录> <katex/dist/fonts 目录>，需要 fonttools 和 brotli。

CuteNote 按 SIL Open Font License 1.1 发布，修改后的字体沿用同一许可。版权和许可写进了每个字体文件，
全文在 features/reading/formula-fonts/OFL.txt。
"""

import sys
from collections import defaultdict
from pathlib import Path
from unicodedata import normalize

from fontTools.fontBuilder import FontBuilder
from fontTools.pens.boundsPen import BoundsPen
from fontTools.pens.recordingPen import DecomposingRecordingPen
from fontTools.pens.transformPen import TransformPen
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.ttLib import TTFont

OUT = Path(__file__).resolve().parent.parent / 'features/reading/formula-fonts'

# CuteNote 的小写字母比 KaTeX 高，统一缩到 0.9 后两边的 x 高度一致。
LETTER = 0.9
DELIMITERS = set('()[]{}|‖∣∥⌈⌉⌊⌋⟨⟩/\\')
# KaTeX 的 \hat 和 \tilde 用的是键盘上的 ^ 和 ~。
ACCENTS = set('^~ˆ˜¯ˉ˙¨´`˘ˇ˚⃗′')
OPERATORS = (
    set(map(chr, [*range(0x2190, 0x2300), *range(0x27F0, 0x2800)])) | set('+=<>±×÷¬⋅·∗∘•')
)
# 根号由 KaTeX 用 SVG 画；行内的小积分号在 Size1；手写的省略号挤成一团。
KEEP_OFFICIAL = set('√∫∬∭∮…')
# KaTeX 主字体里没有、但德语文字会用到的符号。官网原来靠系统字体补。
EXTRA = '«»€'
# 德语的下引号 CuteNote 没有画，把上引号移到逗号的高度。
LOW_QUOTES = {'„': '”', '‚': '’'}
# 希腊字母的异体写法：数学斜体区的码位。公式里它们和正体可能代表不同的量，不能画成一样。
GREEK_VARIANTS = {
    'ϵ': 0x1D716, 'ϑ': 0x1D717, 'ϰ': 0x1D718, 'ϕ': 0x1D719, 'ϱ': 0x1D71A, 'ϖ': 0x1D71B, '∂': 0x1D715,
}  # fmt: skip
# CuteNote 把这两个画成了普通的 ρ 和 π。
MISDRAWN = set('ϱϖ')


class Source:
    """一个源字体，按字形名取轮廓和边界。"""

    def __init__(self, path):
        self.font = TTFont(path)
        self.cmap = self.font.getBestCmap()
        self.glyphs = self.font.getGlyphSet()

    def name(self, char):
        return self.cmap.get(ord(char))

    def width(self, glyph):
        return self.glyphs[glyph].width

    def bounds(self, glyph):
        pen = BoundsPen(self.glyphs)
        self.glyphs[glyph].draw(pen)
        return pen.bounds

    def contours(self, glyph):
        pen = DecomposingRecordingPen(self.glyphs)
        self.glyphs[glyph].draw(pen)
        result, current = [], []
        for step in pen.value:
            current.append(step)
            if step[0] in ('closePath', 'endPath'):
                result.append(current)
                current = []
        return result


def center(box, axis):
    return (box[axis] + box[axis + 2]) / 2


def area(contour):
    points = [point for _, args in contour for point in args if point]
    xs, ys = zip(*points)
    return (max(xs) - min(xs)) * (max(ys) - min(ys))


def replay(contours, pen):
    for contour in contours:
        for step, args in contour:
            getattr(pen, step)(*args)


def draw(source, glyph, char, pen):
    """画出字形。三个字符容易认错，用字体自己的笔画改一下。"""
    if char == '0':
        # 中间的点缩成下标后会让 0 看起来像 θ。点是面积最小的那条轮廓。
        contours = sorted(source.contours(glyph), key=area)
        assert len(contours) == 3, '0 的画法变了'
        replay(contours[1:], pen)
    elif char == 'u':
        # 原字形没有右下的尾巴，和 υ 一样。把同一风格的 n 转 180 度正好是带尾巴的 u。
        italic = glyph == source.cmap[0x1D462]
        turned = source.cmap[0x1D45B] if italic else source.name('n')
        box, target = source.bounds(turned), source.bounds(glyph)
        dx = (box[0] + box[2] + target[0] + target[2]) / 2
        dy = box[3] + target[1]
        replay(source.contours(turned), TransformPen(pen, (-1, 0, 0, -1, dx, dy)))
    else:
        replay(source.contours(glyph), pen)
        if char == 'Z':
            # 加一小横，和 2 区分。
            minus = source.name('−')
            box, bar, sx, sy = source.bounds(glyph), source.bounds(minus), 0.62, 0.8
            dx, dy = center(box, 0) - center(bar, 0) * sx, center(box, 1) - center(bar, 1) * sy
            replay(source.contours(minus), TransformPen(pen, (sx, 0, 0, sy, dx, dy)))


def save(filename, items, redraw=False):
    """items：字符 -> (源字体, 源字形, (横缩放, 竖缩放, 横移, 竖移), 字宽)"""
    order, cmap, outlines, widths = ['.notdef'], {}, {'.notdef': TTGlyphPen(None).glyph()}, {}
    widths['.notdef'] = 500
    for char, (source, glyph, (sx, sy, dx, dy), width) in sorted(items.items()):
        name = f'u{ord(char):04X}'
        pen = TTGlyphPen(None)
        draw(source, glyph, char if redraw else '', TransformPen(pen, (sx, 0, 0, sy, dx, dy)))
        order.append(name)
        cmap[ord(char)] = name
        outlines[name] = pen.glyph()
        widths[name] = round(width)
    builder = FontBuilder(1000, isTTF=True)
    builder.setupGlyphOrder(order)
    builder.setupCharacterMap(cmap)
    builder.setupGlyf(outlines)
    table = builder.font['glyf']
    builder.setupHorizontalMetrics({n: (widths[n], getattr(table[n], 'xMin', 0)) for n in order})
    builder.setupHorizontalHeader(ascent=900, descent=-300)
    notice = (OUT / 'OFL.txt').read_text('utf8')
    builder.setupNameTable(
        {
            'copyright': notice.split('\n\n')[0],
            'familyName': 'Toolbox Formula ' + filename,
            'styleName': 'Regular',
            'licenseDescription': 'Modified from CuteNote. ' + notice,
            'licenseInfoURL': 'https://openfontlicense.org',
        }
    )
    builder.setupOS2(sTypoAscender=900, sTypoDescender=-300, usWinAscent=900, usWinDescent=300)
    builder.setupPost()
    builder.font.flavor = 'woff2'
    builder.save(OUT / f'{filename}.woff2')
    print(f'{filename}.woff2：{len(cmap)} 个字符')


def letter(source, glyph):
    return source, glyph, (LETTER, LETTER, 0, 0), source.width(glyph) * LETTER


def fit(source, glyph, official, target, keep_width):
    """高度和基线贴合官网字形。keep_width 时字宽也用官网的，并对齐中心。"""
    box, goal = source.bounds(glyph), official.bounds(target)
    sy = (goal[3] - goal[1]) / (box[3] - box[1])
    sx = min(max(sy, 0.8), 1.05)
    dy = goal[1] - box[1] * sy
    if not keep_width:
        return (sx, sy, 0, dy), source.width(glyph) * sx
    return (sx, sy, center(goal, 0) - center(box, 0) * sx, dy), official.width(target)


def main_item(source, glyph, official, target, char):
    if char == '-':
        # 德语复合词的连字符。原字形和减号一样长，收到官网的宽度。
        box, goal = source.bounds(glyph), official.bounds(target)
        sx = (goal[2] - goal[0]) / (box[2] - box[0])
        dx = center(goal, 0) - center(box, 0) * sx
        dy = center(goal, 1) - center(box, 1) * LETTER
        return source, glyph, (sx, LETTER, dx, dy), official.width(target)
    if char in DELIMITERS or char in ACCENTS:
        keep_width = char in ACCENTS or char in '∣∥/'
        (sx, sy, dx, dy), width = fit(source, glyph, official, target, keep_width)
        # 手写字母略高，重音上移一点才不会压到字母。撇号不在字母正上方，不用移。
        if char in ACCENTS and char != '′':
            dy += 55 if char in '^~ˆ˜ˇ' else 60
        return source, glyph, (sx, sy, dx, dy), width
    if char in OPERATORS:
        box, goal = source.bounds(glyph), official.bounds(target)
        scale = (goal[2] - goal[0]) / (box[2] - box[0])
        if scale > 1.3:
            return None
        scale = min(1.15, max(0.85, scale))
        dx = center(goal, 0) - center(box, 0) * scale
        dy = center(goal, 1) - center(box, 1) * scale
        return source, glyph, (scale, scale, dx, dy), official.width(target)
    return letter(source, glyph)


def build_main(filename, source, official):
    items, kept = {}, []
    for code, target in official.cmap.items():
        char, glyph = chr(code), source.cmap.get(code)
        if not glyph or code <= 0x20 or code == 0xA0 or char in KEEP_OFFICIAL:
            continue
        if char in OPERATORS and not (source.bounds(glyph) and official.bounds(target)):
            continue
        item = main_item(source, glyph, official, target, char)
        if item:
            items[char] = item
        else:
            kept.append(char)
    for char in EXTRA:
        if char not in items and source.name(char):
            items[char] = letter(source, source.name(char))
    for char, upper in LOW_QUOTES.items():
        source_glyph, glyph, (sx, sy, dx, _), width = letter(source, source.name(upper))
        drop = (source.bounds(source.name(','))[1] - source.bounds(glyph)[1]) * LETTER
        items[char] = source_glyph, glyph, (sx, sy, dx, drop), width
    print('保留官网字形：', ''.join(kept))
    save(filename, items, redraw=True)


def greek_source(char):
    """KaTeX 用普通希腊字母的码位，CuteNote 的斜体在数学字母区，大写、小写、异体分三段。"""
    if 'Α' <= char <= 'Ω':
        return 0x1D6E2 + ord(char) - ord('Α')
    if 'α' <= char <= 'ω':
        return 0x1D6FC + ord(char) - ord('α')
    return GREEK_VARIANTS.get(char)


def build_math(filename, source, official):
    items = {}
    for index in range(26):
        for first, base in (('A', 0x1D434), ('a', 0x1D44E)):
            char = chr(ord(first) + index)
            # Unicode 把斜体 h 单独放在普朗克常数的位置。
            code = 0x210E if char == 'h' else base + index
            items[char] = letter(source, source.cmap[code])
    for char in sorted(map(chr, official.cmap)):
        code = greek_source(char)
        if code:
            # 码位对错一位，α 就会显示成 η。Unicode 的兼容分解能反查出它是哪个字母。
            assert normalize('NFKC', chr(code)) == normalize('NFKC', char), char
            # 异体在数学字母区里和正体画得一样，普通码位上才是单独画的。
            glyph = source.name(char) if char in GREEK_VARIANTS else source.cmap.get(code)
        elif char in 'ℓℏ':
            glyph = source.name(char)
        else:
            continue
        if glyph and char not in MISDRAWN:
            items[char] = letter(source, glyph)
    same = defaultdict(list)
    for char, (_, glyph, _, _) in items.items():
        same[repr(source.contours(glyph))].append(char)
    groups = {''.join(sorted(chars)) for chars in same.values() if len(chars) > 1}
    # 这两对在官网字体里也几乎一样，其余字母必须分得开。
    assert groups <= {'oο', 'YΥ'}, f'有字母画得一样：{groups}'
    save(filename, items, redraw=True)


def build_size(filename, source, official):
    """大号的括号、求和号和积分号。CuteNote 每种都画了多档，取高度最接近的一档。"""
    table = source.font['MATH'].table.MathVariants
    sizes = {
        glyph: [record.VariantGlyph for record in construction.MathGlyphVariantRecord]
        for glyph, construction in zip(table.VertGlyphCoverage.glyphs, table.VertGlyphConstruction)
    }
    items = {}
    for code, target in official.cmap.items():
        char, base, goal = chr(code), source.cmap.get(code), official.bounds(target)
        # 239B 到 23B7 是拼接超高括号的零件，得和官网的其余零件接得上。
        if not base or not goal or code <= 0x20 or char == '√' or 0x239B <= code <= 0x23B7:
            continue

        def height_gap(glyph):
            box = source.bounds(glyph)
            return abs((box[3] - box[1]) - (goal[3] - goal[1]))

        glyph = min([base, *sizes.get(base, [])], key=height_gap)
        box = source.bounds(glyph)
        tall, wide = (goal[3] - goal[1]) / (box[3] - box[1]), (goal[2] - goal[0]) / (box[2] - box[0])
        if char in '⨀⨁⨂⨄⨆∐' and (not 0.8 < tall / wide < 1.25 or max(tall, wide) > 1.3):
            continue
        items[char] = source, glyph, *fit(source, glyph, official, target, char in '∫∬∭∮ˆ˜∣∥‖⏐')
    save(filename, items)


def main():
    if len(sys.argv) != 3:
        sys.exit('用法：python build/formula-fonts.py <CuteNote 字体目录> <katex/dist/fonts 目录>')
    cute, katex = map(Path, sys.argv[1:])
    regular, bold = Source(cute / 'CuteNote-Regular.ttf'), Source(cute / 'CuteNote-Bold.ttf')

    def official(name):
        return Source(katex / f'KaTeX_{name}.ttf')

    build_main('main-regular', regular, official('Main-Regular'))
    build_main('main-bold', bold, official('Main-Bold'))
    build_math('math-regular', regular, official('Math-Italic'))
    build_math('math-bold', bold, official('Math-BoldItalic'))
    for size in range(1, 5):
        build_size(f'size{size}', regular, official(f'Size{size}-Regular'))
    # KaTeX 的双线体用普通大写字母的码位。CuteNote 只画了这七个，其余用官网字形。
    letters = zip('CHNPQRZ', 'ℂℍℕℙℚℝℤ')
    save('blackboard', {char: letter(regular, regular.name(double)) for char, double in letters})


main()
