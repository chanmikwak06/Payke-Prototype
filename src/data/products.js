// Product data shown in the prototype.
// `src` on each product records where each fact comes from, so the prototype can say it and
// the README can separate verified data from guide values:
//   OBF = Open Beauty Facts, OFF = Open Food Facts (looked up by JAN, Dec 2026)
//   FIGMA = copy and figures from the Payke Global — UX Foundation file
//   MAKER = the maker's published package text, summarized
//   GUIDE = typical Tokyo drugstore / shop price; not live
// Images are the product photos already placed in the Figma file.

export const CATEGORIES = [
  { id: 'skincare', label: 'Skincare', image: 'interests/skincare.png' },
  { id: 'snacks', label: 'Snacks', image: 'interests/snacks.png' },
  { id: 'medicine', label: 'Medicine', image: 'interests/medicine.png' },
  { id: 'cosmetics', label: 'Cosmetics', image: 'interests/cosmetics.png' },
  { id: 'souvenirs', label: 'Souvenirs', image: 'products/tokyo-banana.png' },
  { id: 'drinks', label: 'Drinks', image: 'products/pocari-sweat.png' },
];

export const ALERTS = [
  { id: 'alcohol', label: 'Alcohol' }, { id: 'fragrance', label: 'Fragrance' }, { id: 'parabens', label: 'Parabens' },
  { id: 'gluten', label: 'Gluten' }, { id: 'nuts', label: 'Nuts' }, { id: 'dairy', label: 'Dairy' },
  { id: 'pork', label: 'Pork' }, { id: 'soy', label: 'Soy' },
];

export const PRIORITIES = [
  { id: 'value', label: 'Best value' }, { id: 'rated', label: 'Top rated' },
  { id: 'local', label: 'Local favorites' }, { id: 'gentle', label: 'Gentle ingredients' },
];
// profile.priority: a list of ids, [] = None, undefined = not answered yet. Older profiles saved one id (or null).
export const prioritiesOf = profile => (profile?.priority == null ? [] : [].concat(profile.priority));

export const USD_RATE = 157; // ¥157 = $1, as in the Figma profile screen

import { COLLECTION, MAKER_SHOTS, MAKER_NOTES } from './collection.js';

export const PRODUCTS = [
  {
    id: 'senka-perfect-whip', jan: '4550516474568', janVerified: 'OBF',
    name: 'Senka Perfect Whip', nameJa: 'センカ パーフェクトホイップａ', brand: 'Senka (Fine Today)',
    category: 'skincare', type: 'Face wash', sub: 'Whipped-foam face wash', size: '120 g', grams: 120, price: 528,
    image: 'products/senka-perfect-whip.png', looks: ['blue', 'tube', 'face wash', 'foam', 'white'],
    summary: 'A micro-foam face wash that cleans thoroughly and leaves skin smooth. Light white-floral scent.',
    glance: [['Type', 'Face wash'], ['Scent', 'White floral'], ['Size', '120 g'], ['Made in', 'Japan']], describe: 'a fine foam that cleans thoroughly',  // A1 copy (619:24142)
    tags: ['Face wash', 'White floral scent', '120 g'],
    contains: ['fragrance'],
    ingredients: [
      { name: 'Fragrance', role: 'Scent', alert: 'fragrance' },
      { name: 'Hyaluronic acid', role: 'Moisturizing' },
      { name: 'Silk-derived protein', role: 'Conditioning' },
      { name: 'Surfactants and betaines', role: 'Cleansing base' },
      { name: 'Preservatives', role: 'Keeps it stable' },
    ],
    ingredientsSource: 'Grouped from the full Japanese list · Source: Sundrug Online',
    howTo: ['Wet your hands and face', 'Squeeze about 2 cm into your palm', 'Add a little water and whip into foam', 'Wash gently, then rinse well'],
    howToSource: 'Translated from the Japanese directions · Source: @cosme Shopping',
    claims: { sensitive: false },
    src: { jan: 'OBF', name: 'OBF', copy: 'FIGMA', ingredients: 'FIGMA', price: 'FIGMA' },
  },
  {
    id: 'melano-cc', jan: '4987241169658', janVerified: 'OBF',
    name: 'Melano CC', nameJa: 'メラノCC 薬用しみ集中対策美容液', brand: 'Rohto',
    category: 'skincare', type: 'Serum', sub: 'Vitamin C spot care · quasi-drug', size: '20 mL', grams: 20, price: 958,
    image: 'products/melano-cc.png', looks: ['yellow', 'orange', 'small', 'bottle', 'serum', 'vitamin c'],
    summary: 'A targeted serum with activated vitamin C for dark spots and dullness. Japan classes it as a quasi-drug (医薬部外品).',
    glance: [['Type', 'Serum'], ['Class', 'Quasi-drug'], ['Size', '20 mL'], ['Made in', 'Japan']],
    tags: ['Serum', 'Vitamin C', '20 mL'],
    contains: ['alcohol', 'fragrance'],
    ingredients: [
      { name: 'Ascorbic acid (activated vitamin C)', role: 'Active · spots' },
      { name: 'Dipotassium glycyrrhizinate', role: 'Active · calming' },
      { name: 'Vitamin E derivative', role: 'Conditioning' },
      { name: 'Ethanol', role: 'Solvent', alert: 'alcohol' },
      { name: 'Fragrance', role: 'Citrus scent', alert: 'fragrance' },
    ],
    ingredientsSource: 'Key ingredients from the maker’s listing (Rohto)',
    howTo: ['Cleanse, then apply toner', 'Put 2–3 drops on your fingertip', 'Press onto spots, or spread over the whole face', 'Use morning and night'],
    howToSource: 'Summarized from the maker’s directions (Rohto)',
    claims: { sensitive: false },
    src: { jan: 'OBF', name: 'OBF', ingredients: 'MAKER', price: 'FIGMA' },
  },
  {
    id: 'pocari-sweat', jan: '45019517', janVerified: 'OFF',
    name: 'Pocari Sweat', nameJa: 'ポカリスエット', brand: 'Otsuka',
    category: 'drinks', type: 'Drink', sub: 'Electrolyte drink', size: '500 mL', price: 160,
    image: 'products/pocari-sweat.png', looks: ['blue', 'white', 'bottle', 'drink', 'clear'],
    summary: 'Japan’s best-known ion-supply drink: lightly sweet, with salts close to the body’s own fluids. 25 kcal per 100 mL.',
    glance: [['Type', 'Soft drink'], ['Energy', '25 kcal / 100 mL'], ['Sugars', '6.2 g / 100 mL'], ['Size', '500 mL']],
    tags: ['Electrolyte', '500 mL', '25 kcal / 100 mL'],
    contains: [],
    ingredients: [
      { name: 'Sugar, glucose-fructose syrup', role: 'Sweetener' },
      { name: 'Fruit juice', role: 'Flavor' },
      { name: 'Salt, potassium chloride, magnesium chloride', role: 'Electrolytes' },
      { name: 'Calcium lactate', role: 'Mineral' },
      { name: 'Acidulant, flavoring, seasoning (amino acid)', role: 'Taste' },
      { name: 'Vitamin C', role: 'Antioxidant' },
    ],
    ingredientsSource: 'Translated from the Japanese label · Source: Open Food Facts',
    howTo: ['Best served chilled', 'Drink after sweating, bathing or a long walk'],
    howToSource: 'Summarized from the maker’s guidance (Otsuka)', howTab: 'When to drink', howKind: 'tips',
    src: { jan: 'OFF', ingredients: 'OFF', nutrition: 'OFF', price: 'GUIDE' },
  },
  {
    id: 'tsujiri-matcha-milk', jan: '4901305410197', janVerified: 'OFF',
    name: 'Tsujiri Matcha Milk', nameJa: '辻利 抹茶ミルク', brand: 'Tsujiri (Kataoka)',
    category: 'drinks', type: 'Powder', sub: 'Instant matcha latte, just add water', size: '200 g', price: 698,
    image: 'products/tsujiri-matcha-milk.png', looks: ['green', 'pouch', 'bag', 'matcha', 'tea', 'powder'],
    summary: 'Uji matcha blended with milk and sugar. Stir into hot or cold water for a matcha latte.',
    glance: [['Type', 'Instant drink'], ['Energy', '76 kcal / 100 g prepared'], ['Allergens', 'Milk, soy'], ['Size', '200 g']],
    tags: ['Matcha', 'Contains milk, soy', '200 g'],
    contains: ['dairy', 'soy'],
    ingredients: [
      { name: 'Sugar, maltodextrin', role: 'Sweetener' },
      { name: 'Matcha', role: 'Green tea' },
      { name: 'Whole milk powder, lactose, condensed skimmed milk', role: 'Milk', alert: 'dairy' },
      { name: 'Vegetable oil, sodium caseinate', role: 'Creaminess', alert: 'dairy' },
      { name: 'Emulsifier (soy lecithin)', role: 'Texture', alert: 'soy' },
    ],
    ingredientsSource: 'From the English label · Source: Open Food Facts',
    howTo: ['Put about 2 heaped spoonfuls in a cup', 'Add hot or cold water or milk', 'Stir until smooth'],
    howToSource: 'Summarized from the package directions', howTab: 'How to make',
    src: { jan: 'OFF', ingredients: 'OFF', allergens: 'OFF', price: 'GUIDE' },
  },
  {
    id: 'tokyo-banana', jan: '4534315000029', janVerified: 'OFF',
    name: 'Tokyo Banana', nameJa: '東京ばな奈「見ぃつけたっ」', brand: 'Tokyo Banana (Grapestone)',
    category: 'souvenirs', type: 'Sponge cake', sub: 'Banana custard sponge · Tokyo’s classic gift', size: '8 pcs', price: 1296,
    image: 'products/tokyo-banana.png', looks: ['yellow', 'box', 'banana', 'cake', 'gift', 'red box'],
    summary: 'Fluffy sponge cake filled with banana custard cream, a classic Tokyo souvenir since 1991.',
    glance: [['Type', 'Sponge cake'], ['Size', '4, 8 or 12 pcs'], ['Ingredients', 'Not listed'], ['Made by', 'Grapestone']], priceFor: 8,  // E6 619:24313
    tags: ['Souvenir', '8 pcs'],
    contains: null, // no ingredient list yet → the E6 "Missing info" state
    ingredients: null,
    howTo: ['Keep at room temperature, away from sunlight', 'Best within a week of purchase'],
    howToSource: 'Summarized from the box', howTab: 'Storage', howKind: 'tips',
    src: { jan: 'OFF', nutrition: 'OFF', price: 'FIGMA' },
  },
  {
    id: 'biore-uv-aqua-rich', jan: null, janVerified: null,
    name: 'Biore UV Aqua Rich Essence', nameJa: 'ビオレUV アクアリッチ ウォータリーエッセンス', brand: 'Biore (Kao)',
    category: 'skincare', type: 'Sunscreen', sub: 'SPF50+ PA++++ · watery essence', size: '70 g', grams: 70, price: 1078,
    image: 'products/biore-uv-aqua-rich.png', looks: ['blue', 'turquoise', 'tube', 'sunscreen'],
    summary: 'A watery, light sunscreen essence that spreads easily and dries without a white cast.',
    glance: [['Type', 'Sunscreen'], ['Protection', 'SPF50+ · PA++++'], ['Size', '70 g'], ['Made in', 'Japan']],
    tags: ['Sunscreen', 'SPF50+', '70 g'],
    sunscreen: { texture: 'Essence', water: 'Very water resistant', spf: 'SPF50+ · PA++++ · face and body' },
    contains: ['alcohol'],
    ingredients: [
      { name: 'UV filters', role: 'Sun protection' },
      { name: 'Ethanol', role: 'Light, quick-drying feel', alert: 'alcohol' },
      { name: 'Hyaluronic acid, citrus extract', role: 'Moisturizing' },
    ],
    ingredientsSource: 'Key ingredients from the maker’s listing (Kao)',
    howTo: ['Shake well', 'Apply generously to face and body', 'Reapply after towel-drying or heavy sweating'],
    howToSource: 'Summarized from the maker’s directions (Kao)',
    src: { name: 'MAKER', ingredients: 'MAKER', price: 'GUIDE' },
  },
  {
    id: 'anessa-perfect-uv-milk', jan: null, janVerified: null,
    name: 'Anessa Perfect UV Milk', nameJa: 'アネッサ パーフェクトUV スキンケアミルク', brand: 'Anessa (Shiseido)',
    category: 'skincare', type: 'Sunscreen', sub: 'SPF50+ PA++++ · milk', size: '60 mL', grams: 60, price: 2728,
    image: 'products/anessa-perfect-uv-milk.png', looks: ['gold', 'bottle', 'sunscreen', 'yellow'],
    summary: 'Japan’s top-selling sunscreen line. A waterproof milk that gets stronger with sweat and water.',
    glance: [['Type', 'Sunscreen'], ['Protection', 'SPF50+ · PA++++'], ['Size', '60 mL'], ['Made in', 'Japan']],
    tags: ['Sunscreen', 'SPF50+', '60 mL'],
    sunscreen: { texture: 'Milk', water: 'Super waterproof', spf: 'SPF50+ · PA++++ · face and body' },
    contains: ['alcohol'],
    ingredients: [
      { name: 'UV filters', role: 'Sun protection' },
      { name: 'Ethanol', role: 'Light finish', alert: 'alcohol' },
      { name: 'Hyaluronic acid, collagen', role: 'Skincare' },
    ],
    ingredientsSource: 'Key ingredients from the maker’s listing (Shiseido)',
    howTo: ['Shake well before use', 'Apply evenly as the last step of skincare', 'Wash off with your usual cleanser'],
    howToSource: 'Summarized from the maker’s directions (Shiseido)',
    src: { name: 'MAKER', ingredients: 'MAKER', price: 'FIGMA' },
  },
  {
    id: 'skin-aqua-tone-up', jan: '4987241157754', janVerified: 'OBF',
    name: 'Skin Aqua Tone Up UV Essence', nameJa: 'スキンアクア トーンアップUVエッセンス', brand: 'Skin Aqua (Rohto)',
    category: 'skincare', type: 'Sunscreen', sub: 'SPF50+ PA++++ · lavender tone-up gel', size: '80 g', grams: 80, price: 585,
    image: 'products/skin-aqua-tone-up.png', looks: ['purple', 'pink', 'lavender', 'tube', 'sunscreen'],
    summary: 'A lavender-tinted gel sunscreen that brightens skin tone. Works as a makeup base.',
    glance: [['Type', 'Sunscreen'], ['Protection', 'SPF50+ · PA++++'], ['Size', '80 g'], ['Made in', 'Japan']],
    tags: ['Sunscreen', 'Tone-up', '80 g'],
    sunscreen: { texture: 'Gel', water: 'Water resistant ★★', spf: 'SPF50+ · PA++++ · face and body' },
    contains: ['fragrance'],
    ingredients: [
      { name: 'UV filters', role: 'Sun protection' },
      { name: 'Hyaluronic acid, collagen', role: 'Moisturizing' },
      { name: 'Fragrance', role: 'Scent', alert: 'fragrance' },
    ],
    ingredientsSource: 'Key ingredients from the maker’s listing (Rohto)',
    howTo: ['Apply an even layer as the last step of skincare', 'Use as a base under makeup', 'Wash off with your usual cleanser'],
    howToSource: 'Summarized from the maker’s directions (Rohto)',
    src: { jan: 'OBF', ingredients: 'MAKER', price: 'GUIDE' },
  },
  // Name, size and JAN from Open Beauty Facts; ingredients and directions read from the pack label in its photo.
  // Image: packshot supplied by the user (current pack), background removed with macOS Vision.
  {
    id: 'fino-premium-touch', jan: '4550516493583', janVerified: 'OBF',
    name: 'Fino Premium Touch Hair Mask', nameJa: 'フィーノ プレミアムタッチ 浸透美容液ヘアマスク', brand: 'Fino (Fine Today)',
    category: 'cosmetics', type: 'Hair mask', sub: 'Rinse-off treatment for damaged hair', size: '230 g', grams: 230, price: 1100,
    image: 'products/fino-premium-touch.png', looks: ['red', 'silver', 'jar', 'hair', 'hair mask', 'treatment'],
    summary: 'A rich rinse-off hair mask for damaged hair, with eight beauty-serum ingredients including royal jelly. Grace floral scent.',
    glance: [['Type', 'Hair mask'], ['Scent', 'Grace floral'], ['Size', '230 g'], ['Made in', 'Japan']], describe: 'a rich hair mask for damaged hair',
    tags: ['Hair mask', 'Grace floral scent', '230 g'],
    contains: ['fragrance'],
    ingredients: [
      { name: 'Royal jelly extract', role: 'Conditioning' },
      { name: 'Trehalose and sorbitol', role: 'Moisturizing' },
      { name: 'PCA', role: 'Moisturizing' },
      { name: 'Phytosteryl derivative', role: 'Conditioning' },
      { name: 'Squalane and pearl peptide', role: 'Smoothing' },
      { name: 'Glutamic acid', role: 'Conditioning' },
      { name: 'Fragrance', role: 'Grace floral scent', alert: 'fragrance' },
    ],
    ingredientsSource: 'Beauty-serum ingredients named on the pack, paired as the pack pairs them · Label photo: Open Beauty Facts',
    howTo: ['After shampooing, gently squeeze the water out', 'Apply mainly to damaged parts: 1–2 grape-sized scoops for mid-length hair', 'Work it in well, then rinse (rinsing right away still works)', 'Use it every wash or as a special treatment'],
    howToSource: 'Translated from the Japanese directions on the pack · Label photo: Open Beauty Facts',
    claims: { sensitive: false },
    src: { jan: 'OBF', name: 'OBF', ingredients: 'MAKER', price: 'GUIDE' },
  },
  ...COLLECTION,
];

// Products found live through the Payke server (services/catalog.js), kept on this device so Saved and Recent can reopen them.
const LIVE = new Map((() => { try { return JSON.parse(localStorage.getItem('payke.live') || '[]').filter(([, p]) => p?.tags)
  .map(([id, p]) => [id, { ...p, summary: p.summary?.replace(/\s*From [^.]*\.$/, '') }]); } catch { return []; } })()); // drop entries saved before tags existed; older ones named their source in the summary
export function registerLive(p) {
  LIVE.set(p.id, p);
  try { localStorage.setItem('payke.live', JSON.stringify([...LIVE].slice(-50))); } catch { /* storage full or blocked */ }
}
export const byId = id => PRODUCTS.find(p => p.id === id) || LIVE.get(id);
export const byJan = code => PRODUCTS.find(p => p.jan && p.jan === String(code).trim()) || LIVE.get(`live-${String(code).trim()}`);
export const usd = yenValue => `$${(yenValue / USD_RATE).toFixed(2)}`;
export const per10 = p => (p.grams ? Math.round(p.price / p.grams * 10) : null);

// Stores around you (P5). ILLUSTRATIVE: positions, stock and walk times copied from the Figma P5 example;
// prices scale the product's typical price by each store's factor (Senka: ¥528 / 538 / 548 / 660 / 715).
// dx/dy: pin offset from "you" on the 402-wide map; side: which side the price label sits.
// photo: a real store front of that chain from Wikimedia Commons (credit: which branch, author, licence; listed in the README, not on screen).
// logo: from Wikimedia Commons, public domain (text logos): Matsukiyo_logo.svg, 7-Eleven_logo_2021.svg, Daikoku_Drug_Logo.png, The_loft_corp_logo.svg, Don_quijote_logo.svg.
export const STORES = [
  { id: 'mk', name: 'Matsumoto Kiyoshi', jp: 'マツモトキヨシ', stock: 'in', factor: 1, walk: 5, dx: 42, dy: 29, side: 'r', photo: 'stores/front-mk.jpg', credit: 'Sendai store · 七厩拓, CC BY-SA 4.0', q: 'Matsumoto Kiyoshi Shibuya', area: 'Shibuya', logo: 'stores/logos/mk.png' },
  { id: '711', name: '7-Eleven', jp: 'セブン-イレブン', stock: 'low', factor: 715 / 528, walk: 1, dx: -14, dy: -14, side: 'l', photo: 'stores/front-711.jpg', credit: 'Katsushika store · LERK, CC BY-SA 4.0', q: '7-Eleven Shibuya', area: 'Shibuya', logo: 'stores/logos/711.png' },
  { id: 'daikoku', name: 'Daikoku Drug', jp: 'ダイコクドラッグ', stock: 'out', factor: 548 / 528, walk: 10, dx: 71, dy: -71, side: 'r', photo: 'stores/front-daikoku.jpg', credit: 'Osaka Semba store · Tokumeigakarinoaoshima, CC0', q: 'Daikoku Drug Shibuya', area: 'Shibuya', logo: 'stores/logos/daikoku.png' },
  { id: 'loft', name: 'Loft', jp: 'ロフト', stock: 'in', factor: 660 / 528, walk: 12, dx: -100, dy: 70, side: 'l', photo: 'stores/front-loft.jpg', credit: 'Shibuya store · Rs1421, CC BY-SA 3.0', photoPos: '50% 12%', q: 'Shibuya Loft', area: 'Shibuya', logo: 'stores/logos/loft.png' },
  { id: 'donki', name: 'Don Quijote', jp: 'ドン・キホーテ', stock: 'unknown', factor: 538 / 528, walk: 14, dx: -100, dy: -108, side: 'r', photo: 'stores/front-donki.jpg', credit: 'Shibuya store · WhisperToMe, CC0', photoPos: '50% 58%', q: 'Don Quijote Shibuya', area: 'Shibuya', logo: 'stores/logos/donki.png' },
];

// Home · Coupons. ILLUSTRATIVE sample offers for the prototype, not real promotions. They run to the end of the current month.
export const COUPONS = [
  { id: 'donki-10k', store: 'donki', off: '¥500 off', what: 'Any purchase over ¥10,000', min: 10000, code: 'PK-DQ-5000' },
  { id: '711-pocari', store: '711', product: 'pocari-sweat', off: '¥30 off', what: 'Pocari Sweat 500 mL', code: 'PK-SE-0030' },
  { id: 'mk-senka', store: 'mk', product: 'senka-perfect-whip', off: '¥100 off', what: 'Senka Perfect Whip', code: 'PK-MK-0128' },
  { id: 'loft-skin', store: 'loft', off: '10% off', what: 'Skincare over ¥3,000', code: 'PK-LF-3310' },
  { id: 'mk-melano', store: 'mk', product: 'melano-cc', off: '¥100 off', what: 'Melano CC Essence', code: 'PK-MK-0958' },
  { id: 'daikoku-biore', store: 'daikoku', product: 'biore-uv-aqua-rich', off: '¥150 off', what: 'Biore UV Aqua Rich', code: 'PK-DK-0150' },
  { id: 'loft-anessa', store: 'loft', product: 'anessa-perfect-uv-milk', off: '¥300 off', what: 'Anessa Perfect UV Milk', code: 'PK-LF-0300' },
  { id: 'donki-banana', store: 'donki', product: 'tokyo-banana', off: '5% off', what: 'Tokyo Banana gift boxes', code: 'PK-DQ-0505' },
  { id: '711-matcha', store: '711', product: 'tsujiri-matcha-milk', off: '¥50 off', what: 'Tsujiri Matcha Milk', code: 'PK-SE-0050' },
];

// Ask staff (P6/P7): English with the Japanese staff see.
export const STAFF_QUESTIONS = [
  { en: 'Do you have this product?', ja: 'この商品はありますか？' },
  { en: 'Where is it in the store?', ja: 'どこにありますか？' },
  { en: 'Is it tax-free?', ja: '免税できますか？' },
  { en: 'Is there a tester?', ja: 'テスターはありますか？' },
  { en: 'Do you have a smaller size?', ja: '小さいサイズはありますか？' },
  { en: 'Do you have a bigger size?', ja: '大きいサイズはありますか？' },
  { en: 'Do you have something similar?', ja: '似ている商品はありますか？' },
];

export const CITIES = [
  ['Tokyo', 'Japan'], ['Osaka', 'Japan'], ['Kyoto', 'Japan'], ['Fukuoka', 'Japan'], ['Sapporo', 'Japan'], ['Okinawa', 'Japan'],
  ['Seoul', 'South Korea'], ['Taipei', 'Taiwan'], ['Bangkok', 'Thailand'], ['Pattaya', 'Thailand'], ['Paris', 'France'], ['Palermo', 'Italy'],
];

export const LANGUAGES = ['English', '한국어', '繁體中文', '简体中文', '日本語'];
export const MORE_LANGUAGES = ['Español', 'Français', 'Deutsch', 'Italiano', 'Tiếng Việt', 'Bahasa Indonesia'];
// P1 "More photos": the Week 13 photography set, an AI campaign shot and an AI in-use or model shot per product (review drafts).
// Each caption answers a shopper's question and only states facts already in the product data above.
const set = (id, campaign, model) => [
  { src: `products/photography/${id}-campaign.png`, kind: 'texture', title: campaign[0], text: campaign[1] },
  { src: `products/photography/${id}-model.png`, kind: 'texture', title: model[0], text: model[1] },
];
export const SHOTS = {
  ...MAKER_SHOTS,
  // Senka keeps its original set: the real packshot in an AI scene, then lather and on-skin shots.
  'senka-perfect-whip': [['product', 'The tube', '120 g, stands on its cap'], ['use', 'Lather', 'A 2 cm squeeze and a little water make about this much'], ['model', 'On skin', 'Massage the foam in gently, then rinse']]
    .map(([n, title, text]) => ({ src: `products/shots/senka-perfect-whip-${n}.jpg`, kind: 'texture', title, text })),
  'melano-cc': set('melano-cc', ['Up close', 'Vitamin C spot care'], ['On skin', 'Press onto spots, or spread over the whole face']),
  'pocari-sweat': set('pocari-sweat', ['The bottle', '500 mL'], ['When to drink', 'After sweating, to replace water and salts']),
  'tsujiri-matcha-milk': set('tsujiri-matcha-milk', ['Made hot', 'Stir into hot water for a matcha latte'], ['In the cup', 'Uji matcha, milk and sugar in one powder']),
  'tokyo-banana': set('tokyo-banana', ['Inside', 'Soft sponge filled with banana custard cream'], ['A treat', 'A classic Tokyo gift since 1991']),
  'biore-uv-aqua-rich': set('biore-uv-aqua-rich', ['Texture', 'Watery and light, spreads easily'], ['On skin', 'Dries without a white cast']),
  'anessa-perfect-uv-milk': set('anessa-perfect-uv-milk', ['Texture', 'A fluid milk'], ['On skin', 'Waterproof, and gets stronger with sweat and water']),
  'skin-aqua-tone-up': set('skin-aqua-tone-up', ['Texture', 'A lavender-tinted gel that brightens tone'], ['As a base', 'Works under makeup']),
  'fino-premium-touch': set('fino-premium-touch', ['The jar', '230 g of rich hair mask'], ['After shampoo', 'Work it into damp hair, then rinse']),
};
// Never a label photo: More photos show the product, how it's used and how it looks, not its packaging text.
export const SHOT_NOTES = { ...MAKER_NOTES, 'senka-perfect-whip': 'First photo: the real product placed in an AI-made scene · others made with AI' }; // the line under More photos, where it differs from the default
