const { test, expect } = require('./fixtures');

// 1 × 1 px JPEG-like picture: a real PNG, so the browser can decode it.
const PHOTO =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==';

const run = (extra) => ({
  id: 'r1',
  site: 'Entrepôt Lévis',
  checklist: 'Closing round',
  who: 'Zoé',
  started: '2026-12-01T21:40:00.000Z',
  finished: '2026-12-01T22:05:00.000Z',
  notes: 'Back door sticks.\nCalled the locksmith.',
  items: [
    { text: 'Lights off', done: true },
    { text: 'Doors locked', done: true, photo: PHOTO },
    { text: 'Alarm set', done: false },
  ],
  ...extra,
});

/** Opens Manager with these checklists, and records calls to print instead of opening the dialog. */
async function open(page, runs) {
  await page.addInitScript(() => {
    window.prints = [];
    window.print = () =>
      window.prints.push([...document.querySelectorAll('#report img')].every((img) => img.naturalWidth > 0));
  });
  await page.goto('/');
  await page.getByRole('tab', { name: 'Manager' }).click();
  await page.locator('#importFile').setInputFiles({
    name: 'backup.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify({ app: 'fieldcheck', version: 1, runs })),
  });
  await expect(page.getByRole('status')).toContainText('Imported: ');
}

async function print(page, name = 'Print or save as PDF') {
  await page.getByRole('button', { name }).first().click();
  await expect.poll(() => page.evaluate(() => window.prints.length)).toBe(1);
}

test('a checklist prints on its own, with everything the manager needs', async ({ page }) => {
  await open(page, [run()]);
  await expect(page.locator('#report')).toBeHidden();
  await print(page);
  // The photo was ready when the print dialog opened.
  expect(await page.evaluate(() => window.prints)).toEqual([true]);
  await expect(page.locator('#report')).toBeHidden();

  await page.emulateMedia({ media: 'print' });
  const report = page.locator('#report');
  await expect(report).toBeVisible();
  await expect(page.locator('header.bar')).toBeHidden();
  await expect(page.locator('main')).toBeHidden();
  await expect(page.locator('footer')).toBeHidden();
  await expect(report.getByRole('heading', { level: 1 })).toHaveText('Closing round');
  for (const text of ['Entrepôt Lévis', 'Zoé', '2 of 3 done', 'Back door sticks.', 'Called the locksmith.']) {
    await expect(report).toContainText(text);
  }
  await expect(report.locator('.lines li')).toHaveText([
    /Lights off\s*Done$/,
    /Doors locked\s*Photo 1\s*Done$/,
    /Alarm set\s*Not done$/,
  ]);
  await expect(report.locator('figcaption')).toHaveText('Photo 1: Doors locked');
});

test('the file name says which checklist it is, and the page goes back to normal after', async ({ page }) => {
  await open(page, [run({ site: 'North / South: "A"' })]);
  const before = await page.title();
  await print(page);
  // Browsers use the title as the PDF's name; these characters are not allowed in one.
  expect(await page.title()).toMatch(/^North South A - Closing round - 2026-12-01$/);
  await page.locator('#manager h1').click();
  await expect(page).toHaveTitle(before);
  await expect(page.locator('#report')).toBeEmpty();
  // Ctrl+P on the page itself prints the page again.
  await page.emulateMedia({ media: 'print' });
  await expect(page.locator('main')).toBeVisible();
});

test('a phone in dark mode still prints dark text on white', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' });
  await open(page, [run()]);
  await print(page);
  await page.emulateMedia({ media: 'print', colorScheme: 'dark' });
  const colours = await page.evaluate(() => ({
    paper: getComputedStyle(document.body).backgroundColor,
    ink: getComputedStyle(document.querySelector('#report h1')).color,
  }));
  expect(colours).toEqual({ paper: 'rgb(255, 255, 255)', ink: 'rgb(31, 42, 38)' });
});

test('the report is in the language on screen', async ({ page }) => {
  await open(page, [run()]);
  await page.getByRole('button', { name: 'Français' }).click();
  await print(page, 'Imprimer ou enregistrer en PDF');
  await expect(page.locator('#report')).toContainText('2 sur 3 faits');
  await expect(page.locator('#report')).toContainText('Rempli par');
  await expect(page.locator('#report .lines li').last()).toHaveText(/Alarm set\s*Pas fait$/);
});

test('hostile text prints as text, and a photo that cannot be read does not block printing', async ({
  page,
}) => {
  const evil = '<img src=x onerror=alert(1)>';
  await open(page, [
    run({
      site: evil,
      notes: evil,
      items: [{ text: evil, done: true, photo: 'data:image/png;base64,AAAA' }],
    }),
  ]);
  await print(page);
  await expect(page.locator('#report .lines')).toContainText(evil);
  expect(await page.locator('[onerror]').count()).toBe(0);
});

test('an example prints with a line that says it is one', async ({ page }) => {
  await page.addInitScript(() => {
    window.prints = [];
    window.print = () => window.prints.push(true);
  });
  await page.goto('/');
  await page.getByRole('tab', { name: 'Manager' }).click();
  await page.getByRole('button', { name: 'Show me an example' }).click();
  await print(page);
  await expect(page.locator('#report')).toContainText('Example with made-up data');
});

test('a long checklist becomes a PDF of several pages with nothing cut on the right', async ({ page }) => {
  const items = Array.from({ length: 90 }, (_, i) => ({
    text: i === 5 ? 'x'.repeat(400) : 'Item number ' + (i + 1),
    done: i % 3 > 0,
    photo: i < 6 ? PHOTO : null,
  }));
  await open(page, [run({ items })]);
  await print(page);
  const pdf = await page.pdf({ format: 'Letter' });
  expect(pdf.subarray(0, 5).toString()).toBe('%PDF-');
  const pages = pdf.toString('latin1').match(/\/Type\s*\/Page\b/g).length;
  expect(pages).toBeGreaterThan(2);
  expect(pages).toBeLessThan(8);
  await page.emulateMedia({ media: 'print' });
  await page.setViewportSize({ width: 700, height: 900 });
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth),
  ).toBe(0);
});

test('the report carries problems, item notes and the signature', async ({ page }) => {
  await open(page, [
    run({
      signature: PHOTO,
      initials: 'ZT',
      items: [
        { text: 'Lights off', done: true, note: 'One bulb flickers' },
        { text: 'Alarm set', done: false, problem: true, note: 'Keypad is dead' },
      ],
    }),
  ]);
  await print(page);
  await page.emulateMedia({ media: 'print' });
  const report = page.locator('#report');
  await expect(report.locator('.score')).toHaveText('1 of 2 done, 1 problem');
  await expect(report.locator('.lines li').first()).toContainText('One bulb flickers');
  await expect(report.locator('.lines li').last()).toHaveText(
    /Alarm set\s*Keypad is dead\s*Problem\s*Not done$/,
  );
  await expect(report.getByRole('img', { name: 'Signature: Zoé' })).toBeVisible();
  await expect(report.locator('.signed')).toContainText('ZT');
});
