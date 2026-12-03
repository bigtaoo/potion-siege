"""Work out the parts of a cutout rig from one piece of character art.

Reads a spec from art/rigs/<name>.json: a box per part (axis aligned, in the source art's pixels),
the joint each part turns around, which part it hangs from, and the order they are drawn in, back
to front. Every opaque pixel must fall in exactly one box, so nothing is lost and nothing is drawn
twice.

A part may `grow` past its box on a side: it then takes that strip of the art with it, giving the
limb material to hide under its neighbour so a turn never shows the flat edge of the cut. The strip
is real art, not cloned edge pixels, and the tool checks that whatever it takes is covered again by
a part drawn later, so the figure at rest is the source art pixel for pixel.

The parts are rectangles of the source art itself: the game cuts them out of the texture it has
already baked (rim and chapter metal, see enemyLooks.ts), so a rig costs no new file, no new
texture memory and no change to the bake.

A part may carry `also`: more boxes of the art that ride it unposed (a shoulder beside an arm's
box, the hem below it). They are drawn as one sprite with it: its frame is the bounding box of
them all, and its `shape` the boxes themselves, so whatever else that bounding box catches (the
arm the shoulder sits over) is not drawn twice. Where a box meets the edge of the art the shape
runs on past it, so an elite's rim, baked beyond the art's edges, still comes along.

A part marked `over` (an eye, a mouth) is not cut out of its parent but copied from it and drawn
on top: the parent keeps those pixels, so the part can slide or swell a little and still hide the
original under it. Its box must be fully opaque (drawn twice at rest it is still the art pixel for
pixel), and the tool writes its `room`: how far the ink in it (the dark of an eye, the outline of a
mouth) sits from each edge of the box, left, top, right, bottom. A slide one way uncovers the
original under the opposite edge, so that edge's room is how far it may slide: a slide right is
bounded by the left room.

The copy is not the whole box, though: the tool writes its `shape`, the ink grown by its widest
room and filled in, as runs of pixels per row of the box ([row, from, to)), and the game draws only
that. A copy slid or swollen within its room then still hides the original ink, while whatever
else the box caught (a cheek's blush, a highlight on the glass) stays put instead of sliding with
it and showing a hard edge where the box ends.

    python tools/rig_parts.py art/rigs/grunt.json
"""

import json
import re
import sys
from pathlib import Path

import numpy as np
from PIL import Image
from scipy.ndimage import binary_dilation, binary_fill_holes


def check_cover(spec: dict, src: np.ndarray) -> None:
    """Every opaque source pixel in exactly one box."""
    hits = np.zeros(src.shape[:2], np.uint8)
    for p in spec['parts']:
        if p.get('over'):
            continue
        for x0, y0, x1, y1 in boxes(p):
            hits[y0:y1, x0:x1] += 1
    opaque = src[:, :, 3] > 8
    missed = int((opaque & (hits == 0)).sum())
    twice = int((opaque & (hits > 1)).sum())
    if missed or twice:
        ys, xs = np.nonzero(opaque & (hits == 0))
        where = f' first at ({xs[0]}, {ys[0]})' if missed else ''
        raise SystemExit(f'{missed} pixel(s) in no box{where}, {twice} in two')


def boxes(p: dict) -> list[list[int]]:
    """The part's own box and the ones riding it."""
    return [p['box'], *p.get('also', [])]


def grown(p: dict, shape: tuple[int, int]) -> tuple[int, int, int, int]:
    """The part's box with its grown sides, kept inside the art."""
    x0, y0, x1, y1 = p['box']
    g = p.get('grow', {})
    return (
        max(0, x0 - g.get('left', 0)),
        max(0, y0 - g.get('top', 0)),
        min(shape[1], x1 + g.get('right', 0)),
        min(shape[0], y1 + g.get('bottom', 0)),
    )


def check_grow(spec: dict, src: np.ndarray) -> None:
    """What a part takes past its own box must be covered again by a part drawn later."""
    order = spec['order']
    by_name = {p['name']: p for p in spec['parts']}
    opaque = src[:, :, 3] > 8
    for i, name in enumerate(order):
        parent = by_name[name].get('parent')
        if by_name[name].get('over') and order.index(parent) > i:
            raise SystemExit(f'{name}: an over part is drawn after the part it lies on')
        p = by_name[name]
        gx0, gy0, gx1, gy1 = grown(p, src.shape[:2])
        x0, y0, x1, y1 = p['box']
        took = np.zeros(src.shape[:2], bool)
        took[gy0:gy1, gx0:gx1] = True
        for bx0, by0, bx1, by1 in boxes(p):
            took[by0:by1, bx0:bx1] = False
        later = np.zeros(src.shape[:2], bool)
        for after in order[i + 1:]:
            # an over part is a copy laid on top, not the art itself: it hides nothing for good
            if by_name[after].get('over'):
                continue
            for ax0, ay0, ax1, ay1 in boxes(by_name[after]):
                later[ay0:ay1, ax0:ax1] = True
        loose = took & opaque & ~later
        if loose.any():
            ys, xs = np.nonzero(loose)
            raise SystemExit(f'{name}: {len(ys)} grown pixel(s) nothing drawn later covers, first at ({xs[0]}, {ys[0]})')


def room(p: dict, src: np.ndarray) -> list[int]:
    """How far an `over` part's ink sits from each edge of its box: left, top, right, bottom."""
    x0, y0, x1, y1 = p['box']
    cut = src[y0:y1, x0:x1]
    if p.get('grow'):
        raise SystemExit(f'{p["name"]}: an over part does not grow')
    if (cut[:, :, 3] < 255).any():
        raise SystemExit(f'{p["name"]}: an over part must be opaque all over its box')
    ink = cut[:, :, :3].astype(int).mean(axis=2) < 80
    if not ink.any():
        raise SystemExit(f'{p["name"]}: no ink in its box')
    ys, xs = np.nonzero(ink)
    return [int(xs.min()), int(ys.min()), int(x1 - x0 - 1 - xs.max()), int(y1 - y0 - 1 - ys.max())]


def shape(p: dict, src: np.ndarray, rooms: list[int]) -> list[list[int]]:
    """The pixels of an `over` part the game draws: its ink, grown by its widest room (a disc of
    that radius) and filled in, as [row, from, to) runs in the box's own pixels."""
    x0, y0, x1, y1 = p['box']
    ink = src[y0:y1, x0:x1, :3].astype(int).mean(axis=2) < 80
    r = max(rooms) + 1
    gy, gx = np.mgrid[-r:r + 1, -r:r + 1]
    keep = binary_fill_holes(binary_dilation(ink, structure=gx * gx + gy * gy <= r * r))
    runs = []
    for y, row in enumerate(keep):
        edges = np.flatnonzero(np.diff(np.concatenate([[0], row.astype(int), [0]])))
        runs += [[y, int(a), int(b)] for a, b in zip(edges[::2], edges[1::2])]
    return runs


# how far a shape runs on past the edge of the art: more than an elite's rim (enemyLooks.ts)
EDGE = 16


def union(p: dict, src: np.ndarray) -> tuple[list[int], list[list[int]]]:
    """A part with `also`: the bounding box of its grown box and the boxes riding it, and the
    pixels of that box it draws, as [row, from, to) runs, run on past the art's own edges."""
    h, w = src.shape[:2]
    rects = [list(grown(p, (h, w))), *p['also']]
    fx0, fy0 = min(r[0] for r in rects), min(r[1] for r in rects)
    fx1, fy1 = max(r[2] for r in rects), max(r[3] for r in rects)
    keep = np.zeros((fy1 - fy0, fx1 - fx0), bool)
    for x0, y0, x1, y1 in rects:
        keep[y0 - fy0:y1 - fy0, x0 - fx0:x1 - fx0] = True
    runs = []
    for y, row in enumerate(keep):
        edges = np.flatnonzero(np.diff(np.concatenate([[0], row.astype(int), [0]])))
        for a, b in zip(edges[::2], edges[1::2]):
            a = -EDGE if fx0 + a == 0 else int(a)
            b = int(b) + EDGE if fx0 + b == w else int(b)
            rows = [y]
            if fy0 + y == 0:
                rows = list(range(-EDGE, y + 1))
            elif fy0 + y == h - 1:
                rows = list(range(y, y + EDGE + 1))
            runs += [[r, a, b] for r in rows]
    return [fx0, fy0, fx1 - fx0, fy1 - fy0], runs


def main(path: str) -> None:
    spec = json.loads(Path(path).read_text())
    src = np.array(Image.open(spec['src']).convert('RGBA'))
    check_cover(spec, src)
    check_grow(spec, src)
    by_name = {p['name']: p for p in spec['parts']}
    joint = {p['name']: p['pivot'] for p in spec['parts']}
    out = []
    for name in spec['order']:
        p = by_name[name]
        gx0, gy0, gx1, gy1 = grown(p, src.shape[:2])
        runs = None
        if p.get('also'):
            if p.get('over'):
                raise SystemExit(f'{name}: an over part carries no other boxes')
            (gx0, gy0, gw, gh), runs = union(p, src)
            gx1, gy1 = gx0 + gw, gy0 + gh
        px, py = p['pivot']
        parent = p.get('parent')
        base = joint[parent] if parent else spec['feet']
        part = {
            'name': name,
            # the rectangle of the source art this part is, its joint in that rectangle's pixels,
            # and where the joint rests from its parent's joint
            'frame': [gx0, gy0, gx1 - gx0, gy1 - gy0],
            'pivot': [px - gx0, py - gy0],
            'at': [px - base[0], py - base[1]],
            'parent': parent,
        }
        if runs is not None:
            part['shape'] = runs
        if p.get('over'):
            part['room'] = room(p, src)
            part['shape'] = shape(p, src, part['room'])
        out.append(part)
    data = {'art': spec['art'], 'size': [src.shape[1], src.shape[0]], 'feet': spec['feet'], 'parts': out}
    Path(spec['data']).parent.mkdir(parents=True, exist_ok=True)
    # a shape's runs one to a line, not a number to a line
    text = re.sub(r'\[\s+(-?\d+),\s+(-?\d+),\s+(-?\d+)\s+\]', r'[\1, \2, \3]', json.dumps(data, indent=2))
    Path(spec['data']).write_text(text + '\n')
    area = sum(p['frame'][2] * p['frame'][3] for p in out)
    print(f'{spec["data"]}: {len(out)} parts, {area / (src.shape[0] * src.shape[1]):.2f}x the art in overdraw')


if __name__ == '__main__':
    main(sys.argv[1] if len(sys.argv) > 1 else 'art/rigs/grunt.json')
