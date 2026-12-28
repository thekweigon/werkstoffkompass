// Self-test of the asset check (stage 27) with small PNGs generated in the test. Works only in temporary copies.
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { deflateSync } from 'node:zlib';
import { checkAppleImage, checkAssets, checkMaskableImage, checkManifest, decodePng } from './asset-check.mjs';

const crcTable = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
const crc32 = (buf) => {
  let c = 0xffffffff;
  for (const b of buf) c = crcTable[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
};
const chunk = (type, body) => {
  const head = Buffer.alloc(8);
  head.writeUInt32BE(body.length, 0);
  head.write(type, 4, 'latin1');
  const tail = Buffer.alloc(4);
  tail.writeUInt32BE(crc32(Buffer.concat([head.subarray(4), body])), 0);
  return Buffer.concat([head, body, tail]);
};

/** Builds a PNG; pixel(x, y) returns [r, g, b] or [r, g, b, a]. */
function png(width, height, pixel, { channels = 3, depth = 8, interlace = 0 } = {}) {
  const rows = [];
  for (let y = 0; y < height; y++) {
    const row = [y % 2 ? 2 : 0]; // alternate "none" and "up" filter to exercise decoding
    for (let x = 0; x < width; x++) {
      const px = pixel(x, y);
      for (let c = 0; c < channels; c++) {
        const v = px[c] ?? 255;
        row.push(y % 2 ? v - (y > 0 ? (pixel(x, y - 1)[c] ?? 255) : 0) : v);
      }
    }
    rows.push(Buffer.from(row.map((v) => v & 0xff)));
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = depth;
  ihdr[9] = channels === 4 ? 6 : 2;
  ihdr[12] = interlace;
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(Buffer.concat(rows))),
    chunk('IEND', Buffer.alloc(0)),
  ]);
};

const BG = [11, 46, 107];
const MARK = [196, 0, 26];
/** 100 px icon: background everywhere, mark dot at (cx, cy) with radius 5. */
const iconWithMark = (cx, cy, extra = {}) =>
  png(100, 100, (x, y) => (Math.hypot(x - cx, y - cy) <= 5 ? MARK : BG), extra);
const decoded = (buf) => decodePng(buf);

test('US-017/AK-3: decoder round-trips filtered rows', () => {
  const img = decoded(png(8, 8, (x, y) => [x * 30, y * 30, (x + y) * 10]));
  assert.equal(img.width, 8);
  assert.deepEqual([...img.data.subarray((3 * 8 + 5) * 3, (3 * 8 + 5) * 3 + 3)], [150, 90, 80]);
});

test('US-017/AK-3: mark inside the safe zone passes', () => {
  assert.deepEqual(checkMaskableImage('m.png', decoded(iconWithMark(50, 50))), []);
});

test('US-017/AK-3: mark outside the safe zone is reported', () => {
  const errors = checkMaskableImage('m.png', decoded(iconWithMark(50, 8)));
  assert.equal(errors.length, 1);
  assert.match(errors[0], /Schutzzone/);
});

test('US-017/AK-3: transparent edge is reported', () => {
  const buf = png(100, 100, (x, y) => (x < 3 ? [...BG, 0] : [...BG, 255]), { channels: 4 });
  const errors = checkMaskableImage('m.png', decoded(buf));
  assert.ok(errors.some((e) => /transparent/.test(e)));
});

test('US-017/AK-3: unsupported PNG formats fail with a hint', () => {
  assert.throws(() => decodePng(iconWithMark(50, 50, { depth: 16 })), /nicht unterstützt/);
  assert.throws(() => decodePng(iconWithMark(50, 50, { interlace: 1 })), /nicht unterstützt/);
  assert.throws(() => decodePng(Buffer.from('nope')), /keine PNG/);
});

const withIhdrSize = (buf, w, h) => {
  const copy = Buffer.from(buf);
  copy.writeUInt32BE(w, 16);
  copy.writeUInt32BE(h, 20);
  return copy;
};
const withChunkBeforeIdat = (buf, type, body) => {
  const at = buf.indexOf('IDAT') - 4;
  return Buffer.concat([buf.subarray(0, at), chunk(type, body), buf.subarray(at)]);
};

test('US-017/AK-3: dimensions above 4096 px are rejected before decoding', () => {
  const big = withIhdrSize(png(4, 4, () => BG), 4097, 4);
  assert.throws(() => decodePng(big), /4097x4.*nicht unterstützt/);
  const huge = withIhdrSize(png(4, 4, () => BG), 0xffffffff, 0xffffffff);
  assert.throws(() => decodePng(huge), /nicht unterstützt/);
});

test('US-017/AK-3: image data larger than the header declares is rejected (decompression bomb)', () => {
  const bomb = withIhdrSize(png(64, 64, () => BG), 4, 4);
  assert.throws(() => decodePng(bomb), /ungültig oder größer/);
});

test('US-017/AK-3: a tRNS chunk is rejected as unsupported', () => {
  const withTrns = withChunkBeforeIdat(png(4, 4, () => BG), 'tRNS', Buffer.from([0, 0, 0, 0, 0, 0]));
  assert.throws(() => decodePng(withTrns), /tRNS/);
});

test('US-017/AK-4: apple-touch-icon must be square, 180 px and opaque', () => {
  const ok = decoded(png(180, 180, () => BG));
  assert.deepEqual(checkAppleImage('a.png', ok), []);
  assert.equal(checkAppleImage('a.png', decoded(png(180, 120, () => BG))).length, 1);
  assert.equal(checkAppleImage('a.png', decoded(png(100, 100, () => BG))).length, 1);
  const transparent = decoded(png(180, 180, (x) => [...BG, x === 0 ? 0 : 255], { channels: 4 }));
  assert.equal(checkAppleImage('a.png', transparent).length, 1);
});

const icon = (src, sizes, purpose) => ({ src, sizes, type: 'image/png', purpose });
const good = [
  icon('i-192.png', '192x192', 'any'),
  icon('i-512.png', '512x512', 'any'),
  icon('m-192.png', '192x192', 'maskable'),
  icon('m-512.png', '512x512', 'maskable'),
];

test('US-017/AK-2: separate maskable and any icons pass', () => {
  assert.deepEqual(checkManifest({ icons: good }), []);
});

test('US-017/AK-2: combined "any maskable" is reported', () => {
  const errors = checkManifest({ icons: [...good, icon('x.png', '512x512', 'any maskable')] });
  assert.ok(errors.some((e) => /kombiniert/.test(e)));
});

test('US-017/AK-2: missing maskable size is reported', () => {
  const errors = checkManifest({ icons: good.filter((i) => i.src !== 'm-192.png') });
  assert.equal(errors.length, 1);
  assert.match(errors[0], /maskable.*192x192/);
});

test('US-017/AK-2: icon without purpose counts as any, not as maskable', () => {
  const errors = checkManifest({ icons: [icon('i-192.png', '192x192'), icon('i-512.png', '512x512')] });
  assert.equal(errors.length, 2);
});

test('US-017/AK-2..AK-4: checkAssets reads manifest and files from a directory', () => {
  const dir = mkdtempSync(join(tmpdir(), 'asset-check-'));
  try {
    mkdirSync(join(dir, 'icons'));
    const manifest = {
      icons: [
        icon('icons/i-192.png', '192x192', 'any'),
        icon('icons/i-512.png', '512x512', 'any'),
        icon('icons/m-192.png', '192x192', 'maskable'),
        icon('icons/m-512.png', '512x512', 'maskable'),
      ],
    };
    writeFileSync(join(dir, 'manifest.webmanifest'), JSON.stringify(manifest));
    const dot = (size) => png(size, size, (x, y) => (Math.hypot(x - size / 2, y - size / 2) <= size / 10 ? MARK : BG));
    writeFileSync(join(dir, 'icons/m-192.png'), dot(192));
    writeFileSync(join(dir, 'icons/m-512.png'), dot(512));
    writeFileSync(join(dir, 'icons/apple-touch-icon-180.png'), dot(180));
    assert.deepEqual(checkAssets(dir), []);
    // mark moved to the corner: safe zone violated, apple icon missing
    writeFileSync(join(dir, 'icons/m-512.png'), png(512, 512, (x, y) => (x < 40 && y < 40 ? MARK : BG)));
    rmSync(join(dir, 'icons/apple-touch-icon-180.png'));
    const errors = checkAssets(dir);
    assert.equal(errors.length, 2);
    assert.ok(errors.some((e) => /m-512.*Schutzzone/.test(e)));
    assert.ok(errors.some((e) => /apple-touch-icon-180/.test(e)));
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
