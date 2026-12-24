import { expect, test } from './fixtures';

test('home page links to app sections and searches', async ({ page }) => {
  await page.goto('/');

  const link = page.locator('section').getByRole('link', { name: 'Search & Curation' });
  await expect(link).toHaveCSS('display', 'flex');
  await expect(link).not.toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');

  await page.getByRole('searchbox').fill('klimt');
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/\/search\?.*q=klimt/);
});

test('unknown pages respond with 404', async ({ request }) => {
  const response = await request.get('/does-not-exist');
  expect(response.status()).toBe(404);
});
