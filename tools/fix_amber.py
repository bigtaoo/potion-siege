"""Prepare the amber potion's drafts for flatten.py (S18 batch 2, ref/design/s18-units-batch2.md).
usage: python fix_amber.py body|ult <in> <out.png>
body (art/style/potion_amber_body_r3.png): the bell jar's empty glass (the strip over the amber, the dome's
  rim and the knob) is pale enough for flatten.py to cut as background, so it takes the house glass blue;
  the white shine spots and specks inside the amber take the amber beside them. The eyes' catch-lights stay.
ult (art/style/potion_amber4_r1.png): the pinkish-brown floor shadow under the boots goes white from the
  page's edge inward, as umbra's lavender one did."""
import sys
from PIL import Image, ImageFilter

WHITE = (255, 255, 255)
GLASS = (160, 222, 250)
AMBER = (246, 190, 40)
EYES = ((420, 305), (620, 305))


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


def body(im):
    # the page, the white sticker rim and the grey drop shadow under the base
    outside = flood_white(im, lambda c: min(c) > 150 and chroma(c) < 45)
    px = im.load()
    w, h = im.size
    amber = Image.new("L", im.size, 0)
    ap = amber.load()
    for y in range(h):
        for x in range(w):
            r, g, b = px[x, y]
            if r > 200 and 110 < g < 235 and b < 120:
                ap[x, y] = 255
    # close the amber into one solid shape so the specks and shine inside it count as amber
    amber = amber.filter(ImageFilter.MaxFilter(31)).filter(ImageFilter.MinFilter(31))
    ap = amber.load()
    for y in range(h):
        for x in range(w):
            c = px[x, y]
            if (x, y) in outside or min(c) < 140 or chroma(c) > 70:
                continue
            if any(abs(x - ex) < 48 and abs(y - ey) < 48 for ex, ey in EYES):
                continue
            px[x, y] = AMBER if ap[x, y] else GLASS


def ult(im):
    flood_white(im, lambda c: (min(c) > 225) or (185 < c[0] < 230 and 110 < c[1] < 160 and 85 < c[2] < 135))


def main():
    kind, src, dst = sys.argv[1:4]
    im = Image.open(src).convert("RGB")
    {"body": body, "ult": ult}[kind](im)
    im.save(dst)


if __name__ == "__main__":
    main()
