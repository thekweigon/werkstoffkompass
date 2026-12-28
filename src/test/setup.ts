import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterEach } from 'vitest';

// Tests run on a German device unless they mock it themselves; the jsdom default (en-US) would start the
// app in English since US-022. Set on the prototype, so vi.spyOn(window.navigator, 'languages', 'get') still works.
Object.defineProperty(Object.getPrototypeOf(window.navigator), 'languages', {
  configurable: true,
  get: () => ['de-DE'],
});

afterEach(() => {
  cleanup();
});
