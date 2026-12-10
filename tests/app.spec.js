const { test, expect } = require('@playwright/test');

// Every test starts from a clean device and fails on any console error.
test.beforeEach(async ({ page }) => {
  const errors = [];
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  page.on('pageerror', (e) => errors.push(String(e)));
  page.errors = errors;
});
test.afterEach(async ({ page }) => {
  expect(page.errors).toEqual([]);
});

async function noOverflow(page) {
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBe(0);
}

test('loads in English and French without overflow', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Start a checklist' })).toBeVisible();
  await noOverflow(page);
  await page.getByRole('button', { name: 'Français' }).click();
  await expect(page.getByRole('heading', { name: 'Commencer une liste' })).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('lang', 'fr');
  await noOverflow(page);
});

test('a crew fills a checklist and the manager sees it', async ({ page }) => {
  await page.goto('/');
  await page.getByLabel('Your name').fill('Alex');
  await page.getByRole('button', { name: 'Begin' }).click();
  await page.getByRole('checkbox', { name: 'Lights and alarms checked' }).check();
  await page.getByRole('button', { name: 'Submit' }).click();
  await expect(page.getByText('Saved. You can close the app')).toBeVisible();

  await page.getByRole('tab', { name: 'Manager' }).click();
  await expect(page.locator('#list li').first()).toContainText('Head office');
  await expect(page.locator('#list .badge').first()).toHaveText('1/4');
});

test('an item marked * cannot be submitted done without a photo', async ({ page }) => {
  await page.goto('/');
  await page.getByLabel('Your name').fill('Alex');
  await page.getByRole('button', { name: 'Begin' }).click();
  await page.getByRole('checkbox', { name: 'Entrance photographed' }).check();
  await page.getByRole('button', { name: 'Submit' }).click();
  await expect(page.getByRole('status')).toContainText('This item needs a photo');
  await expect(page.locator('#run')).toBeVisible();
});

test('tabs follow the keyboard pattern', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('tab', { name: 'Crew' }).focus();
  await page.keyboard.press('ArrowRight');
  await expect(page.getByRole('tab', { name: 'Manager' })).toHaveAttribute('aria-selected', 'true');
  await expect(page.locator('#manager')).toBeVisible();
  await page.keyboard.press('End');
  await expect(page.getByRole('tab', { name: 'Setup' })).toBeFocused();
});

test('an imported backup cannot inject markup and bad runs are skipped', async ({ page }) => {
  await page.goto('/');
  const backup = {
    app: 'fieldcheck',
    version: 1,
    runs: [
      {
        id: 'evil',
        site: '<img src=x onerror=alert(1)>',
        checklist: 'X',
        who: 'Y',
        finished: '2026-12-01T10:00:00.000Z',
        items: [{ text: 'a', done: true, photo: 'x" onerror="alert(1)' }],
      },
      { id: 'broken', site: 'S' },
    ],
  };
  await page.getByRole('tab', { name: 'Manager' }).click();
  await page.locator('#importFile').setInputFiles({
    name: 'backup.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify(backup)),
  });
  await expect(page.getByRole('status')).toContainText('Imported: 1');
  await expect(page.getByRole('status')).toContainText('1)');
  expect(await page.locator('[onerror]').count()).toBe(0);
  await expect(page.locator('#list li').first()).toContainText('<img src=x onerror=alert(1)>');
});

test('CSV export neutralizes spreadsheet formulas', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('tab', { name: 'Setup' }).click();
  await page.getByLabel('Sites').fill('=HYPERLINK("http://example.com")');
  await page.getByRole('button', { name: 'Save' }).click();
  await page.getByRole('tab', { name: 'Crew' }).click();
  await page.getByLabel('Your name').fill('Alex');
  await page.getByRole('button', { name: 'Begin' }).click();
  await page.getByRole('button', { name: 'Submit' }).click();
  await page.getByRole('tab', { name: 'Manager' }).click();
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: 'Export CSV' }).click(),
  ]);
  const csv = await (await download.createReadStream()).toArray();
  const text = Buffer.concat(csv).toString('utf8');
  expect(text).toContain('"\'=HYPERLINK(""http://example.com"")"');
});
