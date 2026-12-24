import type { Page } from '@playwright/test';

import { dataset, expect, importDataset, test } from './fixtures';

const [birth, death, ...rest] = dataset.events;
const person = dataset.entities.find((entity) => {
  return entity.label.default === 'Ernest Adamič';
})!;

/** All events in the dataset have the same kind. */
const datasetWithEventKinds = {
  ...dataset,
  events: [
    { ...birth!, kind: 'event-kind-birth' },
    { ...death!, kind: 'event-kind-death' },
    ...rest,
  ],
};

async function openVisualization(page: Page, name: RegExp) {
  await page.getByRole('link', { name: 'Visualization & Analysis' }).click();
  await page.getByRole('button', { name }).click();
}

function getPanel(page: Page, name: 'Collections' | 'Visualized' | 'Workspace') {
  return page.getByRole('tabpanel', { name });
}

test('shows event tooltip, and adds event to visualization', async ({ page }) => {
  await importDataset(page);
  await openVisualization(page, /new timeline/i);
  const panel = getPanel(page, 'Collections');
  await panel.getByRole('switch', { name: 'Show chronology of events only' }).click();

  const row = panel.locator('[draggable=true]').filter({ hasText: birth!.label.default });
  await row.hover();
  const tooltip = page.locator('#tooltipWrapper');
  await expect(tooltip).toContainText(birth!.label.default);
  await expect(tooltip).toContainText('Ernest Adamič');
  await expect(tooltip).toContainText('Ljubljana');

  await row.getByRole('button', { name: 'add' }).click();
  await page.getByRole('tab', { name: 'Visualized' }).click();
  await expect(getPanel(page, 'Visualized')).toContainText(birth!.label.default);
});

test('drags related entity of an event to visualization', async ({ page }) => {
  await importDataset(page);
  await openVisualization(page, /new timeline/i);
  const panel = getPanel(page, 'Collections');
  await panel.getByRole('switch', { name: 'Show chronology of events only' }).click();
  await panel.locator('[draggable=true]').filter({ hasText: birth!.label.default }).click();

  await panel
    .getByRole('listitem')
    .filter({ hasText: birth!.label.default })
    .getByRole('listitem')
    .getByText('Ernest Adamič', { exact: true })
    .dragTo(page.getByText(/^visualization-/));
  await expect(
    getPanel(page, 'Workspace').getByText('Ernest Adamič', { exact: true }).first(),
  ).toBeVisible();
});

test('adds and removes a single entity', async ({ page }) => {
  await importDataset(page);
  await openVisualization(page, /new timeline/i);
  const panel = getPanel(page, 'Collections');
  await panel.getByText('Persons', { exact: true }).click();
  const row = panel.locator('[draggable=true]').filter({ hasText: 'Ernest Adamič' });
  await row.hover();
  await expect(page.locator('#tooltipWrapper')).toContainText('Ernest Adamič');
  await row.getByRole('button', { name: 'add' }).click();
  const label = getPanel(page, 'Workspace').getByText('Ernest Adamič', { exact: true });
  await expect(label.first()).toBeVisible();

  await page.getByRole('tab', { name: 'Visualized' }).click();
  const visualized = getPanel(page, 'Visualized');
  const visualizedRow = visualized
    .locator('[draggable=false]')
    .filter({ hasText: 'Ernest Adamič' });
  await visualizedRow.hover();
  await visualizedRow.getByRole('button', { name: 'remove' }).click();
  await expect(label).toHaveCount(0);
});

for (const name of ['network', 'timeline', 'map']) {
  test(`shows event kinds in ${name} legend`, async ({ page }) => {
    await importDataset(page, datasetWithEventKinds);
    await openVisualization(page, new RegExp(`new .*${name}`, 'i'));
    const panel = getPanel(page, 'Collections');
    await panel.getByText('Persons', { exact: true }).click();
    const row = panel.locator('[draggable=true]').filter({ hasText: 'Ernest Adamič' });
    await row.hover();
    await row.getByRole('button', { name: 'add' }).click();

    const workspace = getPanel(page, 'Workspace');
    for (const kind of ['Birth', 'Death', 'Event']) {
      await expect(workspace.getByText(kind, { exact: true })).toBeVisible();
    }
    await workspace.getByText('Birth', { exact: true }).hover();
    await expect(page.locator('#tooltipWrapper')).toContainText(birth!.label.default);
  });
}

test('shows import statistics when sections are empty', async ({ page }) => {
  await page.goto('/io');
  const data = {
    entities: [person],
    events: null,
    media: null,
    biographies: null,
    vocabularies: null,
    collections: null,
  };
  await page
    .locator('input[type=file]')
    .first()
    .setInputFiles({
      name: 'dataset.json',
      mimeType: 'application/json',
      buffer: Buffer.from(JSON.stringify(data)),
    });
  await expect(page.getByText(/^1\s*Person$/)).toBeVisible();
});
