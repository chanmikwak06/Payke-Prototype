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
