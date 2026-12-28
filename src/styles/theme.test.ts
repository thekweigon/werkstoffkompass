/// <reference types="node" />
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

// Read from disk (tests run from the project root): vitest returns empty content for CSS imports.
const css = readFileSync('src/styles/theme.css', 'utf8');

type Mode = Record<string, string>;

function tokens(block: string): Mode {
  const out: Mode = {};
  for (const m of block.matchAll(/--color-([a-z-]+):\s*(#[0-9a-fA-F]{6})\s*;/g)) {
    const [, name, value] = m;
    if (name !== undefined && value !== undefined) out[name] = value;
  }
  return out;
}

const themeBlock = /@theme\s*\{([\s\S]*?)\n\}/.exec(css)?.[1] ?? '';
const darkBlock = /@media \(prefers-color-scheme: dark\)\s*\{([\s\S]*?)\n\}/.exec(css)?.[1] ?? '';
const light = tokens(themeBlock);
const modes: Record<'light' | 'dark', Mode> = { light, dark: { ...light, ...tokens(darkBlock) } };
const modeNames = ['light', 'dark'] as const;

function token(mode: Mode, name: string): string {
  const value = mode[name];
  if (value === undefined) throw new Error(`token --color-${name} missing in theme.css`);
  return value;
}

function luminance(hex: string): number {
  const [r = 0, g = 0, b = 0] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: string, b: string): number {
  const la = luminance(a);
  const lb = luminance(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

// [foreground, background, minimum ratio]
const pairs: [string, string, number][] = [
  ['label', 'bg', 4.5],
  ['label', 'surface', 4.5],
  ['label-secondary', 'bg', 4.5],
  ['label-secondary', 'surface', 4.5],
  ['accent', 'bg', 4.5],
  ['accent', 'surface', 4.5],
  ['accent-contrast', 'accent', 4.5],
  ['danger', 'bg', 4.5],
  ['danger', 'surface', 4.5],
  ['focus', 'bg', 3],
  ['focus', 'surface', 3],
];

const required = [
  'bg',
  'surface',
  'label',
  'label-secondary',
  'separator',
  'accent',
  'accent-contrast',
  'danger',
  'focus',
];

describe('US-001/AK-10 NFR-03 design tokens', () => {
  it.each(modeNames)('defines all ADR-0007 tokens in %s mode', (name) => {
    for (const t of required) expect(token(modes[name], t), t).toMatch(/^#[0-9a-f]{6}$/i);
  });

  it('dark mode overrides the light values', () => {
    expect(token(modes.dark, 'bg')).not.toBe(token(modes.light, 'bg'));
    expect(token(modes.dark, 'label')).not.toBe(token(modes.light, 'label'));
  });

  it.each(modeNames)('meets contrast thresholds in %s mode', (name) => {
    for (const [fg, bg, min] of pairs) {
      const ratio = contrast(token(modes[name], fg), token(modes[name], bg));
      console.info(`${name}: ${fg} on ${bg} = ${ratio.toFixed(2)}`);
      expect(ratio, `${fg} on ${bg}`).toBeGreaterThanOrEqual(min);
    }
  });

  it('keeps the body size at 17 px and uses a system font stack', () => {
    expect(css).toMatch(/--text-body:\s*1\.0625rem/);
    expect(css).toMatch(/--font-sans:\s*-apple-system/);
  });
});
