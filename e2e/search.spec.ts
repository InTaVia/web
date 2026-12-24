import { expect, searchResults, test } from './fixtures';

const searchUrl = '/search?q=adamic&page=1';

test('adds entities to and removes them from a collection', async ({ page }) => {
  await page.goto(searchUrl);
  await page.getByRole('button', { name: 'Create collection' }).last().click();
  const dialog = page.getByRole('dialog');
  await dialog.getByRole('textbox').fill('My collection');
  await dialog.getByRole('button', { name: 'Save' }).click();
  await expect(dialog).toBeHidden();

  await page.getByTitle('Add to collection').first().click();
  const remove = page.getByTitle('Remove from collection');
  await expect(remove).toHaveCount(1);
  await expect(page).toHaveURL(/\/search\?/);

  await remove.click();
  await expect(remove).toHaveCount(0);
  await expect(page).toHaveURL(/\/search\?/);

  await page.getByTitle('Add to collection').first().click();
  await page.getByRole('article').filter({ has: remove }).getByTitle('Edit item').click();
  await expect(page).toHaveURL(/\/entities\/.+\/edit$/);
});

test('does not nest interactive elements in links', async ({ page }) => {
  await page.goto(searchUrl);
  await expect(page.getByRole('article')).toHaveCount(searchResults.length);
  await expect(page.locator('a a, a button')).toHaveCount(0);
});

test('opens entity details when clicking anywhere on a search result', async ({ page }) => {
  await page.goto(searchUrl);
  const result = page.getByRole('article').first();
  const box = await result.boundingBox();
  await result.click({ position: { x: box!.width / 2, y: box!.height / 2 } });
  await expect(page).toHaveURL(/\/entities\/[^/]+$/);
  await expect(page.getByText(searchResults[0]!.label.default).first()).toBeVisible();
});

test('paginates search results', async ({ page }) => {
  await page.goto(searchUrl);
  await page.locator('a[href*="page=2"]').first().click();
  await expect(page).toHaveURL(/page=2/);
  await expect(page.getByRole('article')).toHaveCount(searchResults.length);
});

test('edits an entity', async ({ page }) => {
  await page.goto(searchUrl);
  await page.getByTitle('Edit item').first().click();
  await expect(page).toHaveURL(/\/edit$/);

  const label = page.getByRole('textbox', { name: 'Label', exact: true });
  await expect(label).toHaveValue(searchResults[0]!.label.default);
  await label.fill('Edited label');
  await page.getByRole('button', { name: 'Save entity' }).first().click();

  await expect(page).toHaveURL(/\/entities\/[^/]+$/);
  await expect(page.getByText('Edited label').first()).toBeVisible();
});

test('filters search results by entity kind', async ({ page }) => {
  await page.goto(searchUrl);
  await page.getByRole('button', { name: 'Advanced Search' }).click();

  const kind = page.getByRole('combobox', { name: 'Entity type' });
  await expect(kind).toHaveText('Any');
  await kind.click();
  await page.getByRole('option', { name: 'Persons' }).click();
  await expect(kind).toHaveText('Persons');
  await page.getByRole('button', { name: 'Search', exact: true }).click();
  await expect(page).toHaveURL(/kind=person/);

  await kind.click();
  await page.getByRole('option', { name: 'Any' }).click();
  await expect(kind).toHaveText('Any');
  await page.getByRole('button', { name: 'Search', exact: true }).click();
  await expect(page).not.toHaveURL(/kind=person/);
});

/** Searching without filters is very slow on the backend. */
test('only sends search requests for the current filters', async ({ page }) => {
  const queries: Array<string | null> = [];
  page.on('request', (request) => {
    const url = new URL(request.url());
    if (url.pathname.endsWith('/entities/search')) queries.push(url.searchParams.get('q'));
  });

  await page.goto(searchUrl);
  await expect(page.getByRole('article')).toHaveCount(searchResults.length);
  expect(queries).toEqual(['adamic']);

  await page.goto('/search');
  await expect(page.getByRole('article')).toHaveCount(searchResults.length);
  expect(queries).toEqual(['adamic', null]);
});

test('labels buttons of search results, collections, and entities', async ({ page }) => {
  await page.goto(searchUrl);
  const results = page.getByRole('article');
  await expect(results).toHaveCount(searchResults.length);
  await expect(page.getByRole('button', { name: "t(['" })).toHaveCount(0);

  await page.getByRole('button', { name: 'Create collection' }).last().click();
  const dialog = page.getByRole('dialog');
  await dialog.getByRole('textbox').fill('My collection');
  await dialog.getByRole('button', { name: 'Save' }).click();
  await expect(dialog).toBeHidden();
  await results.first().getByRole('button', { name: 'Add to collection' }).click();
  await expect(page.getByRole('button', { name: 'Remove from collection' })).toHaveCount(1);
  await expect(page.getByRole('button', { name: "t(['" })).toHaveCount(0);

  await page.goto(`/entities/${encodeURIComponent(searchResults[0]!.id)}`);
  await expect(page.getByRole('button', { name: 'Edit item' })).toBeVisible();
});
