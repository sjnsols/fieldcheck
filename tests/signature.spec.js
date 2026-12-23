const { test, expect } = require('./fixtures');

async function start(page) {
  await page.goto('/');
  await page.getByLabel('Your name').fill('Alex');
  await page.getByRole('button', { name: 'Begin' }).click();
}

/** Draws a line on the signature box, from and to are fractions of its width. */
async function draw(page, from, to) {
  const pad = page.locator('#pad');
  await pad.scrollIntoViewIfNeeded();
  const box = await pad.boundingBox();
  const y = box.y + box.height / 2;
  await page.mouse.move(box.x + box.width * from, y);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width * ((from + to) / 2), y - 20, { steps: 4 });
  await page.mouse.move(box.x + box.width * to, y, { steps: 4 });
  await page.mouse.up();
}

async function saveSetup(page, lists) {
  await page.goto('/');
  await page.getByRole('tab', { name: 'Setup' }).click();
  await page.getByLabel('Checklists', { exact: true }).fill(lists);
  await page.getByRole('button', { name: 'Save', exact: true }).click();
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

async function exportFile(page, button) {
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: button }).click(),
  ]);
  return Buffer.concat(await (await download.createReadStream()).toArray()).toString('utf8');
}

const run = (id, extra) => ({
  id,
  site: 'Depot',
  checklist: 'Close',
  who: 'Sam',
  finished: '2026-12-01T10:00:00.000Z',
  items: [{ text: 'Lights off', done: true }],
  ...extra,
});
const PNG = 'data:image/png;base64,iVBORw0KGgo=';

test('a drawn signature is saved with the checklist and shown to the manager', async ({ page }) => {
  await start(page);
  await expect(page.locator('#padHint')).toBeVisible();
  await draw(page, 0.2, 0.8);
  await expect(page.locator('#padHint')).toBeHidden();
  await page.getByRole('button', { name: 'Submit' }).click();
  await page.getByRole('button', { name: 'See it in Manager' }).click();
  await page.locator('#list summary').click();
  const signature = page.getByRole('img', { name: 'Signature: Alex' });
  await expect(signature).toBeVisible();
  // The picture has ink on it, on its own light paper, so it reads in dark mode and in print.
  const colours = await signature.evaluate(async (img) => {
    await img.decode();
    const canvas = document.createElement('canvas');
    canvas.width = img.naturalWidth;
    canvas.height = img.naturalHeight;
    const context = canvas.getContext('2d');
    context.drawImage(img, 0, 0);
    const { data } = context.getImageData(0, 0, canvas.width, canvas.height);
    let dark = 0;
    for (let i = 0; i < data.length; i += 4) if (data[i] < 90) dark += 1;
    return { dark, corner: [...data.slice(0, 4)] };
  });
  expect(colours.dark).toBeGreaterThan(300);
  expect(colours.corner).toEqual([255, 255, 255, 255]);
});

test('typed initials work without drawing, from the keyboard', async ({ page }) => {
  await start(page);
  await page.getByLabel('Or type your initials').fill('AÉ');
  await page.getByRole('button', { name: 'Submit' }).click();
  await page.getByRole('button', { name: 'See it in Manager' }).click();
  await page.locator('#list summary').click();
  await expect(page.locator('#list .signed')).toContainText('AÉ');
});

test('signing is optional, unless the checklist name starts with *', async ({ page }) => {
  await start(page);
  await expect(page.locator('.sign legend')).toHaveText('Signature (optional)');
  await page.getByRole('button', { name: 'Submit' }).click();
  await expect(page.locator('#done')).toBeVisible();

  await saveSetup(page, '*Closing round\nLights off');
  await expect(page.locator('#preview h2')).toHaveText('Closing round (signature required)');
  await page.getByRole('tab', { name: 'Crew' }).click();
  await expect(page.locator('#tpl option')).toHaveText('Closing round');
  await page.getByRole('button', { name: 'Begin' }).click();
  await expect(page.getByRole('heading', { name: 'Closing round' })).toBeVisible();
  await expect(page.locator('.sign legend')).toHaveText('Signature (required)');
  await page.getByRole('button', { name: 'Submit' }).click();
  await expect(page.getByRole('status')).toHaveText('Sign this checklist, or type your initials.');
  await expect(page.locator('#run')).toBeVisible();
  await draw(page, 0.2, 0.8);
  await page.getByRole('button', { name: 'Submit' }).click();
  await expect(page.locator('#done')).toBeVisible();
});

test('a stray tap is not a signature, and Clear empties the box', async ({ page }) => {
  await saveSetup(page, '*Closing round\nLights off');
  await page.getByRole('tab', { name: 'Crew' }).click();
  await page.getByLabel('Your name').fill('Alex');
  await page.getByRole('button', { name: 'Begin' }).click();
  await page.locator('#pad').click();
  await page.getByRole('button', { name: 'Submit' }).click();
  await expect(page.getByRole('status')).toContainText('Sign this checklist');
  await draw(page, 0.2, 0.8);
  await page.getByRole('button', { name: 'Clear' }).click();
  await expect(page.locator('#padHint')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Clear' })).toBeHidden();
  await page.getByRole('button', { name: 'Submit' }).click();
  await expect(page.locator('#run')).toBeVisible();
});

test('the next checklist starts with an empty signature', async ({ page }) => {
  await start(page);
  await draw(page, 0.2, 0.8);
  await page.getByLabel('Or type your initials').fill('AB');
  await page.getByRole('button', { name: 'Submit' }).click();
  await page.getByRole('button', { name: 'Begin' }).click();
  await expect(page.locator('#padHint')).toBeVisible();
  await expect(page.getByLabel('Or type your initials')).toHaveValue('');
  await page.getByRole('button', { name: 'Submit' }).click();
  await page.getByRole('button', { name: 'See it in Manager' }).click();
  await expect(page.locator('#list > li')).toHaveCount(2);
  await expect(page.locator('#list .signed')).toHaveCount(1);
});

test('turning the phone keeps the drawing', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await start(page);
  await draw(page, 0.2, 0.8);
  await page.setViewportSize({ width: 844, height: 390 });
  const ink = await page.locator('#pad').evaluate((canvas) => {
    const { data } = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height);
    return data.some((value, i) => i % 4 === 0 && value < 90);
  });
  expect(ink).toBe(true);
});

test('checklists saved before this version still open, without a signature', async ({ page }) => {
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
              items: [{ text: 'Portes verrouillées', needPhoto: false, done: true, photo: null }],
              notes: '',
              finished: '2026-12-01T10:00:00.000Z',
            });
          write.onsuccess = () => resolve(undefined);
          write.onerror = () => reject(write.error);
        };
      }),
  );
  await page.reload();
  await page.getByRole('tab', { name: 'Manager' }).click();
  await page.locator('#list summary').click();
  await expect(page.locator('#list > li')).toContainText('Portes verrouillées');
  await expect(page.locator('#list .signed')).toHaveCount(0);
  expect(await exportFile(page, 'Export CSV')).toMatch(/"yes","no","","no","","no",""$/);
});

test('signatures survive a backup, and only real pictures are kept', async ({ page }) => {
  await importRuns(page, [
    run('good', { signature: PNG, initials: 'SB' }),
    run('evil', { signature: 'x" onerror="alert(1)', initials: '<b>S</b>' }),
    run('odd', { signature: { a: 1 }, initials: 7 }),
  ]);
  await expect(page.getByRole('status')).toHaveText('Imported: 3');
  expect(await page.locator('[onerror], #list b b').count()).toBe(0);
  const { runs } = JSON.parse(await exportFile(page, 'Export backup'));
  const byId = (id) => runs.find((r) => r.id === id);
  expect(byId('good')).toMatchObject({ signature: PNG, initials: 'SB' });
  expect(byId('evil')).toMatchObject({ signature: null, initials: '<b>S</b>' });
  expect(byId('odd')).toMatchObject({ signature: null, initials: '' });
});

test('the CSV says who signed, with initials safe for a spreadsheet', async ({ page }) => {
  await importRuns(page, [run('a', { signature: null, initials: '=A1' })]);
  const lines = (await exportFile(page, 'Export CSV')).split('\r\n');
  expect(lines[0]).toBe(
    '\ufefffinished,site,checklist,crew,item,done,photo,notes,problem,item note,signed,initials',
  );
  expect(lines[1]).toMatch(/"yes","'=A1"$/);
});

test('the signature box is translated and fits a 360 px screen', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await start(page);
  await page.getByRole('button', { name: 'Français' }).click();
  await expect(page.getByLabel('Ou tapez vos initiales')).toBeVisible();
  await expect(page.locator('#padHint')).toHaveText('Signez ici');
  const box = await page.locator('#pad').boundingBox();
  expect(box.x + box.width).toBeLessThanOrEqual(340);
  expect(box.height).toBeGreaterThan(110);
});
