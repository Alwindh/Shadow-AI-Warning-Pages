import { expect, test } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

const ZS = 'url=https%3A%2F%2Fchatgpt.com%2Fc%2F1&cat=Generative+AI&rule=42&zsq=RIDzsqX';

test.describe('modes', () => {
  test('block by default, with red accent and no continue', async ({ page }) => {
    await page.goto(`/?${ZS}`);
    await expect(page.locator('html')).toHaveAttribute('data-mode', 'block');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('This AI tool is blocked');
    await expect(page.getByRole('link', { name: 'Continue anyway' })).toBeHidden();
    await expect(page.getByRole('link', { name: 'Go to Microsoft 365 Copilot' })).toHaveAttribute('href', /^https:\/\//);
    await expect(page.locator('.site strong:visible')).toHaveText('chatgpt.com');
    await expect(page.locator('main')).toHaveCSS('border-top-color', 'rgb(185, 28, 28)');
  });

  test('warn via ?mode=warn shows continue to the Zscaler gateway', async ({ page }) => {
    await page.goto(`/?mode=warn&${ZS}`);
    await expect(page.locator('html')).toHaveAttribute('data-mode', 'warn');
    const cont = page.getByRole('link', { name: 'Continue anyway' });
    await expect(cont).toBeVisible();
    const href = new URL((await cont.getAttribute('href'))!);
    expect(href.host).toBe('gateway.zscalertwo.net');
    expect(href.searchParams.get('_sm_rid')).toBe('RID');
    await expect(page).toHaveTitle(/^Warning: This AI tool is not approved/);
    await expect(page.locator('main')).toHaveCSS('border-top-color', 'rgb(194, 65, 12)');
  });

  test('warn via Zscaler action=caution', async ({ page }) => {
    await page.goto(`/?action=caution&${ZS}`);
    await expect(page.locator('html')).toHaveAttribute('data-mode', 'warn');
  });

  test('warn without a way to continue hides the button', async ({ page }) => {
    await page.goto('/?mode=warn&url=https%3A%2F%2Fgrok.com');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('This AI tool is not approved');
    await expect(page.getByRole('link', { name: 'Continue anyway' })).toBeHidden();
  });

  test('profile default mode applies', async ({ page }) => {
    await page.goto('/data-upload/');
    await expect(page.locator('html')).toHaveAttribute('data-mode', 'warn');
  });
});

test.describe('language', () => {
  test.use({ locale: 'nl-NL' });
  test('English for every browser language', async ({ page }) => {
    await page.goto(`/?mode=warn&lang=nl&${ZS}`);
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('This AI tool is not approved');
    await expect(page).toHaveTitle(/^Warning:/);
  });
});

test.describe('mode paths', () => {
  test('/warn/ is a warning without any parameters', async ({ page }) => {
    await page.goto('/warn/');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('This AI tool is not approved');
  });
  test('/block/ blocks even when the gateway says caution', async ({ page }) => {
    await page.goto(`/block/?action=caution&${ZS}`);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('This AI tool is blocked');
  });
  test('/data-upload/block/ uses the profile texts', async ({ page }) => {
    await page.goto('/data-upload/block/');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Uploading to this AI tool is blocked');
  });
  test.describe('without JavaScript', () => {
    test.use({ javaScriptEnabled: false });
    test('/warn/ still shows the warning', async ({ page }) => {
      await page.goto('/warn/');
      await expect(page.getByRole('heading', { level: 1 })).toHaveText('This AI tool is not approved');
    });
  });
});

test('shows the reasons list', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 2, name: 'Why this matters' })).toBeVisible();
  await expect(page.locator('.reasons li:visible')).toHaveCount(4);
  await expect(page.getByText('Privacy (GDPR)')).toBeVisible();
});

test.describe('continue anyway', () => {
  test('needs the acknowledgement, then shows "Continuing to …"', async ({ page }) => {
    await page.goto(`/?mode=warn&${ZS}`);
    // Keep the page here so the button state can be checked.
    await page.evaluate(() => document.addEventListener('click', (e) => (e.target as Element).closest('a') && e.preventDefault(), true));
    const cont = page.locator('a[data-continue]:visible');
    await expect(cont).toHaveAttribute('aria-disabled', 'true');
    await cont.click({ force: true });
    await expect(cont).toHaveText('Continue anyway');
    await expect(page.getByLabel('I understand the risks and the AI policy')).toBeFocused();
    await page.getByLabel('I understand the risks and the AI policy').check();
    await expect(cont).toHaveAttribute('aria-disabled', 'false');
    await cont.click();
    await expect(cont).toHaveText('Continuing to chatgpt.com…');
  });
});

test.describe('details', () => {
  test('time is day-month-year, 24-hour', async ({ page }) => {
    await page.goto(`/?${ZS}`);
    await page.locator('summary:visible').click();
    await expect(page.locator('dd[data-slot="time"]:visible')).toHaveText(/^\d{1,2} [A-Z][a-z]{2} \d{4}, \d{2}:\d{2}:\d{2}/);
  });

  test('copy details puts a summary on the clipboard', async ({ page, context, browserName }) => {
    // Clipboard permissions can only be granted in Chromium; elsewhere just check the user gets feedback.
    const canRead = browserName === 'chromium';
    if (canRead) await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    await page.goto(`/?mode=warn&${ZS}`);
    await page.locator('summary:visible').click();
    await page.getByRole('button', { name: 'Copy details' }).click();
    await expect(page.getByRole('status')).toHaveText(/Details copied|Copying did not work/);
    if (!canRead) return;
    await expect(page.getByRole('status')).toHaveText(/Details copied/);
    const text = await page.evaluate(() => navigator.clipboard.readText());
    expect(text).toContain('Website: chatgpt.com');
    expect(text).toContain('Rule: 42');
    expect(text).toContain('Page: default (warn)');
  });
});

test('parameters are shown as text, never as HTML', async ({ page }) => {
  const evil = encodeURIComponent('<img src=x onerror=alert(1)>');
  let dialog = false;
  page.on('dialog', async (d) => ((dialog = true), d.dismiss()));
  await page.goto(`/?url=https%3A%2F%2Fchatgpt.com&cat=${evil}&rule=${evil}`);
  await page.locator('summary:visible').click();
  await expect(page.locator('dd[data-slot="category"]:visible')).toHaveText('<img src=x onerror=alert(1)>');
  expect(dialog).toBe(false);
  expect(await page.locator('img').count()).toBe(0);
});

test('no console errors or CSP violations', async ({ page }) => {
  const errors: string[] = [];
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(`/?mode=warn&${ZS}`);
  await page.locator('summary:visible').click();
  expect(errors).toEqual([]);
});

test('makes exactly one request', async ({ page }) => {
  const requests: string[] = [];
  page.on('request', (r) => requests.push(r.url()));
  await page.goto(`/?${ZS}`);
  await page.waitForLoadState('networkidle');
  expect(requests).toHaveLength(1);
});

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });
  test('shows a usable block page in the default language', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('This AI tool is blocked');
    await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1);
    await expect(page.getByRole('link', { name: 'Go to Microsoft 365 Copilot' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Continue anyway' })).toBeHidden();
  });
});

test.describe('layout and accessibility', () => {
  for (const scheme of ['light', 'dark'] as const) {
    for (const mode of ['block', 'warn'] as const) {
      test(`axe: no WCAG A/AA issues (${mode}, ${scheme})`, async ({ page }) => {
        await page.emulateMedia({ colorScheme: scheme });
        await page.goto(`/?mode=${mode}&${ZS}`);
        await page.locator('summary:visible').click();
        const result = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
        expect(result.violations.map((v) => `${v.id}: ${v.help}`)).toEqual([]);
      });
    }
  }

  test('reflows at 320 px without horizontal scrolling (WCAG 1.4.10)', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await page.goto(`/?mode=warn&${ZS}`);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow).toBeLessThanOrEqual(0);
  });

  test('stays usable with 200% text size (WCAG 1.4.4)', async ({ page }) => {
    await page.setViewportSize({ width: 640, height: 800 });
    await page.goto(`/?mode=warn&${ZS}`);
    await page.addStyleTag({ content: 'html{font-size:200%}' }).catch(() => undefined);
    await page.evaluate(() => (document.documentElement.style.fontSize = '200%'));
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow).toBeLessThanOrEqual(0);
    await expect(page.getByRole('link', { name: 'Continue anyway' })).toBeVisible();
  });

  test('buttons are at least 44 px high (WCAG 2.5.5)', async ({ page }) => {
    await page.goto(`/?mode=warn&${ZS}`);
    for (const name of ['Go to Microsoft 365 Copilot', 'Continue anyway']) {
      const box = await page.getByRole('link', { name }).boundingBox();
      expect(box!.height).toBeGreaterThanOrEqual(44);
    }
  });

  test('keyboard: Tab reaches the main action first', async ({ page }) => {
    await page.goto(`/?mode=warn&${ZS}`);
    await page.keyboard.press('Tab');
    await expect(page.getByRole('link', { name: 'Go to Microsoft 365 Copilot' })).toBeFocused();
  });
});
