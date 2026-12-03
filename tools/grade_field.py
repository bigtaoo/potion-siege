"""Grade a finished field (art/web/bg_*.jpg, from make_field_bg.py). Grades the source in place; run
each pass once on a field, then tools/to_webp.py on it.

The quiet pass (no --tone) lets the clockwork enemies stand off it: 12% less saturation, 12% darker,
and a soft vignette that darkens the outer edges and the top by up to another 22%, fading out well
before the middle, so the road the enemies walk stays clean.

The light pass (--tone NAME) runs on a quiet field and gives its chapter a time of day: light from
the top left (a few percent brighter there, darker toward the bottom right), the road down the
middle a touch brighter than the ground beside it, and a split tone (one tint on the shadows, one on
the lights) from TONES. The five fields were lit once with their own chapter's tone.

usage: python tools/grade_field.py art/web/bg_snow.jpg [...]
       python tools/grade_field.py --tone snow art/web/bg_snow.jpg
"""
import sys
import numpy as np
from PIL import Image

DESAT, DARK, EDGE = 0.12, 0.12, 0.22
# how far in (fraction of the width / height) the vignette reaches from the sides / the top
SIDE, TOP = 0.2, 0.12

# per chapter: shadow tint, light tint, overall gain, extra desaturation, and the brightness where
# the shadow tint starts giving way to the light tint (it is all light tint 0.6 above that)
TONES = {
    'field': ((0.90, 0.86, 0.96), (1.07, 0.99, 0.88), 0.98, 0.00, 0.15),    # warm dusk
    'snow': ((0.84, 0.92, 1.06), (0.95, 0.99, 1.05), 0.98, 0.05, 0.15),     # cold blue
    'rail': ((0.88, 0.85, 0.84), (1.04, 0.99, 0.91), 0.97, 0.12, 0.15),     # grey-brown
    'foundry': ((0.92, 0.78, 0.74), (1.07, 0.95, 0.84), 0.97, 0.00, 0.15),  # orange-red embers
    'clock': ((0.70, 0.78, 1.02), (1.06, 0.90, 0.70), 0.88, 0.10, 0.32),    # bronze night
}
# light from the top left: gain at the top-left corner and at the bottom-right corner
LIT, UNLIT = 1.07, 0.92
# the road down the middle: how much brighter, and its half width (fraction of the field width)
ROAD, ROAD_W = 0.05, 0.17
LUMA = np.array([0.299, 0.587, 0.114], np.float32)


def quiet(a):
    h, w = a.shape[:2]
    grey = (a @ LUMA)[..., None]
    a = grey + (a - grey) * (1 - DESAT)
    x = np.linspace(0, 1, w, dtype=np.float32)
    y = np.linspace(0, 1, h, dtype=np.float32)
    side = np.clip(1 - np.minimum(x, 1 - x) / SIDE, 0, 1) ** 2
    top = np.clip(1 - y / TOP, 0, 1) ** 2
    edge = np.maximum(side[None, :], top[:, None])
    return a * ((1 - DARK) * (1 - EDGE * edge))[..., None]


def light(a, tone):
    low, high, gain, desat, pivot = (np.array(v, np.float32) if isinstance(v, tuple) else v for v in TONES[tone])
    h, w = a.shape[:2]
    grey = (a @ LUMA)[..., None]
    a = grey + (a - grey) * (1 - desat)
    t = np.clip((grey - pivot) / 0.6, 0, 1)
    t = t * t * (3 - 2 * t)
    a = a * (low * (1 - t) + high * t)
    x = np.linspace(0, 1, w, dtype=np.float32)[None, :]
    y = np.linspace(0, 1, h, dtype=np.float32)[:, None]
    lit = LIT + (UNLIT - LIT) * np.clip(x * 0.55 + y * 0.45, 0, 1)
    road = 1 + ROAD * np.exp(-((x - 0.5) / ROAD_W) ** 2)
    return a * (gain * lit * road)[..., None]


args = sys.argv[1:]
tone = None
if args[:1] == ['--tone']:
    tone, args = args[1], args[2:]
for f in args:
    a = np.asarray(Image.open(f).convert('RGB')).astype(np.float32) / 255
    a = light(a, tone) if tone else quiet(a)
    Image.fromarray((np.clip(a, 0, 1) * 255 + 0.5).astype(np.uint8)).save(f, quality=95)
    print(f, 'lit ' + tone if tone else 'graded')
