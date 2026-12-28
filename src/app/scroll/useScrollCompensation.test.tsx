import { fireEvent, render } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useScrollCompensation } from './useScrollCompensation';

let notify: () => void = () => undefined;
let rect = { height: 0, bottom: 0 };
let headerBottom: number | null = null;
const disconnect = vi.fn();

class FakeResizeObserver {
  constructor(cb: () => void) {
    notify = cb;
  }
  observe() {}
  disconnect() {
    disconnect();
  }
}

function Block({
  nativeAnchoring = false,
  show = true,
}: {
  nativeAnchoring?: boolean;
  show?: boolean;
}) {
  const ref = useScrollCompensation({ nativeAnchoring });
  return (
    <>
      {headerBottom !== null && <header data-slot="app-header" />}
      <div ref={show ? ref : null} data-testid="block" />
    </>
  );
}

// The rect is read through a prototype spy, so it is in place before the hook reads the first position.
function mount(props: { nativeAnchoring?: boolean; show?: boolean } = {}) {
  vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (
    this: HTMLElement,
  ) {
    if (this.dataset.slot === 'app-header') return { bottom: headerBottom ?? 0 } as DOMRect;
    return { ...rect, top: rect.bottom - rect.height } as DOMRect;
  });
  return render(<Block {...props} />);
}

function setScrollY(value: number) {
  Object.defineProperty(window, 'scrollY', { value, configurable: true });
}

describe('useScrollCompensation (US-008/AK-2)', () => {
  const scrollBy = vi.fn();
  beforeEach(() => {
    vi.stubGlobal('ResizeObserver', FakeResizeObserver);
    vi.stubGlobal('scrollBy', scrollBy);
    scrollBy.mockClear();
    disconnect.mockClear();
    headerBottom = null;
    setScrollY(120);
    rect = { height: 0, bottom: -120 };
  });
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    setScrollY(0);
  });

  it('US-008/AK-2: a block growing above the viewport scrolls by its growth', () => {
    mount();
    rect = { height: 104, bottom: -16 }; // grew by 104, ended above the viewport top before (-120)
    notify();
    expect(scrollBy).toHaveBeenCalledWith(0, 104);
  });

  it('US-008/AK-2: a fractional growth is rounded to whole pixels, halves away from zero', () => {
    mount();
    rect = { height: 103.5, bottom: -16.5 };
    notify();
    expect(scrollBy).toHaveBeenCalledWith(0, 104);
  });

  it('US-008/AK-2: a block shrinking above the viewport scrolls back', () => {
    rect = { height: 104, bottom: -16 };
    mount();
    rect = { height: 0, bottom: -120 };
    notify();
    expect(scrollBy).toHaveBeenCalledWith(0, -104);
  });

  it('US-008/AK-2: at the end of the page the browser already lowered scrollY: no second compensation', () => {
    rect = { height: 104, bottom: -16 };
    mount();
    // The block shrank by 104 and the browser reset scrollY by 104 during layout: its bottom edge did not move.
    setScrollY(16);
    rect = { height: 0, bottom: -16 };
    notify();
    expect(scrollBy).not.toHaveBeenCalled();
  });

  it('US-008/AK-2: the position follows the scrolling, so later changes are measured from there', () => {
    rect = { height: 104, bottom: -16 };
    mount();
    // The user scrolls down by 50 px: the bottom edge moves up, then the block shrinks by 104.
    setScrollY(170);
    rect = { height: 104, bottom: -66 };
    fireEvent.scroll(window);
    rect = { height: 0, bottom: -170 };
    notify();
    expect(scrollBy).toHaveBeenCalledWith(0, -104);
  });

  it('US-008/AK-2: at the top of the page nothing is compensated', () => {
    setScrollY(0);
    mount();
    rect = { height: 104, bottom: 104 };
    notify();
    expect(scrollBy).not.toHaveBeenCalled();
  });

  it('US-008/AK-2: a block that is (partly) in the visible area is not compensated', () => {
    rect = { height: 0, bottom: 40 };
    mount();
    rect = { height: 104, bottom: 144 };
    notify();
    expect(scrollBy).not.toHaveBeenCalled();
  });

  it('US-008/AK-2: the boundary is the bottom of the sticky header, not the viewport top', () => {
    headerBottom = 56;
    rect = { height: 0, bottom: 30 }; // hidden behind the header: counts as above the visible area
    mount();
    rect = { height: 20, bottom: 50 };
    notify();
    expect(scrollBy).toHaveBeenCalledWith(0, 20);

    scrollBy.mockClear();
    rect = { height: 40, bottom: 110 }; // previous bottom 50 <= 56: still compensated
    notify();
    expect(scrollBy).toHaveBeenCalledWith(0, 60);

    scrollBy.mockClear();
    rect = { height: 60, bottom: 130 }; // previous bottom 110 > 56: visible below the header
    notify();
    expect(scrollBy).not.toHaveBeenCalled();
  });

  it('US-008/AK-2: without a sticky header the boundary is the viewport top (0)', () => {
    rect = { height: 0, bottom: 30 };
    mount();
    rect = { height: 20, bottom: 50 };
    notify();
    expect(scrollBy).not.toHaveBeenCalled();
  });

  it('US-008/AK-2: with native scroll anchoring the hook does nothing (exactly one compensation)', () => {
    mount({ nativeAnchoring: true });
    rect = { height: 104, bottom: -16 };
    notify();
    expect(scrollBy).not.toHaveBeenCalled();
    expect(disconnect).not.toHaveBeenCalled();
  });

  it('US-008/AK-2: the observer is disconnected on unmount', () => {
    const { unmount } = mount();
    expect(disconnect).not.toHaveBeenCalled();
    unmount();
    expect(disconnect).toHaveBeenCalledTimes(1);
  });

  it('US-008/AK-2: the observer is disconnected when the ref changes to null', () => {
    const { rerender } = mount();
    expect(disconnect).not.toHaveBeenCalled();
    rerender(<Block show={false} />);
    expect(disconnect).toHaveBeenCalledTimes(1);
  });
});
