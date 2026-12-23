const { test, expect } = require('./fixtures');
const { xlsx, zip } = require('./xlsx-file');

async function openSetup(page) {
  await page.goto('/');
  await page.getByRole('tab', { name: 'Setup' }).click();
}

async function importCsv(page, buffer, name = 'setup.csv') {
  await page.locator('#csvFile').setInputFiles({ name, mimeType: 'text/csv', buffer });
}

const utf8 = (text) => Buffer.from(text, 'utf8');

test('a CSV fills the sites and checklists, and Save makes them usable', async ({ page }) => {
  await openSetup(page);
  await importCsv(
    page,
    utf8(
      [
        'site,checklist,item,photo',
        'Depot North,,,',
        '"Tower 2, lobby",,,',
        ',Closing round,Lights off,no',
        ',Closing round,"Doors locked, alarm set",yes',
        ',Spill check,Floor dry,',
      ].join('\n'),
    ),
  );
  await expect(page.getByRole('status')).toHaveText(
    'Loaded from the file: 2 sites and 2 checklists. Check them, then Save.',
  );
  await expect(page.getByLabel('Sites', { exact: true })).toHaveValue('Depot North\nTower 2, lobby');
  await expect(page.getByLabel('Checklists', { exact: true })).toHaveValue(
    'Closing round\nLights off\n*Doors locked, alarm set\n\nSpill check\nFloor dry',
  );

  await page.getByRole('button', { name: 'Save' }).click();
  await page.getByRole('tab', { name: 'Crew' }).click();
  await page.locator('#site').selectOption('Tower 2, lobby');
  await page.getByLabel('Your name').fill('Alex');
  await page.getByRole('button', { name: 'Begin' }).click();
  await expect(page.getByRole('heading', { name: 'Closing round' })).toBeVisible();
  await expect(
    page.getByRole('checkbox', { name: 'Doors locked, alarm set (photo required)' }),
  ).toBeVisible();
});

test('nothing is stored until Save', async ({ page }) => {
  await openSetup(page);
  await importCsv(page, utf8('site\nSomewhere new'));
  await expect(page.getByLabel('Sites', { exact: true })).toHaveValue('Somewhere new');
  await expect(page.getByRole('status')).toHaveText('Loaded from the file: 1 site. Check them, then Save.');
  await page.reload();
  await page.getByRole('tab', { name: 'Setup' }).click();
  await expect(page.getByLabel('Sites', { exact: true })).toHaveValue(
    'Head office\nWarehouse A\nClient site 12',
  );
});

test('a French Excel file (semicolons, Windows-1252) keeps its accents', async ({ page }) => {
  await openSetup(page);
  const text = ['Site;Liste;Élément;Photo', 'Entrepôt Lévis;;;', ';Vérification;Extincteurs vérifiés;oui'];
  await importCsv(page, Buffer.from(text.join('\r\n'), 'latin1'));
  await expect(page.getByLabel('Sites', { exact: true })).toHaveValue('Entrepôt Lévis');
  await expect(page.getByLabel('Checklists', { exact: true })).toHaveValue(
    'Vérification\n*Extincteurs vérifiés',
  );
  await expect(page.getByRole('status')).toHaveText(
    'Loaded from the file: 1 site and 1 checklist. Check them, then Save.',
  );

  // Characters only Windows-1252 has (’ = 0x92, œ = 0x9c), common in Québec French.
  const cp1252 = Buffer.concat([
    Buffer.from('liste;élément\r\nC', 'latin1'),
    Buffer.from([0x9c]),
    Buffer.from('ur;Porte d', 'latin1'),
    Buffer.from([0x92]),
    Buffer.from('entrée fermée', 'latin1'),
  ]);
  await importCsv(page, cp1252);
  await expect(page.getByLabel('Checklists', { exact: true })).toHaveValue('Cœur\nPorte d’entrée fermée');
});

test('UTF-8 with a byte-order mark, UTF-16 tab-separated text and Mac line endings all import', async ({
  page,
}) => {
  await openSetup(page);
  await importCsv(page, utf8('\ufeffsite,checklist,item\rQuébec,,\r,Ouverture,Café prêt'));
  await expect(page.getByLabel('Sites', { exact: true })).toHaveValue('Québec');
  await expect(page.getByLabel('Checklists', { exact: true })).toHaveValue('Ouverture\nCafé prêt');

  const utf16 = Buffer.concat([
    Buffer.from([0xff, 0xfe]),
    Buffer.from('site\tchecklist\titem\r\nMontréal\t\t\r\n\tRonde\tPorte fermée', 'utf16le'),
  ]);
  await importCsv(page, utf16, 'setup.txt');
  await expect(page.getByLabel('Sites', { exact: true })).toHaveValue('Montréal');
  await expect(page.getByLabel('Checklists', { exact: true })).toHaveValue('Ronde\nPorte fermée');
});

test('a blank checklist cell continues the one above, and * still asks for a photo', async ({ page }) => {
  await openSetup(page);
  await importCsv(
    page,
    utf8(
      [
        'Checklist,Item,Notes',
        'Opening,Unlock doors,first',
        ',*Entrance photographed,',
        ',"Two',
        'lines",',
        'Opening,  ,blank item skipped',
      ].join('\n'),
    ),
  );
  await expect(page.getByLabel('Checklists', { exact: true })).toHaveValue(
    'Opening\nUnlock doors\n*Entrance photographed\nTwo lines',
  );
  // No site column: the sites box is left as it was.
  await expect(page.getByLabel('Sites', { exact: true })).toHaveValue(
    'Head office\nWarehouse A\nClient site 12',
  );
});

test('a file without the expected columns is refused with a clear message', async ({ page }) => {
  await openSetup(page);
  await importCsv(page, utf8('name,address\nBob,1 Main St'));
  await expect(page.getByRole('status')).toHaveText(
    'That file needs a header row with the columns site, checklist and item. The sample CSV shows the layout.',
  );
  await importCsv(page, Buffer.alloc(0));
  await expect(page.getByRole('status')).toContainText('needs a header row');
  await importCsv(page, utf8('site,item\nDepot,Lights off'));
  await expect(page.getByRole('status')).toContainText('needs a header row');
  await importCsv(page, utf8('site,checklist,item\n,,\n'));
  await expect(page.getByRole('status')).toHaveText('No sites or checklist items were found in that file.');
  await expect(page.getByLabel('Sites', { exact: true })).toHaveValue(
    'Head office\nWarehouse A\nClient site 12',
  );
});

test('files that are too large or too long are refused', async ({ page }) => {
  await openSetup(page);
  await importCsv(page, Buffer.alloc(1024 * 1024 + 1, 'a'));
  await expect(page.getByRole('status')).toHaveText('That file is too large (1 MB or 5,000 rows at most).');
  await importCsv(page, utf8('site\n' + 'x\n'.repeat(5001)));
  await expect(page.getByRole('status')).toHaveText('That file is too large (1 MB or 5,000 rows at most).');
  await expect(page.getByLabel('Sites', { exact: true })).toHaveValue(
    'Head office\nWarehouse A\nClient site 12',
  );
  // Exactly 5,000 rows is still accepted.
  await importCsv(page, utf8('site\n' + Array.from({ length: 5000 }, (_, i) => 'Site ' + i).join('\n')));
  await expect(page.getByRole('status')).toHaveText(
    'Loaded from the file: 5000 sites. Check them, then Save.',
  );
});

test('the last file chosen wins, even when an earlier one takes longer to read', async ({ page }) => {
  await page.addInitScript(() => {
    const read = File.prototype.arrayBuffer;
    File.prototype.arrayBuffer = async function () {
      if (this.name === 'slow.csv') await new Promise((done) => setTimeout(done, 500));
      const buffer = await read.call(this);
      if (this.name === 'slow.csv') window.slowRead = true;
      return buffer;
    };
  });
  await openSetup(page);
  await importCsv(page, utf8('site\nOld site'), 'slow.csv');
  await importCsv(page, utf8('site\nNew site'), 'quick.csv');
  await expect(page.getByLabel('Sites', { exact: true })).toHaveValue('New site');
  await expect.poll(() => page.evaluate(() => window.slowRead)).toBe(true);
  await page.waitForTimeout(100);
  await expect(page.getByLabel('Sites', { exact: true })).toHaveValue('New site');
});

test('hostile cell values stay plain text', async ({ page }) => {
  await openSetup(page);
  const evil = '<img src=x onerror=alert(1)>';
  await importCsv(page, utf8(`site,checklist,item\n"${evil}",,\n,"${evil}","${'y'.repeat(900)}"`));
  // Reading the file takes a moment: Save before that would store the boxes as they were.
  await expect(page.getByRole('status')).toContainText('Loaded from the file');
  await page.getByRole('button', { name: 'Save' }).click();
  await page.getByRole('tab', { name: 'Crew' }).click();
  await expect(page.locator('#site option')).toHaveText([evil]);
  await page.getByLabel('Your name').fill('Alex');
  await page.getByRole('button', { name: 'Begin' }).click();
  await expect(page.getByRole('heading', { name: evil })).toBeVisible();
  // Long cells are cut to 500 characters.
  await expect(page.locator('#items .txt')).toHaveText('y'.repeat(500));
  expect(await page.locator('[onerror]').count()).toBe(0);
});

test('the sample CSV follows the language and imports back to the sample setup', async ({ page }) => {
  await openSetup(page);
  const read = async (download) =>
    Buffer.concat(await (await download.createReadStream()).toArray()).toString('utf8');

  const [en] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: 'Download a sample CSV' }).click(),
  ]);
  expect(en.suggestedFilename()).toBe('fieldcheck-sample.csv');
  const enText = await read(en);
  expect(enText.startsWith('\ufeff"site","checklist","item","photo"\r\n')).toBe(true);
  expect(enText).toContain('"","Opening inspection","Entrance photographed","yes"');

  const before = await page.getByLabel('Checklists', { exact: true }).inputValue();
  await importCsv(page, Buffer.from(enText, 'utf8'));
  await expect(page.getByLabel('Checklists', { exact: true })).toHaveValue(before);

  await page.getByRole('button', { name: 'Français' }).click();
  const [fr] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: 'Télécharger un exemple de fichier CSV' }).click(),
  ]);
  expect(fr.suggestedFilename()).toBe('fieldcheck-exemple.csv');
  const frText = await read(fr);
  expect(frText.startsWith('\ufeff"site";"liste";"élément";"photo"\r\n')).toBe(true);
  expect(frText).toContain('"";"Inspection d\'ouverture";"Entrée photographiée";"oui"');
});

test('the CSV import is labelled and reachable with the keyboard', async ({ page }) => {
  await openSetup(page);
  await page.getByLabel('Import an Excel or CSV file').focus();
  await expect(page.locator('#csvFile')).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(page.getByRole('button', { name: 'Download a sample CSV' })).toBeFocused();
});

test('the Setup tab fits a 360 px screen in English and French', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await openSetup(page);
  const overflow = () =>
    page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(await overflow()).toBe(0);
  await page.getByRole('button', { name: 'Français' }).click();
  await expect(page.getByText('Importer un fichier Excel ou CSV')).toBeVisible();
  expect(await overflow()).toBe(0);
});

test('an Excel file imports from the sheet that has the columns', async ({ page }) => {
  await openSetup(page);
  const book = xlsx({
    Notes: [
      ['Written by', 'Alex'],
      ['Date', '2026'],
    ],
    Lists: [
      ['Site', 'Liste', 'Élément', 'Photo'],
      ['Entrepôt Lévis', null, null, null],
      [null, 'Fermeture', 'Portes verrouillées', 'oui'],
      [null, null, 'Lumières éteintes', null],
    ],
  });
  await importCsv(page, book, 'setup.xlsx');
  await expect(page.getByLabel('Sites', { exact: true })).toHaveValue('Entrepôt Lévis');
  await expect(page.getByLabel('Checklists', { exact: true })).toHaveValue(
    'Fermeture\n*Portes verrouillées\nLumières éteintes',
  );
  await expect(page.locator('#preview')).toContainText('Portes verrouillées (photo required)');

  await importCsv(page, zip({ 'word/document.xml': '<w/>' }), 'letter.docx');
  await expect(page.getByRole('status')).toContainText('could not be read');
});

test('a number that QuickBooks Online saves as a formula is read, with or without a saved result', async ({
  page,
}) => {
  await openSetup(page);
  const cell = (text) => `<c t="inlineStr"><is><t>${text}</t></is></c>`;
  const row = (site) => `<row>${site}${cell('Closing')}${cell('Lights off')}</row>`;
  const book = zip({
    'xl/workbook.xml': '<workbook><sheets><sheet name="S" id="r1"/></sheets></workbook>',
    'xl/_rels/workbook.xml.rels': '<Relationships><Relationship Id="r1" Target="s.xml"/></Relationships>',
    'xl/s.xml': `<worksheet><sheetData>${[
      `<row>${cell('Site')}${cell('Checklist')}${cell('Item')}</row>`,
      row('<c><f>7101</f></c>'),
      row('<c><f>=7102.50</f><v>0</v></c>'),
      row('<c><f>SUM(A2:A3)</f><v>7103</v></c>'),
    ].join('')}</sheetData></worksheet>`,
  });
  await importCsv(page, book, 'setup.xlsx');
  await expect(page.getByLabel('Sites', { exact: true })).toHaveValue('7101\n7102.5\n7103');
});

test('the preview follows what is typed', async ({ page }) => {
  await openSetup(page);
  await page.getByLabel('Checklists', { exact: true }).fill('Closing\nLights off\n*Door photographed');
  await expect(page.locator('#preview h2')).toHaveText(['Closing']);
  await expect(page.locator('#preview li')).toHaveText(['Lights off', 'Door photographed (photo required)']);
  await page.getByLabel('Checklists', { exact: true }).fill('Closing');
  await expect(page.locator('#preview')).toContainText('at least one item');
});
