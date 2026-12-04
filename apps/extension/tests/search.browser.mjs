import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const { chromium } = await import(process.env.BYTAB_PLAYWRIGHT_MODULE || 'playwright');
const extension = fileURLToPath(new URL('../dist/chrome-mv3', import.meta.url));
const profile = await mkdtemp(path.join(os.tmpdir(), 'bytab-default-search-'));
const context = await chromium.launchPersistentContext(profile, {
  ...(process.env.BYTAB_CHROMIUM_EXECUTABLE ? { executablePath: process.env.BYTAB_CHROMIUM_EXECUTABLE } : { channel: 'chromium' }),
  headless: true,
  ignoreDefaultArgs: ['--disable-extensions'],
  args: [`--disable-extensions-except=${extension}`, `--load-extension=${extension}`, '--host-resolver-rules=MAP * ~NOTFOUND', '--no-proxy-server'],
});

try {
  const settings = await context.newPage();
  await settings.goto('chrome://settings/searchEngines');
  const entries = settings.locator('settings-search-engine-entry');
  await entries.first().waitFor();
  const bytab = await context.newPage();
  await bytab.goto('chrome://newtab/');
  const input = bytab.locator('#home-prompt-input');
  await input.waitFor();
  await context.route(/^https?:\/\//, route => route.fulfill({ body: 'Isolated result page' }));

  // Engine availability varies by region. Add missing entries through Chrome settings.
  const engines = [
    ['google.com', 'https://www.google.com/search?q=%s'],
    ['bing.com', 'https://www.bing.com/search?q=%s'],
    ['duckduckgo.com', 'https://duckduckgo.com/?q=%s'],
    ['search.example.test', 'https://search.example.test/find?q=%s'],
  ];
  for (const [host, template] of engines) {
    const shortcut = settings.locator('#shortcut-column div').filter({ hasText: host });
    const entry = entries.filter({ has: shortcut }).first();
    if (!await entry.count()) {
      await settings.locator('#addSearchEngine').click();
      const dialog = settings.locator('settings-search-engine-edit-dialog');
      const fields = dialog.locator('input');
      await fields.nth(0).fill(host);
      await fields.nth(1).fill(host);
      await fields.nth(2).fill(template);
      await dialog.locator('#actionButton').click();
      await entry.waitFor();
    }
    if (await entry.getAttribute('is-default') === null) {
      await entry.locator('.icon-more-vert').click();
      await entry.locator('#makeDefault').click();
    }
    await settings.locator('settings-search-engine-entry[is-default]').filter({ has: shortcut }).waitFor();
    for (const gesture of ['Enter', 'button']) {
      const text = 'bytab 中文 &?#=+% 😀';
      await bytab.bringToFront();
      await input.fill(`  ${text}  `);
      const before = context.pages().length;
      const opened = context.waitForEvent('page');
      if (gesture === 'Enter') await input.press('Enter');
      else await bytab.locator('.prompt-send').click();
      const results = await opened;
      await results.waitForURL(url => url.hostname === host || url.hostname.endsWith(`.${host}`), { waitUntil: 'commit' });
      assert.equal(new URL(results.url()).searchParams.get('q'), text);
      assert.equal(context.pages().length, before + 1);
      await results.close();
      console.log(`PASS ${host} via ${gesture} using Chrome Search API`);
    }
  }
} finally {
  await context.close();
  await rm(profile, { recursive: true, force: true });
}
