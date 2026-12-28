// Stage 27 (US-017/AK-2..AK-4, ADR-0007): manifest icons and PNG content checks without dependencies.
// Supported PNG formats: 8-bit RGB or RGBA, no interlace, no tRNS chunk, at most 4096x4096 px
// (anything else is an error with a hint).
import { isMain } from './is-main.mjs';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { inflateSync } from 'node:zlib';

const SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const SAFE_ZONE_DIAMETER = 0.8;
const MAX_DIMENSION = 4096;

/** Decodes an 8-bit RGB/RGBA non-interlaced PNG to { width, height, channels, data }. */
export function decodePng(buf) {
  if (buf.length < 8 || !buf.subarray(0, 8).equals(SIGNATURE)) throw new Error('keine PNG-Datei');
  let pos = 8;
  let header = null;
  const idat = [];
  while (pos + 8 <= buf.length) {
    const len = buf.readUInt32BE(pos);
    const type = buf.toString('latin1', pos + 4, pos + 8);
    const body = buf.subarray(pos + 8, pos + 8 + len);
    if (type === 'IHDR') {
      header = {
        width: body.readUInt32BE(0),
        height: body.readUInt32BE(4),
        depth: body[8],
        colorType: body[9],
        interlace: body[12],
      };
    } else if (type === 'tRNS') throw new Error('PNG-Format nicht unterstützt (tRNS-Chunk); Transparenz nur über RGBA');
    else if (type === 'IDAT') idat.push(body);
    else if (type === 'IEND') break;
    pos += 12 + len;
  }
  if (!header) throw new Error('PNG ohne IHDR');
  const { width, height, depth, colorType, interlace } = header;
  const channels = colorType === 2 ? 3 : colorType === 6 ? 4 : 0;
  if (depth !== 8 || !channels || interlace !== 0) {
    throw new Error(
      `PNG-Format nicht unterstützt (Bittiefe ${depth}, Farbtyp ${colorType}, Interlace ${interlace}); erwartet: 8 Bit RGB oder RGBA ohne Interlace`,
    );
  }
  if (width < 1 || height < 1 || width > MAX_DIMENSION || height > MAX_DIMENSION) {
    throw new Error(`PNG-Größe ${width}x${height} nicht unterstützt (erlaubt: 1 bis ${MAX_DIMENSION} px je Kante)`);
  }
  const stride = width * channels;
  let raw;
  try {
    raw = inflateSync(Buffer.concat(idat), { maxOutputLength: (stride + 1) * height });
  } catch (e) {
    throw new Error(`PNG-Bilddaten ungültig oder größer als angegeben (${e.code ?? e.message})`);
  }
  if (raw.length < (stride + 1) * height) throw new Error('PNG-Bilddaten unvollständig');
  const data = Buffer.alloc(stride * height);
  for (let y = 0; y < height; y++) {
    const filter = raw[y * (stride + 1)];
    const src = y * (stride + 1) + 1;
    for (let i = 0; i < stride; i++) {
      const left = i >= channels ? data[y * stride + i - channels] : 0;
      const up = y > 0 ? data[(y - 1) * stride + i] : 0;
      const upLeft = y > 0 && i >= channels ? data[(y - 1) * stride + i - channels] : 0;
      let v = raw[src + i];
      if (filter === 1) v += left;
      else if (filter === 2) v += up;
      else if (filter === 3) v += (left + up) >> 1;
      else if (filter === 4) {
        const p = left + up - upLeft;
        const pa = Math.abs(p - left);
        const pb = Math.abs(p - up);
        const pc = Math.abs(p - upLeft);
        v += pa <= pb && pa <= pc ? left : pb <= pc ? up : upLeft;
      } else if (filter !== 0) throw new Error(`unbekannter PNG-Filter ${filter}`);
      data[y * stride + i] = v & 0xff;
    }
  }
  return { width, height, channels, data };
}

function hasTransparency(img) {
  if (img.channels !== 4) return false;
  for (let i = 3; i < img.data.length; i += 4) if (img.data[i] !== 255) return true;
  return false;
}

/** Maskable icon: opaque, and everything that differs from the background (pixel 0,0) lies in the safe zone. */
export function checkMaskableImage(name, img) {
  const errors = [];
  if (hasTransparency(img)) errors.push(`${name}: enthält transparente Pixel (Hintergrund muss die ganze Fläche füllen)`);
  const { width, height, channels, data } = img;
  const radius = (Math.min(width, height) * SAFE_ZONE_DIAMETER) / 2;
  let outside = 0;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const o = (y * width + x) * channels;
      if (data[o] === data[0] && data[o + 1] === data[1] && data[o + 2] === data[2]) continue;
      if (Math.hypot(x + 0.5 - width / 2, y + 0.5 - height / 2) > radius) outside++;
    }
  }
  if (outside > 0) errors.push(`${name}: ${outside} Pixel der Bildmarke liegen außerhalb der Schutzzone (Kreis mit 80 % der Kantenlänge)`);
  return errors;
}

/** apple-touch-icon: square, expected size, opaque. */
export function checkAppleImage(name, img, size = 180) {
  const errors = [];
  if (img.width !== img.height) errors.push(`${name}: nicht quadratisch (${img.width}x${img.height})`);
  else if (img.width !== size) errors.push(`${name}: Kantenlänge ${img.width} statt ${size}`);
  if (hasTransparency(img)) errors.push(`${name}: enthält transparente Pixel (iOS maskiert selbst)`);
  return errors;
}

/** Manifest: separate maskable icons in 192 and 512 px, never a combined "any maskable". */
export function checkManifest(manifest) {
  const errors = [];
  const icons = Array.isArray(manifest?.icons) ? manifest.icons : [];
  const purposes = (i) => String(i.purpose ?? 'any').split(/\s+/).filter(Boolean);
  for (const i of icons) {
    const p = purposes(i);
    if (p.includes('maskable') && p.length > 1) errors.push(`Manifest: Symbol ${i.src} kombiniert Zwecke ("${i.purpose}"); maskable muss getrennt von any stehen`);
  }
  for (const size of ['192x192', '512x512']) {
    if (!icons.some((i) => i.purpose === 'maskable' && i.sizes === size)) errors.push(`Manifest: kein Symbol mit purpose "maskable" in ${size}`);
    if (!icons.some((i) => purposes(i).length === 1 && purposes(i)[0] === 'any' && i.sizes === size)) errors.push(`Manifest: kein Symbol mit purpose "any" in ${size}`);
  }
  return errors;
}

/** Checks manifest, maskable icons and apple-touch-icon below `publicDir`. */
export function checkAssets(publicDir) {
  const errors = [];
  const manifest = JSON.parse(readFileSync(join(publicDir, 'manifest.webmanifest'), 'utf8'));
  errors.push(...checkManifest(manifest));
  const load = (rel, check) => {
    try {
      errors.push(...check(rel, decodePng(readFileSync(join(publicDir, rel)))));
    } catch (e) {
      errors.push(`${rel}: ${e.message}`);
    }
  };
  for (const i of manifest.icons ?? []) {
    if (i.purpose !== 'maskable') continue;
    load(i.src, (name, img) => {
      const [w, h] = String(i.sizes).split('x').map(Number);
      const sizeErrors = img.width === w && img.height === h ? [] : [`${name}: Bildgröße ${img.width}x${img.height} passt nicht zu sizes "${i.sizes}"`];
      return [...sizeErrors, ...checkMaskableImage(name, img)];
    });
  }
  load('icons/apple-touch-icon-180.png', (name, img) => checkAppleImage(name, img));
  return errors;
}

if (isMain(import.meta.url)) {
  const errors = checkAssets('public');
  errors.forEach((e) => console.error(`  ✖ ${e}`));
  if (errors.length === 0) console.log('  Symbole und Manifest ohne Befund.');
  process.exit(errors.length ? 1 : 0);
}
