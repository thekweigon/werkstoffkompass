import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { renderWithProviders } from '../test/render';
import { LANGUAGE_PREFERENCE_KEY } from './I18nProvider';
import { defaultRegistry } from './defaultRegistry';
import { formatCount, formatNumber } from './format';
import { buildRegistry } from './registry';
import { resolveInitialLanguage } from './resolveInitialLanguage';
import { createTranslate } from './translate';
import { useI18n } from './useI18n';

const dummyModules = {
  './locales/aa/meta.json': {
    default: { code: 'aa', nativeName: 'Aaa', status: 'beta', source: true },
  },
  './locales/aa/common.json': {
    default: {
      app: { title: 'T', skipToContent: 'S' },
      greet: 'Hello {name}',
      items_one: '{count} item',
      items_other: '{count} items',
    },
  },
  './locales/bb/meta.json': { code: 'bb', nativeName: 'Bbb', status: 'beta', source: false },
  './locales/bb/common.json': {
    app: { title: 'T', skipToContent: 'S' },
    greet: 'Salut {name}',
    nested: { deep: 'tief' },
  },
  './locales/cc/common.json': { greet: 'no meta, ignored' },
};
const dummy = buildRegistry(dummyModules);

function setDeviceLanguages(list: string[]) {
  vi.spyOn(window.navigator, 'languages', 'get').mockReturnValue(list);
}

function Probe() {
  const { lang, t, setLanguage, languages } = useI18n();
  return (
    <div>
      <p data-testid="lang">{lang}</p>
      <p data-testid="title">{t('common:app.title')}</p>
      <p data-testid="skip">{t('common:app.skipToContent')}</p>
      {languages.map((l) => (
        <button key={l.code} type="button" onClick={() => setLanguage(l.code)}>
          {l.nativeName}
        </button>
      ))}
    </div>
  );
}

beforeEach(() => {
  window.localStorage.clear();
  document.documentElement.lang = '';
});
afterEach(() => {
  vi.restoreAllMocks();
});

describe('resolveInitialLanguage (US-004/AK-1, AK-9)', () => {
  const reg = defaultRegistry;

  it.each(['fr', 'fr-CH', 'fr-BE', 'FR-ca'])(
    'US-004/AK-1: device language %s starts in fr',
    (tag) => {
      expect(resolveInitialLanguage(null, [tag], reg)).toBe('fr');
    },
  );

  it.each(['it-IT', 'it', 'de-AT', ''])(
    'US-004/AK-1: device language "%s" starts in the source language',
    (tag) => {
      expect(resolveInitialLanguage(null, [tag], reg)).toBe(reg.sourceLanguage);
    },
  );

  it.each(['en', 'en-US', 'en-GB'])(
    'US-022/AK-1: device language "%s" starts in English',
    (tag) => {
      expect(resolveInitialLanguage(null, [tag], reg)).toBe('en');
    },
  );

  it('US-004/AK-1: no device language starts in the source language', () => {
    expect(resolveInitialLanguage(null, [], reg)).toBe(reg.sourceLanguage);
  });

  it('US-004/AK-7: a stored known language wins over the device language', () => {
    expect(resolveInitialLanguage('de', ['fr-CH'], reg)).toBe('de');
    expect(resolveInitialLanguage('fr', ['en-US'], reg)).toBe('fr');
  });

  it('US-004/AK-9: an unknown stored value falls back to the device rule', () => {
    expect(resolveInitialLanguage('xx', ['fr-CH'], reg)).toBe('fr');
    expect(resolveInitialLanguage('xx', ['it-IT'], reg)).toBe(reg.sourceLanguage);
  });
});

describe('I18nProvider', () => {
  it('US-004/AK-1: first start on a fr-CH device shows French and sets html lang', () => {
    setDeviceLanguages(['fr-CH', 'en']);
    renderWithProviders(<Probe />);
    expect(screen.getByTestId('lang')).toHaveTextContent('fr');
    expect(screen.getByTestId('skip')).toHaveTextContent(
      defaultRegistry.messages.fr?.common?.['app.skipToContent'] ?? '',
    );
  });

  it('US-004/AK-1: first start on an it-IT device shows the source language', () => {
    setDeviceLanguages(['it-IT']);
    renderWithProviders(<Probe />);
    expect(screen.getByTestId('lang')).toHaveTextContent(defaultRegistry.sourceLanguage);
  });

  it('US-022/AK-1: first start on an en-US device shows English and sets html lang', () => {
    setDeviceLanguages(['en-US']);
    renderWithProviders(<Probe />);
    expect(document.documentElement.lang).toBe('en');
    expect(screen.getByTestId('skip')).toHaveTextContent(
      defaultRegistry.messages.en?.common?.['app.skipToContent'] ?? '',
    );
  });

  it('US-004/AK-5, AK-2: html lang follows the language and the switch needs no reload', async () => {
    setDeviceLanguages(['it-IT']);
    renderWithProviders(<Probe />);
    const fr = defaultRegistry.languages.find((l) => l.code === 'fr');
    expect(document.documentElement.lang).toBe(defaultRegistry.sourceLanguage);

    await userEvent.click(screen.getByRole('button', { name: fr!.nativeName }));
    expect(document.documentElement.lang).toBe('fr');
    expect(screen.getByTestId('skip')).toHaveTextContent(
      defaultRegistry.messages.fr?.common?.['app.skipToContent'] ?? '',
    );
  });

  it('US-004/AK-7: the choice is stored and wins on the next start', async () => {
    setDeviceLanguages(['en-US']);
    const first = renderWithProviders(<Probe />);
    await userEvent.click(screen.getByRole('button', { name: 'Français' }));
    expect(window.localStorage.getItem(LANGUAGE_PREFERENCE_KEY)).toBe('fr');
    first.unmount();

    renderWithProviders(<Probe />);
    expect(screen.getByTestId('lang')).toHaveTextContent('fr');
  });

  it('US-004/AK-8: a failing store still switches the language without an error', async () => {
    setDeviceLanguages(['en-US']);
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('full', 'QuotaExceededError');
    });
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new DOMException('denied', 'SecurityError');
    });
    renderWithProviders(<Probe />);
    await userEvent.click(screen.getByRole('button', { name: 'Français' }));
    expect(screen.getByTestId('lang')).toHaveTextContent('fr');
    expect(document.documentElement.lang).toBe('fr');
  });

  it('US-004/AK-9: an unknown stored value is ignored and the device rule applies', () => {
    window.localStorage.setItem(LANGUAGE_PREFERENCE_KEY, 'klingon');
    setDeviceLanguages(['fr-BE']);
    renderWithProviders(<Probe />);
    expect(screen.getByTestId('lang')).toHaveTextContent('fr');
  });

  it('NFR-11: a dummy language added only through files appears and works', async () => {
    setDeviceLanguages(['en-US']);
    renderWithProviders(<Probe />, { registry: dummy });
    expect(screen.getByTestId('lang')).toHaveTextContent('aa');
    await userEvent.click(screen.getByRole('button', { name: 'Bbb' }));
    expect(document.documentElement.lang).toBe('bb');
    expect(window.localStorage.getItem(LANGUAGE_PREFERENCE_KEY)).toBe('bb');
  });

  it('throws a clear error when used outside the provider', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    expect(() => render(<Probe />)).toThrow(/I18nProvider/);
  });
});

describe('buildRegistry (NFR-11)', () => {
  it('NFR-11: builds the language list from meta files, source first, ignoring languages without meta', () => {
    expect(dummy.languages.map((l) => l.code)).toEqual(['aa', 'bb']);
    expect(dummy.sourceLanguage).toBe('aa');
    expect(dummy.has('cc')).toBe(false);
    expect(dummy.messages.cc).toBeUndefined();
    expect(dummy.messages.bb?.common?.['nested.deep']).toBe('tief');
  });

  it('NFR-11: the shipped registry is built from the locale files and has de as source', () => {
    expect(defaultRegistry.languages.length).toBeGreaterThanOrEqual(2);
    expect(defaultRegistry.languages.filter((l) => l.source)).toHaveLength(1);
    expect(defaultRegistry.has('fr')).toBe(true);
  });
});

describe('createTranslate', () => {
  it('US-004/AK-4: replaces placeholders', () => {
    expect(createTranslate(dummy, 'aa')('greet', { name: 'Ada' })).toBe('Hello Ada');
  });

  it('US-004/AK-4: formats numbers by the app language, not by the system locale', () => {
    // Real language codes are used on purpose: unknown codes such as "aa" fall back to the runtime locale in Intl.
    const counted = (code: string) =>
      buildRegistry({
        [`./locales/${code}/meta.json`]: { code, nativeName: code, status: 'beta', source: true },
        [`./locales/${code}/common.json`]: { items_other: '{count} items' },
      });
    setDeviceLanguages(['fr-CH']);
    expect(createTranslate(counted('en'), 'en')('common:items', { count: 1234.5 })).toBe(
      '1,234.5 items',
    );
    expect(createTranslate(counted('de'), 'de')('common:items', { count: 1234.5 })).toBe(
      '1.234,5 items',
    );
  });

  it('selects plural forms via Intl.PluralRules', () => {
    const t = createTranslate(dummy, 'aa');
    expect(t('items', { count: 1 })).toBe('1 item');
    expect(t('items', { count: 3 })).toBe('3 items');
  });

  it('falls back to the source language for a missing text', () => {
    const t = createTranslate(dummy, 'bb');
    expect(t('items', { count: 2 })).toBe('2 items');
    expect(t('nothing.here')).toBe('nothing.here');
  });

  it('throws on a missing key in strict (test) mode', () => {
    const t = createTranslate(dummy, 'bb', { strict: true });
    expect(() => t('items', { count: 2 })).toThrow(/missing text "items"/);
  });

  it('is strict by default inside the provider under test', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    function Missing() {
      return <p>{useI18n().t('common:does.not.exist')}</p>;
    }
    expect(() => renderWithProviders(<Missing />)).toThrow(/does\.not\.exist/);
  });
});

describe('format (US-004/AK-4)', () => {
  it('US-004/AK-4: decimal comma in de and fr, independent of the device language', () => {
    setDeviceLanguages(['en-US']);
    expect(formatNumber(0.07, 'de')).toBe('0,07');
    expect(formatNumber(0.07, 'fr')).toBe('0,07');
    expect(formatNumber(18, 'de')).toBe('18');
  });

  it('US-004/AK-4: at most three fraction digits', () => {
    expect(formatNumber(0.12345, 'de')).toBe('0,123');
  });

  it('US-004/AK-4: counts are grouped by language rules', () => {
    expect(formatCount(1234, 'de')).toBe('1.234');
    expect(formatCount(7, 'fr')).toBe('7');
  });
});
