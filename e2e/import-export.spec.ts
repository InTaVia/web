import { expect, importDataset, test } from './fixtures';

test('imports an excel template', async ({ page }) => {
  await page.goto('/io');
  await page.locator('input[type=file]').first().setInputFiles('public/data/data-duerer.xlsx');
  await expect(page.getByText('Event(s)')).toBeVisible();
});

test('exports and re-imports a project', async ({ page }) => {
  await importDataset(page);

  const downloadPromise = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Export Project' }).click();
  const path = await (await downloadPromise).path();

  await page.getByRole('button', { name: 'Delete Storage' }).click();
  await page.locator('input[type=file]').nth(1).setInputFiles(path);
  await expect(page.getByText('Successfully imported intavia project.').first()).toBeVisible();

  await page.getByRole('link', { name: 'Visualization & Analysis' }).click();
  await expect(page.getByText('Ernest Adamic').first()).toBeVisible();
});
