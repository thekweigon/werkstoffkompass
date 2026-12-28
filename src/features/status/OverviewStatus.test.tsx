import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState, type ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  CatalogContext,
  type CatalogContextValue,
  type CatalogState,
  type SyncStatus,
} from '../../app/catalog/CatalogContext';
import { parseCatalog } from '../../catalog';
import { sortMaterials } from '../../domain/sort';
import { defaultRegistry } from '../../i18n/defaultRegistry';
import { formatDate, useI18n } from '../../i18n';
import empty from '../../test/fixtures/empty.catalog.json';
import small from '../../test/fixtures/small.catalog.json';
import { renderWithProviders } from '../../test/render';
import type { CheckOutcome } from '../../catalog';
import de from '../../i18n/locales/de/updates.json';
import fr from '../../i18n/locales/fr/updates.json';
import deStatus from '../../i18n/locales/de/status.json';
import frStatus from '../../i18n/locales/fr/status.json';
import { LOGIN_HREF } from '../../app/router';
import { OverviewStatus } from './OverviewStatus';

const catalog = parseCatalog(small);
const sorted = sortMaterials(catalog.materials, catalog.groups);
const emptyCatalog = parseCatalog(empty);

const msg = (lang: string, key: string) =>
  (defaultRegistry.messages[lang]?.offline as Record<string, string>)[key]!;
const langs = defaultRegistry.languages.map((l) => l.code);

const readyState: CatalogState = {
  status: 'ready',
  catalog,
  sorted,
  origin: 'network',
} as CatalogState;

function value(state: CatalogState, sync: SyncStatus = 'current'): CatalogContextValue {
  return {
    state,
    retry: vi.fn(),
    sync: { status: sync, offline: sync === 'offline', auth: sync === 'auth' },
    pending: null,
    generation: 0,
    applyPending: vi.fn(),
    checkNow: vi.fn(),
  };
}

function setup(v: CatalogContextValue) {
  const Provider = ({ children }: { children: ReactNode }) => (
    <CatalogContext.Provider value={v}>{children}</CatalogContext.Provider>
  );
  return renderWithProviders(<OverviewStatus />, { catalogProvider: Provider });
}

function LangSwitch() {
  const { setLanguage } = useI18n();
  return (
    <>
      {langs.map((c) => (
        <button key={c} onClick={() => setLanguage(c)}>
          {`switch-${c}`}
        </button>
      ))}
    </>
  );
}

beforeEach(() => {
  localStorage.clear();
  vi.spyOn(window.navigator, 'languages', 'get').mockReturnValue(['de-DE']);
});

describe('OverviewStatus', () => {
  it('US-007/AK-1: shows the catalog date in the app language, not the device language', async () => {
    vi.spyOn(window.navigator, 'languages', 'get').mockReturnValue(['en-US']);
    setup(value(readyState));
    const lang = langs.includes('de') ? 'de' : langs[0]!;
    const expected = msg(lang, 'catalogVersion').replace(
      '{date}',
      formatDate(catalog.catalogVersion, lang),
    );
    expect(await screen.findByText(expected.replace(/\u00a0/g, ' '))).toBeInTheDocument();
    expect(formatDate(catalog.catalogVersion, lang)).toBe(
      new Intl.DateTimeFormat(lang, { dateStyle: 'long', timeZone: 'UTC' }).format(
        new Date(`${catalog.catalogVersion}T00:00:00Z`),
      ),
    );
  });

  it('US-007/AK-2: label and date format change with the language without reload', async () => {
    const v = value(readyState);
    const Provider = ({ children }: { children: ReactNode }) => (
      <CatalogContext.Provider value={v}>{children}</CatalogContext.Provider>
    );
    renderWithProviders(
      <>
        <LangSwitch />
        <OverviewStatus />
      </>,
      { catalogProvider: Provider },
    );
    const user = userEvent.setup();
    const texts = new Set<string>();
    for (const lang of langs) {
      await user.click(screen.getByRole('button', { name: `switch-${lang}` }));
      const expected = msg(lang, 'catalogVersion').replace(
        '{date}',
        formatDate(catalog.catalogVersion, lang),
      );
      expect(await screen.findByText(expected.replace(/\u00a0/g, ' '))).toBeInTheDocument();
      texts.add(expected);
    }
    expect(texts.size).toBe(langs.length);
  });

  it('US-007/AK-3: shows the offline hint when the last check failed at the connection', async () => {
    setup(value(readyState, 'offline'));
    expect(await screen.findByText(msg('de', 'offlineHint'))).toBeInTheDocument();
    // Operation stays possible: no disabling, no alert.
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('US-007/AK-4: the hint disappears when the status changes from offline to current', async () => {
    const user = userEvent.setup();
    function Harness({ children }: { children: ReactNode }) {
      const [sync, setSync] = useState<SyncStatus>('offline');
      return (
        <CatalogContext.Provider value={value(readyState, sync)}>
          <button onClick={() => setSync('current')}>recheck</button>
          {children}
        </CatalogContext.Provider>
      );
    }
    renderWithProviders(<OverviewStatus />, { catalogProvider: Harness });
    expect(await screen.findByText(msg('de', 'offlineHint'))).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'recheck' }));
    await waitFor(() =>
      expect(screen.queryByText(msg('de', 'offlineHint'))).not.toBeInTheDocument(),
    );
    expect(screen.getByText(/\d{4}/)).toBeInTheDocument();
  });

  for (const status of ['current', 'idle', 'checking', 'failed'] as const) {
    it(`US-007/AK-5: no offline hint for sync status ${status}`, async () => {
      setup(value(readyState, status));
      expect(await screen.findByText(/\d{4}/)).toBeInTheDocument();
      for (const lang of langs) {
        expect(screen.queryByText(msg(lang, 'offlineHint'))).not.toBeInTheDocument();
      }
    });
  }

  it('US-007/AK-6: renders nothing while loading', () => {
    const { container } = setup(value({ status: 'loading' }));
    expect(container).toBeEmptyDOMElement();
  });

  it('US-007/AK-6: renders nothing on error', async () => {
    const { container } = setup(
      value({ status: 'error', error: { kind: 'network' } as never }, 'offline'),
    );
    expect(container).toBeEmptyDOMElement();
  });

  it('US-007/AK-6: renders nothing for an empty catalog', () => {
    const { container } = setup(
      value({
        status: 'ready',
        catalog: emptyCatalog,
        sorted: [],
        origin: 'network',
      } as CatalogState),
    );
    expect(container).toBeEmptyDOMElement();
  });

  it('US-007/AK-6: shows no status line (no "undefined") for an unusable date', () => {
    const bad = { ...catalog, catalogVersion: 'gestern' };
    const { container } = setup(
      value({ status: 'ready', catalog: bad, sorted, origin: 'network' } as CatalogState),
    );
    // The manual check (US-008) stays available; only the date line is omitted.
    expect(container.textContent).not.toContain('undefined');
    expect(screen.queryByTestId('offline-hint')).not.toBeInTheDocument();
  });

  it('US-007/AK-7: the hint sits in an always-present polite live region and focus stays put', async () => {
    const user = userEvent.setup();
    const Switch = ({ children }: { children: ReactNode }) => {
      const [sync, setSync] = useState<SyncStatus>('current');
      return (
        <CatalogContext.Provider value={value(readyState, sync)}>
          <button onClick={() => setSync('offline')}>anchor</button>
          {children}
        </CatalogContext.Provider>
      );
    };
    renderWithProviders(<OverviewStatus />, { catalogProvider: Switch });
    const anchor = await screen.findByRole('button', { name: 'anchor' });
    anchor.focus();
    expect(anchor).toHaveFocus();
    await user.click(anchor); // switches current -> offline
    const hint = await screen.findByText(msg('de', 'offlineHint'));
    expect(hint).toHaveAttribute('aria-live', 'polite');
    expect(anchor).toHaveFocus();
  });

  function sequenceHarness(seq: SyncStatus[]) {
    return function Harness({ children }: { children: ReactNode }) {
      const [i, setI] = useState(0);
      // Like the provider: `offline` keeps the last settled value while a check runs.
      const settled = seq.slice(0, i + 1).filter((s) => s !== 'checking');
      const v = {
        ...value(readyState, seq[i]!),
        sync: { status: seq[i]!, offline: settled.at(-1) === 'offline', auth: false },
      };
      return (
        <CatalogContext.Provider value={v}>
          <button onClick={() => setI((n) => n + 1)}>next</button>
          {children}
        </CatalogContext.Provider>
      );
    };
  }

  it('US-007/AK-4: offline -> checking -> offline keeps the hint and does not touch the live region', async () => {
    const user = userEvent.setup();
    renderWithProviders(<OverviewStatus />, {
      catalogProvider: sequenceHarness(['offline', 'checking', 'offline']),
    });
    await screen.findByText(msg('de', 'offlineHint'));
    const region = screen.getByTestId('offline-hint');
    const records: MutationRecord[] = [];
    const observer = new MutationObserver((r) => records.push(...r));
    observer.observe(region, { subtree: true, childList: true, characterData: true });
    await user.click(screen.getByRole('button', { name: 'next' })); // checking
    expect(screen.getByText(msg('de', 'offlineHint'))).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'next' })); // offline again
    expect(screen.getByText(msg('de', 'offlineHint'))).toBeInTheDocument();
    records.push(...observer.takeRecords());
    observer.disconnect();
    expect(records).toHaveLength(0);
  });

  it('US-007/AK-4: offline -> checking -> current hides the hint', async () => {
    const user = userEvent.setup();
    renderWithProviders(<OverviewStatus />, {
      catalogProvider: sequenceHarness(['offline', 'checking', 'current']),
    });
    await screen.findByText(msg('de', 'offlineHint'));
    await user.click(screen.getByRole('button', { name: 'next' }));
    expect(screen.getByText(msg('de', 'offlineHint'))).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'next' }));
    await waitFor(() =>
      expect(screen.queryByText(msg('de', 'offlineHint'))).not.toBeInTheDocument(),
    );
  });

  it('US-007/AK-7: the live region exists even without an offline hint', async () => {
    setup(value(readyState, 'current'));
    await screen.findByText(/\d{4}/);
    expect(screen.getByTestId('offline-hint')).toHaveAttribute('aria-live', 'polite');
    expect(screen.getByTestId('offline-hint')).toBeEmptyDOMElement();
  });
});
// --- US-008/T2: manual check ---------------------------------------------------------------

const snapshot = { catalog, text: '{}', origin: 'stored' as const };
const err = (kind: 'network' | 'timeout' | 'http' | 'format' | 'auth') => ({ kind }) as never;

/** Visible text as the DOM reports it: no-break spaces count as spaces. */
const plain = (text: string) => text.replace(/\u00a0/g, ' ');

function setupCheck(outcome: CheckOutcome | Promise<CheckOutcome>) {
  const v = value(readyState);
  // A delivered copy is only news while it is pending (the provider guarantees that, US-008/AK-5).
  if (typeof (outcome as CheckOutcome).kind === 'string') {
    const kind = (outcome as CheckOutcome).kind;
    if (kind === 'updated' || kind === 'unsaved') v.pending = snapshot;
  }
  v.checkNow = vi.fn(() => Promise.resolve(outcome));
  setup(v);
  return v;
}

describe('OverviewStatus manual check (US-008/T2)', () => {
  const cases: Array<[string, CheckOutcome, keyof typeof de.check]> = [
    ['unchanged', { kind: 'unchanged' }, 'current'],
    ['updated', { kind: 'updated', snapshot }, 'updated'],
    ['unsaved', { kind: 'unsaved', snapshot }, 'updated'],
    ['offline', { kind: 'offline', error: err('network') }, 'offline'],
    ['timeout', { kind: 'offline', error: err('timeout') }, 'offline'],
    ['auth', { kind: 'auth', error: err('auth') }, 'auth'],
  ];
  for (const [name, outcome, key] of cases) {
    it(`US-008/AK-5: result "${name}" is announced in the polite live region`, async () => {
      const user = userEvent.setup();
      const v = setupCheck(outcome);
      await user.click(await screen.findByRole('button', { name: de.check.action }));
      await waitFor(() =>
        expect(screen.getByTestId('check-result')).toHaveTextContent(plain(de.check[key])),
      );
      expect(screen.getByTestId('check-result')).toHaveAttribute('aria-live', 'polite');
      expect(v.checkNow).toHaveBeenCalledTimes(1);
    });
  }

  it('US-008/AK-5: the live region is present before the first check and focus stays on the button', async () => {
    const user = userEvent.setup();
    setupCheck({ kind: 'unchanged' });
    expect(await screen.findByTestId('check-result')).toBeEmptyDOMElement();
    const button = screen.getByRole('button', { name: de.check.action });
    await user.click(button);
    await screen.findByText(de.check.current);
    expect(button).toHaveFocus();
  });

  it('US-008/AK-5: while checking the progress is announced, a second click does not start another check', async () => {
    const user = userEvent.setup();
    let release!: (o: CheckOutcome) => void;
    const v = setupCheck(new Promise<CheckOutcome>((r) => (release = r)));
    const button = await screen.findByRole('button', { name: de.check.action });
    await user.click(button);
    expect(await screen.findByText(plain(de.check.checking))).toBeInTheDocument();
    await user.click(button);
    expect(v.checkNow).toHaveBeenCalledTimes(1);
    release({ kind: 'unchanged' });
    expect(await screen.findByText(de.check.current)).toBeInTheDocument();
  });

  it('US-008/AK-6: a failed check shows the error and "Erneut versuchen", which checks again', async () => {
    const user = userEvent.setup();
    const v = value(readyState);
    v.checkNow = vi
      .fn<() => Promise<CheckOutcome>>()
      .mockResolvedValueOnce({ kind: 'failed', error: err('format') })
      .mockResolvedValueOnce({ kind: 'unchanged' });
    setup(v);
    await user.click(await screen.findByRole('button', { name: de.check.action }));
    expect(await screen.findByText(de.check.failed)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: de.check.retry }));
    expect(await screen.findByText(de.check.current)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: de.check.retry })).not.toBeInTheDocument();
    expect(v.checkNow).toHaveBeenCalledTimes(2);
  });

  it('US-008/AK-6: a rejected check is reported as failed', async () => {
    const user = userEvent.setup();
    const v = value(readyState);
    v.checkNow = vi.fn(() => Promise.reject(new Error('boom')));
    setup(v);
    await user.click(await screen.findByRole('button', { name: de.check.action }));
    expect(await screen.findByText(de.check.failed)).toBeInTheDocument();
  });

  it('US-008/AK-10: the button is native, 44 px and available in French', async () => {
    const user = userEvent.setup();
    const v = value(readyState);
    renderWithProviders(
      <>
        <LangSwitch />
        <OverviewStatus />
      </>,
      {
        catalogProvider: ({ children }: { children: ReactNode }) => (
          <CatalogContext.Provider value={v}>{children}</CatalogContext.Provider>
        ),
      },
    );
    await user.click(screen.getByRole('button', { name: 'switch-fr' }));
    const button = await screen.findByRole('button', { name: fr.check.action });
    expect(button.tagName).toBe('BUTTON');
    expect(button.className).toContain('min-h-tap');
  });
});

describe('OverviewStatus offline state (US-007/Nachreview)', () => {
  it('US-007/AK-4: a remount during a check shows the hint at once, without DOM change of the region', async () => {
    const v = {
      ...value(readyState, 'checking'),
      sync: { status: 'checking' as const, offline: true, auth: false },
    };
    const first = setup(v);
    expect(await screen.findByText(msg('de', 'offlineHint'))).toBeInTheDocument();
    first.unmount();
    setup(v);
    const region = screen.getByTestId('offline-hint');
    expect(region).toHaveTextContent(msg('de', 'offlineHint'));
    const records: MutationRecord[] = [];
    const observer = new MutationObserver((r) => records.push(...r));
    observer.observe(region, { subtree: true, childList: true, characterData: true });
    await Promise.resolve();
    records.push(...observer.takeRecords());
    observer.disconnect();
    expect(records).toHaveLength(0);
  });
});

describe('OverviewStatus sign-in needed (US-020/T2)', () => {
  const frOffline = defaultRegistry.messages['fr']?.offline as Record<string, string> | undefined;

  it('US-020/AK-1: shows the sign-in hint in the polite live region and a sign-in link outside of it', async () => {
    setup(value(readyState, 'auth'));
    const hint = await screen.findByTestId('offline-hint');
    expect(hint).toHaveAttribute('aria-live', 'polite');
    expect(hint).toHaveTextContent(msg('de', 'authHint'));
    expect(screen.queryByText(msg('de', 'offlineHint'))).not.toBeInTheDocument();
    const link = screen.getByRole('link', { name: deStatus.auth.action });
    expect(link).toHaveAttribute('href', LOGIN_HREF);
    expect(hint).not.toContainElement(link);
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('US-020/AK-1: the hint stays while a check runs and goes away after a successful check', async () => {
    const v = value(readyState, 'auth');
    const { rerender } = setup(v);
    expect(await screen.findByRole('link', { name: deStatus.auth.action })).toBeInTheDocument();
    // A running check keeps the last settled state (no flicker).
    v.sync = { status: 'checking', offline: false, auth: true };
    rerender(<OverviewStatus />);
    expect(screen.getByRole('link', { name: deStatus.auth.action })).toBeInTheDocument();
    v.sync = { status: 'current', offline: false, auth: false };
    rerender(<OverviewStatus />);
    expect(screen.queryByRole('link', { name: deStatus.auth.action })).not.toBeInTheDocument();
    expect(screen.getByTestId('offline-hint')).toBeEmptyDOMElement();
  });

  it('US-020/AK-1: a manual check ending in "auth" shows the result text, no retry, and keeps the status line silent', async () => {
    const user = userEvent.setup();
    setupCheck({ kind: 'auth', error: err('auth') });
    await user.click(await screen.findByRole('button', { name: de.check.action }));
    await waitFor(() =>
      expect(screen.getByTestId('check-result')).toHaveTextContent(plain(de.check.auth)),
    );
    expect(screen.queryByRole('button', { name: de.check.retry })).not.toBeInTheDocument();
  });

  it('US-020/AK-8: the link is a native 44 px link and available in French', async () => {
    const user = userEvent.setup();
    const v = value(readyState, 'auth');
    renderWithProviders(
      <>
        <LangSwitch />
        <OverviewStatus />
      </>,
      {
        catalogProvider: ({ children }: { children: ReactNode }) => (
          <CatalogContext.Provider value={v}>{children}</CatalogContext.Provider>
        ),
      },
    );
    await user.click(screen.getByRole('button', { name: 'switch-fr' }));
    const link = await screen.findByRole('link', { name: frStatus.auth.action });
    expect(link.tagName).toBe('A');
    expect(link.className).toContain('min-h-tap');
    expect(screen.getByTestId('offline-hint')).toHaveTextContent(frOffline!.authHint!);
  });
});
