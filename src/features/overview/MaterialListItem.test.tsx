import { fireEvent, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { goBack } from '../../app/router';
import type { Material } from '../../domain/catalog';
import { renderWithProviders } from '../../test/render';
import { MaterialListItem } from './MaterialListItem';

const material = {
  id: '1.4301',
  number: '1.4301',
  name: 'X5CrNi18-10',
  group: 'stainless-steel',
} as unknown as Material;

function setup() {
  renderWithProviders(
    <ul>
      <MaterialListItem material={material} />
    </ul>,
  );
  return screen.getByRole('link');
}

describe('MaterialListItem (US-003/AK-4)', () => {
  beforeEach(() => {
    window.history.replaceState(null, '', '/#/?q=1&element=Mn');
  });
  afterEach(() => vi.restoreAllMocks());

  it('US-003/AK-4: plain click goes through navigate(), so goBack uses history.back() in every round', () => {
    const back = vi.spyOn(window.history, 'back').mockImplementation(() => {});
    const link = setup();
    for (let round = 1; round <= 3; round++) {
      expect(fireEvent.click(link)).toBe(false); // default prevented
      expect(window.location.hash).toBe('#/material/1.4301');
      goBack({ name: 'overview', query: { q: '1', element: 'Mn' } });
      expect(back).toHaveBeenCalledTimes(round);
      // simulate the back traversal to the overview entry (marked, depth 0)
      window.history.replaceState({ wkDepth: 0 }, '', '/#/?q=1&element=Mn');
    }
  });

  it.each([
    ['metaKey', { metaKey: true }],
    ['ctrlKey', { ctrlKey: true }],
    ['shiftKey', { shiftKey: true }],
    ['altKey', { altKey: true }],
    ['middle button', { button: 1 }],
  ])('US-003/AK-4: click with %s is not intercepted', (_name, init) => {
    const link = setup();
    expect(fireEvent.click(link, init)).toBe(true); // default not prevented: browser opens tab/window itself
  });

  it('US-003/AK-4: keeps href for new tab and sharing', () => {
    expect(setup().getAttribute('href')).toBe('#/material/1.4301');
  });
});
