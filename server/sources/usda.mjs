// USDA FoodData Central — US branded foods, free, public domain (CC0). Key from api.data.gov (free);
// without FDC_API_KEY it uses DEMO_KEY, which is rate-limited to a handful of calls per hour (verified working).
// Barcodes match on gtinUpc, which FDC stores as 14 digits.
import { clean, gtin14 } from '../util.mjs';

const N = { energyKcal: ['Energy', 'KCAL'], fat: ['Total lipid (fat)'], carbs: ['Carbohydrate, by difference'], sugars: ['Total Sugars'], protein: ['Protein'], sodiumMg: ['Sodium, Na'] };
const nutrition = list => {
  const out = {};
  for (const [k, [name, unit]] of Object.entries(N)) {
    const n = (list || []).find(x => x.nutrientName === name && (!unit || x.unitName === unit));
    if (n && typeof n.value === 'number') out[k] = n.value;
  }
  return Object.keys(out).length ? { per: '100 g', ...out } : null;
};
const title = s => s && s === s.toUpperCase() ? s.toLowerCase().replace(/\b\w/g, c => c.toUpperCase()) : s;

export const usda = {
  id: 'usda', name: 'USDA FoodData Central', homepage: 'https://fdc.nal.usda.gov', license: 'Public domain (CC0 1.0)',
  cost: 'Free; api.data.gov key (DEMO_KEY works for testing)', countries: ['US'], keys: ['FDC_API_KEY (optional)'], verified: true,
  configured: () => true,
  async lookup(code, { fetchJson, env }) {
    const g = gtin14(code);
    const d = await fetchJson(`https://api.nal.usda.gov/fdc/v1/foods/search?api_key=${env.FDC_API_KEY || 'DEMO_KEY'}&query=${g}&dataType=Branded&pageSize=3`);
    const f = (d?.foods || []).find(x => x.gtinUpc && gtin14(x.gtinUpc) === g);
    if (!f) return null;
    return {
      source: 'usda', url: `https://fdc.nal.usda.gov/food-details/${f.fdcId}/nutrients`,
      names: { en: clean(title(f.description)) }, brand: clean(f.brandName || f.brandOwner),
      size: f.packageWeight ? clean(f.packageWeight) : f.servingSize ? `${f.servingSize} ${f.servingSizeUnit || ''} serving`.trim() : null,
      categories: f.brandedFoodCategory ? [clean(f.brandedFoodCategory)] : [],
      ingredientsText: clean(f.ingredients), nutrition: nutrition(f.foodNutrients),
    };
  },
  async search(q, { fetchJson, env }) {
    const d = await fetchJson(`https://api.nal.usda.gov/fdc/v1/foods/search?api_key=${env.FDC_API_KEY || 'DEMO_KEY'}&query=${encodeURIComponent(q)}&dataType=Branded&pageSize=6`);
    return (d?.foods || []).map(f => ({ source: 'usda', code: f.gtinUpc ? f.gtinUpc.replace(/^0+(?=\d{12,13}$)/, '') : null, name: clean(title(f.description)), brand: clean(f.brandName || f.brandOwner), size: clean(f.packageWeight) || null, image: null }));
  },
};
