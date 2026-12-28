import { render } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { resetScrollPositions, ScrollRestorer } from './scrollRestoration';

function setScrollY(y: number): void {
  Object.defineProperty(window, 'scrollY', { value: y, configurable: true, writable: true });
  window.dispatchEvent(new Event('scroll'));
}

describe('ScrollRestorer', () => {
  let scrollTo: ReturnType<typeof vi.fn>;
  beforeEach(() => {
    resetScrollPositions();
    scrollTo = vi.fn();
    window.scrollTo = scrollTo as unknown as typeof window.scrollTo;
  });
  afterEach(() => setScrollY(0));

  it('US-003/AK-4: restores the saved scroll position when remounted', () => {
    const first = render(<ScrollRestorer id="a">content</ScrollRestorer>);
    expect(scrollTo).not.toHaveBeenCalled();
    setScrollY(420);
    first.unmount();
    setScrollY(0);
    render(<ScrollRestorer id="a">content</ScrollRestorer>);
    expect(scrollTo).toHaveBeenCalledWith(0, 420);
  });

  it('US-003/AK-4: positions are kept per id and not overwritten after unmount', () => {
    const first = render(<ScrollRestorer id="a">x</ScrollRestorer>);
    setScrollY(100);
    first.unmount();
    setScrollY(0); // e.g. the detail view scrolls to the top
    render(<ScrollRestorer id="b">x</ScrollRestorer>);
    expect(scrollTo).not.toHaveBeenCalled();
    render(<ScrollRestorer id="a">x</ScrollRestorer>);
    expect(scrollTo).toHaveBeenCalledWith(0, 100);
  });

  it('US-003/AK-4: takes over scroll restoration from the browser (manual) while mounted', () => {
    window.history.scrollRestoration = 'auto';
    const view = render(<ScrollRestorer id="a">x</ScrollRestorer>);
    expect(window.history.scrollRestoration).toBe('manual');
    view.unmount();
    expect(window.history.scrollRestoration).toBe('auto');
  });

  it('US-003/AK-4: saves the position on unmount even if its scroll event was not dispatched yet', () => {
    const first = render(<ScrollRestorer id="a">x</ScrollRestorer>);
    Object.defineProperty(window, 'scrollY', { value: 450, configurable: true, writable: true }); // no event
    first.unmount();
    Object.defineProperty(window, 'scrollY', { value: 0, configurable: true, writable: true });
    render(<ScrollRestorer id="a">x</ScrollRestorer>);
    expect(scrollTo).toHaveBeenCalledWith(0, 450);
  });

  it('US-003/AK-4: a scroll event after unmount (browser clamping) does not overwrite the saved position', () => {
    const first = render(<ScrollRestorer id="a">x</ScrollRestorer>);
    setScrollY(450);
    first.unmount();
    setScrollY(167); // clamped by the shorter detail view
    render(<ScrollRestorer id="a">x</ScrollRestorer>);
    expect(scrollTo).toHaveBeenCalledWith(0, 450);
  });

  it('US-003/AK-4: re-applies the position after the next frame when layout clamped it', async () => {
    const first = render(<ScrollRestorer id="a">x</ScrollRestorer>);
    setScrollY(450);
    first.unmount();
    setScrollY(100); // document not tall enough yet
    scrollTo.mockClear();
    render(<ScrollRestorer id="a">x</ScrollRestorer>);
    await vi.waitFor(() => expect(scrollTo.mock.calls.length).toBeGreaterThanOrEqual(2));
    expect(scrollTo).toHaveBeenLastCalledWith(0, 450);
  });

  describe('late growing content', () => {
    const observers: Array<() => void> = [];
    let height: number;
    beforeEach(() => {
      observers.length = 0;
      class FakeResizeObserver {
        constructor(private cb: () => void) {
          observers.push(cb);
        }
        observe() {}
        disconnect() {
          observers.splice(observers.indexOf(this.cb), 1);
        }
      }
      vi.stubGlobal('ResizeObserver', FakeResizeObserver);
      // like a browser: the target is clamped to the document height
      window.scrollTo = vi.fn((_x: number, y: number) => {
        Object.defineProperty(window, 'scrollY', {
          value: Math.min(y, height),
          configurable: true,
          writable: true,
        });
      }) as unknown as typeof window.scrollTo;
    });
    afterEach(() => vi.unstubAllGlobals());

    function saveAndRemount(): void {
      const first = render(<ScrollRestorer id="g">x</ScrollRestorer>);
      setScrollY(450);
      first.unmount();
      height = 90; // detail view / not yet laid out list
      setScrollY(0);
      render(<ScrollRestorer id="g">x</ScrollRestorer>);
    }

    it('US-003/AK-4: reaches the saved position once the document grows later (ResizeObserver)', () => {
      saveAndRemount();
      expect(window.scrollY).toBe(90);
      height = 2000;
      observers.forEach((cb) => cb());
      expect(window.scrollY).toBe(450);
    });

    it('US-003/AK-4: the clamped position does not overwrite the saved one while restoring', () => {
      saveAndRemount();
      window.dispatchEvent(new Event('scroll')); // scroll event caused by clamping to 90
      height = 2000;
      observers.forEach((cb) => cb());
      expect(window.scrollY).toBe(450);
    });

    it('US-003/AK-4: stops restoring as soon as the user scrolls', () => {
      saveAndRemount();
      window.dispatchEvent(new Event('touchstart'));
      height = 2000;
      observers.forEach((cb) => cb());
      expect(window.scrollY).toBe(90);
    });

    it('US-003/AK-4: ends the restore once the target is reached (later scrolling is not fought)', () => {
      saveAndRemount();
      height = 2000;
      observers.forEach((cb) => cb());
      expect(window.scrollY).toBe(450);
      expect(observers).toHaveLength(0); // disconnected
      setScrollY(700); // e.g. screen reader moves focus
      expect(window.scrollY).toBe(700);
    });

    it('US-003/AK-4: stops restoring when focus moves (focusin)', () => {
      saveAndRemount();
      window.dispatchEvent(new Event('focusin'));
      height = 2000;
      observers.forEach((cb) => cb());
      expect(window.scrollY).toBe(90);
    });

    it('US-003/AK-4: unmount during the restore cancels frame, observer and listeners', () => {
      const cancel = vi.spyOn(window, 'cancelAnimationFrame');
      const remove = vi.spyOn(window, 'removeEventListener');
      const first = render(<ScrollRestorer id="g">x</ScrollRestorer>);
      setScrollY(450);
      first.unmount();
      height = 90;
      setScrollY(0);
      const second = render(<ScrollRestorer id="g">x</ScrollRestorer>);
      expect(observers).toHaveLength(1);
      second.unmount();
      expect(cancel).toHaveBeenCalled();
      expect(observers).toHaveLength(0);
      expect(remove).toHaveBeenCalledWith('touchstart', expect.any(Function));
      const calls = (window.scrollTo as unknown as ReturnType<typeof vi.fn>).mock.calls.length;
      height = 2000;
      observers.forEach((cb) => cb());
      expect((window.scrollTo as unknown as ReturnType<typeof vi.fn>).mock.calls.length).toBe(
        calls,
      );
    });

    it('US-003/AK-4: gives up after the restore window when the document never grows', () => {
      vi.useFakeTimers({
        toFake: ['requestAnimationFrame', 'cancelAnimationFrame', 'performance'],
      });
      try {
        saveAndRemount();
        vi.advanceTimersByTime(2000);
        expect(observers).toHaveLength(0);
        const calls = (window.scrollTo as unknown as ReturnType<typeof vi.fn>).mock.calls.length;
        vi.advanceTimersByTime(500);
        expect((window.scrollTo as unknown as ReturnType<typeof vi.fn>).mock.calls.length).toBe(
          calls,
        );
      } finally {
        vi.useRealTimers();
      }
    });

    it('US-003/AK-4: returns to top when overview was at top', () => {
      const first = render(<ScrollRestorer id="t">x</ScrollRestorer>);
      setScrollY(0);
      first.unmount();
      height = 2000;
      setScrollY(300); // detail view scrolled down, kept by manual restoration
      render(<ScrollRestorer id="t">x</ScrollRestorer>);
      expect(window.scrollY).toBe(0);
    });
  });
});
