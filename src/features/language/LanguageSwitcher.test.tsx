import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { LANGUAGE_PREFERENCE_KEY } from '../../i18n';
import { defaultRegistry } from '../../i18n/defaultRegistry';
import { buildRegistry } from '../../i18n/registry';
import { renderWithProviders } from '../../test/render';
import { AppShell } from '../../app/AppShell';
import { LanguageSwitcher } from './LanguageSwitcher';

beforeEach(() => {
  window.localStorage.clear();
  vi.restoreAllMocks();
  vi.spyOn(window.navigator, 'languages', 'get').mockReturnValue(['de-DE']);
});

const [first, second] = defaultRegistry.languages;
if (!first || !second) throw new Error('test needs two shipped languages');
const labelOf = (code: string) => defaultRegistry.messages[code]?.language?.label;

describe('LanguageSwitcher', () => {
  it('US-004/AK-2: switches the language without reload, html lang follows', async () => {
    const user = userEvent.setup();
    renderWithProviders(<LanguageSwitcher />);
    expect(screen.getByRole('group', { name: labelOf(first.code) })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: second.nativeName }));
    expect(screen.getByRole('button', { name: second.nativeName })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    expect(document.documentElement.lang).toBe(second.code);
    expect(screen.getByRole('group', { name: labelOf(second.code) })).toBeInTheDocument();
  });

  it('US-004/AK-7: stores the choice in the preference store', async () => {
    const user = userEvent.setup();
    renderWithProviders(<LanguageSwitcher />);
    await user.click(screen.getByRole('button', { name: second.nativeName }));
    expect(window.localStorage.getItem(LANGUAGE_PREFERENCE_KEY)).toBe(second.code);
  });

  it('US-004/AK-8: switches even if storing fails, without an error message', async () => {
    const user = userEvent.setup();
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('quota');
    });
    renderWithProviders(<LanguageSwitcher />);
    await user.click(screen.getByRole('button', { name: second.nativeName }));
    expect(document.documentElement.lang).toBe(second.code);
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('US-004/AK-10: every option is a labelled button with a 44 px target and own lang', () => {
    renderWithProviders(<LanguageSwitcher />);
    for (const meta of defaultRegistry.languages) {
      const button = screen.getByRole('button', { name: meta.nativeName });
      expect(button).toHaveAttribute('lang', meta.code);
      expect(button.className).toContain('min-h-tap');
      expect(button.className).toContain('min-w-tap');
    }
  });

  it('US-004/NFR-11: a registered third language appears without code change', () => {
    const registry = buildRegistry({
      './locales/aa/meta.json': { code: 'aa', nativeName: 'Aaa', status: 'beta', source: true },
      './locales/aa/language.json': { label: 'L' },
      './locales/bb/meta.json': { code: 'bb', nativeName: 'Bbb', status: 'beta', source: false },
      './locales/cc/meta.json': { code: 'cc', nativeName: 'Ccc', status: 'beta', source: false },
    });
    renderWithProviders(<LanguageSwitcher />, { registry });
    expect(screen.getAllByRole('button')).toHaveLength(3);
    expect(screen.getByRole('button', { name: 'Ccc' })).toBeInTheDocument();
  });
});

describe('AppShell header', () => {
  it('US-004/AK-10: the switcher is in the banner; the title is no heading', () => {
    renderWithProviders(<AppShell>content</AppShell>);
    expect(screen.getByRole('banner')).toContainElement(screen.getByRole('group'));
    expect(screen.queryByRole('heading')).toBeNull();
  });
});
