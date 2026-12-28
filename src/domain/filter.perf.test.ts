import { cleanup } from '@testing-library/react';
import { createElement } from 'react';
import { describe, expect, it } from 'vitest';
import { MaterialList } from '../features/overview/MaterialList';
import { renderWithProviders } from '../test/render';
import { createCatalog } from '../test/catalogFactory';
import { applyQuery } from './filter';
import { sortMaterials } from './sort';

const RUNS = 20;
const LIMIT_MS = 100;

describe('filter performance', () => {
  it('NFR-06, US-010/AK-9: filtering (incl. norm system) 60 materials and rendering the list takes a median of at most 100 ms', () => {
    const catalog = createCatalog(60, 42);
    const sorted = sortMaterials(catalog.materials, catalog.groups);
    const queries = [
      { term: 'x5 cr-ni' },
      { group: 'stainless-steel', element: 'Ni' },
      { term: '14', element: 'Cr' },
      { system: 'AISI', group: 'stainless-steel' },
    ];

    const durations: number[] = [];
    for (let i = 0; i < RUNS; i++) {
      const query = queries[i % queries.length]!;
      const start = performance.now();
      const result = applyQuery(sorted, query);
      renderWithProviders(createElement(MaterialList, { materials: result, labelledBy: 'h' }));
      durations.push(performance.now() - start);
      cleanup();
    }

    durations.sort((a, b) => a - b);
    const median = (durations[RUNS / 2 - 1]! + durations[RUNS / 2]!) / 2;
    expect(median).toBeLessThanOrEqual(LIMIT_MS);
  });
});
