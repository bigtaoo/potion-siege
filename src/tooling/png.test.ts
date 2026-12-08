import { describe, expect, it } from 'vitest';
import { BLOCK, compareImages, decodePng, encodePng } from '../../scripts/png.mjs';

// The block compare npm run visual judges its scenes with (scripts/png.mjs).

const image = (width: number, height: number, rgb: [number, number, number]) => {
  const data = Buffer.alloc(width * height * 4);
  for (let i = 0; i < data.length; i += 4) data.set([...rgb, 255], i);
  return { width, height, data };
};

describe('compareImages', () => {
  it('finds nothing moved between equal pictures, and survives a PNG round trip', () => {
    const a = image(20, 12, [40, 80, 120]);
    const back = decodePng(encodePng(a));
    expect(back.width).toBe(20);
    expect(compareImages(a, back)).toMatchObject({ share: 0, blocks: 0, worst: 0 });
  });

  it('counts the blocks whose colour moved past the limit', () => {
    const a = image(16, 8, [0, 0, 0]);
    const b = image(16, 8, [0, 0, 0]);
    for (let y = 0; y < 8; y++) for (let x = 8; x < 16; x++) b.data[(y * 16 + x) * 4] = 200;
    expect(compareImages(a, b)).toMatchObject({ share: 0.5, blocks: 1, worst: 200 });
  });

  it('counts every block of the new picture when the size changed', () => {
    const cmp = compareImages(image(16, 16, [0, 0, 0]), image(20, 8, [0, 0, 0]));
    expect(cmp).toMatchObject({ share: 1, blocks: Math.ceil(20 / BLOCK), sizeMismatch: '16x16 → 20x8', diff: null });
  });
});
