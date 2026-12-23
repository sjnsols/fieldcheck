// After a release, people who already have the app must get the new version without a second visit.
const { test, expect } = require('./fixtures');

/** Opens the app twice (the second time from its offline copy), then publishes a new version. */
async function release(page, act = async () => {}) {
  await page.goto('/');
  await page.evaluate(() => navigator.serviceWorker.ready);
  await expect.poll(() => page.evaluate(() => Boolean(navigator.serviceWorker.controller))).toBe(true);
  await page.reload();
  await page.evaluate(() => (window.sameVisit = true));
  await act();
  // Another address for the same file is a new version to the browser.
  await page.evaluate(() => navigator.serviceWorker.register('sw.js?next'));
}

test('an untouched page refreshes itself when a new version arrives', async ({ page }) => {
  await release(page);
  await expect.poll(() => page.evaluate(() => window.sameVisit).catch(() => true)).toBeUndefined();
  await expect(page.locator('#update')).toBeHidden();
});

test('a page in use keeps what was typed and offers the new version', async ({ page }) => {
  await release(page, async () => {
    await page.locator('#who').click();
    await page.locator('#who').fill('Alex');
  });
  await expect(page.locator('#update')).toBeVisible();
  await expect(page.locator('#who')).toHaveValue('Alex');
  await page.getByRole('button', { name: 'Refresh' }).click();
  await expect.poll(() => page.evaluate(() => window.sameVisit).catch(() => true)).toBeUndefined();
});

test('a first visit neither refreshes nor offers anything', async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => (window.sameVisit = true));
  await expect.poll(() => page.evaluate(() => Boolean(navigator.serviceWorker.controller))).toBe(true);
  await expect(page.locator('#update')).toBeHidden();
  expect(await page.evaluate(() => window.sameVisit)).toBe(true);
});

test('a link can open the app in French, and the choice stays', async ({ page }) => {
  await page.goto('/?lang=fr');
  await expect(page.locator('html')).toHaveAttribute('lang', 'fr');
  await page.goto('/');
  await expect(page.locator('html')).toHaveAttribute('lang', 'fr');
});
