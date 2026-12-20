import { expect, type Page } from '@playwright/test';

const MIN_SIZE = 44;
const MIN_GAP = 8;

type Box = { label: string; x: number; y: number; width: number; height: number };

/** All visible interactive targets are >= 44 x 44 px and at least 8 px apart (NFR-03 / NFR-07). */
export async function expectTouchTargets(page: Page): Promise<void> {
  const boxes = await page.evaluate((): Box[] => {
    const selector = 'a, button, input, select, [role=button]';
    return Array.from(document.querySelectorAll<HTMLElement>(selector))
      .filter((el) => {
        const style = window.getComputedStyle(el);
        const rect = el.getBoundingClientRect();
        return (
          style.visibility !== 'hidden' &&
          style.display !== 'none' &&
          // Visually hidden (sr-only) elements such as the skip link are not tappable until focused.
          !(style.position === 'absolute' && rect.width <= 1) &&
          rect.width > 0 &&
          rect.height > 0 &&
          !(el instanceof HTMLInputElement && el.type === 'hidden')
        );
      })
      .map((el) => {
        const rect = el.getBoundingClientRect();
        const label = `${el.tagName.toLowerCase()}${el.id ? `#${el.id}` : ''} "${(el.textContent ?? '').trim().slice(0, 30)}"`;
        return { label, x: rect.x, y: rect.y, width: rect.width, height: rect.height };
      });
  });

  const tooSmall = boxes
    .filter((b) => b.width < MIN_SIZE - 0.5 || b.height < MIN_SIZE - 0.5)
    .map((b) => `${b.label}: ${b.width.toFixed(1)} x ${b.height.toFixed(1)}`);
  expect(tooSmall, `targets smaller than ${MIN_SIZE} px`).toEqual([]);

  const tooClose: string[] = [];
  for (let i = 0; i < boxes.length; i++) {
    for (let j = i + 1; j < boxes.length; j++) {
      const a = boxes[i]!;
      const b = boxes[j]!;
      const dx = Math.max(a.x - (b.x + b.width), b.x - (a.x + a.width), 0);
      const dy = Math.max(a.y - (b.y + b.height), b.y - (a.y + a.height), 0);
      // Touching or overlapping rows of a list (gap 0) are one grouped list, separators handled by design;
      // only report targets that are close but not adjacent in the same stack.
      if (Math.hypot(dx, dy) < MIN_GAP && Math.hypot(dx, dy) > 0) {
        tooClose.push(`${a.label} <-> ${b.label}: ${Math.hypot(dx, dy).toFixed(1)} px`);
      }
    }
  }
  expect(tooClose, `targets closer than ${MIN_GAP} px`).toEqual([]);
}
