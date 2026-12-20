import { describe, expect, it } from 'vitest';
import { catalogText } from './catalogText';
import { defaultRegistry } from './defaultRegistry';
import type { LanguageRegistry } from './registry';

function registryWith(de: Record<string, string>, fr: Record<string, string>): LanguageRegistry {
  return {
    ...defaultRegistry,
    messages: { de: { catalog: de }, fr: { catalog: fr } },
  };
}

describe('catalogText', () => {
  const reg = registryWith(
    { 'group.steel': 'Stähle', 'element.Cr': 'Chrom' },
    { 'group.aluminium': 'Aluminium FR' },
  );

  it('US-016/AK-1: group missing in FR falls back to German with lang "de"', () => {
    expect(catalogText(reg, 'fr', 'group', 'steel')).toEqual({ text: 'Stähle', lang: 'de' });
  });

  it('US-016/AK-1: an empty translation counts as missing and falls back to German', () => {
    const r = registryWith({ 'group.steel': 'Stähle' }, { 'group.steel': '' });
    expect(catalogText(r, 'fr', 'group', 'steel')).toEqual({ text: 'Stähle', lang: 'de' });
  });

  it('US-016/AK-2: empty translations in both languages yield the id', () => {
    const r = registryWith({ 'group.steel': '' }, { 'group.steel': '' });
    expect(catalogText(r, 'fr', 'group', 'steel')).toEqual({ text: 'steel' });
  });

  it('US-016/AK-3: element missing in FR falls back to German with lang "de"', () => {
    expect(catalogText(reg, 'fr', 'element', 'Cr')).toEqual({ text: 'Chrom', lang: 'de' });
  });

  it('US-016/AK-2: group missing in both languages yields the id, never a key', () => {
    const ct = catalogText(reg, 'fr', 'group', 'mystery');
    expect(ct).toEqual({ text: 'mystery' });
    expect(ct.text).not.toContain('group.');
  });

  it('US-016/AK-4: element missing in both languages yields the symbol, never a key', () => {
    const ct = catalogText(reg, 'de', 'element', 'Xx');
    expect(ct).toEqual({ text: 'Xx' });
    expect(ct.text).not.toContain('element.');
  });

  it('US-016/AK-6: own-language text carries no lang; German in German view neither', () => {
    expect(catalogText(reg, 'fr', 'group', 'aluminium')).toEqual({ text: 'Aluminium FR' });
    expect(catalogText(reg, 'de', 'group', 'steel')).toEqual({ text: 'Stähle' });
  });
});
