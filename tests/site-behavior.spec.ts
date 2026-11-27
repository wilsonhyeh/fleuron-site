import { test, expect } from '@playwright/test';
import { sitePages } from '../src/content/site-pages';
import { findBannedAdvice } from '../src/lib/install-drift';
import { macCommands, osStrings, windowsCommands } from '../src/content/install-guide';

// The site is light-only, so a dark OS preference must not change any page or
// produce a horizontal overflow at either width.
for (const width of [390, 1280]) {
  for (const route of sitePages) {
    test(`${route.path} works at ${width}px in a dark OS`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.emulateMedia({ colorScheme: 'dark' });
      const unexpected: string[] = [];
      const errors: string[] = [];
      // Allowlist: the Cloudflare Web Analytics beacon (script load + visit
      // beacons), disclosed on /privacy/. Everything else external fails.
      const allowedExternal = new Set(['https://static.cloudflareinsights.com', 'https://cloudflareinsights.com']);
      page.on('request', request => {
        const url = new URL(request.url());
        if (!['http://127.0.0.1:4321', 'null'].includes(url.origin) && !allowedExternal.has(url.origin)) unexpected.push(`${url.origin}${url.pathname}`);
      });
      page.on('pageerror', error => errors.push(error.message));
      const response = await page.goto(route.path);
      expect(response?.status()).toBe(200);
      await expect(page).toHaveTitle(route.title);
      await expect(page.locator('h1')).toHaveCount(1);
      await expect(page.getByRole('navigation', { name: 'Main navigation' }).getByRole('link', { name: 'Download' })).toHaveAttribute('href', '/download/');
      // Light-only: no toggle, and the paper colour survives a dark OS.
      await expect(page.getByRole('button', { name: /theme/i })).toHaveCount(0);
      await expect(page.locator('html')).toHaveCSS('color-scheme', 'light');
      expect(await page.evaluate(() => getComputedStyle(document.body).backgroundColor)).toBe('rgb(247, 243, 234)');
      for (const detail of await page.locator('details').filter({ visible: true }).all()) {
        await detail.locator('summary').click();
        await expect(detail).toHaveAttribute('open', '');
        await expect(detail.locator('p').first()).toBeVisible();
      }
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
      expect(overflow, 'horizontal page overflow').toBe(false);
      expect(unexpected, 'unexpected page-initiated external resource; does not observe browser-managed NEL').toEqual([]);
      expect(errors).toEqual([]);
    });
  }
}

test('missing paths return the custom 404, not a homepage 200', async ({ page }) => {
  const response = await page.goto('/this-page-does-not-exist/');
  expect(response?.status()).toBe(404);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Page not found');
  await expect(page.locator('link[rel="canonical"]')).toHaveCount(0);
  await page.getByRole('link', { name: 'Return home' }).click();
  await expect(page).toHaveURL('/');
});

test('download links remain visible and target official release assets', async ({ page }) => {
  await page.goto('/download/');
  for (const platform of ['macOS', 'Windows']) {
    const link = page.getByRole('link', { name: `Download for ${platform}`, exact: true });
    await expect(link).toBeVisible();
    await expect(link).toHaveAttribute('href', /^https:\/\/github\.com\/wilsonhyeh\/fleuron\/releases\/download\/v/);
  }
});

test('all registered landing pages are reachable from actual site links', async ({ page }) => {
  for (const route of sitePages.filter(p => p.path !== '/')) {
    await page.goto(route.path.startsWith('/guides/') || route.path.startsWith('/compare/') ? '/guides/' : '/');
    await page.locator(`a[href="${route.path}"]`).first().click();
    await expect(page).toHaveURL(route.path);
  }
});

const MAC_UA =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36';
const WIN_UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36';

test.describe('install guide without JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('shows both platforms, jump links, and every expected dialog string', async ({ page }) => {
    await page.goto('/install/');
    await expect(page.locator('#mac')).toBeVisible();
    await expect(page.locator('#windows')).toBeVisible();
    await expect(page.locator('.chooser-links')).toBeVisible();
    await expect(page.locator('.chooser-buttons')).toBeHidden();
    await expect(page.locator('#mac-terminal')).not.toHaveAttribute('open');
    await expect(page.locator('#windows-terminal')).not.toHaveAttribute('open');

    const text = await page.evaluate(() => document.body.textContent || '');
    for (const expected of [
      osStrings.mac.notOpenedTitle,
      osStrings.mac.notOpenedBody,
      osStrings.mac.done,
      osStrings.mac.moveToTrash,
      osStrings.mac.blockedLine,
      osStrings.mac.openAnyway,
      osStrings.windows.title,
      osStrings.windows.body,
      osStrings.windows.moreInfo,
      osStrings.windows.unknownPublisher,
      osStrings.windows.runAnyway,
      ...macCommands,
      ...windowsCommands,
    ]) {
      expect(text, expected).toContain(expected);
    }
  });

  test('draws six labelled illustrations with action alt text', async ({ page }) => {
    await page.goto('/install/');
    const figures = page.locator('figure.dialog-figure');
    await expect(figures).toHaveCount(6);
    for (const figure of await figures.all()) {
      const img = figure.locator('[role="img"]');
      const label = await img.getAttribute('aria-label');
      expect(label?.length ?? 0).toBeGreaterThan(30);
      expect(label).not.toMatch(/screenshot/i);
      await expect(figure.locator('figcaption')).toContainText('Illustration, not a screenshot.');
      await expect(img.locator('button, a, [tabindex]')).toHaveCount(0);
    }
  });

  test('gives no security-bypass advice on the install, download or home page', async ({ page }) => {
    for (const route of ['/install/', '/download/', '/']) {
      await page.goto(route);
      const text = await page.evaluate(() => {
        const clone = document.body.cloneNode(true) as HTMLElement;
        clone.querySelectorAll('[data-allow-damaged]').forEach(node => node.remove());
        clone.querySelectorAll('script').forEach(node => node.remove());
        return clone.textContent || '';
      });
      expect(findBannedAdvice(text), route).toEqual([]);
      expect(text, `${route} mentions "damaged" outside its troubleshooting note`).not.toMatch(/damaged/i);
    }
  });
});

test.describe('install guide OS detection', () => {
  for (const [name, ua, expected, hidden] of [
    ['Windows', WIN_UA, 'windows', 'mac'],
    ['Mac', MAC_UA, 'mac', 'windows'],
  ] as const) {
    test(`preselects the ${name} steps from the user agent`, async ({ browser }) => {
      const context = await browser.newContext({ userAgent: ua, baseURL: 'http://127.0.0.1:4321' });
      const page = await context.newPage();
      await page.goto('/install/');
      await expect(page.locator(`#${expected}`)).toBeVisible();
      await expect(page.locator(`#${hidden}`)).toBeHidden();
      await expect(page.locator(`[data-choose="${expected}"]`)).toHaveAttribute('aria-pressed', 'true');
      await context.close();
    });
  }

  test('switches platforms with the keyboard', async ({ browser }) => {
    const context = await browser.newContext({ userAgent: WIN_UA, baseURL: 'http://127.0.0.1:4321' });
    const page = await context.newPage();
    await page.goto('/install/');
    const macButton = page.locator('[data-choose="mac"]');
    await macButton.focus();
    await page.keyboard.press('Enter');
    await expect(page.locator('#mac')).toBeVisible();
    await expect(page.locator('#windows')).toBeHidden();
    await expect(macButton).toHaveAttribute('aria-pressed', 'true');

    const windowsButton = page.locator('[data-choose="windows"]');
    await windowsButton.focus();
    await page.keyboard.press('Space');
    await expect(page.locator('#windows')).toBeVisible();
    await expect(page.locator('#mac')).toBeHidden();
    await expect(windowsButton).toHaveAttribute('aria-pressed', 'true');
    await context.close();
  });

  test('honours a hash link by selecting the platform and opening the section', async ({ browser }) => {
    const context = await browser.newContext({ userAgent: WIN_UA, baseURL: 'http://127.0.0.1:4321' });
    const page = await context.newPage();
    await page.goto('/install/#mac-terminal');
    await expect(page.locator('#mac')).toBeVisible();
    await expect(page.locator('#windows')).toBeHidden();
    await expect(page.locator('#mac-terminal')).toHaveAttribute('open', '');
    await context.close();
  });
});

test('download page sends every reader to the matching illustrated steps', async ({ page }) => {
  await page.goto('/download/');
  await expect(page.locator('a[href="/install/#mac"]')).toBeVisible();
  await expect(page.locator('a[href="/install/#windows"]')).toBeVisible();
  for (const label of ['Done', 'Move to Trash', 'Open Anyway', 'Windows protected your PC', 'Run anyway']) {
    await expect(page.getByText(label, { exact: false }).first()).toBeVisible();
  }
});

test('shows the verified macOS 27 alert with the destructive button prominent', async ({ page }) => {
  await page.goto('/install/');
  // The default test user agent is Windows, which hides the Mac panel; show it
  // so the figure can be measured.
  await page.evaluate(() => document.documentElement.setAttribute('data-os', 'mac'));
  const alert = page.locator('figure.dialog-figure').filter({ hasText: osStrings.mac.notOpenedTitle });

  // The real alert makes Move to Trash the blue default button and Done the grey one.
  await expect(alert.locator('.mac-btn-default')).toHaveText(osStrings.mac.moveToTrash);
  await expect(alert.locator('.mac-btn-secondary')).toHaveText(osStrings.mac.done);
  await expect(alert.locator('.anno-avoid')).toHaveText(osStrings.mac.moveToTrash);
  await expect(alert.locator('.anno-target')).toHaveText(osStrings.mac.done);

  const [blue, grey] = await Promise.all([
    alert.locator('.mac-btn-default').boundingBox(),
    alert.locator('.mac-btn-secondary').boundingBox(),
  ]);
  expect(blue && grey && blue.y < grey.y, 'Move to Trash is stacked above Done').toBe(true);
  await expect(alert).toContainText('This deletes the app');
  await expect(alert.locator('figcaption')).toContainText('Verified on the maintainer');
  await expect(alert.locator('figcaption')).toContainText('macOS 27.0.1');
  await expect(page.locator('.verified-note')).toContainText('checked end to end on macOS 27.0.1');

  // The surrounding copy names both the label and the appearance.
  await expect(page.locator('.step-warn').first()).toContainText('Do not click the blue Move to Trash button');
  await expect(page.locator('.step-do').filter({ hasText: 'Done' }).first()).toContainText('grey');
});
