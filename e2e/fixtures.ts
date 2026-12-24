import type { Entity, Event } from '@intavia/api-client';
import type { Page } from '@playwright/test';
import { expect, test as base } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

interface Dataset {
  entities: Array<Entity>;
  events: Array<Event>;
  unmappedEntries: Array<unknown>;
}

const dataset = JSON.parse(
  readFileSync(join(process.cwd(), 'public', 'ErnestAdamicDataset.json'), 'utf-8'),
) as Dataset;

/** Import is disabled for datasets with unmapped entries. */
dataset.unmappedEntries = [];

export const searchResults = dataset.entities
  .filter((entity) => {
    return entity.kind === 'person';
  })
  .slice(0, 10);

const corsHeaders = {
  'access-control-allow-origin': '*',
  'access-control-allow-headers': '*',
  'access-control-allow-methods': '*',
};

/** Tests must not depend on the backend, map tiles, or web fonts being available. */
async function stubNetwork(page: Page, baseURL: string) {
  const origin = new URL(baseURL).origin;

  await page.route(
    (url) => {
      return url.protocol.startsWith('http') && url.origin !== origin;
    },
    async (route) => {
      const request = route.request();
      const url = new URL(request.url());

      if (request.method() === 'OPTIONS') {
        return route.fulfill({ status: 204, headers: corsHeaders });
      }

      if (url.pathname.endsWith('/style.json')) {
        return route.fulfill({
          json: { version: 8, sources: {}, layers: [] },
          headers: corsHeaders,
        });
      }

      const [, endpoint] = url.pathname.split('/v2/api/');
      if (endpoint == null) return route.abort();

      const page = Number(url.searchParams.get('page') ?? 1);

      if (endpoint === 'entities/search') {
        return route.fulfill({
          json: { count: 100, page, pages: 2, results: searchResults },
          headers: corsHeaders,
        });
      }

      const entity = dataset.entities.find((entity) => {
        return endpoint === `entities/${encodeURIComponent(entity.id)}`;
      });
      if (entity != null) {
        return route.fulfill({ json: entity, headers: corsHeaders });
      }

      if (endpoint === 'events/retrieve') {
        return route.fulfill({
          json: { count: dataset.events.length, page: 1, pages: 1, results: dataset.events },
          headers: corsHeaders,
        });
      }

      return route.fulfill({
        json: { count: 0, page: 1, pages: 0, results: [] },
        headers: corsHeaders,
      });
    },
  );
}

/** Stubs external requests, and fails tests on uncaught errors. */
export const test = base.extend({
  async page({ page, baseURL }, use) {
    const errors: Array<string> = [];
    page.on('pageerror', (error) => {
      errors.push(error.message);
    });

    await stubNetwork(page, String(baseURL));
    await use(page);

    expect(errors, 'uncaught errors').toEqual([]);
    await expect(page.getByText('Something went horribly wrong!')).toHaveCount(0);
  },
});

export { expect };

export async function importDataset(page: Page) {
  await page.goto('/io');
  await page
    .locator('input[type=file]')
    .first()
    .setInputFiles({
      name: 'dataset.json',
      mimeType: 'application/json',
      buffer: Buffer.from(JSON.stringify(dataset)),
    });
  await page.getByRole('button', { name: 'Import Data' }).click();
  await expect(page.getByText('Data was imported successfully.').first()).toBeVisible();
}
