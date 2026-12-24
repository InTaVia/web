import type { Locator, Page } from '@playwright/test';

import { expect, importDataset, test } from './fixtures';

/** Visible text of elements, ordered by position on the page. */
async function getOrder(locator: Locator, axis: 'x' | 'y') {
  const items = await locator.evaluateAll((elements) => {
    return elements.map((element) => {
      const { x, y } = element.getBoundingClientRect();
      return { text: String(element.textContent), x, y };
    });
  });

  return items
    .sort((a, z) => {
      return a[axis] - z[axis];
    })
    .map((item) => {
      return item.text;
    });
}

/** `react-grid-layout` listens to mouse events, and does not use native drag and drop. */
async function dragBelow(page: Page, handle: Locator, target: Locator, overlap: number) {
  const from = (await handle.boundingBox())!;
  const to = (await target.boundingBox())!;
  const x = from.x + 20;

  await page.mouse.move(x, from.y + from.height / 2);
  await page.mouse.down();
  await page.mouse.move(x, from.y + from.height, { steps: 5 });
  await page.mouse.move(x, to.y + to.height * overlap, { steps: 15 });
  await page.mouse.up();
}

async function openExampleStory(page: Page) {
  await page.goto('/storycreator');
  await page.getByRole('button', { name: 'Load Example Story' }).click();
  await page.getByRole('menuitem', { name: 'Albrecht Dürer' }).click();
  await page.locator('a[href^="/storycreator/"]').first().click();
  await expect(page).toHaveURL(/\/storycreator\/.+/);
}

test('adds entity to visualization by dropping it', async ({ page }) => {
  await importDataset(page);
  await page.getByRole('link', { name: 'Visualization & Analysis' }).click();
  await page.getByRole('button', { name: /new timeline/i }).click();

  const panel = page.getByRole('tabpanel', { name: 'Collections' });
  await panel.getByText('Persons', { exact: true }).click();
  const entity = panel.locator('[draggable=true]').filter({ hasText: 'Ernest Adamič' });
  const timeline = page
    .getByRole('tabpanel', { name: 'Workspace' })
    .getByText('Ernest Adamič', { exact: true });
  await expect(timeline).toHaveCount(0);

  await entity.dragTo(page.getByText(/^visualization-/));

  await expect(timeline.first()).toBeVisible();
  await page.getByRole('tab', { name: 'Visualized' }).click();
  await expect(page.getByRole('tabpanel', { name: 'Visualized' })).toContainText('Ernest Adamič');
});

test('swaps visualizations by dropping one onto another', async ({ page }) => {
  await page.goto('/visual-analytics-studio');
  await page.getByRole('button', { name: 'Layout' }).click();
  await page.getByRole('button', { name: /^Two Columns/ }).click();

  const headers = page.locator('[draggable=true]').filter({ hasText: /^visualization-/ });
  await page
    .getByRole('button', { name: /new timeline/i })
    .first()
    .click();
  await expect(headers).toHaveCount(1);
  await page.getByRole('button', { name: /new map/i }).click();
  await expect(headers).toHaveCount(2);

  const [left, right] = await getOrder(headers, 'x');
  await headers.filter({ hasText: left }).dragTo(headers.filter({ hasText: right }));

  await expect
    .poll(() => {
      return getOrder(headers, 'x');
    })
    .toEqual([right, left]);
});

test('reorders slides by dragging', async ({ page }) => {
  await openExampleStory(page);

  const slides = page.locator('.react-grid-layout').last().locator('> .react-grid-item');
  await expect(slides).not.toHaveCount(0);
  const [first, second, ...rest] = await getOrder(slides, 'y');

  const getSlide = (text: string | undefined) => {
    return slides.filter({ has: page.getByText(String(text), { exact: true }) });
  };
  await dragBelow(
    page,
    getSlide(first).getByText(String(first), { exact: true }),
    getSlide(second),
    0.4,
  );

  const expected = [second, first, ...rest];
  await expect
    .poll(() => {
      return getOrder(slides, 'y');
    })
    .toEqual(expected);

  /** The new order should be saved, not only displayed. */
  await page.waitForTimeout(500);
  await page.reload();
  await expect
    .poll(() => {
      return getOrder(slides, 'y');
    })
    .toEqual(expected);
});

test('reorders slide contents by dragging', async ({ page }) => {
  await openExampleStory(page);

  const contents = page
    .locator('.react-grid-layout')
    .first()
    .locator('> .react-grid-item')
    .filter({ has: page.locator('.dragHandler') });
  await expect(contents).toHaveCount(2);
  const [first, second] = await getOrder(contents, 'y');
  expect(first).not.toEqual(second);

  await dragBelow(
    page,
    contents.filter({ hasText: first }).locator('.dragHandler'),
    contents.filter({ hasText: second }),
    0.8,
  );

  await expect
    .poll(() => {
      return getOrder(contents, 'y');
    })
    .toEqual([second, first]);
});
