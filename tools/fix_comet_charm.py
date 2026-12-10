"""Prepare the comet and charm potions' drafts for flatten.py (S18 batch 2, ref/design/s18-units-batch2.md).
usage: python fix_comet_charm.py comet_body|comet_ult|charm_body|charm_ult <in> <out.png>
comet_body (art/style/potion_comet_body_r1.png): the lilac floor shadow goes white; the liquid's purple leans to the
  night blue of the design (#1b2a6b) so it keeps clear of arcane's and umbra's purples.
comet_ult (art/style/potion_comet4_r2.png): the night-sky patch drawn behind the rings, its stars, the floor and its
  pebbles go white from the page's edge inward; the black outlines stop the fill at the rings and the orb.
charm_body (art/style/potion_charm_body_r1.png): the pink floor shadow goes white; the empty glass neck and the
  heart's pale upper glass take the house glass blue so flatten.py keeps them.
charm_ult (art/style/potion_charm4_r2.png): the floor shadow goes white, the bottle's empty glass takes the house
  glass blue, and the heart bulb's own little face is painted over in the bulb's pink: one face per potion."""
import colorsys
import sys
import numpy as np
from PIL import Image
from scipy import ndimage

WHITE = (255, 255, 255)
GLASS = (160, 222, 250)


def chroma(c):
    return max(c) - min(c)


def flood_white(im, passable):
    """Paint white everything reachable from the four corners through `passable` pixels; return that set."""
    px = im.load()
    w, h = im.size
    todo = [(0, 0), (w - 1, 0), (0, h - 1), (w - 1, h - 1)]
    seen = set(todo)
    while todo:
        x, y = todo.pop()
        px[x, y] = WHITE
        for n in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)):
            if 0 <= n[0] < w and 0 <= n[1] < h and n not in seen and passable(px[n]):
                seen.add(n)
                todo.append(n)
    return seen


def pale(c, low=150, spread=50):
    return min(c) > low and chroma(c) < spread


def shadow(c):
    """A soft floor shadow: light, a little coloured."""
    return min(c) > 120 and max(c) > 170 and chroma(c) < 110


def glass(im, outside, keep=lambda x, y: False):
    """Pale, grey-ish pixels inside the figure become house glass (flatten.py would cut them as background)."""
    px = im.load()
    w, h = im.size
    for y in range(h):
        for x in range(w):
            c = px[x, y]
            if (x, y) not in outside and min(c) > 175 and chroma(c) < 40 and not keep(x, y):
                px[x, y] = GLASS


def comet_body(im):
    flood_white(im, lambda c: pale(c) or shadow(c))
    px = im.load()
    w, h = im.size
    for y in range(h):
        for x in range(w):
            r, g, b = px[x, y]
            hh, s, v = colorsys.rgb_to_hsv(r / 255, g / 255, b / 255)
            # violet-blue (hue 0.65-0.8) leans to the night blue's hue 0.635
            if s > 0.35 and 0.65 < hh < 0.8:
                r2, g2, b2 = colorsys.hsv_to_rgb(0.635, s, v)
                px[x, y] = (round(r2 * 255), round(g2 * 255), round(b2 * 255))


def keep_largest(im):
    """Everything not in the biggest drawn shape goes white: stray stars, pebbles and leftover edges."""
    a = np.asarray(im).copy()
    ink = a.min(axis=2) < 215
    lab, n = ndimage.label(ink)
    if n > 1:
        sizes = ndimage.sum(ink, lab, range(1, n + 1))
        keep = lab == (1 + int(np.argmax(sizes)))
        # fill holes so the shape's own inside (eyes, stars on the orb) stays
        keep = ndimage.binary_fill_holes(keep)
        a[~keep] = 255
    return Image.fromarray(a)


def comet_ult(im, orb=(527, 380, 186), boots=(415, 595, 645, 690)):
    """The night-sky patch: navy darker and greener-poor than the orb's glass; the orb's circle is left alone."""
    a = np.asarray(im).astype(int)
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    yy, xx = np.mgrid[0:a.shape[0], 0:a.shape[1]]
    cx, cy, rad = orb
    inside = (xx - cx) ** 2 + (yy - cy) ** 2 < rad ** 2
    bx0, by0, bx1, by1 = boots
    feet = (xx >= bx0) & (xx <= bx1) & (yy >= by0) & (yy <= by1)
    # the patch and its soft blue-grey edge: anything bluer than red, off the orb and the boots
    sky = (b - r > 14) & (b < 250) & ~inside & ~feet
    # the sky's stars and the pale grey ground with its pebbles, outside the orb
    star = (a.min(axis=2) > 170) & ~inside & ~feet
    out = a.copy()
    out[sky | star] = 255
    res = Image.fromarray(out.astype(np.uint8))
    # around the boots: sky reached from the box's edge, so the outlined boots themselves stay
    px = res.load()
    todo = [(x, y) for x in range(bx0, bx1 + 1) for y in (by0, by1)] + [(x, y) for y in range(by0, by1 + 1) for x in (bx0, bx1)]
    seen = set()
    while todo:
        x, y = todo.pop()
        if (x, y) in seen or not (bx0 <= x <= bx1 and by0 <= y <= by1):
            continue
        seen.add((x, y))
        c = px[x, y]
        # the sky here (38, 49, 81) against the boots ((13, 18, 56), shine (38, 50, 90))
        if not ((26 <= c[0] <= 46 and 36 <= c[2] - c[0] <= 49) or min(c) > 170):
            continue
        px[x, y] = WHITE
        todo += [(x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)]
    res = keep_largest(res)
    flood_white(res, lambda c: pale(c, 140, 60) or shadow(c))
    return res


def charm_body(im):
    # the floor shadow under the heart's tip is the liquid's own light pink; the heart's outline keeps it out
    floor = lambda c: c[0] > 235 and 120 < c[1] < 160 and 145 < c[2] < 190
    outside = flood_white(im, lambda c: pale(c) or shadow(c) or floor(c))
    glass(im, outside)


def charm_ult(im, bulb=(600, 60, 870, 300)):
    outside = flood_white(im, lambda c: pale(c) or shadow(c))
    px = im.load()
    x0, y0, x1, y1 = bulb
    pink = (247, 150, 180)
    for y in range(140, 240):
        for x in range(660, 800):
            c = px[x, y]
            # the bulb's eyes, mouth and blush: anything not the bulb's own pink or its shine
            if (x, y) not in outside and not (c[0] > 225 and 110 < c[1] < 190 and 140 < c[2] < 210):
                if not (min(c) > 230):
                    px[x, y] = pink
    glass(im, outside, keep=lambda x, y: x0 <= x <= x1 and y0 <= y <= y1)


def main():
    kind, src, dst = sys.argv[1:4]
    im = Image.open(src).convert("RGB")
    out = {"comet_body": comet_body, "comet_ult": comet_ult, "charm_body": charm_body, "charm_ult": charm_ult}[kind](im)
    (out or im).save(dst)


if __name__ == "__main__":
    main()
