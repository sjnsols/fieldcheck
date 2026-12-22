const { test, expect } = require('./fixtures');

/** Copies the setup link without needing clipboard permissions. */
async function setupLink(page) {
  await page.evaluate(() => {
    navigator.clipboard.writeText = (text) => {
      window.copied = text;
      return Promise.resolve();
    };
  });
  await page.getByRole('button', { name: 'Copy the setup link' }).click();
  await expect(page.getByRole('status')).toHaveText('Link copied. Send it to your crew.');
  return page.evaluate(() => window.copied);
}

test('a first visit explains the app, and ticking the example fills the manager side', async ({ page }) => {
  await page.goto('/');
  await expect(
    page.getByRole('heading', { name: "Your paper checklists, on your crew's phones" }),
  ).toBeVisible();
  await expect(page.locator('#demoCount')).toHaveText('1 of 4 done');
  await page.getByRole('checkbox', { name: 'Floors clear and dry' }).check();
  await expect(page.locator('#demoCount')).toHaveText('2 of 4 done');
  await expect(page.locator('#demoRecord .yes')).toHaveCount(2);
  // The example is only a picture of the app: nothing is stored.
  await page.getByRole('tab', { name: 'Manager' }).click();
  await expect(page.locator('#list')).toContainText('No checklist finished on this device yet');
});

test('the introduction goes away for good once dismissed, and can be opened again', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Got it, hide this' }).click();
  await expect(page.locator('#intro')).toBeHidden();
  await page.reload();
  await expect(page.locator('#intro')).toBeHidden();
  await page.getByRole('button', { name: 'How it works' }).click();
  await expect(page.locator('#intro')).toBeVisible();
});

test('someone who already uses the app does not see the introduction', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('fieldcheck-who', 'Alex'));
  await page.goto('/');
  await expect(page.locator('#intro')).toBeHidden();
  await expect(page.getByRole('heading', { name: 'Start a checklist' })).toBeVisible();
});

test('progress follows the ticks, and the saved record opens in Manager', async ({ page }) => {
  await page.goto('/');
  await page.getByLabel('Your name').fill('Alex');
  await page.getByRole('button', { name: 'Begin' }).click();
  await expect(page.locator('#count')).toHaveText('0 of 4 done');
  await page.getByRole('checkbox', { name: 'Supplies restocked' }).check();
  await expect(page.locator('#count')).toHaveText('1 of 4 done');
  await page.getByRole('button', { name: 'Submit' }).click();
  await page.getByRole('button', { name: 'See it in Manager' }).click();
  await expect(page.locator('#list .badge')).toHaveText('1/4');
});

test('the manager example is labelled, never stored, and gives way to real checklists', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('tab', { name: 'Manager' }).click();
  await expect(page.getByRole('button', { name: 'Export CSV' })).toBeDisabled();
  await page.getByRole('button', { name: 'Show me an example' }).click();
  await expect(page.locator('#exampleNote')).toBeVisible();
  await expect(page.locator('#list .badge:not(.alert)')).toHaveCount(4);
  await expect(page.getByRole('button', { name: 'Export CSV' })).toBeDisabled();
  await page.reload();
  await page.getByRole('tab', { name: 'Manager' }).click();
  await expect(page.locator('#list .badge:not(.alert)')).toHaveCount(0);
});

test('a setup link carries the lists to another phone, only after a yes', async ({ page, browser }) => {
  await page.goto('/');
  await page.getByRole('tab', { name: 'Setup' }).click();
  await page.getByLabel('Sites', { exact: true }).fill('Entrepôt Lévis');
  await page.getByRole('button', { name: 'Copy the setup link' }).click();
  await expect(page.getByRole('status')).toContainText('Save your changes first');
  await page.getByRole('button', { name: 'Save', exact: true }).click();
  const link = await setupLink(page);

  const other = await (await browser.newContext()).newPage();
  await other.goto(link);
  await expect(other.locator('#offerText')).toContainText('1 site and 2 checklists');
  await expect(other.locator('#site option')).toHaveCount(3);
  expect(other.url()).not.toContain('setup=');
  await other.getByRole('button', { name: 'Use this setup' }).click();
  await expect(other.locator('#site option')).toHaveText(['Entrepôt Lévis']);

  // The same link pasted in Setup, for a phone where the app is on the home screen.
  await other.getByRole('tab', { name: 'Setup' }).click();
  await other.getByLabel('Received a setup link? Paste it here').fill(`Here it is: ${link}.`);
  await other.getByRole('button', { name: 'Open it' }).click();
  await other.getByRole('button', { name: 'No, keep mine' }).click();
  await expect(other.locator('#offer')).toBeHidden();
});

test('a broken or hostile setup link changes nothing', async ({ page }) => {
  const pack = (value) => Buffer.from(JSON.stringify(value)).toString('base64url');
  for (const code of ['', '%%%', 'abc', pack({ sites: 5 }), pack({ sites: 'A', tpl: 'x'.repeat(7000) })]) {
    await page.goto('/#setup=' + code);
    await page.reload();
    await page.goto('about:blank');
    await page.goto('/#setup=' + code);
    await expect(page.getByRole('status')).toContainText('setup link is incomplete');
    await expect(page.locator('#site option')).toHaveCount(3);
  }
  const evil = '<img src=x onerror=alert(1)>';
  await page.goto('about:blank');
  await page.goto('/#setup=' + pack({ sites: evil, tpl: evil + '\n' + evil }));
  await page.getByRole('button', { name: 'Use this setup' }).click();
  await expect(page.locator('#site option')).toHaveText([evil]);
  await expect(page.locator('[onerror]')).toHaveCount(0);
});

test('a link that arrives during a checklist leaves the checklist alone', async ({ page }) => {
  await page.goto('/');
  await page.getByLabel('Your name').fill('Alex');
  await page.getByRole('button', { name: 'Begin' }).click();
  await page.getByRole('checkbox', { name: 'Supplies restocked' }).check();
  const code = Buffer.from(JSON.stringify({ sites: 'A', tpl: 'L\nitem' })).toString('base64url');
  await page.evaluate((hash) => {
    location.hash = hash;
  }, '#setup=' + code);
  await page.getByRole('button', { name: 'Use this setup' }).click();
  await expect(page.getByRole('status')).toContainText('your next checklist');
  await expect(page.getByRole('checkbox', { name: 'Supplies restocked' })).toBeChecked();
});

for (const width of [360, 1280]) {
  test(`every tab fits ${width} px in English and French`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.goto('/');
    for (const language of ['en', 'fr']) {
      if (language === 'fr') await page.locator('#lang').click();
      for (const tab of await page.getByRole('tab').all()) {
        await tab.click();
        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
        );
        expect(overflow).toBe(0);
      }
    }
  });
}

test('the app opens with no signal, Excel reader and fonts included', async ({ page, context }) => {
  await page.goto('/');
  await page.evaluate(() => navigator.serviceWorker.ready);
  await expect
    .poll(() =>
      page.evaluate(async () => {
        const [name] = await caches.keys();
        return name ? (await (await caches.open(name)).keys()).length : 0;
      }),
    )
    .toBe(12);
  await context.setOffline(true);
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Start a checklist' })).toBeVisible();
  expect(await page.evaluate(() => import('./xlsx.js').then((m) => typeof m.readWorkbook))).toBe('function');
});

test('opening a pasted link never throws away unsaved setup changes', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('tab', { name: 'Setup' }).click();
  await page.getByLabel('Sites', { exact: true }).fill('Half typed');
  await page.getByLabel('Received a setup link? Paste it here').fill('x#setup=abc');
  await page.getByRole('button', { name: 'Open it' }).click();
  await expect(page.getByRole('status')).toContainText('Save your changes first');
  await expect(page.getByLabel('Sites', { exact: true })).toHaveValue('Half typed');
});

test('a device that only imported backups is not treated as new', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('tab', { name: 'Manager' }).click();
  const run = {
    id: 'r1',
    site: 'Depot',
    checklist: 'Close',
    who: 'Sam',
    finished: '2026-12-01T10:00:00.000Z',
    items: [{ text: 'Lights off', done: true }],
  };
  await page.locator('#importFile').setInputFiles({
    name: 'backup.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify({ app: 'fieldcheck', version: 1, runs: [run] })),
  });
  await expect(page.getByRole('status')).toHaveText('Imported: 1');
  await page.reload();
  await expect(page.locator('#intro')).toBeHidden();
});
