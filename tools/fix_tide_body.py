"""Prepare the tide potion's draft (art/style/potion_tide_body_r2.png) for flatten.py.
usage: python fix_tide_body.py <in> <out.png>
The draft is a two-necked flask on a copper stand with a puff of steam. This whitens the puff,
cuts the stand and its ground shadow off with a flat inked bottom (the game draws the feet), and
paints the dark specks on the liquid's surface over with the glass beside them."""
import sys
from PIL import Image

INK = (20, 20, 24)
WHITE = (255, 255, 255)


def is_dark(p):
    return max(p) < 70


def fix(src, dst, cut=636, ink=14):
    im = Image.open(src).convert("RGB")
    px = im.load()
    w, h = im.size
    # the steam puff: everything right of the side neck and above the line its rim makes
    for y in range(h):
        for x in range(700, w):
            if y < 70 + (x - 600) * 0.56:
                px[x, y] = WHITE
    # the stand and the ground shadow: white below the cut, then one flat inked bottom spanning
    # the bulb between its outer ink edges on the row just above
    row = [x for x in range(w) if is_dark(px[x, cut - ink - 2])]
    left, right = min(row), max(row)
    for y in range(cut, h):
        for x in range(w):
            px[x, y] = WHITE
    for y in range(cut - ink, cut):
        for x in range(left, right + 1):
            px[x, y] = INK
    # specks on the liquid's surface: dark pixels in that band take the glass colour beside them
    for y in range(325, 362):
        glass = px[380, y]
        for x in range(395, 540):
            if is_dark(px[x, y]):
                px[x, y] = glass
    im.save(dst)


if __name__ == "__main__":
    fix(sys.argv[1], sys.argv[2])
