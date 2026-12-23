// While a release is being published, a visitor can get files from two versions. The app must never
// start on such a mix, nor save it for offline use.
const fs = require('node:fs');
const path = require('node:path');
const { test, expect } = require('./fixtures');
const { version } = require('../package.json');

const read = (name) => fs.readFileSync(path.join(__dirname, '..', 'public', name), 'utf8');
const RELEASE = `fieldcheck-${version}`;
const older = (text) => text.replaceAll(RELEASE, 'fieldcheck-0.0.1');
/** The page before releases carried a number, and before the signature box existed. */
const olderPage = () =>
  read('index.html')
    .replace(/ data-release="[^"]*"/, '')
    .replace(/<canvas[^]*?<\/canvas>/, '');

const isPage = (url) => url.pathname === '/' || url.pathname === '/index.html';
const isScript = (url) => url.pathname === '/app.js';

test('the page, the script, the styles and the offline copy carry the version in package.json', () => {
  expect(read('index.html')).toContain(`data-release="${RELEASE}"`);
  expect(read('index.html')).toContain(`href="styles.css?v=${version}"`);
  expect(read('index.html')).toContain(`src="app.js?v=${version}"`);
  expect(read('app.js')).toContain(`const RELEASE = '${RELEASE}';`);
  expect(read('sw.js')).toContain(`const RELEASE = '${RELEASE}';`);
  expect(read('styles.css')).toContain(`--release: '${RELEASE}';`);
  const changelog = fs.readFileSync(path.join(__dirname, '..', 'CHANGELOG.md'), 'utf8');
  expect(changelog.match(/^## (\S+)/m)[1]).toBe(version);
});

test.describe('while a release is being published', () => {
  test.use({ serviceWorkers: 'block' });

  test('an older page with the new script refreshes itself until they match', async ({ page }) => {
    let visits = 0;
    await page.route(isPage, (route) => {
      visits += 1;
      return visits <= 2 ? route.fulfill({ body: olderPage(), contentType: 'text/html' }) : route.continue();
    });
    await page.goto('/');
    await expect(page.locator('#site option')).toHaveCount(3);
    expect(await page.evaluate(() => sessionStorage.length)).toBe(0);
  });

  test('a new page with an older script gets the new script', async ({ page }) => {
    let visits = 0;
    await page.route(isScript, (route) => {
      visits += 1;
      return visits === 1
        ? route.fulfill({ body: older(read('app.js')), contentType: 'text/javascript' })
        : route.continue();
    });
    // Fetched again on purpose: a plain refresh can reuse the older script for hours.
    const again = page.waitForRequest((r) => isScript(new URL(r.url())) && r.resourceType() === 'fetch');
    await page.goto('/');
    await again;
    await expect(page.locator('#site option')).toHaveCount(3);
  });

  test('a setup link survives the refresh', async ({ page }) => {
    let visits = 0;
    await page.route(isPage, (route) => {
      visits += 1;
      return visits === 1 ? route.fulfill({ body: olderPage(), contentType: 'text/html' }) : route.continue();
    });
    const setup = Buffer.from(JSON.stringify({ sites: 'Lévis', tpl: 'List\nItem' })).toString('base64url');
    await page.goto('/#setup=' + setup);
    await expect(page.locator('#offer')).toBeVisible();
  });

  test('a mismatch that lasts ends with a message, not an endless refresh', async ({ page }) => {
    await page.clock.install();
    let visits = 0;
    await page.route(isPage, (route) => {
      visits += 1;
      return route.fulfill({ body: olderPage(), contentType: 'text/html' });
    });
    await page.goto('/');
    await expect(page.getByRole('status')).toContainText('FieldCheck is being updated');
    await expect(page.getByRole('status')).toContainText('mise à jour');
    for (let i = 0; i < 12; i += 1) {
      await page.clock.runFor(10_000);
      await page.waitForTimeout(100);
    }
    const settled = visits;
    await page.clock.runFor(60_000);
    await page.waitForTimeout(300);
    expect(visits).toBe(settled);
    expect(visits).toBeLessThan(15);
    await expect(page.getByRole('status')).toBeVisible();
  });
});

for (const name of ['index.html', 'app.js', 'styles.css']) {
  test(`an older ${name} is never saved for offline use, and the next visit repairs it`, async ({
    page,
    context,
  }) => {
    let publishing = true;
    let served = 0;
    await context.route(
      (url) => url.pathname === '/' + name,
      (route) => {
        // The page itself gets the right file; only the offline copy meets the older one.
        if (!publishing || !route.request().serviceWorker()) return route.continue();
        served += 1;
        return route.fulfill({
          body: older(read(name)),
          contentType: { html: 'text/html', js: 'text/javascript', css: 'text/css' }[name.split('.')[1]],
        });
      },
    );
    await page.goto('/');
    await expect.poll(() => served).toBeGreaterThan(0);
    await expect
      .poll(() => page.evaluate(async () => Boolean(await navigator.serviceWorker.getRegistration())))
      .toBe(false);
    expect(await page.evaluate(() => caches.keys())).toEqual([]);

    publishing = false;
    await page.reload();
    await expect.poll(() => page.evaluate(() => Boolean(navigator.serviceWorker.controller))).toBe(true);
    expect(await page.evaluate(() => caches.keys())).toEqual([RELEASE]);
  });
}

test('an update cut short by a mismatch keeps the version already saved', async ({ page, context }) => {
  await page.goto('/');
  await expect.poll(() => page.evaluate(() => Boolean(navigator.serviceWorker.controller))).toBe(true);
  let served = 0;
  await context.route(isScript, (route) => {
    served += 1;
    return route.fulfill({ body: older(read('app.js')), contentType: 'text/javascript' });
  });
  const outcome = await page.evaluate(async () => {
    const registration = await navigator.serviceWorker.register('sw.js?next');
    const worker = registration.installing;
    await new Promise((resolve) => {
      worker.addEventListener('statechange', resolve, { once: true });
    });
    return worker.state;
  });
  expect(served).toBeGreaterThan(0);
  expect(outcome).toBe('redundant');
  await context.setOffline(true);
  await page.reload();
  await expect(page.locator('#site option')).toHaveCount(3);
});
