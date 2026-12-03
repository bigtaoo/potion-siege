"""Bake the glass look into the potion pictures: one even outline, an arc of light upper left, a
dark reflection lower right and a glow inside the liquid. Reads the untouched pictures kept in
art/cut/glass_src and writes art/web (then run tools/to_webp.py). The alpha never changes, so the
rig frames, the eyes' and mouth's shapes and rooms (src/view/rig/potion*.json) stay valid.

The outline is a band of P.line (0x24140a) from the silhouette's edge OUTLINE units deep, as shown
on a 1080-wide design screen: the pictures are drawn at different sizes (src/view/battleView/
figures.ts), so each picture gets its own depth in its own pixels. Ink past that depth (the old,
thicker outline) takes the colour of the nearest pixel inside it, which widens the glass rim.

The light arc and the dark reflection follow the bottle's silhouette for the bodies, stay clear of
the eyes and mouth (they are copied into moving parts, so a sharp line across them would tear) and
of the neck (it bends). An ultimate is no bottle, so its vessel is an ellipse given below.

usage: python tools/glass_potions.py [kind ...]   (all nine when none given)"""
import json
import sys
from pathlib import Path

import numpy as np
from PIL import Image
from scipy import ndimage as ndi

ROOT = Path(__file__).parent.parent
SRC, OUT, RIGS = ROOT / "art/cut/glass_src", ROOT / "art/web", ROOT / "src/view/rig"

LINE = np.array([0x24, 0x14, 0x0A], float)
OUTLINE = 3.25  # design units
LIGHT = np.array([-0.6, -0.8])  # light comes from the upper left (y grows down)
STICKER = np.array([14, 12, 18], float)
WARM_PURPLE = np.array([92, 58, 104], float)

# Shown height of the pictures in design units: a 2-star bottle (80 x 1.18 upright x 1.05) times
# the kind's size; an ultimate is 150 high unless its 155 width cap makes it lower.
BODY_SHOWN = 80 * 1.18 * 1.05
SIZE = {"arcane": 0.9, "lightning": 0.82, "wind": 0.9, "light": 0.9, "metal": 0.9}

# The liquid's colour (POTIONS[kind].lid in src/view/art.ts) and its glow (POTIONS[kind].glow[1]);
# None: no liquid to light (the gem, the metal flask).
LIQUID = {
    "arcane": (0x8A0DD0, 0xD9A6FF),
    "fire": (0xFE9603, 0xFFD46A),
    "ice": (0x11F9F9, 0xC8FBFF),
    "light": None,
    "lightning": (0xFED501, 0xFFF39A),
    "metal": None,
    "poison": (0xDFFD21, 0xF4FFA8),
    "vine": None,
    "wind": (0xA9E6EA, 0xF0FFFF),
}

# How a body's arc of light is laid: its width and strength against the usual. The pewter flask
# shines broad and hard, as metal does.
ARC = {"metal": (2.4, 1.0)}

# A small window of light on each body, a streak along the arc where it faces the light most:
# its length and strength. The gem and the flask hold no liquid to glow: it is their shine.
SPOT = {"light": (0.12, 1.0), "metal": (0.14, 1.0)}
SPOT_DEFAULT = (0.1, 0.9)

# Bodies cut as a gem, lit facet by facet.
GEMS = {"light"}

# An ultimate's glass or metal vessel: centre x, centre y, half width, half height, in its
# picture's pixels. The barrel (poison) and the clay pot (vine) are neither: outline only.
ULT_VESSEL = {
    "arcane": (245, 215, 160, 156),
    "fire": (206, 312, 124, 78),
    "ice": (248, 256, 150, 138),
    "light": (228, 240, 80, 95),
    "lightning": (175, 213, 100, 72),
    "metal": (280, 245, 140, 105),
    "wind": (208, 213, 88, 86),
}


def rgb(c):
    return np.array([(c >> 16) & 255, (c >> 8) & 255, c & 255], float)


def shown_height(kind, part, h, w):
    if part == "body":
        return BODY_SHOWN * SIZE.get(kind, 1)
    return min(150, 155 * h / w)


def even_outline(px, inside, depth, t):
    """Pull the silhouette in (or push it out) until the outline is t deep, and paint it P.line.

    The outline is the sticker ink plus the art's own line just inside it; its usual depth is
    measured, and the edge moves by the difference. Moving the edge, not the ink's inner side,
    keeps the glass rim, the gaps between flames and the hands' dark fill as they were drawn."""
    lum = px[..., :3] @ np.array([0.299, 0.587, 0.114])
    sticker = inside & (np.abs(px[..., :3] - STICKER).max(-1) <= 6)
    sticker = ndi.binary_propagation(sticker & (depth <= 2.5), mask=sticker)
    band = sticker | (inside & (lum < 32) & ndi.binary_dilation(sticker, structure=disk(5)))
    rim = band & ndi.binary_dilation(inside & ~band)
    w = float(np.median(depth[rim]))
    e = w - t
    signed = depth - ndi.distance_transform_edt(~inside)
    a = px[..., 3] / 255
    alpha = np.where(signed - e > 1.5, a, np.clip(signed - e + 0.5, 0, 1))
    if e < 0:  # grow: the new rim is outline ink
        grown = (alpha > 0) & ~inside
        px = px.copy()
        px[grown, :3] = LINE
        band = band | grown
    out = px.copy()
    out[..., 3] = alpha * 255
    new_inside = alpha >= 0.5
    new_depth = ndi.distance_transform_edt(new_inside)
    k = np.clip(t + 0.5 - new_depth, 0, 1) * new_inside
    k = np.maximum(k, band * new_inside)
    out[..., :3] = out[..., :3] * (1 - k[..., None]) + LINE * k[..., None]
    return out, new_inside, new_depth, w


def disk(r):
    y, x = np.ogrid[-r : r + 1, -r : r + 1]
    return x * x + y * y <= r * r


def sheen(px, inside, lum, light_band, dark_band, keep):
    """Lay the arc of light and the dark reflection, each a 0..1 strength map, where `keep` allows."""
    out = px.copy()
    a = ndi.gaussian_filter(light_band, 0.8) * keep * (lum > 60)
    b = ndi.gaussian_filter(dark_band, 0.8) * keep * (lum > 40)
    c = out[..., :3]
    lit = c + (np.array([255, 253, 244.0]) - c) * 0.85
    shade = c * 0.72 * 0.85 + WARM_PURPLE * 0.15
    c = c * (1 - a[..., None]) + lit * a[..., None]
    c = c * (1 - b[..., None]) + shade * b[..., None]
    out[..., :3] = c
    return out


def liquid_glow(px, inside, depth, t, liquid, keep):
    """Light the liquid from inside: a soft core a little below its middle, in the glow colour."""
    if not liquid:
        return px
    col, glow = rgb(liquid[0]), rgb(liquid[1])
    c = px[..., :3]
    near = np.sqrt(((c - col) ** 2).sum(-1)) < 95
    wet = near & inside & (depth > t + 3)
    if wet.sum() < 50:
        return px
    ys, xs = np.nonzero(wet)
    cy, cx = ys.mean() + 0.12 * (ys.max() - ys.min()), xs.mean()
    ry, rx = 0.5 * (ys.max() - ys.min()), 0.5 * (xs.max() - xs.min())
    yy, xx = np.mgrid[0 : px.shape[0], 0 : px.shape[1]]
    r = np.sqrt(((yy - cy) / max(ry, 1)) ** 2 + ((xx - cx) / max(rx, 1)) ** 2)
    k = np.clip(1 - r, 0, 1) ** 1.5 * 0.5 * ndi.gaussian_filter(wet.astype(float), 1.5)
    out = px.copy()
    out[..., :3] = c * (1 - k[..., None]) + glow * k[..., None]
    return out


def facets(px, inside):
    """Light a cut gem facet by facet: those facing the light paler, those turned away deeper.
    The facets are the light patches between its drawn edges, read off the picture as it is now;
    the one biggest, the face, is left, and which way each faces is from the middle of them all."""
    lum = px[..., :3] @ np.array([0.299, 0.587, 0.114])
    lab, n = ndi.label(inside & (lum > 110))
    if n < 2:
        return px
    sizes = ndi.sum(np.ones_like(lum), lab, range(1, n + 1))
    face = int(np.argmax(sizes)) + 1
    centre = np.array(np.nonzero(lab > 0)).mean(1)
    out = px.copy()
    for i in range(1, n + 1):
        if sizes[i - 1] < 300 or i == face:
            continue
        m = lab == i
        d = np.array(np.nonzero(m)).mean(1) - centre
        d = d[::-1] / (np.hypot(*d) + 1e-6)  # x, y
        facing = d @ LIGHT
        lit = np.clip((facing - 0.2) / 0.6, 0, 1) * 0.5
        deep = np.clip((-facing - 0.2) / 0.6, 0, 1) * 0.2
        k = ndi.gaussian_filter(m.astype(float), 0.7) * m
        c = out[..., :3]
        to = np.array([255, 250, 214.0]) if lit else c * 0.8
        amt = (lit or deep) * k
        out[..., :3] = c * (1 - amt[..., None]) + to * amt[..., None]
    return out


def body_keep(kind, shape):
    """Where a sharp sheen may go on a body: below the neck, clear of the eyes and mouth."""
    rig = json.loads((RIGS / f"potion{kind.capitalize()}.json").read_text())
    keep = np.ones(shape, float)
    parts = {p["name"]: p for p in rig["parts"]}
    neck = parts["neck"]["frame"]
    keep[: neck[1] + neck[3] + 6] = 0
    for name in ("eyeL", "eyeR", "mouth"):
        x, y, w, h = parts[name]["frame"]
        l, tp, r, b = parts[name].get("room", [0, 0, 0, 0])
        m = 5
        keep[max(0, y - tp - m) : y + h + b + m, max(0, x - l - m) : x + w + r + m] = 0
    return ndi.gaussian_filter(keep, 2)


def spot(band, facing, keep, nx, ny, h, length, strength):
    """A short streak of light along the arc, centred where it faces the light most."""
    ok = band & (keep > 0.9)
    if not ok.any():
        return np.zeros(band.shape)
    f = np.where(ok, facing, -9)
    y, x = np.unravel_index(np.argmax(f), f.shape)
    tx, ty = -ny[y, x], nx[y, x]  # along the rim
    yy, xx = np.mgrid[0 : band.shape[0], 0 : band.shape[1]]
    dx, dy = xx - x + nx[y, x] * 0.015 * h, yy - y + ny[y, x] * 0.015 * h
    u, v = dx * tx + dy * ty, dx * nx[y, x] + dy * ny[y, x]
    r = (u / (0.5 * length * h)) ** 2 + (v / (0.024 * h)) ** 2
    return np.clip(1.6 * (1 - r), 0, 1) * strength * keep


def normals(inside):
    """The silhouette's outward normal at each pixel, from a smoothed alpha."""
    s = ndi.gaussian_filter(inside.astype(float), 7)
    gy, gx = np.gradient(s)
    n = np.hypot(gx, gy) + 1e-6
    return -gx / n, -gy / n


def bake(kind, part):
    src = SRC / f"potion_{kind}_{part}.png"
    im = np.asarray(Image.open(src).convert("RGBA")).astype(float)
    h, w = im.shape[:2]
    inside = im[..., 3] >= 128
    depth = ndi.distance_transform_edt(inside)
    t = OUTLINE * h / shown_height(kind, part, h, w)
    px, inside, depth, w0 = even_outline(im, inside, depth, t)
    lum = px[..., :3] @ np.array([0.299, 0.587, 0.114])
    if part == "body":
        nx, ny = normals(inside)
        keep = body_keep(kind, inside.shape)
        width, gain = ARC.get(kind, (1.0, 1.0))
        hw = 0.03 * h * width
        facing = nx * LIGHT[0] + ny * LIGHT[1]
        inset = t + 0.045 * h
        light_band = (depth > inset) & (depth < inset + hw)
        arc = light_band * np.clip((facing - 0.25) / 0.35, 0, 1) * 0.9 * gain
        arc = np.maximum(arc, spot(light_band, facing, keep, nx, ny, h, *SPOT.get(kind, SPOT_DEFAULT)))
        dark_band = (depth > t + 0.5) & (depth < t + 0.5 + hw * 1.2)
        rev = np.clip((-facing - 0.3) / 0.35, 0, 1) * 0.7
        px = liquid_glow(px, inside, depth, t, LIQUID[kind], 1)
        if kind in GEMS:
            px = facets(px, inside)
        px = sheen(px, inside, lum, arc, dark_band * rev, keep)
    elif kind in ULT_VESSEL:
        cx, cy, rx, ry = ULT_VESSEL[kind]
        yy, xx = np.mgrid[0:h, 0:w]
        dx, dy = (xx - cx) / rx, (yy - cy) / ry
        r = np.hypot(dx, dy)
        nx, ny = dx / rx, dy / ry
        nn = np.hypot(nx, ny) + 1e-6
        facing = (nx * LIGHT[0] + ny * LIGHT[1]) / nn
        arc = (r > 0.78) & (r < 0.86)
        arc = arc * np.clip((facing - 0.55) / 0.3, 0, 1) * 0.8
        rev = (r > 0.85) & (r < 0.95)
        rev = rev * np.clip((-facing - 0.5) / 0.3, 0, 1) * 0.5
        keep = (inside & (depth > t + 1)).astype(float)
        px = sheen(px, inside, lum, arc * inside, rev * inside, keep)
    out = Image.fromarray(np.clip(px + 0.5, 0, 255).astype(np.uint8), "RGBA")
    out.save(OUT / src.name)
    print(f"{src.name}: outline {w0:.1f} -> {t:.1f} px")


if __name__ == "__main__":
    kinds = sys.argv[1:] or list(LIQUID)
    for k in kinds:
        for p in ("body", "ult"):
            bake(k, p)
