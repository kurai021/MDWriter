import { chromium } from 'playwright';
import assert from 'node:assert/strict';
const browser = await chromium.launch({ headless: true });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
const errors = [];
page.on('pageerror', (error) => errors.push(error.message));
await page.goto(process.env.QA_URL || 'http://127.0.0.1:4173', { waitUntil: 'networkidle' });
await page.waitForSelector('.cm-content');
await page.locator('.cm-content').click();
await page.keyboard.insertText('alpha beta alpha');
const doc = () =>
  page.evaluate(() => document.querySelector('.cm-content')?.cmTile?.view?.state.doc.toString());

await page.keyboard.press('Control+f');
const search = page.locator('.cm-search input[name="search"]');
await search.waitFor();
await search.click();
await search.press('Control+a');
await search.pressSequentially('alpha', { delay: 5 });
await page.waitForTimeout(100);
console.log('search focused:', await search.evaluate((node) => node === document.activeElement));
await search.press('Control+b');
await page.waitForTimeout(100);
console.log('doc after Ctrl+B in Find:', JSON.stringify(await doc()));
assert.equal(await doc(), 'alpha beta alpha');

await page.keyboard.press('Control+h');
const replace = page.locator('.cm-search input[name="replace"]');
await replace.waitFor();
await replace.click();
await replace.press('Control+a');
await replace.pressSequentially('omega', { delay: 5 });
await page.locator('.cm-search button[name="replaceAll"]').click();
await page.waitForTimeout(100);
console.log('after replace all:', JSON.stringify(await doc()));
console.log('replaceAll focused:', await page.locator('.cm-search button[name="replaceAll"]').evaluate((node) => node === document.activeElement));
await page.keyboard.press('Control+z');
await page.waitForTimeout(100);
console.log('after Ctrl+Z with button focus:', JSON.stringify(await doc()));
assert.equal(await doc(), 'alpha beta alpha');
await page.keyboard.press('Control+Shift+Z');
await page.waitForTimeout(100);
console.log('after Ctrl+Shift+Z with button focus:', JSON.stringify(await doc()));
assert.equal(await doc(), 'omega beta omega');

// Verify native undo remains available in the search text field.
await search.click();
await search.press('Control+a');
await search.pressSequentially('alphabet', { delay: 5 });
await search.press('Control+z');
await page.waitForTimeout(100);
console.log('search field after native Ctrl+Z:', await search.inputValue());
assert.notEqual(await search.inputValue(), 'alphabet');
console.log('errors:', JSON.stringify(errors));
await browser.close();
