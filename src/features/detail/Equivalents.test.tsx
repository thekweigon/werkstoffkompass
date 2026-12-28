import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import { formatRoute } from '../../app/router';
import type { Material } from '../../domain/catalog';
import { designationsBySystem, materialsWithSameDesignation } from '../../domain/designations';
import deEquivalents from '../../i18n/locales/de/equivalents.json';
import frEquivalents from '../../i18n/locales/fr/equivalents.json';
import { renderWithProviders } from '../../test/render';
import { Equivalents } from './Equivalents';

function mat(id: string, designations?: [string, string][]): Material {
  return {
    id,
    number: `N-${id}`,
    name: `Name-${id}`,
    group: 'steel',
    standard: 'EN',
    composition: [{ element: 'Fe', balance: true }],
    sourceId: 's',
    ...(designations
      ? { designations: designations.map(([system, value]) => ({ system, value })) }
      : {}),
  };
}

const subject = mat('subject', [
  ['AISI', '304'],
  ['UNS', 'S30400'],
]);
const sorted = [
  mat('first', [['AISI', ' 304 ']]),
  subject,
  mat('second', [['AISI', '3-04']]),
  mat('other', [['AISI', '304L']]),
  mat('plain'),
];

function fill(text: string, params: Record<string, string>): string {
  return text.replace(/\{(\w+)\}/g, (_, k: string) => params[k] ?? '');
}

function setup(material: Material, lang: 'de' | 'fr' = 'de') {
  window.localStorage.setItem('language', lang);
  return renderWithProviders(<Equivalents material={material} sorted={sorted} />);
}

describe('Equivalents', () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.location.hash = '';
  });

  it('US-009/AK-1: shows the section with system and designation as term and description', async () => {
    setup(subject);
    expect(
      await screen.findByRole('heading', { level: 2, name: deEquivalents.heading }),
    ).toBeInTheDocument();
    const dl = document.querySelector('dl')!;
    const terms = [...dl.querySelectorAll('dt')].map((e) => e.textContent);
    expect(terms).toEqual(designationsBySystem(subject).map((g) => g.system));
    for (const g of designationsBySystem(subject)) {
      const dt = within(dl).getByText(g.system, { selector: 'dt' });
      expect(dt.nextElementSibling).toHaveTextContent(g.values.join(', '));
    }
  });

  it('US-009/AK-2: shows the note about approximation without warranty', async () => {
    setup(subject);
    expect(await screen.findByText(deEquivalents.note)).toBeVisible();
  });

  it('US-009/AK-3: renders nothing for a material without designations', () => {
    const { container } = setup(mat('plain'));
    expect(container).toBeEmptyDOMElement();
    expect(screen.queryByText(deEquivalents.heading)).toBeNull();
    expect(screen.queryByText(deEquivalents.note)).toBeNull();
    const { container: c2 } = setup({ ...mat('plain'), designations: [] });
    expect(c2).toBeEmptyDOMElement();
  });

  it('US-009/AK-4: links to the other materials with number and short name, not to itself', async () => {
    setup(subject);
    const expected = materialsWithSameDesignation(subject, sorted).flatMap((s) => s.materials);
    expect(expected.length).toBeGreaterThan(0);
    for (const o of expected) {
      const link = await screen.findByRole('link', { name: `${o.number} ${o.name}` });
      expect(link).toHaveAttribute('href', formatRoute({ name: 'detail', id: o.id }));
      expect(link.className).toContain('min-h-tap');
    }
    expect(screen.queryByRole('link', { name: `${subject.number} ${subject.name}` })).toBeNull();
    expect(screen.getAllByRole('link')).toHaveLength(expected.length);
  });

  it('US-009/AK-4: a click on a link opens the detail view of the other material', async () => {
    setup(subject);
    const target = materialsWithSameDesignation(subject, sorted)[0]!.materials[0]!;
    await userEvent.click(
      await screen.findByRole('link', { name: `${target.number} ${target.name}` }),
    );
    expect(window.location.hash).toBe(formatRoute({ name: 'detail', id: target.id }));
  });

  it('US-009/AK-5: no list and no "further materials" heading without other materials', async () => {
    setup(mat('lonely', [['AISI', '999']]));
    await screen.findByRole('heading', { level: 2, name: deEquivalents.heading });
    expect(screen.queryByRole('list')).toBeNull();
    expect(screen.queryByRole('heading', { level: 3 })).toBeNull();
    expect(screen.queryByRole('link')).toBeNull();
  });

  it('US-009/AK-7: links stand in overview order', async () => {
    setup(subject);
    const names = (await screen.findAllByRole('link')).map((a) => a.textContent);
    const expected = materialsWithSameDesignation(subject, sorted)
      .filter((s) => s.system === 'AISI')
      .flatMap((s) => s.materials.map((m) => `${m.number} ${m.name}`));
    expect(names).toEqual(expected);
    expect(expected).toEqual(
      sorted.filter((m) => ['first', 'second'].includes(m.id)).map((m) => `${m.number} ${m.name}`),
    );
  });

  it('US-009/AK-8: heading, description list and named links form the accessible structure', async () => {
    setup(subject);
    const section = (
      await screen.findByRole('heading', { level: 2, name: deEquivalents.heading })
    ).closest('section')!;
    expect(section).toHaveAccessibleName(deEquivalents.heading);
    expect(section.querySelector('dl')).not.toBeNull();
    const sub = within(section).getByRole('heading', {
      level: 3,
      name: fill(deEquivalents.sameDesignation.heading, { system: 'AISI', value: '304' }),
    });
    const list = within(section).getByRole('list', { name: sub.textContent! });
    expect(within(list).getAllByRole('link')).toHaveLength(2);
  });

  it.each([
    ['de', deEquivalents],
    ['fr', frEquivalents],
  ] as const)('US-009/AK-9: texts are translated, proper names stay (%s)', async (lang, texts) => {
    setup(subject, lang);
    expect(await screen.findByRole('heading', { level: 2, name: texts.heading })).toBeVisible();
    expect(screen.getByText(texts.note)).toBeVisible();
    expect(
      screen.getByRole('heading', {
        level: 3,
        name: fill(texts.sameDesignation.heading, { system: 'AISI', value: '304' }),
      }),
    ).toBeVisible();
    expect(screen.getByText('AISI', { selector: 'dt' })).toBeVisible();
    expect(screen.getByRole('link', { name: 'N-first Name-first' })).toBeVisible();
  });
});
