// UPCitemdb — global UPC/EAN, strongest for US retail. No key: trial endpoint, 100 requests/day per IP (verified).
// With UPCITEMDB_KEY (paid DEV plan) it uses /prod/v1. Its recorded prices have no currency, so they are not used as prices.
import { clean } from '../util.mjs';

export const upcitemdb = {
  id: 'upcitemdb', name: 'UPCitemdb', homepage: 'https://www.upcitemdb.com', license: 'Commercial terms; free trial for low volume',
  cost: 'Free trial 100/day, no key; paid plans for more', countries: ['*'], keys: ['UPCITEMDB_KEY (optional)'], verified: true,
  configured: () => true,
  async lookup(code, { fetchJson, env }) {
    const key = env.UPCITEMDB_KEY;
    const d = await fetchJson(`https://api.upcitemdb.com/prod/${key ? 'v1' : 'trial'}/lookup?upc=${code}`, key ? { headers: { user_key: key, key_type: '3scale' } } : {});
    const it = d?.items?.[0];
    if (!it) return null;
    const offers = (it.offers || []).filter(o => o.currency && o.price > 0).map(o => ({ price: o.price, currency: o.currency, store: clean(o.merchant), url: o.link || null }));
    return {
      source: 'upcitemdb', url: `https://www.upcitemdb.com/upc/${code}`,
      names: { en: clean(it.title) }, brand: clean(it.brand), size: clean(it.size) || null,
      images: (it.images || []).filter(u => /^https:/.test(u)).slice(0, 3),
      categories: it.category ? [clean(it.category.split('>').pop())] : [], offers,
    };
  },
};
