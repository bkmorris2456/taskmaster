import type { Page } from '@playwright/test';

export function filterSummary(page: Page) {
  return page.locator('summary').filter({ hasText: /^Filters(?: · \d+)?$/ });
}

export async function openFilters(page: Page) {
  const summary = filterSummary(page);
  if (
    !(await summary.evaluate((element) =>
      element.parentElement?.hasAttribute('open'),
    ))
  )
    await summary.click();
}

export async function openDetailedCreate(page: Page) {
  await openFilters(page);
  await page
    .getByRole('button', { name: 'Create with details', exact: true })
    .click();
  return page
    .getByRole('dialog')
    .getByRole('form', { name: 'Create task', exact: true });
}
