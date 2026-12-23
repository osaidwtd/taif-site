#!/usr/bin/env python3
"""One-off: builds static/img, static/fonts and the icons from the real Taif sources.

  python3 tools/assets.py <taif app dir> <catalogue photos dir> <app captures dir>

Needs Pillow, fonttools and brotli. The outputs are committed, so a normal build never runs this.
Nothing here is generated artwork: photos come from the shop, screens from the published app.
"""
import sys, os
from concurrent.futures import ProcessPoolExecutor
from PIL import Image, ImageOps, ImageDraw
APP, CAT, CAP = sys.argv[1:4]
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "static")
IMG = os.path.join(OUT, "img")
GAL = os.path.join(APP, "design/assets/images/gallery")

# name: (source, crop box as fractions or None, widths)
PHOTOS = {
    "notebook-lutf": ("g:6674", None, (480, 800, 1200)),
    "passports": ("g:2594", (0, .12, 1, .92), (480, 800, 1200)),
    "enamel": ("g:2313", (.2, 0, .8667, 1), (480, 800, 1200)),
    "mugs": ("g:2706", (0, 0, 1, .82), (480, 800, 1200)),
    "cork-mug": ("g:7136", (0, .14, 1, .94), (480, 800, 1200)),
    "bottle": ("g:3594", (0, .1, 1, .92), (480, 800, 1200)),
    "tote": ("g:2278", (0, .04, 1, .84), (480, 800, 1200)),
    "spiral": ("g:2806", (0, .12, 1, .95), (480, 800)),
    "pouch": ("g:3757", (0, .1, 1, .8), (480, 800)),
    "enamel-hands": ("g:2593", (0, .12, 1, .82), (480, 800, 1200)),
    "coaster": ("c:F8tR_BdKWDD", (0, .3, 1, .95), (400,)),
    "bookmark": ("c:cat_dhpX", None, (400, 800)),
    "keychain": ("c:I7AR_TdcyTl", (0, .2, 1, .83), (400,)),
    "kids-bottles": ("c:cat_8mmK", None, (400, 800)),
    "steel-bottle": ("c:wZmF_748Wi1", (0, .25, 1, .97), (390,)),
    "kids-case": ("c:8mmK_AlsLmC", (0, .1, 1, .85), (430,)),
    "custom-name": ("c:gYI6_Njl", (0, .2, 1, .92), (430,)),
    "custom-grad": ("c:gYI6_VxpJye", (0, .28, 1, 1), (390,)),
    "custom-photo": ("c:gYI6_PGMjVF", (0, .3, 1, 1), (470,)),
}
SCREENS = {"screen-home": "d1", "screen-store": "d2", "screen-design": "d3", "screen-mugs": "d5", "screen-product": "d6"}

def find(src):
    kind, key = src.split(":")
    if kind == "g": return os.path.join(GAL, f"IMG_{key}.JPG")
    hit = sorted(f for f in os.listdir(CAT) if f.startswith(key))
    return os.path.join(CAT, hit[0])

def photo(item):
    name, (src, box, widths) = item
    im = ImageOps.exif_transpose(Image.open(find(src))).convert("RGB")
    if box: w, h = im.size; im = im.crop((round(box[0]*w), round(box[1]*h), round(box[2]*w), round(box[3]*h)))
    line = []
    for w in widths:
        w = min(w, im.width); r = im.resize((w, round(im.height*w/im.width)), Image.LANCZOS)
        r.save(f"{IMG}/{name}-{w}.webp", quality=78, method=6); line.append(f"{w}x{r.height}")
    return name, line

def screen(item):
    name, src = item
    im = Image.open(f"{CAP}/{src}.png").convert("RGB")
    for w in (360, 720): im.resize((w, round(im.height*w/im.width)), Image.LANCZOS).save(f"{IMG}/{name}-{w}.webp", quality=72, method=6)
    return name, [f"720x{round(im.height*720/im.width)}"]

def brand():
    mark = Image.open(f"{APP}/assets/images/splash-mark.png").convert("RGBA")
    a = mark.getchannel("A"); a = a.crop(a.point(lambda v: 255 if v > 20 else 0).getbbox())
    def tint(alpha, rgb): i = Image.new("RGBA", alpha.size, rgb + (0,)); i.putalpha(alpha); return i
    word = a.crop((0, 0, a.width, round(a.height*.665)))
    word = word.crop(word.getbbox())
    full = tint(a, (255, 255, 255)); full.resize((640, round(a.height*640/a.width)), Image.LANCZOS).save(f"{IMG}/mark-white.webp", quality=90, method=6)
    w = tint(word, (255, 255, 255)); w.resize((240, round(word.height*240/word.width)), Image.LANCZOS).save(f"{IMG}/word-white.webp", quality=92, method=6)
    tint(word, (16, 51, 47)).resize((240, round(word.height*240/word.width)), Image.LANCZOS).save(f"{IMG}/word-ink.webp", quality=92, method=6)
    TEAL = (0x77, 0xB5, 0xB0)
    def disc(size, pad, circle=True, src=full):
        s = size*4; im = Image.new("RGBA", (s, s), TEAL + (0 if circle else 255,))
        if circle: ImageDraw.Draw(im).ellipse((0, 0, s-1, s-1), fill=TEAL + (255,))
        m = src.copy(); k = s*(1-2*pad); m.thumbnail((k, k), Image.LANCZOS)
        im.alpha_composite(m, ((s-m.width)//2, (s-m.height)//2)); return im.resize((size, size), Image.LANCZOS)
    disc(96, .14, src=w).save(f"{IMG}/logo-96.webp", quality=92)
    disc(192, .17, src=full).save(f"{IMG}/logo-192.webp", quality=92)
    disc(48, .1, src=w).save(f"{OUT}/favicon.ico", sizes=[(16, 16), (32, 32), (48, 48)])
    disc(96, .1, src=w).save(f"{OUT}/favicon-96.png")
    disc(180, .15, circle=False).convert("RGB").save(f"{OUT}/apple-touch-icon.png")
    disc(192, .15, circle=False).convert("RGB").save(f"{OUT}/icon-192.png")
    disc(512, .18, circle=False).convert("RGB").save(f"{OUT}/icon-512.png")
    p = Image.open(f"{APP}/assets/patterns/wrapper-pattern.png").getchannel("A")
    p = p.resize((1100, round(p.height*1100/p.width)), Image.LANCZOS)
    tint(p, (16, 51, 47)).save(f"{IMG}/wrap-ink.webp", quality=60, alpha_quality=70, method=6)

def fonts():
    # The app's files hold Arabic only. static/fonts/tajawal-latin-*.woff2 come from Google Fonts (same family, OFL).
    from fontTools import subset
    for w in ("Regular", "Medium", "Bold", "ExtraBold"):
        o = subset.Options(); o.flavor = "woff2"; o.layout_features = ["*"]
        f = subset.load_font(f"{APP}/assets/fonts/Tajawal-{w}.ttf", o)
        s = subset.Subsetter(o); s.populate(unicodes=[*range(0x20, 0x17f), *range(0x600, 0x700), *range(0x2000, 0x2070), 0x20aa, 0x2190, 0x2192, *range(0xfb50, 0xff00)]); s.subset(f)
        subset.save_font(f, f"{OUT}/fonts/tajawal-{w.lower()}.woff2", o)

if __name__ == "__main__":
    with ProcessPoolExecutor(8) as ex:
        jobs = [ex.submit(brand), ex.submit(fonts)]
        for n, l in list(ex.map(photo, PHOTOS.items())) + list(ex.map(screen, SCREENS.items())): print(n, *l)
        [j.result() for j in jobs]
