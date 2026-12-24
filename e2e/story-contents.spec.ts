import type { Page } from '@playwright/test';

import { expect, test } from './fixtures';

async function createStory(page: Page) {
  await page.goto('/storycreator');
  await page.getByRole('button', { name: 'Create New Story' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Save' }).click();
  await page.locator('a[href^="/storycreator/"]').first().click();
  await expect(page.getByRole('button', { name: 'Copy window' })).toHaveCount(1);
}

/** Adds contents to the slide, and fills in the form fields, which are identified by element id. */
async function addContent(page: Page, type: string, values: Record<string, string>) {
  await page.getByRole('button', { name: type, exact: true }).first().click();
  const content = getContents(page).filter({ hasText: type }).first();
  await content.getByRole('button', { name: 'Edit' }).click();
  const dialog = page.getByRole('dialog');
  for (const [id, value] of Object.entries(values)) {
    await dialog.locator(`[id="${id}"]`).fill(value);
  }
  return { content, dialog };
}

function getContents(page: Page) {
  return page
    .locator('.react-grid-layout')
    .first()
    .locator('> .react-grid-item')
    .filter({ has: page.locator('.dragHandler') });
}

async function save(page: Page) {
  const dialog = page.getByRole('dialog');
  await dialog.getByRole('button', { name: 'Save' }).click();
  await expect(dialog).toBeHidden();
}

async function exportStory(page: Page) {
  await page.getByRole('button', { name: 'Download' }).click();
  const dialog = page.getByRole('dialog');
  const story = JSON.parse(await dialog.locator('textarea').inputValue()) as {
    contentPanes: Record<
      string,
      { contents: Record<string, { type: string; properties: Record<string, { value: unknown }> }> }
    >;
  };
  await dialog.getByRole('button', { name: 'Cancel' }).click();
  return Object.values(story.contentPanes).flatMap((pane) => {
    return Object.values(pane.contents);
  });
}

test('adds text to a slide', async ({ page }) => {
  await createStory(page);
  const { content } = await addContent(page, 'Text', { title: 'My title', text: 'My text' });
  await save(page);
  await expect(content).toContainText('My title');
  await expect(content).toContainText('My text');

  /** Edited contents should be saved. */
  await page.waitForTimeout(500);
  await page.reload();
  await expect(getContents(page)).toContainText('My title');
});

test('adds html to a slide', async ({ page }) => {
  await createStory(page);
  const { content } = await addContent(page, 'HTML', { text: '<h2>My heading</h2>' });
  await save(page);
  await expect(content.getByRole('heading', { name: 'My heading' })).toBeVisible();
});

test('adds image to a slide', async ({ page }) => {
  await createStory(page);
  const { content } = await addContent(page, 'Image', {
    link: '/favicon.ico',
    title: 'My image',
    text: 'My caption',
  });
  await save(page);
  await expect(content.getByRole('img', { name: 'card' })).toHaveAttribute('src', '/favicon.ico');
  await expect(content).toContainText('My image');
  await expect(content).toContainText('My caption');
});

test('adds video to a slide', async ({ page }) => {
  await createStory(page);
  const { content } = await addContent(page, 'Video/Audio', { link: '/video.mp4' });
  await save(page);
  await expect(content.locator('video')).toHaveAttribute('src', /\/video\.mp4/);
});

test('adds quiz to a slide', async ({ page }) => {
  await createStory(page);
  const { content, dialog } = await addContent(page, 'Quiz', { question: 'My question?' });
  /** Quizzes have one answer by default. */
  await dialog.getByRole('button', { name: 'Add Answer' }).click();
  await dialog.getByRole('button', { name: 'Add Answer' }).click();
  await dialog.locator('#answer1').fill('Right');
  await dialog.locator('#answer2').fill('Wrong');
  await dialog.locator('#answer1Checkbox').click();
  await dialog.getByRole('button', { name: 'Remove' }).nth(2).click();
  await save(page);

  await expect(content).toContainText('My question?');
  await expect(content.getByText('Right', { exact: true })).toHaveClass(/green/);
  await expect(content.getByText('Wrong', { exact: true })).toHaveClass(/red/);
  await expect(content.getByText('...', { exact: true })).toHaveCount(0);
});

test('exports pdf contents', async ({ page }) => {
  await createStory(page);
  const { content } = await addContent(page, 'PDF', { link: '/document.pdf' });
  await save(page);
  await expect(content.locator('embed')).toHaveAttribute('src', '/document.pdf');

  /** Story viewer does not support pdf contents. */
  const [html] = await exportStory(page);
  expect(html!.type).toBe('HTML');
  expect(html!.properties['text']!.value).toContain("src='/document.pdf'");
});

test('exports pdf contents without link', async ({ page }) => {
  await createStory(page);
  await page.getByRole('button', { name: 'PDF', exact: true }).first().click();
  await expect(getContents(page)).toHaveCount(1);
  const [pdf] = await exportStory(page);
  expect(pdf!.type).toBe('PDF');
});
