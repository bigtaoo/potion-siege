"""Bring an already baked character in line with the house style of the potion bottles, keeping its
colours and detail (visual polish plan 1.2, the light pass the owner picked over a full re-flatten).

usage: python tools/restyle_art.py <in.png> <out.png> <display height> [--line 3.25] [--trim 12]

`display height` is how tall the art is drawn, in the 1080-wide design units (an enemy: its radius
x 3.8, see ENEMY_ART; the commander: CMD_HEIGHT, 180). The outline is then drawn so it shows
`--line` units wide whatever the size of the source, which is what makes a grunt, a tank and a
bottle look like one set.

What it does:
  1. with `--trim N`: peels off a die-cut sticker rim, the dark band round the outside up to N
     source pixels deep, and draws the silhouette again `--line` units round what is left (this
     one changes the silhouette: never on art a cutout rig is cut from);
  2. warms every black toward P.line (0x24140a), the darker the warmer, so no ink is pure black;
  3. draws one outline `--line` units wide round the silhouette in P.line, and gives the soft edge
     pixels P.line too.
Without `--trim` the size and the silhouette (alpha) stay the source's pixel for pixel, so a cutout
rig cut from it (art/rigs/*.json) and the pixel spots tankFx.ts reads still fit.

Needs numpy, scipy and scikit-image (pip install scikit-image)."""

import argparse

import numpy as np
from PIL import Image
from scipy.ndimage import distance_transform_edt, label
from skimage.color import lab2rgb, rgb2lab

LINE = (0x24, 0x14, 0x0A)


def trim_rim(rgb, alpha, depth, line_px, tol=8):
    """The sticker rim comes off: the pixels in the rim's own flat colour (the median just inside
    the edge, give or take `tol`) joined to the outside, no deeper than `depth`. The figure gets a
    rim `line_px` wide round what is left, with a soft edge. Gives back the new alpha and a mask
    of the new rim."""
    solid = alpha >= 128
    d_out = distance_transform_edt(solid)
    edge = solid & (d_out >= 2) & (d_out <= 4)
    rim_rgb = np.median(rgb[edge], axis=0)
    flat = solid & (np.abs(rgb - rim_rgb).max(axis=-1) <= tol) & (d_out <= depth)
    parts, _ = label(flat)
    touching = np.unique(parts[(d_out <= 1.5) & flat])
    core = solid & ~np.isin(parts, touching[touching > 0])
    # a stray pixel or two left inside the rim would grow a knob of outline: off with them
    bits, n = label(core)
    sizes = np.bincount(bits.ravel(), minlength=n + 1)
    core &= sizes[bits] > 6
    to_core = distance_transform_edt(~core)
    soft = np.clip(line_px + 0.5 - to_core, 0, 1) * 255
    new_alpha = np.minimum(np.maximum(soft, core * 255), alpha)
    return new_alpha, (new_alpha > 0) & ~core


def warm(rgb, solid, lum_max):
    """Every dark pixel pulled toward P.line, the darker the more (none left pure black)."""
    lab = rgb2lab(np.clip(rgb / 255, 0, 1))
    line_lab = rgb2lab(np.array(LINE, float)[None, None] / 255)[0, 0]
    t = np.clip((lum_max * 0.6 - lab[..., 0]) / (lum_max * 0.6 - 8), 0, 1)[..., None]
    t = t * solid[..., None]
    lab[..., 1:] = lab[..., 1:] * (1 - t) + line_lab[1:] * t
    lab[..., 0] = np.maximum(lab[..., 0], line_lab[0] * t[..., 0])
    return lab2rgb(lab) * 255


def restyle(src, display_h, line_units, ink_lum, trim):
    im = np.asarray(Image.open(src).convert('RGBA')).astype(float)
    rgb, alpha = im[..., :3], im[..., 3]
    line_px = line_units * im.shape[0] / display_h
    rim = np.zeros(alpha.shape, bool)
    if trim:
        alpha, rim = trim_rim(rgb, alpha, trim, line_px)
    solid = alpha >= 128
    out = warm(rgb, solid, ink_lum)
    out[solid & (distance_transform_edt(solid) <= line_px)] = LINE
    out[rim | ((alpha > 0) & ~solid)] = LINE
    res = np.dstack([np.clip(out, 0, 255), alpha]).astype(np.uint8)
    return Image.fromarray(res, 'RGBA'), line_px


def main():
    p = argparse.ArgumentParser(description=__doc__.split('\n')[0])
    p.add_argument('src')
    p.add_argument('dst')
    p.add_argument('display_h', type=float)
    p.add_argument('--line', type=float, default=3.25, help='outline, design units')
    p.add_argument('--ink-lum', type=float, default=62, help='L* under which ink starts warming')
    p.add_argument('--trim', type=float, default=0, help='peel a dark sticker rim this deep (source px)')
    a = p.parse_args()
    img, lp = restyle(a.src, a.display_h, a.line, a.ink_lum, a.trim)
    img.save(a.dst, optimize=True)
    print(f'{a.dst}: outline {lp:.1f} px' + (f', rim trimmed {a.trim:g} px deep' if a.trim else ''))


if __name__ == '__main__':
    main()
