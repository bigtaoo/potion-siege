"""Store covers from the current art: potion heroes on the left, the Gear King and his army on the right.
usage: python tools/store_cover.py <out dir> [--title "POTION SIEGE"] [--tag "Merge potions. Hold the wall."]
Writes cover_landscape_1920x1080.png, cover_portrait_1080x1920.png and cover_square_800x800.png.
Sources are the full-size generations in art/style and art/shots, cut with tools/cutout.py."""
import math
import os
import sys
from PIL import Image, ImageDraw, ImageFilter, ImageFont

sys.path.insert(0, os.path.dirname(__file__))
from cutout import background_mask  # noqa: E402

ROOT = os.path.join(os.path.dirname(__file__), "..")
HEROES = ["fire4_r3", "lightning4_r3", "ice4_r3", "vine4_r1", "tide4_r1", "umbra4_r2"]
ARMY = {"gear": "art/shots/bosses/gear_b.png", "grunt": "art/style/enemy_grunt_r2.png",
        "flyer": "art/style/enemy_flyer_r2.png", "runner": "art/style/enemy_runner_r2.png"}
BG = "art/shots/chapters/foundry_b.png"
FONT = "C:/Windows/Fonts/seguibl.ttf"


def cut(path):
    """The sprite on a transparent ground, cropped to its pixels."""
    rgb = Image.open(os.path.join(ROOT, path)).convert("RGB")
    mask = background_mask(rgb)
    alpha = mask.point(lambda v: 0 if v else 255).filter(ImageFilter.GaussianBlur(0.8))
    out = rgb.convert("RGBA")
    out.putalpha(alpha)
    return out.crop(out.getbbox())


def fit(im, h):
    return im.resize((max(1, round(im.width * h / im.height)), h), Image.LANCZOS)


def put(canvas, im, cx, base, h, flip=False, shadow=True):
    """Stand a sprite of height h with its feet at y=base, centred on cx."""
    s = fit(im, h)
    if flip:
        s = s.transpose(Image.FLIP_LEFT_RIGHT)
    x, y = round(cx - s.width / 2), round(base - s.height)
    if shadow:
        sh = Image.new("RGBA", canvas.size, (0, 0, 0, 0))
        d = ImageDraw.Draw(sh)
        w = s.width * 0.42
        d.ellipse([cx - w, base - h * 0.05, cx + w, base + h * 0.05], fill=(10, 6, 20, 150))
        canvas.alpha_composite(sh.filter(ImageFilter.GaussianBlur(h * 0.03)))
    glow = Image.new("RGBA", s.size, (0, 0, 0, 0))
    glow.putalpha(s.getchannel("A").filter(ImageFilter.MaxFilter(9)))
    rim = Image.new("RGBA", s.size, (20, 12, 30, 255))
    rim.putalpha(glow.getchannel("A"))
    canvas.alpha_composite(rim, (x, y))
    canvas.alpha_composite(s, (x, y))


def radial(size, cx, cy, r, color):
    layer = Image.new("RGBA", size, (0, 0, 0, 0))
    ImageDraw.Draw(layer).ellipse([cx - r, cy - r, cx + r, cy + r], fill=color)
    return layer.filter(ImageFilter.GaussianBlur(r * 0.45))


def ground(size):
    w, h = size
    bg = Image.open(os.path.join(ROOT, BG)).convert("RGB")
    scale = max(w / bg.width, h / bg.height)
    bg = bg.resize((round(bg.width * scale), round(bg.height * scale)), Image.LANCZOS)
    bg = bg.crop(((bg.width - w) // 2, (bg.height - h) // 2, (bg.width - w) // 2 + w, (bg.height - h) // 2 + h))
    bg = bg.filter(ImageFilter.GaussianBlur(6)).convert("RGBA")
    tint = Image.new("RGBA", size, (34, 18, 52, 150))
    bg.alpha_composite(tint)
    bg.alpha_composite(radial(size, w * 0.25, h * 0.7, min(w, h) * 0.55, (255, 140, 40, 120)))
    bg.alpha_composite(radial(size, w * 0.78, h * 0.6, min(w, h) * 0.5, (150, 60, 255, 110)))
    return bg


def burst(canvas, cx, cy, r):
    """The clash in the middle: a hot core with sparks."""
    canvas.alpha_composite(radial(canvas.size, cx, cy, r * 1.6, (255, 150, 60, 150)))
    canvas.alpha_composite(radial(canvas.size, cx, cy, r, (255, 220, 120, 255)))
    canvas.alpha_composite(radial(canvas.size, cx, cy, r * 0.5, (255, 255, 235, 255)))
    rays = Image.new("RGBA", canvas.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(rays)
    for i in range(14):
        a = i * math.tau / 14 + 0.2
        ln = r * (1.6 if i % 2 else 1.1)
        p = [(cx + math.cos(a) * r * 0.2, cy + math.sin(a) * r * 0.2), (cx + math.cos(a + 0.06) * ln, cy + math.sin(a + 0.06) * ln),
             (cx + math.cos(a - 0.06) * ln, cy + math.sin(a - 0.06) * ln)]
        d.polygon(p, fill=(255, 236, 160, 210))
    canvas.alpha_composite(rays.filter(ImageFilter.GaussianBlur(3)))


def title(canvas, text, cx, cy, size, tag=None):
    font = ImageFont.truetype(FONT, size)
    d = ImageDraw.Draw(canvas)
    box = d.textbbox((0, 0), text, font=font, stroke_width=0)
    tw, th = box[2] - box[0], box[3] - box[1]
    x, y = cx - tw / 2 - box[0], cy - th / 2 - box[1]
    pad = size // 3
    sh = Image.new("RGBA", canvas.size, (0, 0, 0, 0))
    ImageDraw.Draw(sh).text((x + size * 0.04, y + size * 0.08), text, font=font, fill=(10, 4, 20, 220),
                            stroke_width=size // 9, stroke_fill=(10, 4, 20, 220))
    canvas.alpha_composite(sh.filter(ImageFilter.GaussianBlur(size * 0.05)))
    d.text((x, y), text, font=font, fill=(0, 0, 0, 0), stroke_width=size // 9, stroke_fill=(40, 16, 30, 255))
    # gold gradient fill through the glyph mask
    mask = Image.new("L", canvas.size, 0)
    ImageDraw.Draw(mask).text((x, y), text, font=font, fill=255, stroke_width=size // 40, stroke_fill=255)
    grad = Image.new("RGBA", canvas.size, (0, 0, 0, 0))
    gd = ImageDraw.Draw(grad)
    top, bot = int(cy - th / 2 - pad), int(cy + th / 2 + pad)
    for yy in range(top, bot):
        t = (yy - top) / max(1, bot - top)
        c = (255, round(246 - 120 * t), round(170 - 150 * t), 255) if t < 0.55 else (255, round(170 - 60 * (t - 0.55)), 20, 255)
        gd.line([(0, yy), (canvas.width, yy)], fill=c)
    canvas.paste(grad, (0, 0), mask)
    if tag:
        tf = ImageFont.truetype(FONT, size // 3)
        tb = d.textbbox((0, 0), tag, font=tf)
        tx, ty = cx - (tb[2] - tb[0]) / 2 - tb[0], cy + th / 2 + pad * 0.9
        d.text((tx, ty), tag, font=tf, fill=(255, 248, 230, 255), stroke_width=size // 22, stroke_fill=(40, 16, 30, 255))


def compose(size, layout, text, tag):
    canvas = ground(size)
    w, h = size
    L = layout
    burst(canvas, w * L["burst"][0], h * L["burst"][1], min(w, h) * L["burst"][2])
    for kind, (cx, base, hh, flip) in L["army"].items():
        put(canvas, ARMY_IMG[kind], w * cx, h * base, round(h * hh), flip)
    for name, (cx, base, hh) in L["heroes"]:
        put(canvas, HERO_IMG[name], w * cx, h * base, round(h * hh))
    edge = Image.new("RGBA", size, (8, 4, 16, 0))
    m = Image.new("L", size, 255)
    ImageDraw.Draw(m).ellipse([-w * 0.15, -h * 0.15, w * 1.15, h * 1.15], fill=0)
    edge.putalpha(m.filter(ImageFilter.GaussianBlur(min(w, h) * 0.12)).point(lambda v: v * 0.8))
    canvas.alpha_composite(edge)
    title(canvas, text, w * L["title"][0], h * L["title"][1], round(min(w, h) * L["title"][2]), tag)
    return canvas.convert("RGB")


LAYOUTS = {
    "cover_landscape_1920x1080.png": ((1920, 1080), {
        "burst": (0.5, 0.66, 0.16), "title": (0.5, 0.17, 0.15),
        "army": {"flyer": (0.88, 0.42, 0.17, True), "runner": (0.93, 0.98, 0.36, True),
                 "gear": (0.74, 1.0, 0.62, False), "grunt": (0.58, 1.02, 0.36, True)},
        "heroes": [("ice4_r3", (0.08, 0.93, 0.36)), ("lightning4_r3", (0.43, 0.97, 0.36)),
                   ("vine4_r1", (0.14, 1.04, 0.42)), ("fire4_r3", (0.29, 1.02, 0.5))]}),
    "cover_portrait_1080x1920.png": ((1080, 1920), {
        "burst": (0.5, 0.6, 0.2), "title": (0.5, 0.1, 0.128),
        "army": {"flyer": (0.2, 0.3, 0.1, True), "gear": (0.62, 0.6, 0.38, False),
                 "grunt": (0.2, 0.6, 0.22, True), "runner": (0.9, 0.62, 0.21, True)},
        "heroes": [("ice4_r3", (0.14, 0.9, 0.24)), ("lightning4_r3", (0.86, 0.91, 0.25)),
                   ("vine4_r1", (0.28, 1.0, 0.3)), ("fire4_r3", (0.62, 1.01, 0.36))]}),
    "cover_square_800x800.png": ((800, 800), {
        "burst": (0.5, 0.6, 0.16), "title": (0.5, 0.13, 0.112),
        "army": {"gear": (0.77, 0.93, 0.5, False)},
        "heroes": [("ice4_r3", (0.11, 0.97, 0.32)), ("fire4_r3", (0.3, 1.02, 0.46))]}),
}

if __name__ == "__main__":
    args = sys.argv[1:]
    out = args[0] if args else os.path.join(ROOT, "ref/store/covers")
    text = args[args.index("--title") + 1] if "--title" in args else "POTION SIEGE"
    tag = args[args.index("--tag") + 1] if "--tag" in args else "Merge potions. Hold the wall."
    os.makedirs(out, exist_ok=True)
    HERO_IMG = {k: cut(f"art/style/potion_{k}.png") for k in HEROES}
    ARMY_IMG = {k: cut(p) for k, p in ARMY.items()}
    for name, (size, layout) in LAYOUTS.items():
        compose(size, layout, text, tag if size[0] >= 1080 else None).save(os.path.join(out, name))
        print("wrote", os.path.join(out, name))
