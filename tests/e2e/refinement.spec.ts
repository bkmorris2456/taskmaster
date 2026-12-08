import { expect, test } from '@playwright/test';
import { openFilters } from './workspaceControls';

test('the task count follows queries, completion, undo, deletion and restoration', async ({
  page,
}) => {
  await page.goto('/list');
  const input = page.getByPlaceholder('What needs doing?');
  const count = page.getByRole('status', { name: 'Matching task count' });
  const workspace = page.getByText('Workspace status', { exact: true });
  await expect(count).toHaveText('0 tasks');
  await expect(page.getByText(/Local-only test workspace/)).toBeHidden();
  await workspace.focus();
  await page.keyboard.press('Enter');
  await expect(page.getByText(/Local-only test workspace/)).toBeVisible();
  await workspace.click();
  for (const title of ['First task', 'Second task']) {
    await input.fill(title);
    await input.press('Enter');
    await expect(input).toHaveValue('');
  }
  await expect(count).toHaveText('2 tasks');
  await page.getByRole('searchbox').fill('first');
  await expect(count).toHaveText('1 task');
  await page
    .getByRole('checkbox', { name: 'Complete First task', exact: true })
    .click();
  await expect(count).toHaveText('0 tasks');
  await page
    .getByRole('button', { name: 'Undo completion: First task' })
    .click();
  await expect(count).toHaveText('1 task');
  await page.getByRole('button', { name: 'Delete', exact: true }).click();
  await expect(count).toHaveText('0 tasks');
  await openFilters(page);
  await page.getByRole('button', { name: 'Deleted', exact: true }).click();
  await expect(count).toHaveText('1 task');
  await page.getByRole('button', { name: 'Restore', exact: true }).click();
  await expect(count).toHaveText('0 tasks');
  await page.getByRole('button', { name: 'Active', exact: true }).click();
  await expect(count).toHaveText('1 task');
});

test('all views cap the list and preserve their scroll position with stationary controls', async ({
  page,
}) => {
  await page.goto('/list');
  const input = page.getByPlaceholder('What needs doing?');
  const pane = page.getByRole('region', { name: 'Scrollable task list' });
  const count = page.getByRole('status', { name: 'Matching task count' });
  const toolbar = page.getByRole('searchbox');
  await expect(
    page.getByRole('button', { name: 'Create task', exact: true }),
  ).toBeEnabled();
  const navigation = await page
    .getByRole('navigation', { name: 'Primary' })
    .locator('ul')
    .boundingBox();
  const composer = await page
    .getByRole('form', { name: 'Create task', exact: true })
    .boundingBox();
  if (!navigation || !composer)
    throw new Error('Workspace controls are missing');
  expect(navigation.width).toBeLessThan(composer.width);
  expect(
    Math.abs(
      navigation.x + navigation.width / 2 - composer.x - composer.width / 2,
    ),
  ).toBeLessThan(1);

  const taskPanel = await page
    .getByRole('region', { name: 'Local tasks', exact: true })
    .boundingBox();
  expect(taskPanel?.width).toBe(composer.width);
  expect(
    await page
      .getByRole('region', { name: 'Local tasks', exact: true })
      .evaluate((element) => getComputedStyle(element).opacity),
  ).toBe('1');

  let shortHeight = 0;
  for (let index = 1; index <= 13; index += 1) {
    await input.fill(`Scroll task ${index}`);
    await input.press('Enter');
    await expect(count).toHaveText(index === 1 ? '1 task' : `${index} tasks`);
    if (index === 1)
      shortHeight = await pane.evaluate((element) => element.clientHeight);
  }

  await input.evaluate((element) =>
    element.setAttribute('data-retained', 'capture'),
  );
  await toolbar.evaluate((element) =>
    element.setAttribute('data-retained', 'search'),
  );
  for (const name of ['Big List', 'Categories', 'Date']) {
    const link = page.getByRole('link', { name, exact: true });
    await link.click();
    await expect(link).toHaveAttribute('aria-current', 'page');
    await expect(input).toHaveAttribute('data-retained', 'capture');
    await expect(toolbar).toHaveAttribute('data-retained', 'search');
    await expect(count).toHaveText('13 tasks');
    await expect(pane.getByRole('checkbox')).toHaveCount(13);
    const metrics = await pane.evaluate((element) => ({
      height: element.clientHeight,
      content: element.scrollHeight,
      fitsHorizontally: element.scrollWidth === element.clientWidth,
    }));
    expect(metrics.height).toBeGreaterThan(shortHeight);
    expect(metrics.content).toBeGreaterThan(metrics.height);
    expect(metrics.fitsHorizontally).toBe(true);
    const toolbarTop = (await toolbar.boundingBox())?.y;
    const countTop = (await count.boundingBox())?.y;
    await pane.evaluate((element) => {
      element.scrollTop = element.scrollHeight;
    });
    const last = pane.getByRole('checkbox').last();
    const end = await last.boundingBox();
    const viewport = await pane.boundingBox();
    if (!end || !viewport) throw new Error('Task list is missing');
    expect(end.y).toBeGreaterThanOrEqual(viewport.y);
    expect(end.y + end.height).toBeLessThanOrEqual(
      viewport.y + viewport.height,
    );
    expect((await toolbar.boundingBox())?.y).toBe(toolbarTop);
    expect((await count.boundingBox())?.y).toBe(countTop);
  }
  const list = page.getByRole('link', { name: 'Big List', exact: true });
  await list.click();
  await expect(list).toHaveAttribute('aria-current', 'page');
  await expect
    .poll(() => pane.evaluate((element) => element.scrollTop))
    .toBeGreaterThan(0);
  await toolbar.fill('task 13');
  await expect(count).toHaveText('1 task');
  await expect
    .poll(() => pane.evaluate((element) => element.clientHeight))
    .toBe(shortHeight);
});
