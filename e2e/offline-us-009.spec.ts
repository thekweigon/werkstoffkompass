import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import type { Page } from '@playwright/test';
import { expect, test } from './support/app-server';

// Task US-009/T3: AK-11, equivalents section offline (NFR-12). The network is controlled by the test server
// (e2e/support/app-server.ts), never by the browser (guard G15). Expectations derive from data and locale files.
test.use({ serviceWorkers: 'allow' });

interface Tree {
  [key: string]: Tree & string;
}
function readJson<T>(file: string): T {
  return JSON.parse(readFileSync(resolve(process.cwd(), file), 'utf8')) as T;
}
type Material = {
  id: string;
  number: string;
  name: string;
  group: string;
  designations?: { system: string; value: string }[];
};
const fixtureText = readFileSync(
  resolve(process.cwd(), 'src/test/fixtures/designations.catalog.json'),
  'utf8',
);
const fixture = JSON.parse(fixtureText) as { materials: Material[] };
const eq = readJson<Tree>('src/i18n/locales/de/equivalents.json');
const norm = (s: string) => s.toLowerCase().replace(/[\s.-]+/g, '');
// anchor of the fixture (see src/test/fixtures/README.md): AISI 304 and UNS S30400 are shared with other materials
const m = fixture.materials.find((x) => x.id === '1.4301')!;
const sharedWith = fixture.materials.filter(
  (o) =>
    o.id !== m.id &&
    (o.designations ?? []).some((d) =>
      m.designations!.some((x) => x.system === d.system && norm(x.value) === norm(d.value)),
    ),
);
const link = (o: Material) => eq.link.label.replace('{number}', o.number).replace('{name}', o.name);
const sec = (page: Page) => page.getByRole('region', { name: eq.heading, exact: true });
const waitForControl = (page: Page) =>
  page.waitForFunction(() => navigator.serviceWorker.controller !== null);

/** Section content as seen by the user: its text and the targets of its links. */
async function snapshot(page: Page) {
  return {
    text: await sec(page).innerText(),
    hrefs: await sec(page)
      .getByRole('link')
      .evaluateAll((as) => as.map((a) => a.getAttribute('href'))),
  };
}

test.describe('US-009 equivalents offline', () => {
  test('US-009/AK-11: section and links stay unchanged when the network goes down while the detail view is open', async ({
    page,
    appServer,
  }) => {
    expect(sharedWith.length).toBeGreaterThan(0);
    appServer.setCatalog({ body: fixtureText });
    await page.goto(`/#/material/${encodeURIComponent(m.id)}`);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(m.name);
    await expect(sec(page)).toHaveCount(1);
    await waitForControl(page);
    const before = await snapshot(page);
    expect(before.hrefs.length).toBeGreaterThanOrEqual(sharedWith.length);

    appServer.setNetwork('down');
    // moving to another material and back needs no network: the catalog is in memory
    const other = sharedWith[0]!;
    await sec(page)
      .getByRole('link', { name: link(other), exact: true })
      .first()
      .click();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(other.name);
    await expect(sec(page)).toHaveCount(1);
    await sec(page)
      .getByRole('link', { name: link(m), exact: true })
      .first()
      .click();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(m.name);
    expect(await snapshot(page)).toEqual(before);
  });

  test('US-009/AK-11: reload without network shows the same section and links', async ({
    page,
    appServer,
  }) => {
    appServer.setCatalog({ body: fixtureText });
    await page.goto(`/#/material/${encodeURIComponent(m.id)}`);
    await expect(sec(page)).toHaveCount(1);
    await waitForControl(page);
    // US-006: the catalog is stored on the device after the first load; wait until that is done
    await page.waitForFunction(async () => (await indexedDB.databases()).length > 0);
    const before = await snapshot(page);

    appServer.setNetwork('down');
    await page.reload();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(m.name);
    await expect(sec(page)).toHaveCount(1);
    expect(await snapshot(page)).toEqual(before);
    for (const o of sharedWith)
      await expect(
        sec(page)
          .getByRole('link', { name: link(o), exact: true })
          .first(),
      ).toBeVisible();
  });
});
