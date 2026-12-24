import type { Page } from '@playwright/test';

import { dataset, expect, importDataset, test } from './fixtures';

/** Each of these runs a script when added to the page without being sanitized. */
const scripts = [
  `<img src="data:," onerror="top.name = 'executed'">`,
  `<iframe srcdoc="<script>top.name = 'executed'</script>"></iframe>`,
  `<embed src="data:text/html,<script>top.name = 'executed'</script>">`,
].join('');

async function expectNoScripts(page: Page) {
  /** Scripts run asynchronously. */
  await page.waitForTimeout(1000);
  expect(
    await page.evaluate(() => {
      return window.name;
    }),
  ).toBe('');
  await expect(page.locator('[srcdoc], [onerror], [src^="data:text"]')).toHaveCount(0);
}

async function addContent(page: Page, type: string, text: string) {
  await page.goto('/storycreator');
  await page.getByRole('button', { name: 'Create New Story' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Save' }).click();
  await page.locator('a[href^="/storycreator/"]').first().click();
  await expect(page.getByRole('button', { name: 'Copy window' })).toHaveCount(1);

  await page.getByRole('button', { name: type, exact: true }).first().click();
  const content = page.locator('.react-grid-item').filter({ has: page.locator('.dragHandler') });
  await content.first().getByRole('button', { name: 'Edit' }).click();
  const dialog = page.getByRole('dialog');
  await dialog.locator('[id="text"]').fill(text);
  await dialog.getByRole('button', { name: 'Save' }).click();
  await expect(dialog).toBeHidden();
  return content.first();
}

for (const type of ['Text', 'HTML']) {
  test(`does not run scripts in ${type.toLowerCase()} contents`, async ({ page }) => {
    const content = await addContent(page, type, `<b>My text</b>${scripts}`);
    await expect(content.locator('b')).toHaveText('My text');
    await expectNoScripts(page);
  });
}

test('does not run scripts in biographies', async ({ page }) => {
  const person = {
    ...dataset.entities.find((entity) => {
      return entity.kind === 'person';
    })!,
    biographies: ['biography-1'],
  };
  const biography = { id: 'biography-1', text: `<b>My biography</b>${scripts}` };
  await importDataset(page, { ...dataset, entities: [person], biographies: [biography] });
  await page.waitForTimeout(500);
  await page.goto(`/entities/${encodeURIComponent(person.id)}`);
  await expect(page.locator('b').filter({ hasText: 'My biography' })).toBeVisible();
  await expectNoScripts(page);
});

/** Example stories embed 3d models and pdf files. */
test('displays embedded contents', async ({ page }) => {
  const content = await addContent(
    page,
    'HTML',
    [
      '<div class="wrapper"><iframe title="My model" src="https://example.com/embed" frameborder="0" scrolling="no" allowfullscreen allow="autoplay; fullscreen"></iframe></div>',
      '<embed src="https://example.com/my.pdf" style="width: 100%; height: 300px;"/>',
      '<a href="https://example.com" target="_blank" rel="nofollow" style="font-weight: bold;">My link</a>',
    ].join(''),
  );

  const iframe = content.locator('iframe');
  await expect(iframe).toHaveAttribute('src', 'https://example.com/embed');
  await expect(iframe).toHaveAttribute('title', 'My model');
  await expect(iframe).toHaveAttribute('scrolling', 'no');
  await expect(iframe).toHaveAttribute('allow', 'autoplay; fullscreen');
  await expect(iframe).toHaveAttribute('allowfullscreen', '');
  const embed = content.locator('embed');
  await expect(embed).toHaveAttribute('src', 'https://example.com/my.pdf');
  await expect(embed).toHaveCSS('height', '300px');
  const link = content.getByRole('link', { name: 'My link' });
  await expect(link).toHaveAttribute('target', '_blank');
  await expect(link).toHaveCSS('font-weight', '700');
});
