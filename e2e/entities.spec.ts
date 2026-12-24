import type { Page } from '@playwright/test';

import { dataset, expect, importDataset, test } from './fixtures';

function getEntity(label: string) {
  return dataset.entities.find((entity) => {
    return entity.label.default === label;
  })!;
}

/** Entities added via data import are saved in the browser. */
async function editEntity(page: Page, label: string) {
  await importDataset(page);
  await page.waitForTimeout(500);
  await page.goto(`/entities/${encodeURIComponent(getEntity(label).id)}/edit`);
  await expect(page.getByRole('textbox', { name: 'Label', exact: true })).toHaveValue(label);
}

async function saveAndEditAgain(page: Page) {
  await page.getByRole('button', { name: 'Save entity' }).first().click();
  await expect(page).toHaveURL(/\/entities\/[^/]+$/);
  /** Changes should be saved, not only displayed. */
  await page.waitForTimeout(500);
  await page.goto(`${page.url()}/edit`);
}

test('edits fields of a person', async ({ page }) => {
  await editEntity(page, 'Ernest Adamič');

  await page.getByRole('textbox', { name: 'Description' }).fill('My description');

  const gender = page.getByRole('combobox', { name: 'Gender' });
  await gender.click();
  await page.getByRole('option', { name: 'Unknown' }).click();
  await expect(gender).toHaveText('Unknown');

  const labels = page.getByRole('group', { name: 'Alternative labels' });
  const count = await labels.getByRole('textbox').count();
  await labels.getByRole('button', { name: 'Add' }).click();
  await labels.getByRole('textbox').last().fill('My alternative label');

  const urls = page.getByRole('group', { name: 'Linked URLs' });
  await urls.getByRole('button', { name: 'Add' }).click();
  await urls.getByRole('textbox').nth(-2).fill('https://example.com/adamic');
  await urls.getByRole('textbox').last().fill('My link');

  await saveAndEditAgain(page);

  await expect(page.getByRole('textbox', { name: 'Description' })).toHaveValue('My description');
  await expect(gender).toHaveText('Unknown');
  await expect(labels.getByRole('textbox')).toHaveCount(count + 1);
  await expect(labels.getByRole('textbox').last()).toHaveValue('My alternative label');
  await expect(urls.getByRole('textbox').last()).toHaveValue('My link');

  await labels.getByRole('button', { name: 'Remove' }).last().click();
  await saveAndEditAgain(page);
  await expect(labels.getByRole('textbox')).toHaveCount(count);
});

test('edits coordinates of a place', async ({ page }) => {
  await editEntity(page, 'Ljubljana');
  await page.getByRole('spinbutton', { name: 'Longitude' }).fill('14.5');
  await page.getByRole('spinbutton', { name: 'Latitude' }).fill('46.05');
  await saveAndEditAgain(page);
  await expect(page.getByRole('spinbutton', { name: 'Longitude' })).toHaveValue('14.5');
  await expect(page.getByRole('spinbutton', { name: 'Latitude' })).toHaveValue('46.05');
});

test('adds relation to a person', async ({ page }) => {
  await editEntity(page, 'Ernest Adamič');

  await page.getByRole('button', { name: 'Add relation' }).click();
  const dialog = page.getByRole('dialog');

  const kind = dialog.getByRole('combobox', { name: 'Event kind' });
  await kind.fill('My kind');
  await page.getByRole('button', { name: /Create new entry for "My kind"/ }).click();
  const role = dialog.getByRole('combobox', { name: 'Role' });
  await role.fill('My role');
  await page.getByRole('button', { name: /Create new entry for "My role"/ }).click();

  await dialog.getByRole('textbox', { name: 'Label' }).fill('My event');
  await dialog.getByRole('textbox', { name: 'Start date' }).fill('1920-01-01');
  await dialog.getByRole('button', { name: 'Save' }).click();
  await expect(dialog).toBeHidden();
  await expect(page.getByText('My event')).toBeVisible();

  await saveAndEditAgain(page);
  await expect(page.getByText('My event')).toBeVisible();
  await expect(page.getByText('My kind | My role')).toBeVisible();
});
