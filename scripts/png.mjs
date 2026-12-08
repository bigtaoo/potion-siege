// PNG in and out for the visual regression test (scripts/visual.mjs) with nothing but node:zlib:
// 8-bit RGB or RGBA, not interlaced (what Chrome's canvas.toDataURL gives), and an RGBA writer for the
// diff images. Then the comparison: the two images in blocks, so a few anti-aliased edges pass
// and a moved button does not.

import { deflateSync, inflateSync } from 'node:zlib';

const SIGNATURE = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);

/** { width, height, data }: data is RGBA, 4 bytes a pixel, row after row. */
export function decodePng(buf) {
  if (!buf.subarray(0, 8).equals(SIGNATURE)) throw new Error('not a PNG');
  let at = 8;
  let width = 0;
  let height = 0;
  let type = 0;
  const idat = [];
  while (at < buf.length) {
    const len = buf.readUInt32BE(at);
    const kind = buf.toString('latin1', at + 4, at + 8);
    const body = buf.subarray(at + 8, at + 8 + len);
    if (kind === 'IHDR') {
      width = body.readUInt32BE(0);
      height = body.readUInt32BE(4);
      type = body[9];
      if (body[8] !== 8 || body[12] !== 0 || (type !== 2 && type !== 6)) {
        throw new Error(`unsupported PNG (depth ${body[8]}, type ${type}, interlace ${body[12]})`);
      }
    } else if (kind === 'IDAT') idat.push(body);
    else if (kind === 'IEND') break;
    at += 12 + len;
  }
  const bpp = type === 6 ? 4 : 3;
  const raw = inflateSync(Buffer.concat(idat));
  const stride = width * bpp;
  const rows = Buffer.alloc(stride * height);
  for (let y = 0; y < height; y++) {
    const filter = raw[y * (stride + 1)];
    const line = raw.subarray(y * (stride + 1) + 1, (y + 1) * (stride + 1));
    unfilter(filter, line, rows, y * stride, stride, bpp);
  }
  if (bpp === 4) return { width, height, data: rows };
  const data = Buffer.alloc(width * height * 4);
  for (let i = 0, j = 0; i < rows.length; i += 3, j += 4) {
    data[j] = rows[i];
    data[j + 1] = rows[i + 1];
    data[j + 2] = rows[i + 2];
    data[j + 3] = 255;
  }
  return { width, height, data };
}

function unfilter(filter, line, out, start, stride, bpp) {
  for (let x = 0; x < stride; x++) {
    const a = x >= bpp ? out[start + x - bpp] : 0;
    const b = start >= stride ? out[start - stride + x] : 0;
    const c = x >= bpp && start >= stride ? out[start - stride + x - bpp] : 0;
    let v = line[x];
    switch (filter) {
      case 0:
        break;
      case 1:
        v += a;
        break;
      case 2:
        v += b;
        break;
      case 3:
        v += (a + b) >> 1;
        break;
      case 4: {
        const p = a + b - c;
        const pa = Math.abs(p - a);
        const pb = Math.abs(p - b);
        const pc = Math.abs(p - c);
        v += pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
        break;
      }
      default:
        throw new Error(`unknown PNG filter ${filter}`);
    }
    out[start + x] = v & 255;
  }
}

const CRC_TABLE = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});

function crc32(buf) {
  let c = 0xffffffff;
  for (const byte of buf) c = CRC_TABLE[(c ^ byte) & 255] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(kind, body) {
  const head = Buffer.alloc(8);
  head.writeUInt32BE(body.length, 0);
  head.write(kind, 4, 'latin1');
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(Buffer.concat([head.subarray(4), body])), 0);
  return Buffer.concat([head, body, crc]);
}

/** An RGBA image as a PNG file. */
export function encodePng({ width, height, data }) {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  const stride = width * 4;
  const raw = Buffer.alloc((stride + 1) * height);
  for (let y = 0; y < height; y++) data.copy(raw, y * (stride + 1) + 1, y * stride, (y + 1) * stride);
  return Buffer.concat([SIGNATURE, chunk('IHDR', ihdr), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);
}

/** Side of the square blocks the images are compared in, in pixels. */
export const BLOCK = 8;
/** A block differs when one of its channels' mean moved by more than this (0-255). */
export const BLOCK_LIMIT = 10;
/** A scene fails when more than this share of its blocks differ. */
export const FAIL_SHARE = 0.002;

/** How far `now` is from `base`: the share of BLOCK blocks whose mean colour moved by more than
 *  BLOCK_LIMIT, the largest such move, and a diff image (the base in grey, the moved blocks red).
 *  Colour only: the canvas is opaque, so alpha never moves. Images of another size count every
 *  block of the new one as moved. */
export function compareImages(base, now) {
  if (base.width !== now.width || base.height !== now.height) {
    const blocks = Math.ceil(now.width / BLOCK) * Math.ceil(now.height / BLOCK);
    return { share: 1, worst: 255, blocks, sizeMismatch: `${base.width}x${base.height} → ${now.width}x${now.height}`, diff: null };
  }
  const { width, height } = base;
  const diff = Buffer.alloc(width * height * 4);
  for (let i = 0; i < diff.length; i += 4) {
    const grey = (base.data[i] * 0.3 + base.data[i + 1] * 0.59 + base.data[i + 2] * 0.11) * 0.35 + 140;
    diff[i] = diff[i + 1] = diff[i + 2] = grey;
    diff[i + 3] = 255;
  }
  let moved = 0;
  let total = 0;
  let worst = 0;
  for (let by = 0; by < height; by += BLOCK) {
    for (let bx = 0; bx < width; bx += BLOCK) {
      const sums = [0, 0, 0];
      let n = 0;
      for (let y = by; y < Math.min(by + BLOCK, height); y++) {
        for (let x = bx; x < Math.min(bx + BLOCK, width); x++) {
          const i = (y * width + x) * 4;
          for (let c = 0; c < 3; c++) sums[c] += now.data[i + c] - base.data[i + c];
          n++;
        }
      }
      const move = Math.max(...sums.map((s) => Math.abs(s) / n));
      total++;
      worst = Math.max(worst, move);
      if (move <= BLOCK_LIMIT) continue;
      moved++;
      for (let y = by; y < Math.min(by + BLOCK, height); y++) {
        for (let x = bx; x < Math.min(bx + BLOCK, width); x++) {
          const i = (y * width + x) * 4;
          diff[i] = 255;
          diff[i + 1] = diff[i + 1] * 0.3;
          diff[i + 2] = diff[i + 2] * 0.3;
        }
      }
    }
  }
  return { share: moved / total, worst: Math.round(worst), blocks: moved, diff: { width, height, data: diff } };
}
