import { expect, test } from './fixtures';

test('loads and edits an example story', async ({ page }) => {
  await page.goto('/storycreator');
  await page.getByRole('button', { name: 'Load Example Story' }).click();
  await page.getByRole('menuitem', { name: 'Albrecht Dürer' }).click();
  await expect(page.getByText('Successfully imported story.').first()).toBeVisible();

  await page.locator('a[href^="/storycreator/"]').first().click();
  await expect(page).toHaveURL(/\/storycreator\/.+/);

  /** Layouts are sized by a resize observer. */
  const [content, slides] = [
    page.locator('.react-grid-layout').first(),
    page.locator('.react-grid-layout').last(),
  ];
  await expect
    .poll(async () => {
      return (await content.boundingBox())?.width;
    })
    .toBeGreaterThan(200);

  const items = slides.locator('> .react-grid-item');
  await expect(items).not.toHaveCount(0);
  const count = await items.count();
  await page.getByRole('button', { name: /Add Slide/ }).click();
  await expect(items).toHaveCount(count + 1);

  await page.getByRole('button', { name: 'Edit Story' }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
});
