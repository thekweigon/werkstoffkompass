import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { describe, expect, it } from 'vitest';
import { normalizeTerm } from './search';

// US-009/AK-12 and US-002/AK-2: the delivery check (node script) and the app must compare designations in the same
// form. The script is loaded dynamically by path: it is plain JS without type declarations and shares no code with the app.
const scriptUrl = pathToFileURL(
  resolve(process.cwd(), 'scripts/check.d/lib/catalog-check.mjs'),
).href;

const inputs = [
  ' 304 ',
  'S-304.00',
  's30400',
  '304L',
  '\t304\t',
  ' 304', // no-break space
  'A..-B',
  'X5CrNi 18-10',
  '',
];

describe('normalizeTerm parity (script vs. app)', () => {
  it('US-009/AK-12, US-002/AK-2: both implementations give the same result for every input', async () => {
    const script = (await import(/* @vite-ignore */ scriptUrl)) as {
      normalizeTerm: (s: string) => string;
    };
    for (const input of inputs)
      expect(script.normalizeTerm(input), JSON.stringify(input)).toBe(normalizeTerm(input));
  });
});
