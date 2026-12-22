const { test, expect } = require('./fixtures');

async function noOverflow(page) {
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBe(0);
}

async function startChecklist(page) {
  await page.getByLabel('Your name').fill('Alex');
  await page.getByRole('button', { name: 'Begin' }).click();
}

async function importBackup(page, backup) {
  await page.getByRole('tab', { name: 'Manager' }).click();
  await page.locator('#importFile').setInputFiles({
    name: 'backup.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify(backup)),
  });
}

const run = (extra) => ({
  id: 'r1',
  site: 'Depot',
  checklist: 'Close',
  who: 'Sam',
  finished: '2026-12-01T10:00:00.000Z',
  items: [{ text: 'Lights off', done: true }],
  ...extra,
});

test('loads in English and French without overflow', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Start a checklist' })).toBeVisible();
  await noOverflow(page);
  await page.getByRole('button', { name: 'Français' }).click();
  await expect(page.getByRole('heading', { name: 'Commencer une liste' })).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('lang', 'fr');
  await noOverflow(page);
});

test('fits a 360 px screen while a checklist is open', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto('/');
  await startChecklist(page);
  await noOverflow(page);
});

test('a crew fills a checklist and the manager sees it', async ({ page }) => {
  await page.goto('/');
  await startChecklist(page);
  await page.getByRole('checkbox', { name: 'Lights and alarms checked' }).check();
  await page.getByRole('button', { name: 'Submit' }).click();
  await expect(page.getByText('Saved. You can close the app')).toBeVisible();

  await page.getByRole('tab', { name: 'Manager' }).click();
  await expect(page.locator('#list > li').first()).toContainText('Head office');
  await expect(page.locator('#list .badge').first()).toHaveText('1/4');
});

test('an item marked * says so in words and cannot be submitted done without a photo', async ({ page }) => {
  await page.goto('/');
  await startChecklist(page);
  const item = page.getByRole('checkbox', { name: 'Entrance photographed (photo required)' });
  await item.check();
  await page.getByRole('button', { name: 'Submit' }).click();
  await expect(page.getByRole('status')).toHaveText('This item needs a photo: Entrance photographed');
  await expect(page.locator('#run')).toBeVisible();
});

test('status messages are translated', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Français' }).click();
  await page.getByLabel('Votre nom').fill('Alex');
  await page.getByRole('button', { name: 'Commencer' }).click();
  // The sample checklists keep the language of the first visit (English here).
  await page.getByRole('checkbox', { name: 'Entrance photographed (photo obligatoire)' }).check();
  await page.getByRole('button', { name: 'Envoyer' }).click();
  await expect(page.getByRole('status')).toContainText('Cet élément exige une photo');
});

test('photo buttons are reachable with the keyboard and follow the language', async ({ page }) => {
  await page.goto('/');
  await startChecklist(page);
  const photo = page.getByRole('button', { name: 'Photo: Lights and alarms checked' });
  await page.getByRole('checkbox', { name: 'Lights and alarms checked' }).focus();
  await page.keyboard.press('Tab');
  await expect(photo).toBeFocused();
  await page.getByRole('button', { name: 'Français' }).click();
  await expect(
    page.getByRole('checkbox', { name: 'Entrance photographed (photo obligatoire)' }),
  ).toBeVisible();
});

test('the backup import button is reachable with the keyboard', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('tab', { name: 'Manager' }).click();
  await page.getByRole('button', { name: 'Export backup' }).focus();
  await page.keyboard.press('Tab');
  await expect(page.locator('#importFile')).toBeFocused();
});

test('an unreadable photo shows a message', async ({ page }) => {
  await page.goto('/');
  await startChecklist(page);
  await page.locator('input[data-item="Lights and alarms checked"]').setInputFiles({
    name: 'broken.jpg',
    mimeType: 'image/jpeg',
    buffer: Buffer.from('not an image'),
  });
  await expect(page.getByRole('status')).toHaveText('That photo could not be read. Try another one.');
});

test('cancel needs two taps', async ({ page }) => {
  await page.goto('/');
  await startChecklist(page);
  const cancel = page.locator('#cancel');
  await cancel.click();
  await expect(cancel).toHaveText('Tap again to discard');
  await expect(page.locator('#run')).toBeVisible();
  await cancel.click();
  await expect(page.locator('#start')).toBeVisible();
  await expect(cancel).toHaveText('Cancel');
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
  await importBackup(page, {
    app: 'fieldcheck',
    version: 1,
    runs: [
      run({
        id: 'evil',
        site: '<img src=x onerror=alert(1)>',
        items: [{ text: 'a', done: true, photo: 'x" onerror="alert(1)' }],
      }),
      { id: 'broken', site: 'S' },
      run({ id: 'not-iso', finished: 'Dec 1 2026' }),
    ],
  });
  await expect(page.getByRole('status')).toHaveText('Imported: 1 (skipped, not valid: 2)');
  expect(await page.locator('[onerror]').count()).toBe(0);
  await expect(page.locator('#list li').first()).toContainText('<img src=x onerror=alert(1)>');
});

test('a backup made by the app imports in full, long notes included', async ({ page }) => {
  await page.goto('/');
  const notes = 'n'.repeat(6000);
  await importBackup(page, { app: 'fieldcheck', version: 1, runs: [run({ notes, site: 's'.repeat(300) })] });
  await expect(page.getByRole('status')).toHaveText('Imported: 1');
  await page.locator('#list summary').first().click();
  await expect(page.locator('#list details p').first()).toHaveText(notes);
});

test('CSV export neutralizes spreadsheet formulas', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('tab', { name: 'Setup' }).click();
  await page.getByLabel('Sites').fill('=HYPERLINK("http://example.com")');
  await page.getByRole('button', { name: 'Save' }).click();
  await page.getByRole('tab', { name: 'Crew' }).click();
  await startChecklist(page);
  await page.getByRole('button', { name: 'Submit' }).click();
  await page.getByRole('tab', { name: 'Manager' }).click();
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: 'Export CSV' }).click(),
  ]);
  const chunks = await (await download.createReadStream()).toArray();
  const text = Buffer.concat(chunks).toString('utf8');
  expect(text.startsWith('\ufeff')).toBe(true);
  expect(text).toContain('"\'=HYPERLINK(""http://example.com"")"');
});

test('footer links to SJN Solutions in both languages', async ({ page }) => {
  await page.goto('/');
  const link = page.locator('footer a');
  await expect(link).toHaveText('Made by SJN Solutions');
  await expect(link).toHaveAttribute('href', /^https:\/\/sjnsols\.com\/\?utm_source=fieldcheck/);
  await page.getByRole('button', { name: 'FR' }).click();
  await expect(link).toHaveText('Une application de Solutions SJN');
});
