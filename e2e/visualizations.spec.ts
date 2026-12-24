import type { Page } from '@playwright/test';

import { expect, getVisibleMapShare, importDataset, test } from './fixtures';

async function createVisualization(page: Page, name: RegExp) {
  await importDataset(page);
  await page.getByRole('link', { name: 'Visualization & Analysis' }).click();
  await page.getByRole('button', { name }).click();
  await page.getByRole('button', { name: 'Add all entities' }).click();
}

test('opens side pane with default width', async ({ page }) => {
  await page.goto('/visual-analytics-studio');
  const pane = page.locator('.split-view-view').first();
  await expect(pane).toHaveCSS('width', '250px');
});

test('renders timeline', async ({ page }) => {
  await createVisualization(page, /new timeline/i);
  await expect(page.locator('svg').getByText('1900')).toBeVisible();
});

test('renders network', async ({ page }) => {
  await createVisualization(page, /new .*network/i);
  await expect(page.locator('svg').getByText('Ernest Adamič').first()).toBeAttached();
});

test('renders map and space-time cube', async ({ page }) => {
  await createVisualization(page, /new map/i);
  await expect(page.locator('.maplibregl-marker').first()).toBeVisible();

  await page.getByRole('button', { name: 'Edit', exact: true }).click();
  const dialog = page.getByRole('dialog');
  /** The first switch toggles the space-time cube. Switches have no accessible name. */
  await dialog.getByRole('switch').first().click();
  await dialog.getByRole('button', { name: 'Save' }).click();

  /** Webgl content is not in the dom, so check how much of the map is covered by the clip planes. */
  const clip = page.getByRole('checkbox', { name: 'clip map' });
  const canvas = page.locator('.maplibregl-canvas');
  const visibleMapShare = expect.poll(
    async () => {
      /** FIXME: changes to the clip planes are sometimes only drawn after the map has been moved. */
      const box = (await canvas.boundingBox())!;
      const [x, y] = [box.x + box.width / 2, box.y + box.height - 150];
      await page.mouse.move(x, y);
      await page.mouse.down();
      await page.mouse.move(x + 10, y, { steps: 4 });
      await page.mouse.up();
      await page.waitForTimeout(500);
      return getVisibleMapShare(page);
    },
    { timeout: 15_000 },
  );

  await expect(clip).toBeChecked();
  await visibleMapShare.toBeLessThan(0.1);
  await clip.click();
  await visibleMapShare.toBeGreaterThan(0.5);
  await clip.click();
  await visibleMapShare.toBeLessThan(0.1);
});

for (const mode of ['Donut', 'Dot']) {
  test(`renders map clusters as ${mode.toLowerCase()}`, async ({ page }) => {
    await createVisualization(page, /new map/i);
    await page.getByRole('button', { name: 'Edit', exact: true }).click();
    const dialog = page.getByRole('dialog');
    await dialog.getByRole('combobox').filter({ hasText: 'Donut' }).click();
    await page.getByRole('option', { name: mode, exact: true }).click();
    await dialog.getByRole('button', { name: 'Save' }).click();

    const shape = page.locator('.maplibregl-marker').locator('path, circle, rect').first();
    await expect(shape).toBeAttached();
  });
}
