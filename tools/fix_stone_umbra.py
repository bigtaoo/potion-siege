"""Prepare the stone and umbra potions' drafts for flatten.py (S18, ref/design/s18-units-batch1.md).
usage: python fix_stone_umbra.py stone_body|umbra_body|umbra_ult|stone_handles <in> <out.png>
stone_body (art/style/potion_stone_body_r2.png): the clay jar's open mouth was drawn dark as ink,
  so it takes the ochre potion; the shine spots on its right shoulder take the clay beside them.
umbra_body (art/style/potion_umbra_body_r1.png): the eyes came blank with a wink stroke on one,
  so the stroke and the lash beside it go and both eyes get a pupil glancing to the side.
umbra_ult (art/style/potion_umbra4_r2.png): the gold drop on the lantern's roof becomes the doc's
  crescent moon.
stone_handles (flatten.py's stone body): punch_holes.py clears the white inside the jar's two loop
  handles, and only there, since it would take the eye whites as well.
Both umbra drafts stand on a lavender floor shadow too saturated for flatten's background cut;
it goes white from the page's edge inward, which also opens the gap between the lantern's legs."""
import sys
from PIL import Image, ImageDraw, ImageFilter

INK = (20, 20, 24)
WHITE = (255, 255, 255)
OCHRE = (181, 101, 43)
CLAY = (231, 126, 69)
GOLD = (246, 178, 40)


def is_dark(p):
    return max(p) < 70


def stone_body(im):
    px = im.load()
    cx, cy, rx, ry = 525, 158, 136, 17
    for y in range(cy - ry, cy + ry + 1):
        for x in range(cx - rx, cx + rx + 1):
            if ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1 and is_dark(px[x, y]):
                px[x, y] = OCHRE
    d = ImageDraw.Draw(im)
    for x, y, r in ((737, 320, 23), (752, 352, 13)):
        d.ellipse((x - r, y - r, x + r, y + r), fill=CLAY)


def drop_shadow(im):
    px = im.load()
    w, h = im.size
    shadow = lambda c: min(c) > 235 or (c[2] > 190 and c[0] < c[2] - 25 and c[1] < c[2] - 40 and min(c) > 110)
    todo = [(0, 0), (w - 1, 0), (0, h - 1), (w - 1, h - 1)]
    seen = set(todo)
    while todo:
        x, y = todo.pop()
        px[x, y] = WHITE
        for n in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)):
            if 0 <= n[0] < w and 0 <= n[1] < h and n not in seen and shadow(px[n]):
                seen.add(n)
                todo.append(n)


def umbra_body(im):
    drop_shadow(im)
    px = im.load()
    cream = px[415, 500]
    # the wink stroke inside the right eye, and the lash running off its right side
    for y in range(528, 552):
        for x in range(572, 612):
            if is_dark(px[x, y]) and (x - 615) ** 2 + (y - 520) ** 2 < 40 ** 2:
                px[x, y] = cream
    for y in range(505, 525):
        for x in range(664, 702):
            above, below = px[x, y - 5], px[x, y + 5]
            if is_dark(px[x, y]) and not is_dark(above) and not is_dark(below):
                px[x, y] = above
    d = ImageDraw.Draw(im)
    for ex in (415, 615):
        cx, cy = ex - 12, 524
        d.ellipse((cx - 25, cy - 25, cx + 25, cy + 25), fill=INK)
        d.ellipse((cx - 15, cy - 15, cx - 3, cy - 3), fill=WHITE)


def umbra_ult(im):
    drop_shadow(im)
    px = im.load()
    # the gold drop goes back to the white page, then an inked gold crescent, horns up, in its place
    for y in range(0, 80):
        for x in range(470, 570):
            px[x, y] = WHITE
    moon = Image.new("L", im.size, 0)
    md = ImageDraw.Draw(moon)
    md.ellipse((468, 0, 572, 104), fill=255)
    md.ellipse((480, -26, 560, 54), fill=0)
    md.rectangle((460, 82, 580, 110), fill=0)
    im.paste(INK, (0, 0), moon.filter(ImageFilter.MaxFilter(9)))
    im.paste(GOLD, (0, 0), moon)


def stone_handles(src, dst):
    from punch_holes import punch
    punch(src, dst, 215, 4, 40)
    keep, cut = Image.open(src).convert("RGBA"), Image.open(dst).convert("RGBA")
    w = keep.width
    side = Image.new("L", keep.size, 0)
    ImageDraw.Draw(side).rectangle((0, 0, w // 5, keep.height), fill=255)
    ImageDraw.Draw(side).rectangle((w - w // 5, 0, w, keep.height), fill=255)
    keep.paste(cut, (0, 0), side)
    keep.save(dst)


def main():
    kind, src, dst = sys.argv[1:4]
    if kind == "stone_handles":
        return stone_handles(src, dst)
    im = Image.open(src).convert("RGB")
    {"stone_body": stone_body, "umbra_body": umbra_body, "umbra_ult": umbra_ult}[kind](im)
    im.save(dst)


if __name__ == "__main__":
    main()
