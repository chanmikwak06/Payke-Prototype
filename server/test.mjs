// Offline tests: node --test server/test.mjs   (no network; live checks are in check-live.mjs)
import test from 'node:test';
import assert from 'node:assert/strict';
import { writeFileSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { validGtin, countryOf, gtin14, fixMojibake, clean, loadEnv } from './util.mjs';
import { merge } from './catalog.mjs';

test('barcodes: check digit, GS1 country, GTIN-14', () => {
  assert.equal(validGtin('4901305410197'), true);
  assert.equal(validGtin('4901305410198'), false);
  assert.equal(validGtin('45019517'), true);              // EAN-8 (Pocari)
  assert.equal(validGtin('049000028911'), true);          // UPC-A
  assert.equal(countryOf('4901305410197'), 'JP');
  assert.equal(countryOf('45019517'), 'JP');
  assert.equal(countryOf('8801043014809'), 'KR');
  assert.equal(countryOf('049000028911'), 'US');
  assert.equal(countryOf('5000112637922'), null);         // UK: not a launch market
  assert.equal(gtin14('049000028911'), '00049000028911');
});

test('text: UPCitemdb mojibake is repaired, clean text left alone', () => {
  assert.equal(fixMojibake('Matcha Milk Powderï¼ˆsoft Flavor)'), 'Matcha Milk Powder（soft Flavor)');
  assert.equal(fixMojibake('Café'), 'Café');
  assert.equal(clean('  <b>Diet</b>  Coke '), 'Diet Coke');
  assert.equal(clean(''), null);
});

test('env: inline comments and empty values are not keys', () => {
  const dir = mkdtempSync(join(tmpdir(), 'payke-'));
  writeFileSync(join(dir, '.env'), 'FDC_API_KEY=            # free at example\nNAVER_CLIENT_ID=abc # mine\nX="quoted"\n');
  const env = loadEnv(join(dir, '.env'));
  assert.equal(env.FDC_API_KEY, '');
  assert.equal(env.NAVER_CLIENT_ID, 'abc');
  assert.equal(env.X, 'quoted');
});

test('merge: trusted source wins each field, sources recorded, nothing invented', () => {
  const m = merge('4901305410197', [
    { source: 'upcitemdb', url: 'u', names: { en: 'Tsujiri Matcha Milk Powder 200g' }, brand: 'kataoka', images: ['https://img/u.jpg'], categories: ['Drinkware'], offers: [] },
    { source: 'off', url: 'o', names: { en: null, orig: 'Matcha Milk', ja: '辻利 抹茶ミルク' }, brand: 'Tsujiri', size: '200 g', images: [], categories: ['beverages'], ingredientsText: 'Sugar, milk, matcha', allergens: ['milk'], nutrition: null },
    { source: 'yahoojp', url: 'y', names: { ja: '辻利 抹茶ミルク 200g' }, images: [], offers: [{ price: 698, currency: 'JPY', store: 'A' }, { price: 540, currency: 'JPY', store: 'B' }, { price: 600, currency: 'JPY', store: 'C' }] },
    null,
  ]);
  assert.equal(m.found, true);
  assert.equal(m.country, 'JP');
  assert.equal(m.name, 'Tsujiri Matcha Milk Powder 200g');   // en beats orig; OFF had no en name
  assert.equal(m.names.ja, '辻利 抹茶ミルク');                 // OFF outranks Yahoo for names
  assert.equal(m.brand, 'Tsujiri'); assert.equal(m.fieldSources.brand, 'off');
  assert.equal(m.size, '200 g');
  assert.deepEqual(m.images, ['https://img/u.jpg']);           // OFF had none, so the next source's image is used
  assert.deepEqual(m.allergens, ['milk']);
  assert.equal(m.nutrition, null);                             // no source had it → stays empty
  assert.deepEqual(m.prices.JPY, { min: 540, median: 600, count: 3 });
  assert.equal(m.offers[0].source, 'yahoojp');
  assert.deepEqual(m.sources.map(s => s.id), ['upcitemdb', 'off', 'yahoojp']);
  assert.equal(merge('4901305410197', [null, null]).found, false);
});

test('ai: JSON is taken out of prose, bad requests are refused before any model call', async () => {
  const { parseJson, runAi, compact } = await import('./ai.mjs');
  assert.deepEqual(parseJson('Sure!\n```json\n{"a":{"b":1}}\n```'), { a: { b: 1 } });
  assert.throws(() => parseJson('no json here'));
  assert.equal((await runAi({ task: 'nope' }, {})).error, 'Unknown task');
  assert.equal((await runAi({ task: 'search', q: '  ' }, {})).error, 'Empty question');
  assert.equal((await runAi({ task: 'product', q: 'hi' }, {})).error, 'No product');
  assert.equal((await runAi({ task: 'compare', products: [{}] }, {})).error, 'Need two products');
  assert.equal((await runAi({ task: 'photo', image: 'data:text/html;base64,AAAA' }, {})).error, 'No image');
  assert.deepEqual(compact({ name: 'X', contains: null, glance: [] }).alertIngredients, 'no ingredient list in the sources');
});

test('ai: an open-database hit only counts as the recommended product when brand and product words match', async () => {
  const { sameProduct: same } = await import('./ai.mjs');
  assert.equal(same({ brand: 'Anua', name: 'Heartleaf 77% Soothing Toner' }, { brand: 'Anua', name: 'Anua Heartleaf 77 Soothing Toner' }), true);
  assert.equal(same({ brand: 'Nestlé', name: 'Kit Kat Mini Matcha' }, { brand: 'nestle', name: 'Kit Kat Mini Double Matcha Biscuit' }), true);
  assert.equal(same({ brand: 'Nestlé Japan', name: 'Kit Kat Mini Double Matcha Biscuit' }, { brand: 'nestle', name: 'Kit Kat Mini Double Matcha Biscuit' }), true);
  assert.equal(same({ brand: 'Glico', name: 'Pocky' }, { brand: 'Glico', name: 'pocky panda, wheat cracker' }), false); // a variant
  assert.equal(same({ brand: 'Glico', name: 'Pocky Chocolate' }, { brand: 'Lotte', name: 'Pepero Chocolate' }), false); // another brand
});

test('ai: a Yahoo! JAPAN listing matches by the name and brand printed on the Japanese pack', async () => {
  const { sameProductJa: same } = await import('./ai.mjs');
  const lemon = { nameJa: 'スーパーレモン', brandJa: 'ノーベル' };
  assert.equal(same(lemon, { name: '【6袋セット】ノーベル製菓 スーパーレモン 88g' }), true);  // set and size in the title
  assert.equal(same(lemon, { name: 'ＵＨＡ味覚糖 シゲキックス スーパーレモン' }), false);        // another brand
  assert.equal(same({ nameJa: 'ピュレグミ レモン', brandJa: 'カンロ' }, { name: 'カンロ ピュレグミ レモン 56g×6袋' }), true);
  assert.equal(same({ nameJa: 'ピュレグミ レモン', brandJa: 'カンロ' }, { name: 'カンロ ピュレグミ グレープ 56g' }), false); // another flavour
  assert.equal(same({ nameJa: '極潤 ヒアルロン液', brandJa: '肌ラボ' }, { brand: 'ロート製薬', name: '肌ラボ 極潤 ﾋｱﾙﾛﾝ液 170ml' }), true); // half-width kana
  assert.equal(same({ nameJa: 'ハイチュウ', brandJa: '森永製菓' }, { name: '森永 ハイチュウ グレープ 12粒' }), true);    // shortened maker name
  assert.equal(same({ name: 'Pocky' }, { name: 'ポッキー' }), false);                         // no Japanese name given
});

test('wikipedia photo: only an article whose title is the product itself', async () => {
  const { titleFits: fits } = await import('./wikiphoto.mjs');
  const chew = { brand: 'Morinaga', name: 'Hi-Chew Assorted', nameJa: 'ハイチュウ', brandJa: '森永製菓' };
  assert.equal(fits('Hi-Chew', chew, 'en'), true);
  assert.equal(fits('Morinaga & Company', chew, 'en'), false);                 // the maker
  assert.equal(fits('Morinaga', chew, 'en'), false);
  assert.equal(fits('Kit Kats in Japan', { brand: 'Nestlé', name: 'Kit Kat Mini Double Matcha' }, 'en'), false); // a topic page
  assert.equal(fits('Lemon', { brand: 'Nobel', name: 'Super Lemon Candy' }, 'en'), false);  // a word inside the name
  assert.equal(fits('Pocky', { brand: 'Glico', name: 'Pocky Chocolate' }, 'en'), true);
  assert.equal(fits('ピュレグミ', { nameJa: 'ピュレグミ', brandJa: 'カンロ' }, 'ja'), true);
  assert.equal(fits('ピュレグミ', { nameJa: 'ピュレグミ レモン', brandJa: 'カンロ' }, 'ja'), false); // Japanese: exact title only
  assert.equal(fits('グミ', { nameJa: 'グミ マスカット', brandJa: '春日井' }, 'ja'), false);       // too generic
  assert.equal(fits('カンロ', { nameJa: 'カンロ飴', brandJa: 'カンロ' }, 'ja'), false);           // the maker
  const { descFits } = await import('./wikiphoto.mjs');
  assert.equal(descFits('Japanese fruit chew confectionary', 'en'), true);
  assert.equal(descFits('Arboreal herbivorous marsupial native to Australia', 'en'), false); // "Koala" for Koala no March
  assert.equal(descFits('Korean barbecued chicken dish', 'en'), false);                      // "Buldak" for Buldak ramen
  assert.equal(descFits('明治が製造販売するチョコレートスナック菓子', 'ja'), true);
  assert.equal(descFits(undefined, 'en'), false);
});
