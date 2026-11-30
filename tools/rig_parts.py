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

    python tools/rig_parts.py art/rigs/grunt.json
"""

import json
import sys
from pathlib import Path

import numpy as np
from PIL import Image


def check_cover(spec: dict, src: np.ndarray) -> None:
    """Every opaque source pixel in exactly one box."""
    hits = np.zeros(src.shape[:2], np.uint8)
    for p in spec['parts']:
        x0, y0, x1, y1 = p['box']
        hits[y0:y1, x0:x1] += 1
    opaque = src[:, :, 3] > 8
    missed = int((opaque & (hits == 0)).sum())
    twice = int((opaque & (hits > 1)).sum())
    if missed or twice:
        ys, xs = np.nonzero(opaque & (hits == 0))
        where = f' first at ({xs[0]}, {ys[0]})' if missed else ''
        raise SystemExit(f'{missed} pixel(s) in no box{where}, {twice} in two')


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
        p = by_name[name]
        gx0, gy0, gx1, gy1 = grown(p, src.shape[:2])
        x0, y0, x1, y1 = p['box']
        took = np.zeros(src.shape[:2], bool)
        took[gy0:gy1, gx0:gx1] = True
        took[y0:y1, x0:x1] = False
        later = np.zeros(src.shape[:2], bool)
        for after in order[i + 1:]:
            ax0, ay0, ax1, ay1 = by_name[after]['box']
            later[ay0:ay1, ax0:ax1] = True
        loose = took & opaque & ~later
        if loose.any():
            ys, xs = np.nonzero(loose)
            raise SystemExit(f'{name}: {len(ys)} grown pixel(s) nothing drawn later covers, first at ({xs[0]}, {ys[0]})')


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
        px, py = p['pivot']
        parent = p.get('parent')
        base = joint[parent] if parent else spec['feet']
        out.append({
            'name': name,
            # the rectangle of the source art this part is, its joint in that rectangle's pixels,
            # and where the joint rests from its parent's joint
            'frame': [gx0, gy0, gx1 - gx0, gy1 - gy0],
            'pivot': [px - gx0, py - gy0],
            'at': [px - base[0], py - base[1]],
            'parent': parent,
        })
    data = {'art': spec['art'], 'size': [src.shape[1], src.shape[0]], 'feet': spec['feet'], 'parts': out}
    Path(spec['data']).parent.mkdir(parents=True, exist_ok=True)
    Path(spec['data']).write_text(json.dumps(data, indent=2) + '\n')
    area = sum(p['frame'][2] * p['frame'][3] for p in out)
    print(f'{spec["data"]}: {len(out)} parts, {area / (src.shape[0] * src.shape[1]):.2f}x the art in overdraw')


if __name__ == '__main__':
    main(sys.argv[1] if len(sys.argv) > 1 else 'art/rigs/grunt.json')
