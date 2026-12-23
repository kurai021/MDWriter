import { chromium } from 'playwright';
import assert from 'node:assert/strict';

const baseUrl = process.env.QA_URL || 'http://127.0.0.1:4173';
const label = process.env.QA_LABEL || 'development';
const browser = await chromium.launch({ headless: true });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
const results = [];
const pageErrors = [];
page.on('pageerror', (error) => pageErrors.push(error.message));
page.on('console', (message) => {
  if (message.type() === 'error') pageErrors.push(`console: ${message.text()}`);
});

async function fresh(text = '') {
  await page.reload({ waitUntil: 'networkidle' });
  await page.waitForSelector('.cm-content');
  await page.locator('.cm-content').click();
  if (text) await page.keyboard.insertText(text);
  await page.waitForTimeout(120);
}

async function doc() {
  return page.evaluate(() => {
    const content = document.querySelector('.cm-content');
    const view = content?.cmTile?.view;
    if (view) return view.state.doc.toString();
    return [...document.querySelectorAll('.cm-line')]
      .map((line) => line.textContent)
      .join('\n');
  });
}

async function selection() {
  return page.evaluate(() => {
    const view = document.querySelector('.cm-content')?.cmTile?.view;
    if (!view) return null;
    const { from, to } = view.state.selection.main;
    return { from, to };
  });
}

async function statusText() {
  return (await page.locator('.statusbar').textContent())?.trim() ?? '';
}

async function openFind() {
  await page.locator('.cm-content').click();
  await page.keyboard.press('Control+f');
  await page.waitForSelector('.cm-search');
}

async function openReplace() {
  await page.locator('.cm-content').click();
  await page.keyboard.press('Control+h');
  await page.waitForSelector('.cm-search');
}

function searchInput() {
  return page.locator('.cm-search input[name="search"]');
}
function replaceInput() {
  return page.locator('.cm-search input[name="replace"]');
}

async function setField(locator, value) {
  await locator.click();
  await locator.press('Control+a');
  if (value) await locator.pressSequentially(value, { delay: 3 });
  else await locator.press('Backspace');
  await page.waitForTimeout(80);
}

async function setSearch(value) {
  await setField(searchInput(), value);
}
async function setReplace(value) {
  await setField(replaceInput(), value);
}

async function matches() {
  return page.locator('.cm-searchMatch').count();
}
async function selectedMatches() {
  return page.locator('.cm-searchMatch-selected').count();
}

async function selectFirstMatch() {
  await searchInput().press('Enter');
  await page.waitForTimeout(80);
  if ((await selectedMatches()) === 0) {
    await searchInput().press('Enter');
    await page.waitForTimeout(80);
  }
  assert.equal(await selectedMatches(), 1, 'no match selected');
}

async function run(name, fn) {
  const started = performance.now();
  try {
    await fn();
    results.push({ name, status: 'PASS', ms: Math.round(performance.now() - started) });
    console.log(`PASS ${name}`);
  } catch (error) {
    const file = `/tmp/opencode/qa-fail-${label}-${results.length}.png`;
    await page.screenshot({ path: file }).catch(() => undefined);
    results.push({
      name,
      status: 'FAIL',
      ms: Math.round(performance.now() - started),
      error: error instanceof Error ? error.message : String(error),
      screenshot: file,
    });
    console.log(`FAIL ${name}: ${error instanceof Error ? error.message : error}`);
  }
}

try {
  await page.goto(baseUrl, { waitUntil: 'networkidle' });
  await page.waitForSelector('.cm-content');

  await run('search.opens-and-focuses-find-field', async () => {
    await fresh('alpha beta alpha');
    await openFind();
    assert.equal(await page.locator('.cm-search').count(), 1);
    assert.equal(await searchInput().evaluate((node) => node === document.activeElement), true);
  });

  await run('search.highlights-matches-while-typing', async () => {
    await fresh('alpha beta alpha');
    await openFind();
    await setSearch('alpha');
    assert.equal(await matches(), 2);
  });

  await run('search.enter-next-shift-enter-previous', async () => {
    await fresh('alpha one alpha two alpha');
    await openFind();
    await setSearch('alpha');
    await searchInput().press('Enter');
    const first = await selection();
    await searchInput().press('Enter');
    const second = await selection();
    assert.notDeepEqual(first, second);
    await searchInput().press('Shift+Enter');
    assert.deepEqual(await selection(), first);
  });

  await run('search.f3-and-shift-f3', async () => {
    await fresh('alpha one alpha two alpha');
    await openFind();
    await setSearch('alpha');
    await searchInput().press('Enter');
    const first = await selection();
    await searchInput().press('F3');
    const second = await selection();
    assert.notDeepEqual(first, second);
    await searchInput().press('Shift+F3');
    assert.deepEqual(await selection(), first);
  });

  await run('search.wraps-after-last-match', async () => {
    await fresh('alpha one alpha two alpha');
    await openFind();
    await setSearch('alpha');
    const seen = [];
    for (let index = 0; index < 4; index += 1) {
      await searchInput().press('Enter');
      seen.push((await selection())?.from);
      await page.waitForTimeout(40);
    }
    assert.equal(new Set(seen).size, 3, `visited positions: ${seen.join(', ')}`);
    assert.equal(seen[3], seen[0], `did not wrap: ${seen.join(', ')}`);
  });

  await run('search.escape-closes-panel-and-restores-editor', async () => {
    await fresh('alpha beta');
    await openFind();
    await setSearch('alpha');
    await page.keyboard.press('Escape');
    await page.waitForTimeout(100);
    assert.equal(await page.locator('.cm-search').count(), 0);
    assert.equal(
      await page.evaluate(() => Boolean(document.activeElement?.closest('.cm-editor'))),
      true,
    );
  });

  await run('replace.opens-and-focuses-replace-field', async () => {
    await fresh('alpha beta alpha');
    await openReplace();
    assert.equal(
      await replaceInput().evaluate((node) => node === document.activeElement),
      true,
    );
  });

  await run('replace.single-match-only', async () => {
    await fresh('alpha beta alpha');
    await openReplace();
    await setSearch('alpha');
    await selectFirstMatch();
    await setReplace('omega');
    await page.locator('.cm-search button[name="replace"]').click();
    await page.waitForTimeout(120);
    assert.equal(await doc(), 'omega beta alpha');
  });

  await run('replace.single-undo-redo', async () => {
    await fresh('alpha beta alpha');
    await openReplace();
    await setSearch('alpha');
    await selectFirstMatch();
    await setReplace('omega');
    await page.locator('.cm-search button[name="replace"]').click();
    await page.waitForTimeout(120);
    assert.equal(await doc(), 'omega beta alpha');

    await page.locator('.cm-content').click();
    await page.keyboard.press('Control+z');
    await page.waitForTimeout(100);
    assert.equal(await doc(), 'alpha beta alpha');

    await page.keyboard.press('Control+Shift+Z');
    await page.waitForTimeout(100);
    assert.equal(await doc(), 'omega beta alpha');
  });

  await run('replace.all-matches', async () => {
    await fresh('alpha beta alpha ALPHA');
    await openReplace();
    await setSearch('alpha');
    await setReplace('omega');
    await page.locator('.cm-search button[name="replaceAll"]').click();
    await page.waitForTimeout(150);
    assert.equal(await doc(), 'omega beta omega omega');
  });

  await run('replace.enter-from-replace-field', async () => {
    await fresh('alpha beta alpha');
    await openReplace();
    await setSearch('alpha');
    await selectFirstMatch();
    await setReplace('omega');
    await replaceInput().press('Enter');
    await page.waitForTimeout(120);
    assert.equal(await doc(), 'omega beta alpha');
  });

  await run('replace.survives-tab-switch', async () => {
    await fresh('alpha alpha');
    await openReplace();
    await setSearch('alpha');
    await selectFirstMatch();
    await setReplace('omega');
    await page.locator('.cm-search button[name="replace"]').click();
    assert.equal(await doc(), 'omega alpha');

    await page.keyboard.press('Control+n');
    await page.locator('.cm-content').click();
    await page.keyboard.insertText('alpha second');
    await page.keyboard.press('Control+Shift+Tab');
    await page.waitForTimeout(200);
    assert.equal(await doc(), 'omega alpha');

    await page.keyboard.press('Control+Tab');
    await page.waitForTimeout(200);
    assert.equal(await doc(), 'alpha second');
  });

  await run('options.match-case', async () => {
    await fresh('Alpha alpha ALPHA');
    await openFind();
    await setSearch('Alpha');
    assert.equal(await matches(), 3);
    await page.locator('.cm-search input[name="case"]').check();
    await page.waitForTimeout(100);
    assert.equal(await matches(), 1);
  });

  await run('options.whole-word', async () => {
    await fresh('cat concatenate cat');
    await openFind();
    await setSearch('cat');
    assert.equal(await matches(), 3);
    await page.locator('.cm-search input[name="word"]').check();
    await page.waitForTimeout(100);
    assert.equal(await matches(), 2);
  });

  await run('options.regexp-capture-replacement', async () => {
    await fresh('Chapter 1\nchapter 2\nChapter 3');
    await openReplace();
    await page.locator('.cm-search input[name="case"]').check();
    await page.locator('.cm-search input[name="re"]').check();
    await setSearch('Chapter (\\d)');
    await setReplace('Part $1');
    assert.equal(await matches(), 2);
    await page.locator('.cm-search button[name="replaceAll"]').click();
    await page.waitForTimeout(120);
    assert.equal(await doc(), 'Part 1\nchapter 2\nPart 3');
  });

  await run('options.no-matches-and-invalid-regexp', async () => {
    await fresh('alpha beta');
    await openReplace();
    await setSearch('zzz');
    assert.equal(await matches(), 0);
    await setReplace('omega');
    await page.locator('.cm-search button[name="replaceAll"]').click();
    assert.equal(await doc(), 'alpha beta');

    await page.locator('.cm-search input[name="re"]').check();
    await setSearch('[');
    await page.waitForTimeout(100);
    assert.equal(await matches(), 0);
    await page.locator('.cm-search button[name="replaceAll"]').click();
    assert.equal(await doc(), 'alpha beta');
    assert.equal(pageErrors.length, 0, pageErrors.join('\n'));
  });

  await run('options.unicode-accents-and-enie', async () => {
    await fresh('canción ñandú déjà vu\nCANCIÓN ÑANDÚ DÉJÀ VU');
    await openFind();
    await setSearch('ñ');
    await searchInput().press('Enter');
    await page.waitForTimeout(100);
    assert.equal(await matches(), 2);
    await setSearch('déjà');
    await searchInput().press('Enter');
    await page.waitForTimeout(100);
    assert.equal(await matches(), 2);
    await page.locator('.cm-search input[name="case"]').check();
    await page.waitForTimeout(100);
    assert.equal(await matches(), 1);
  });

  await run('integrity.undo-with-replace-button-focused', async () => {
    await fresh('alpha beta alpha');
    await openReplace();
    await setSearch('alpha');
    await setReplace('omega');
    await page.locator('.cm-search button[name="replaceAll"]').click();
    await page.waitForTimeout(120);
    assert.equal(await doc(), 'omega beta omega');
    assert.equal(
      await page.locator('.cm-search button[name="replaceAll"]').evaluate(
        (node) => node === document.activeElement,
      ),
      true,
      'replace all button should retain focus after click',
    );
    await page.keyboard.press('Control+z');
    await page.waitForTimeout(120);
    assert.equal(await doc(), 'alpha beta alpha');
  });

  await run('integrity.markdown-blocks-untouched', async () => {
    const markdown = [
      '# TARGET heading',
      '',
      '- TARGET item',
      '- [ ] TARGET task',
      '',
      '| Col |',
      '| --- |',
      '| TARGET |',
      '',
      '[TARGET](https://example.com/TARGET)',
      '',
      '`TARGET`',
      '',
      '```mermaid',
      'graph TD; A-->B;',
      '```',
      '',
      'TARGET end',
    ].join('\n');
    await fresh(markdown);
    await openReplace();
    await setSearch('TARGET');
    await setReplace('DONE');
    await page.locator('.cm-search button[name="replaceAll"]').click();
    await page.waitForTimeout(150);
    assert.equal(await doc(), markdown.replaceAll('TARGET', 'DONE'));
  });

  await run('integrity.undo-redo-replace-all-and-dirty', async () => {
    await fresh('alpha beta alpha');
    await openReplace();
    await setSearch('alpha');
    await setReplace('omega');
    await page.locator('.cm-search button[name="replaceAll"]').click();
    await page.waitForTimeout(120);
    assert.equal(await doc(), 'omega beta omega');
    assert.match(await statusText(), /Unsaved changes/);

    await page.locator('.cm-content').click();
    await page.keyboard.press('Control+z');
    await page.waitForTimeout(100);
    assert.equal(await doc(), 'alpha beta alpha');
    assert.match(await statusText(), /Unsaved changes/);

    await page.keyboard.press('Control+Shift+Z');
    await page.waitForTimeout(100);
    assert.equal(await doc(), 'omega beta omega');

    for (let index = 0; index < 8; index += 1) {
      if ((await doc()) === '') break;
      await page.keyboard.press('Control+z');
      await page.waitForTimeout(60);
    }
    assert.equal(await doc(), '');
    assert.match(await statusText(), /Saved/);
  });

  await run('keyboard.command-palette-opens-find-and-replace', async () => {
    await fresh('alpha beta');
    await page.keyboard.press('Control+Shift+p');
    const paletteInput = page.locator('input[aria-label="Search commands"]');
    await paletteInput.waitFor();
    await paletteInput.pressSequentially('find in document', { delay: 3 });
    await page.waitForTimeout(100);
    await paletteInput.press('Enter');
    await page.waitForSelector('.cm-search');
    assert.equal(await searchInput().evaluate((node) => node === document.activeElement), true);
    await page.keyboard.press('Escape');
    await page.waitForTimeout(100);

    await page.keyboard.press('Control+Shift+p');
    await paletteInput.waitFor();
    await paletteInput.pressSequentially('find and replace', { delay: 3 });
    await page.waitForTimeout(100);
    await paletteInput.press('Enter');
    await page.waitForSelector('.cm-search');
    assert.equal(await replaceInput().evaluate((node) => node === document.activeElement), true);
  });

  await run('keyboard.quick-open-and-palette-do-not-conflict', async () => {
    await fresh('alpha beta');
    await openFind();
    await setSearch('alpha');
    await page.keyboard.press('Control+p');
    await page.waitForSelector('dialog[aria-label="Quick Open"]');
    await page.keyboard.press('Escape');
    await page.waitForTimeout(100);
    assert.equal(await page.locator('dialog[aria-label="Quick Open"]').count(), 0);

    await page.keyboard.press('Control+Shift+p');
    await page.waitForSelector('dialog[aria-label="Command palette"]');
    await page.keyboard.press('Escape');
    await page.waitForTimeout(100);
    assert.equal(await page.locator('dialog[aria-label="Command palette"]').count(), 0);
  });

  await run('keyboard.search-does-not-open-in-quick-open-or-help', async () => {
    await fresh('alpha beta');
    await page.keyboard.press('Control+p');
    await page.waitForSelector('dialog[aria-label="Quick Open"]');
    await page.keyboard.press('Control+f');
    await page.waitForTimeout(100);
    assert.equal(await page.locator('.cm-search').count(), 0);
    await page.keyboard.press('Escape');
    await page.waitForTimeout(100);

    await page.keyboard.press('F1');
    await page.waitForSelector('dialog');
    await page.keyboard.press('Control+f');
    await page.waitForTimeout(100);
    assert.equal(await page.locator('.cm-search').count(), 0);
    await page.keyboard.press('Escape');
  });

  await run('keyboard.markdown-shortcut-still-works', async () => {
    await fresh('bold');
    await page.locator('.cm-content').click();
    await page.keyboard.press('Control+a');
    await page.keyboard.press('Control+b');
    await page.waitForTimeout(100);
    assert.equal(await doc(), '**bold**');
  });

  await run('keyboard.search-panel-does-not-run-markdown-shortcuts', async () => {
    await fresh('alpha beta');
    await openFind();
    await setSearch('alpha');
    await searchInput().press('Control+b');
    await page.waitForTimeout(100);
    assert.equal(await doc(), 'alpha beta');
  });

  await run('keyboard.search-in-zen-closes-panel-without-leaving-zen', async () => {
    await fresh('alpha beta');
    await page.keyboard.press('Control+Alt+z');
    await page.waitForTimeout(150);
    await page.locator('.cm-content').click();
    await page.keyboard.press('Control+f');
    await page.waitForSelector('.cm-search');
    await setSearch('alpha');
    await page.keyboard.press('Escape');
    await page.waitForTimeout(150);
    assert.equal(await page.locator('.cm-search').count(), 0);
    assert.equal(await page.locator('.topbar').count(), 0);
    assert.equal(await page.locator('.zen-mode-indicator').count(), 1);
  });

  await run('performance.large-document-search-replace-undo', async () => {
    await fresh('');
    const lines = Array.from(
      { length: 2500 },
      (_, index) => `Line ${index + 1}: ${index % 10 === 0 ? 'needle' : 'ordinary text'} with some padding.`,
    );
    const expected = lines.join('\n').replaceAll('needle', 'found');
    await page.evaluate((text) => {
      const view = document.querySelector('.cm-content')?.cmTile?.view;
      if (!view) throw new Error('EditorView unavailable');
      view.dispatch({ changes: { from: 0, to: view.state.doc.length, insert: text } });
    }, lines.join('\n'));
    await openFind();
    await setSearch('needle');
    assert.ok((await matches()) > 0, 'no visible matches highlighted');
    await setSearch('');
    await openReplace();
    await setSearch('needle');
    await setReplace('found');
    const replaceStarted = performance.now();
    await page.locator('.cm-search button[name="replaceAll"]').click();
    await page.waitForFunction(
      () => document.querySelector('.cm-content')?.cmTile?.view?.state.doc.toString().includes('found'),
      undefined,
      { timeout: 30000 },
    );
    const replaceMs = Math.round(performance.now() - replaceStarted);
    assert.equal(await doc(), expected);
    await page.locator('.cm-content').click();
    const undoStarted = performance.now();
    await page.keyboard.press('Control+z');
    await page.waitForTimeout(200);
    const undoMs = Math.round(performance.now() - undoStarted);
    assert.equal(await doc(), lines.join('\n'));
    console.log(`  large-doc replace=${replaceMs}ms undo=${undoMs}ms`);
  });

  console.log(`RESULT ${label} ${JSON.stringify({ results, pageErrors })}`);
} finally {
  await browser.close();
}
