import type { Locator, Page } from '@playwright/test';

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

/** Clusters show the number of events as text, or one shape per event. Single markers show neither. */
const clusters = {
  Donut: (marker: Locator) => {
    return marker.locator('text').filter({ hasText: /^\d+$/ });
  },
  Dot: (marker: Locator) => {
    return marker.locator('svg:has(g + g)');
  },
};

for (const [mode, getClusters] of Object.entries(clusters)) {
  test(`renders map clusters as ${mode.toLowerCase()}`, async ({ page }) => {
    await createVisualization(page, /new map/i);
    const markers = page.locator('.maplibregl-marker');
    await expect(markers).not.toHaveCount(0);
    await expect(getClusters(markers)).toHaveCount(0);

    await page.getByRole('button', { name: 'Edit', exact: true }).click();
    const dialog = page.getByRole('dialog');
    /** The second switch toggles clustering. Switches have no accessible name. */
    await dialog.getByRole('switch').nth(1).click();
    await dialog.getByRole('combobox').filter({ hasText: 'Donut' }).click();
    await page.getByRole('option', { name: mode, exact: true }).click();
    await dialog.getByRole('button', { name: 'Save' }).click();

    await expect(getClusters(markers)).not.toHaveCount(0);
  });
}

test('edits and removes a visualization', async ({ page }) => {
  await createVisualization(page, /new timeline/i);
  const workspace = page.getByRole('tabpanel', { name: 'Workspace' });

  await workspace.getByRole('button', { name: 'Edit', exact: true }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByRole('textbox').first().fill('My timeline');
  await dialog.getByRole('button', { name: 'Save' }).click();
  await expect(workspace.getByText('My timeline', { exact: true })).toBeVisible();

  await workspace.getByRole('button', { name: 'Remove', exact: true }).click();
  await expect(workspace.getByText('My timeline', { exact: true })).toHaveCount(0);
  await expect(workspace.getByRole('button', { name: /new timeline/i })).toBeVisible();
});
