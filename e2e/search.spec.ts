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
