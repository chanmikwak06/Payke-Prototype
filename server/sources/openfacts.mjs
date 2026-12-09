// Open Food Facts / Open Beauty Facts — free, no key, ODbL (attribution + share-alike), worldwide, community data.
import { clean } from '../util.mjs';

const FIELDS = 'code,product_name,product_name_en,product_name_ja,product_name_ko,generic_name,brands,quantity,image_front_url,image_url,categories_tags,ingredients_text,ingredients_text_en,ingredients_text_ja,ingredients_text_ko,allergens_tags,nutriments';
const NUTRIENTS = [['energyKcal', 'energy-kcal_100g'], ['fat', 'fat_100g'], ['carbs', 'carbohydrates_100g'], ['sugars', 'sugars_100g'], ['protein', 'proteins_100g'], ['salt', 'salt_100g']];
const enTags = tags => (tags || []).filter(t => t.startsWith('en:')).map(t => t.slice(3).replace(/-/g, ' '));

function make(id, name, host) {
  const toPartial = (p, code) => {
    const nutrition = Object.fromEntries(NUTRIENTS.filter(([, k]) => typeof p.nutriments?.[k] === 'number').map(([n, k]) => [n, p.nutriments[k]]));
    return {
      source: id, url: `https://${host}/product/${code}`,
      names: { en: clean(p.product_name_en), ja: clean(p.product_name_ja), ko: clean(p.product_name_ko), orig: clean(p.product_name) },
      brand: clean((p.brands || '').split(',')[0]), size: clean(p.quantity),
      images: [p.image_front_url || p.image_url].filter(Boolean),
      categories: enTags(p.categories_tags).slice(-3),
      ingredientsText: clean(p.ingredients_text_en || p.ingredients_text || p.ingredients_text_ja || p.ingredients_text_ko),
      allergens: enTags(p.allergens_tags),
      nutrition: Object.keys(nutrition).length ? { per: '100 g', ...nutrition } : null,
    };
  };
  return {
    id, name, homepage: `https://${host}`, license: 'ODbL 1.0 (attribution, share-alike)', cost: 'Free, no key', countries: ['*'],
    keys: [], verified: true,
    configured: () => true,
    async lookup(code, { fetchJson }) {
      const d = await fetchJson(`https://${host}/api/v2/product/${code}.json?fields=${FIELDS}`);
      return d?.status === 1 ? toPartial(d.product, code) : null;
    },
    async search(q, { fetchJson }) {
      const f = 'code,product_name,product_name_en,brands,quantity,image_front_small_url';
      // OFF's old search.pl now asks bots to log in; its newer search service doesn't. OBF still answers search.pl.
      const d = id === 'off' ? await fetchJson(`https://search.openfoodfacts.org/search?q=${encodeURIComponent(q)}&page_size=24&fields=${f}`)
        : await fetchJson(`https://${host}/cgi/search.pl?search_terms=${encodeURIComponent(q)}&search_simple=1&action=process&json=1&page_size=24&fields=${f}`);
      return (d?.hits || d?.products || []).filter(p => p.product_name || p.product_name_en).map(p => ({
        source: id, code: p.code, name: clean(p.product_name_en || p.product_name), brand: clean(String([].concat(p.brands || '')[0] || '').split(',')[0].replace(/^[a-z]{2}:/, '')), size: clean(p.quantity), image: p.image_front_small_url || null }));
    },
  };
}

export const openFoodFacts = make('off', 'Open Food Facts', 'world.openfoodfacts.org');
export const openBeautyFacts = make('obf', 'Open Beauty Facts', 'world.openbeautyfacts.org');
