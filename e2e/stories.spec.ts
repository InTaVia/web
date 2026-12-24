import type { Page } from '@playwright/test';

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

async function openExampleStory(page: Page) {
  await page.goto('/storycreator');
  await page.getByRole('button', { name: 'Load Example Story' }).click();
  await page.getByRole('menuitem', { name: 'Albrecht Dürer' }).click();
  await page.locator('a[href^="/storycreator/"]').first().click();
  const slides = page.locator('.react-grid-layout').last().locator('> .react-grid-item');
  await expect(slides).not.toHaveCount(0);
  return slides;
}

async function exportStory(page: Page) {
  await page.getByRole('button', { name: 'Download' }).click();
  const dialog = page.getByRole('dialog');
  const story = JSON.parse(await dialog.locator('textarea').inputValue()) as Record<
    'contentPanes' | 'slides' | 'visualizations',
    Record<string, unknown>
  >;
  await dialog.getByRole('button', { name: 'Cancel' }).click();
  return story;
}

test('selects, copies, and removes slides', async ({ page }) => {
  /** The example story includes large images, which are slow to export. */
  test.slow();

  const slides = await openExampleStory(page);
  const count = await slides.count();

  await slides.nth(2).click({ position: { x: 40, y: 70 } });
  await expect(slides.nth(2)).toHaveClass(/border-intavia-blue-900/);

  const before = await exportStory(page);
  await slides.first().getByRole('button', { name: 'Copy window' }).click();
  await expect(slides).toHaveCount(count + 1);
  const after = await exportStory(page);

  /** Copied slides reference their own copies of visualizations and content panes. */
  for (const key of ['contentPanes', 'visualizations'] as const) {
    const added = Object.keys(after[key]).filter((id) => {
      return !(id in before[key]);
    });
    expect(added, key).not.toHaveLength(0);
  }

  await slides.nth(1).getByRole('button', { name: 'Remove window' }).click();
  await expect(slides).toHaveCount(count);
});

test('edits and removes slide contents', async ({ page }) => {
  await openExampleStory(page);

  const contents = page
    .locator('.react-grid-layout')
    .first()
    .locator('> .react-grid-item')
    .filter({ has: page.locator('.dragHandler') });
  await expect(contents).not.toHaveCount(0);
  const count = await contents.count();

  await contents.first().getByRole('button', { name: 'Edit' }).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog).toBeVisible();
  await dialog.getByRole('button', { name: 'Cancel' }).click();

  await contents.first().getByRole('button', { name: 'Remove' }).click();
  await expect(contents).toHaveCount(count - 1);
});
