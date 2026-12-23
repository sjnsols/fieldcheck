const { test, expect } = require('./fixtures');

async function start(page) {
  await page.goto('/');
  await page.getByLabel('Your name').fill('Alex');
  await page.getByRole('button', { name: 'Begin' }).click();
}

async function importRuns(page, runs) {
  await page.goto('/');
  await page.getByRole('tab', { name: 'Manager' }).click();
  await page.locator('#importFile').setInputFiles({
    name: 'backup.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify({ app: 'fieldcheck', version: 1, runs })),
  });
  await expect(page.getByRole('status')).toContainText('Imported: ');
}

const run = (id, items, extra) => ({
  id,
  site: 'Depot',
  checklist: 'Close',
  who: 'Sam',
  finished: '2026-12-01T10:00:00.000Z',
  items,
  ...extra,
});

const readDownload = async (download) =>
  Buffer.concat(await (await download.createReadStream()).toArray()).toString('utf8');

async function exportFile(page, button) {
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: button }).click(),
  ]);
  return readDownload(download);
}

test('a problem reported on an item comes first for the manager, with its note', async ({ page }) => {
  await start(page);
  await page.getByRole('checkbox', { name: 'Lights and alarms checked' }).check();
  await page.getByRole('button', { name: 'Problem: Supplies restocked' }).click();
  await page.getByLabel('What is wrong?').fill('No paper towels left');
  await page.getByRole('button', { name: 'Submit' }).click();

  await page.getByRole('button', { name: 'See it in Manager' }).click();
  const problem = page.locator('#problems li');
  await expect(problem).toHaveCount(1);
  await expect(problem).toContainText('Supplies restocked');
  await expect(problem).toContainText('No paper towels left');
  await expect(problem).toContainText('Head office');
  await expect(problem).toContainText('Alex');
  await expect(page.locator('#list .badge').first()).toHaveText('1 problem');
  await page.locator('#list summary').click();
  // Fourth on the checklist, first in the record.
  await expect(page.locator('#list .results li').first()).toContainText('Supplies restocked');
  await expect(page.locator('#list .results li').first()).toContainText('No paper towels left');
});

test('a note without a problem stays with its item and is not listed as a problem', async ({ page }) => {
  await start(page);
  await page.getByRole('button', { name: 'Note: Floors clear and dry' }).click();
  await expect(page.getByLabel('Note: Floors clear and dry').and(page.locator('textarea'))).toBeFocused();
  await page.keyboard.type('Mopped twice');
  await page.getByRole('button', { name: 'Submit' }).click();
  await page.getByRole('button', { name: 'See it in Manager' }).click();
  await expect(page.locator('#problemsCard')).toBeHidden();
  await page.locator('#list summary').click();
  await expect(page.locator('#list .results li').nth(1)).toContainText('Mopped twice');
});

test('a problem needs a few words or a photo', async ({ page }) => {
  await start(page);
  await page.getByRole('button', { name: 'Problem: Supplies restocked' }).click();
  await page.getByRole('button', { name: 'Submit' }).click();
  await expect(page.getByRole('status')).toHaveText('Say what is wrong, or take a photo: Supplies restocked');
  await expect(page.locator('#items textarea').last()).toBeFocused();
  await page.locator('input[data-item="Supplies restocked"]').setInputFiles('public/icon.svg');
  await expect(page.locator('#items .thumb')).toBeVisible();
  await page.getByRole('button', { name: 'Submit' }).click();
  await expect(page.locator('#done')).toBeVisible();
});

test('taking a problem back keeps what was typed, as a note', async ({ page }) => {
  await start(page);
  const button = page.getByRole('button', { name: 'Problem: Supplies restocked' });
  await button.click();
  await expect(button).toHaveAttribute('aria-pressed', 'true');
  await page.getByLabel('What is wrong?').fill('Found them in the closet');
  await button.click();
  await expect(button).toHaveAttribute('aria-pressed', 'false');
  await expect(page.locator('#items textarea').last()).toHaveValue('Found them in the closet');
  await expect(page.locator('#items textarea').last()).toBeVisible();
});

test('checklists saved before this version still open, and say nothing about problems', async ({ page }) => {
  // Written straight to the database, exactly as version 1.3.0 stored it.
  await page.goto('/');
  await page.evaluate(
    () =>
      new Promise((resolve, reject) => {
        const open = indexedDB.open('fieldcheck', 1);
        open.onerror = () => reject(open.error);
        open.onsuccess = () => {
          const write = open.result
            .transaction('runs', 'readwrite')
            .objectStore('runs')
            .put({
              id: 'old1',
              site: 'Entrepôt Lévis',
              checklist: 'Fermeture',
              who: 'Zoé',
              started: '2026-12-01T09:00:00.000Z',
              items: [
                { text: 'Portes verrouillées', needPhoto: false, done: true, photo: null },
                { text: 'Lumières éteintes', needPhoto: false, done: false, photo: null },
              ],
              notes: 'Rien à signaler',
              finished: '2026-12-01T10:00:00.000Z',
            });
          write.onsuccess = () => resolve(undefined);
          write.onerror = () => reject(write.error);
        };
      }),
  );
  await page.reload();
  await page.getByRole('tab', { name: 'Manager' }).click();
  await expect(page.locator('#list > li')).toContainText('Entrepôt Lévis');
  await expect(page.locator('#list .badge')).toHaveText(['1/2']);
  await expect(page.locator('#problemsCard')).toBeHidden();
  await page.locator('#list summary').click();
  await expect(page.locator('#list .results li')).toHaveCount(2);
  const csv = await exportFile(page, 'Export CSV');
  expect(csv).toContain('"Portes verrouillées","yes","no","Rien à signaler","no","","no",""');
});

test('problems and notes survive a backup, and hostile ones stay text', async ({ page }) => {
  const evil = '<img src=x onerror=alert(1)>';
  await importRuns(page, [
    run('a', [{ text: 'Door', done: false, problem: true, note: evil }]),
    run('b', [{ text: 'Lamp', done: true, problem: 'yes', note: 5 }]),
    run('c', [{ text: 'Sink', done: true, note: 'x'.repeat(10001) }]),
  ]);
  // Anything but true is not a problem, and a note that is not text is dropped, not the checklist.
  await expect(page.getByRole('status')).toHaveText('Imported: 3');
  await expect(page.locator('#problems li')).toHaveCount(1);
  await expect(page.locator('#problems')).toContainText(evil);
  expect(await page.locator('[onerror]').count()).toBe(0);
  const backup = JSON.parse(await exportFile(page, 'Export backup'));
  expect(backup.version).toBe(1);
  expect(backup.runs.find((r) => r.id === 'a').items[0]).toMatchObject({ problem: true, note: evil });
  expect(backup.runs.find((r) => r.id === 'b').items[0]).toMatchObject({ problem: false, note: '' });
});

test('the CSV adds problems and notes at the end, formulas neutralized', async ({ page }) => {
  await importRuns(page, [run('a', [{ text: 'Door', done: false, problem: true, note: '=1+1' }])]);
  const lines = (await exportFile(page, 'Export CSV')).split('\r\n');
  expect(lines[0]).toBe(
    '\ufefffinished,site,checklist,crew,item,done,photo,notes,problem,item note,signed,initials',
  );
  expect(lines[1]).toMatch(/"Door","no","no","","yes","'=1\+1","no",""$/);
});

test('the problem list follows the filters and shows the newest first, five at a time', async ({ page }) => {
  const runs = Array.from({ length: 7 }, (_, i) =>
    run('r' + i, [{ text: 'Item ' + i, done: false, problem: true, note: 'n' }], {
      site: i === 0 ? 'Other site' : 'Depot',
      finished: `2026-12-0${i + 1}T10:00:00.000Z`,
    }),
  );
  await importRuns(page, runs);
  await expect(page.locator('#problems li')).toHaveCount(5);
  await expect(page.locator('#problems li').first()).toContainText('Item 6');
  await page.getByRole('button', { name: 'Show all 7' }).click();
  await expect(page.locator('#problems li')).toHaveCount(7);
  await page.locator('#fSite').selectOption('Other site');
  await expect(page.locator('#problems li')).toHaveText([/Item 0/]);
  await expect(page.locator('#stats')).toContainText('Problems');
});

test('problem buttons follow the language', async ({ page }) => {
  await start(page);
  await page.getByRole('button', { name: 'Problem: Supplies restocked' }).click();
  await page.getByRole('button', { name: 'Français' }).click();
  await expect(page.getByRole('button', { name: 'Problème : Supplies restocked' })).toBeVisible();
  await expect(page.getByLabel("Qu'est-ce qui ne va pas?")).toBeVisible();
  await page.getByRole('button', { name: 'Envoyer' }).click();
  await expect(page.getByRole('status')).toContainText('Dites ce qui ne va pas');
});

for (const width of [360, 1280]) {
  test(`reporting and reading a problem fits ${width} px, long words included`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    const overflow = () =>
      page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    await start(page);
    await page.getByRole('button', { name: 'Français' }).click();
    await page.getByRole('button', { name: 'Problème : Supplies restocked' }).click();
    await page.getByLabel("Qu'est-ce qui ne va pas?").fill('é'.repeat(300));
    expect(await overflow()).toBe(0);
    await page.getByRole('button', { name: 'Envoyer' }).click();
    await page.getByRole('button', { name: 'Voir dans Gestion' }).click();
    await page.locator('#list summary').click();
    expect(await overflow()).toBe(0);
    // The two dates share a row on a phone, inside the page's margins.
    const to = await page.locator('#fTo').boundingBox();
    expect(to.x + to.width).toBeLessThanOrEqual(width - 20);
  });
}
