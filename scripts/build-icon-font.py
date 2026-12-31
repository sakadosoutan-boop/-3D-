#!/usr/bin/env python3
"""画面で使っている絵文字だけを、線画の書体(Noto Emoji, SIL OFL 1.1)から切り出して src/app/icon-font.css を作る。
使い方: pip install fonttools brotli
        python3 scripts/build-icon-font.py <NotoEmoji[wght].ttf>
書体の入手先: https://github.com/google/fonts/tree/main/ofl/notoemoji
新しい絵文字を画面に足した時だけ実行し、続けて npm run build:app。"""
import base64, io, pathlib, re, sys
from fontTools import subset
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer
root = pathlib.Path(__file__).resolve().parent.parent
text = "".join(p.read_text(encoding="utf8") for p in [root / "寝殿造り3D探訪_統合版.html", *sorted((root / "src/app").glob("*.js"))])
used = set(map(ord, re.findall("[\u2600-\u27bf\u2b00-\u2bff\U0001f000-\U0001faff]", text))) - set(map(ord, "✕✓✔★☆✦✸✿♪♫"))
font = TTFont(sys.argv[1])
have = sorted(c for c in used if c in font.getBestCmap())
print("no glyph:", "".join(chr(c) for c in sorted(used - set(have))) or "-")
font = instancer.instantiateVariableFont(font, {"wght": 500})
opt = subset.Options(flavor="woff2", layout_features=[], hinting=False, name_IDs=[0, 1, 2, 13, 14], notdef_outline=False)
s = subset.Subsetter(opt); s.populate(unicodes=have + [0xFE0E, 0xFE0F]); s.subset(font)
font.flavor = "woff2"; buf = io.BytesIO(); font.save(buf)
rng = ",".join(f"U+{c:X}" for c in have)
css = ("/* scripts/build-icon-font.py が作る。直接編集しない。線画の絵文字: Noto Emoji (Copyright 2013 Google LLC, SIL Open Font License 1.1) */\n"
       "@font-face{font-family:\"ShindenIcon\";font-style:normal;font-weight:100 900;font-display:block;"
       f"unicode-range:{rng};src:url(data:font/woff2;base64,{base64.b64encode(buf.getvalue()).decode()}) format(\"woff2\")}}\n")
(root / "src/app/icon-font.css").write_text(css, encoding="utf8")
print(len(have), "glyphs", len(buf.getvalue()), "bytes")
