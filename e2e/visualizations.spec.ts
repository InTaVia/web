import type { Page } from '@playwright/test';

import { expect, importDataset, test } from './fixtures';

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

  await expect(page.getByText('clip map')).toBeVisible();
  await expect(page.locator('.maplibregl-canvas')).toBeVisible();
});
