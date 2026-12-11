// The Week 13 "Payke 40 Product Collection" additions: the 32 products not already in PRODUCTS.
// Only facts read on the maker's page (src MAKER, Dec 2026) are filled in; anything not confirmed is left empty,
// so the app shows "Not listed" or "price not listed". Products without a maker photo keep a plain tile.
// Front views: maker photos (Dec 2026), cut out on-device with macOS Vision and framed like the other packshots
// (transparent 900×900, product 78.6% high, at most 60% wide).
const IMAGES = new Set(['calpis-water', 'canmake-cream-cheek-16', 'canmake-creamy-touch-02', 'canmake-marshmallow-mo', 'cezanne-pearl-glow-n-05', 'cezanne-watery-tint-01', 'curel-intensive-cream', 'dhc-cleansing-oil', 'hada-labo-premium', 'hata-ramune', 'kirin-milk-tea', 'lululun-precious-green', 'mitsuya-cider', 'naturie-hatomugi', 'oi-ocha', 'shiroi-koibito-white', 'yoku-moku-cigare', 'press-butter-sand', 'hiyoko', 'tokyo-milk-cheese', 'heroine-make-long-up-01', 'iyemon', 'cc-lemon', 'royce-nama-au-lait', 'excel-skinny-rich-sr03', 'kate-lip-monster-05', 'shu-uemura-hard-02', 'shiseido-curler-213', 'sugar-butter-tree', 'kitkat-uji-matcha', 'jaga-pokkuru', 'boss-rainbow', 'toraya-small-yokan']);
// f.facts: extra [label, value] rows for the Overview, shown between Type and Size.
const mk = (category, id, name, brand, f = {}) => {
  const glance = [['Type', f.type], ...(f.facts || []), ['Size', f.size], ['Shade', f.shade]].filter(([, v]) => v);
  return {
    id, name, nameJa: f.nameJa || '', brand, category, type: f.type || 'Product', sub: f.sub || f.type || '',
    size: f.size || '', grams: f.grams || null, price: f.price || null, priceNote: f.priceNote, image: IMAGES.has(id) ? `products/${id}.png` : null,
    looks: f.looks || [], summary: f.summary || `${name} by ${brand}.`,
    glance: glance.length ? glance : [['Brand', brand]], tags: [f.type, f.size, f.shade, ...(f.tags || [])].filter(Boolean),
    contains: f.contains ?? null, ingredients: f.ingredients || null,
    ingredientsSource: f.ingredients ? `Key ingredients, translated from the maker’s page (${brand})` : '',
    howTo: f.howTo || [], howToSource: f.howTo ? `Summarized from the maker’s guidance (${brand})` : '', howTab: f.howTab, howKind: f.howKind,
    claims: {}, src: f.price ? { price: 'MAKER' } : {}, collection: true,
  };
};
// More photos from the maker's own pages (Dec 2026): [file in assets/products/shots/<id>-, title, caption].
// Campaign shows texture or contents, usage shows it in use; a slot with no maker photo stays empty, never filled with AI.
const MAKER = {
  'royce-nama-au-lait': [['campaign.jpg', 'Inside', 'Soft squares dusted with cocoa']],
  'shu-uemura-hard-02': [['campaign.jpg', 'Sharpened by hand', 'Artists shave the lead into a naginata blade'], ['usage.jpg', 'On the brow', 'Fine strokes that look like real hairs']],
  'toraya-small-yokan': [['campaign.jpg', 'Yoru no Ume', 'Smooth red-bean yokan, cut from its sleeve']],
  'sugar-butter-tree': [['campaign.jpg', 'Inside', 'Crisp cereal wafers around white chocolate']],
  'shiseido-curler-213': [['campaign.jpg', 'The mechanism', 'A curved frame that fits the eyelid']],
};
export const MAKER_SHOTS = Object.fromEntries(Object.entries(MAKER).map(([id, list]) => [id, list.map(([f, title, text]) => ({ src: `products/shots/${id}-${f}`, kind: 'texture', title, text }))]));
export const MAKER_NOTES = Object.fromEntries(Object.keys(MAKER).map(id => [id, 'Photos from the maker']));
const ing = list => list.map(([name, role]) => ({ name, role }));
const TIPS = { howTab: 'Tips', howKind: 'tips' };

export const COLLECTION = [
  // Skincare
  mk('skincare', 'hada-labo-premium', 'Hada Labo Gokujyun Premium Lotion', 'Rohto', {
    nameJa: '肌ラボ 極潤プレミアム ヒアルロン液', type: 'Face lotion', size: '170 mL', grams: 170, looks: ['lotion', 'bottle', 'hyaluronic'],
    summary: 'A thick, fast-absorbing lotion with eight kinds of hyaluronic acid, for serum-level moisture. Weakly acidic, fragrance-free, colorless, oil-free, alcohol-free and paraben-free.',
    facts: [['Skin', 'Weakly acidic'], ['Free of', 'Fragrance, color, oil, alcohol, parabens'], ['Refill', '170 mL refill sold']], tags: ['Fragrance-free'],
    contains: [], ingredients: ing([['Hydrolyzed hyaluronic acid', 'Moisturizing'], ['Acetyl sodium hyaluronate', 'Moisturizing'], ['Sodium hyaluronate', 'Moisturizing'], ['Sodium hyaluronate crosspolymer', 'Moisturizing'], ['Lactococcus / hyaluronic acid ferment', 'Moisturizing']]),
  }),
  mk('skincare', 'curel-intensive-cream', 'Curél Intensive Moisture Facial Cream', 'Curél (Kao)', {
    nameJa: 'キュレル 潤浸保湿 フェイスクリーム', type: 'Face cream', size: '40 g', grams: 40, price: 2970, looks: ['cream', 'jar', 'sensitive'],
    summary: 'A face cream for dry, sensitive skin with ceramide-function ingredients. Fragrance-free, colorless and alcohol-free. Japan classes it as a quasi-drug (医薬部外品).',
    facts: [['For', 'Dry, sensitive skin'], ['Class', 'Quasi-drug (医薬部外品)'], ['Free of', 'Fragrance, color, alcohol']], tags: ['Sensitive skin'],
    contains: ['parabens'], ingredients: ing([['Allantoin', 'Active ingredient, calms skin'], ['Ceramide-function ingredient', 'Moisturizing'], ['Eucalyptus extract', 'Moisturizing'], ['Glycerin', 'Moisturizing']]),
    howTo: ['Use after lotion or milk', 'Take about a 2 cm dot, one fingertip joint, on your palm', 'Smooth gently over the whole face, then layer on dry spots'],
  }),
  mk('skincare', 'dhc-cleansing-oil', 'DHC Deep Cleansing Oil', 'DHC', {
    nameJa: 'DHC薬用ディープクレンジングオイル', type: 'Cleansing oil', size: '200 mL', grams: 200, price: 2717, looks: ['oil', 'pump', 'cleansing', 'makeup remover'],
    summary: 'An olive-oil makeup remover that rinses off with water. Fragrance-free, colorless, paraben-free and alcohol-free.',
    facts: [['Rinse', 'Off with water'], ['Free of', 'Color, parabens, alcohol'], ['Use with', 'Dry hands']], tags: ['Makeup remover'],
    ingredients: ing([['Virgin olive oil', 'Moisturizing'], ['Rosemary oil', 'Conditioning'], ['Licorice-derived ingredient', 'Prevents rough skin']]),
    howTo: ['Use with dry hands', 'Pump about three times into your palm', 'Massage into makeup, then rinse with lukewarm water'],
  }),
  mk('skincare', 'lululun-precious-green', 'LuLuLun Precious GREEN', 'LuLuLun', {
    nameJa: 'ルルルンプレシャス GREEN', type: 'Sheet mask', size: '32 sheets', price: 2200, looks: ['sheet mask', 'mask', 'green'],
    summary: 'Thick, close-fitting daily sheet masks soaked in 560 mL of essence with ceramides NP, NG and AP, for overall skin balance.',
    facts: [['Essence', '560 mL in the pack'], ['Series', 'Precious (Glow Up)'], ['Also sold', '7 sheets, ¥660']], tags: ['Daily mask'],
    contains: ['parabens', 'nuts'], ingredients: ing([['Ceramides NP, NG, AP', 'Moisturizing'], ['Dipotassium glycyrrhizinate', 'Keeps skin balanced'], ['Tomato fruit extract', 'Glow and moisture'], ['Squalane, jojoba esters', 'Moisturizing'], ['Macadamia nut fatty acid ester', 'Conditioning']]),
    howTo: ['After the mask, seal in with milk or cream'], ...TIPS,
  }),
  mk('skincare', 'naturie-hatomugi', 'Naturie Hatomugi Skin Conditioner', 'naturie (Imju)', {
    nameJa: 'ナチュリエ ハトムギ化粧水', type: 'Face lotion', size: '500 mL', grams: 500, price: 748, looks: ['lotion', 'bottle', 'big'],
    summary: 'A big bottle of light, watery lotion with hatomugi (coix seed) extract. Fragrance-free, colorless, oil-free and alcohol-free.',
    facts: [['Feel', 'Light and watery'], ['Free of', 'Fragrance, color, oil, alcohol'], ['Use as', 'Lotion or cotton pack']], tags: ['Big bottle'],
    contains: ['parabens'], ingredients: ing([['Hatomugi (coix seed) extract', 'Moisturizing'], ['Dipotassium glycyrrhizinate', 'Calms skin'], ['Glycerin, BG, DPG', 'Moisturizing'], ['Methylparaben', 'Preservative']]),
    howTo: ['Use about three coin-sized amounts, in two or three rounds', 'Pat in until skin feels cool', 'Or soak cotton and leave it on for about 3 minutes'],
  }),
  // Cosmetics
  mk('cosmetics', 'canmake-cream-cheek-16', 'CANMAKE Cream Cheek 16', 'CANMAKE', {
    type: 'Cream blush', shade: '16 Almond Terracotta', price: 638, looks: ['blush', 'cheek', 'cream'],
    summary: 'A melting cream-gel blush you tap on with a fingertip, for a sheer flush that blends easily. Contains emollients.',
    facts: [['Texture', 'Cream gel'], ['Apply with', 'Fingertip'], ['Finish', 'Sheer, blendable']], tags: ['Cream gel'],
    howTo: ['Dot onto your cheeks with a fingertip', 'Gently blend the dots together', 'Layer a powder blush on top for longer wear'],
  }),
  mk('cosmetics', 'canmake-creamy-touch-02', 'CANMAKE Creamy Touch Liner 02', 'CANMAKE', {
    type: 'Gel eyeliner', shade: '02 Medium Brown', price: 715, looks: ['eyeliner', 'liner', 'brown'],
    summary: 'A click-out gel eyeliner with an ultra-fine 1.5 mm tip. Waterproof and smudge-proof once dry.',
    facts: [['Tip', '1.5 mm, ultra-fine'], ['Wear', 'Waterproof, smudge-proof'], ['Format', 'Click-out pencil']], tags: ['Waterproof'],
    ingredients: ing([['Sodium hyaluronate', 'Moisturizing'], ['Squalane, jojoba oil', 'Smooth glide'], ['Carnauba and candelilla wax', 'Holds the gel shape']]),
    howTo: ['The first time, turn about 10 times until the tip appears', 'Click out about 1 mm to use', 'Close the cap until it clicks so the tip does not dry out'],
  }),
  mk('cosmetics', 'canmake-marshmallow-mo', 'CANMAKE Marshmallow Finish Powder MO', 'CANMAKE', {
    type: 'Face powder', shade: 'MO Matte Ochre', size: '10 g', grams: 10, price: 1034, looks: ['powder', 'compact', 'face powder'],
    summary: 'A light, soft-focus matte powder that blurs pores and uneven tone, with SPF50 PA+++. Use it alone or over foundation.',
    facts: [['UV', 'SPF50 PA+++'], ['Finish', 'Soft matte'], ['Free of', 'Fragrance, alcohol'], ['Refill', '¥770']], tags: ['SPF50'],
    contains: ['parabens'], ingredients: ing([['Zinc oxide', 'UV protection'], ['Ethylhexyl methoxycinnamate', 'UV filter'], ['Mica, silica, talc', 'Powder base'], ['Sodium hyaluronate, arbutin', 'Skin care'], ['Methylparaben', 'Preservative']]),
    howTo: ['Apply after makeup base and foundation', 'Pat on with the puff', 'Press a little extra around the nose', 'Used alone, it washes off with soap'],
  }),
  mk('cosmetics', 'kate-lip-monster-05', 'KATE Lip Monster 05', 'KATE (Kanebo)', {
    nameJa: 'リップモンスター 05 ダークフィグ', type: 'Lipstick', shade: '05 Dark Fig', size: '3 g', price: 1540, looks: ['lipstick', 'lip', 'red', 'long-wear'],
    summary: 'A long-wear lipstick that turns into a close-fitting gel film with the moisture of your lips, so the color stays without feeling like a tint. 05 is a dusky red-brown.',
    facts: [['Wear', 'Gel film, hard to smudge'], ['Feel', 'Moist, not a tint']], tags: ['Long-wear'],
  }),
  mk('cosmetics', 'cezanne-pearl-glow-n-05', 'CEZANNE Pearl Glow Highlight N 05', 'CEZANNE', {
    nameJa: 'パールグロウハイライトN', type: 'Highlighter', shade: '05 Moon Beige', price: 748, looks: ['highlighter', 'powder', 'glow'],
    summary: 'A polarized-pearl highlighter for a soft, everyday glow, with moisturizing oils and a soft brush included.',
    facts: [['Finish', 'Pearl glow'], ['Includes', 'Soft brush'], ['Care', 'Moisturizing oils']], tags: ['Brush included'],
    ingredients: ing([['Sodium hyaluronate', 'Moisturizing'], ['Jojoba oil, shea butter, squalane', 'Moisturizing oils'], ['Ceramide NP', 'Moisturizing']]),
    howTo: ['Pick up a little on the brush', 'Sweep over the T-zone, under the eyes and the tip of the chin'],
  }),
  mk('cosmetics', 'cezanne-watery-tint-01', 'CEZANNE Watery Tint Lip 01', 'CEZANNE', {
    nameJa: 'ウォータリーティントリップ', type: 'Lip tint', shade: '01 Natural Pink', price: 660, looks: ['lip', 'tint', 'pink'],
    summary: 'A tint lip with a wet-look, glossy finish. The color sets into the lips, so it lasts.',
    facts: [['Finish', 'Glossy, wet look'], ['Formula', 'Tint, long-lasting'], ['Tip', 'Square applicator']], tags: ['Tint'],
    ingredients: ing([['Honey', 'Moisturizing'], ['Sodium hyaluronate', 'Moisturizing'], ['Royal jelly extract', 'Moisturizing'], ['Water-soluble collagen', 'Moisturizing']]),
    howTo: ['Wipe the applicator on the bottle neck to adjust the amount', 'Apply to your lips'],
  }),
  mk('cosmetics', 'heroine-make-long-up-01', 'Heroine Make Long UP Mascara Super WP 01', 'Heroine Make (Isehan)', {
    nameJa: 'ロングUPマスカラ スーパーWP N', type: 'Mascara', size: '6 g', grams: 6, shade: '01 Black', price: 1320, looks: ['mascara', 'black', 'lashes'],
    summary: 'A super-waterproof lengthening mascara that holds curl all day. Talc-free, with no animal-derived ingredients.',
    facts: [['Wear', 'Super waterproof'], ['Curl', 'Holds all day'], ['Free of', 'Talc, animal-derived ingredients']], tags: ['Waterproof'],
    contains: ['nuts'], ingredients: ing([['Almond, camellia, grape seed oils', 'Lash care'], ['Shea butter', 'Lash care'], ['Arginine', 'Lash care'], ['Nylon-66', 'Lengthening fibers']]),
    howTo: ['Curl your lashes first', 'Load the brush well', 'Wiggle at the roots, then stroke to the tips', 'Remove with an oil cleanser or mascara remover'],
  }),
  // SR03 was renewed as Skinny Rich Shadow N SK03 (the maker's line-up says SK03 succeeds SR03); the id stays for saved lists.
  mk('cosmetics', 'excel-skinny-rich-sr03', 'Excel Skinny Rich Shadow N SK03', 'Excel (Noevir)', {
    nameJa: 'サナ エクセル スキニーリッチシャドウ N SK03 ロイヤルブラウン', type: 'Eyeshadow palette', shade: 'SK03 Royal Brown', price: 1650, looks: ['eyeshadow', 'palette', 'brown'],
    summary: 'A four-shade beige-to-brown palette that builds a soft gradation when layered in order. SK03 is a brown with a hint of pink, and succeeds the old SR03.',
    facts: [['Shades', '4, layered in order'], ['Finish', 'Fine and high-shine pearl'], ['Care', 'Squalane, ceramide NP, shea butter'], ['Includes', 'Tip applicator']], tags: ['Gradation'],
    ingredients: ing([['Diisostearyl malate', 'Fit oil, helps it cling'], ['Squalane', 'Moisturizing'], ['Ceramide NP', 'Moisturizing'], ['Shea butter', 'Moisturizing']]),
    howTo: ['Layer the four shades in order, 1 to 4', 'Start with the lightest over the lid and finish with the darkest along the lash line'],
  }),
  // The current curler is the August 2024 renewal (JAN 4909978215200); the id keeps the old 213 name for saved lists.
  mk('cosmetics', 'shiseido-curler-213', 'Shiseido Eyelash Curler', 'Shiseido', {
    nameJa: '資生堂 アイラッシュカーラー', type: 'Eyelash curler', size: '103 mm', price: 1320, looks: ['curler', 'lashes', 'tool', 'made in japan'],
    summary: 'A craftsman-made eyelash curler whose curved frame is shaped on research into Japanese eyelids, so it curls from the very root. One spare pad included.',
    facts: [['Made in', 'Japan, finished by hand'], ['Material', 'Steel, silicone pad'], ['Includes', '1 spare pad'], ['Replace', 'About once a year']], tags: ['Made in Japan'],
    contains: [],
    howTo: ['Check the top frame sits in the middle of the pad', 'Look down, gently clamp the lashes at the root and press slowly', 'Curl in about three steps from root to tip, angling as you go', 'Wipe clean with a tissue after use'],
  }),
  // Hard Formula Hard 9 became Hard 10 in July 2026 (maker page); Seal Brown 02 carries over. The id stays for saved lists.
  mk('cosmetics', 'shu-uemura-hard-02', 'Shu Uemura Hard Formula Hard 10, Seal Brown 02', 'Shu Uemura', {
    nameJa: 'ハード フォーミュラ ハード 10 シール ブラウン 02', type: 'Eyebrow pencil', shade: '02 Seal Brown', price: 4070, looks: ['eyebrow', 'pencil', 'brow', 'naginata'],
    summary: 'A hard-lead brow pencil that artists sharpen into a naginata blade, so it draws lines as fine as a single brow hair. Seal Brown 02 is one of its most popular shades.',
    facts: [['Lead', 'Hard, sharpened to a blade'], ['Wear', 'Maker says 24 h color, 26 h smudge-proof'], ['Shades', '13, made for Asian hair and eyes'], ['Released', 'July 2026 (Hard 10)']], tags: ['Brow', 'Sharpening service'],
    howTo: ['It isn’t sold sharpened: Shu Uemura counters sharpen it into the naginata shape for you, up to 2 pencils a visit', 'Draw short, hair-like strokes with the flat edge'], ...TIPS,
  }),
  // Souvenirs
  mk('souvenirs', 'shiroi-koibito-white', 'Shiroi Koibito White', 'Ishiya', {
    nameJa: '白い恋人', type: 'Cookie', size: '12 pieces', price: 1144, looks: ['cookie', 'white chocolate', 'gift', 'hokkaido'],
    summary: 'Hokkaido’s classic gift: crisp langue de chat cookies sandwiching a smooth white chocolate blended for Shiroi Koibito.',
    facts: [['Energy', '57 kcal per piece'], ['Allergens', 'Wheat, egg, milk, soy'], ['Best before', '120 days from making'], ['Storage', 'Cool place, under 28 °C']], tags: ['Hokkaido'],
    contains: ['gluten', 'dairy', 'soy'], ingredients: ing([['White chocolate', 'Filling'], ['Langue de chat cookie', 'Crisp shell']]),
    howTo: ['Store away from sunlight below 28 °C', 'If the chocolate turns white in the heat it is safe, but less tasty'], ...TIPS,
  }),
  mk('souvenirs', 'royce-nama-au-lait', 'ROYCE’ Nama Chocolate Au Lait', 'ROYCE’', {
    nameJa: '生チョコレート［オーレ］', type: 'Chocolate', size: '20 pieces', price: 1215, looks: ['chocolate', 'gift', 'hokkaido', 'nama'],
    summary: 'ROYCE’s signature nama chocolate: milk chocolate and Hokkaido fresh cream, for a soft, mellow square that melts in the mouth. Flavored with a little liqueur.',
    facts: [['Allergens', 'Milk, soy'], ['Alcohol', 'Under 1%'], ['Keep', 'Refrigerated, 10 °C or below'], ['Best before', 'About 1 month']], tags: ['Hokkaido', 'Keep cold'],
    contains: ['dairy', 'soy', 'alcohol'],
    howTo: ['Keep it in the fridge, including on the way home', 'Picks aren’t included, to cut plastic waste'], ...TIPS,
  }),
  mk('souvenirs', 'jaga-pokkuru', 'Calbee Jaga Pokkuru', 'Calbee', {
    nameJa: 'じゃがポックル オホーツクの塩味', type: 'Potato snack', size: '10 bags × 18 g', grams: 180, looks: ['potato', 'snack', 'chips', 'hokkaido'],
    summary: 'Crunchy sticks of Hokkaido potato, cut with the skin on and seasoned with Okhotsk salt. Sold only in Hokkaido.',
    facts: [['Energy', '105 kcal per bag'], ['Allergens', 'None listed'], ['Best before', '5 months'], ['Sold in', 'Hokkaido only']], tags: ['Hokkaido'],
    contains: [], ingredients: ing([['Hokkaido potatoes', 'Main ingredient'], ['Vegetable oil', 'Frying'], ['Salt (95% Okhotsk salt)', 'Seasoning'], ['Kelp and yeast extract', 'Seasoning']]),
    howTo: ['Chew well; watch small children while they eat'], ...TIPS,
  }),
  mk('souvenirs', 'yoku-moku-cigare', 'Yoku Moku Cigare', 'Yoku Moku', {
    nameJa: 'シガール', type: 'Butter cookie', size: '20 pieces', price: 1998, looks: ['cookie', 'butter', 'gift', 'tokyo'],
    summary: 'Thin, butter-rich cookie dough rolled into a cigar shape, for a light, crisp bite that melts away. A Tokyo gift classic for over 50 years.',
    facts: [['Allergens', 'Egg, wheat, milk, almond'], ['Best before', '40+ days on delivery'], ['Box', 'Tin, 520 g']], tags: ['Tokyo'],
    contains: ['gluten', 'dairy', 'nuts'], ingredients: ing([['Butter', 'Flavor'], ['Wheat flour', 'Dough'], ['Egg', 'Dough']]),
    howTo: ['Store in a cool place away from heat and humidity', 'Broken pieces taste just as good'], ...TIPS,
  }),
  mk('souvenirs', 'sugar-butter-tree', 'Sugar Butter Tree', 'Grapestone', {
    nameJa: 'シュガーバターサンドの木', type: 'Sandwich cookie', size: '7 pieces', price: 680, looks: ['cookie', 'butter', 'gift', 'tokyo'],
    summary: 'Cereal wafers of whole wheat, rye and wheat, baked with a fermented-butter blend and sandwiching white chocolate.',
    facts: [['Dough', 'Whole wheat, rye, wheat'], ['Other sizes', '5 to 24 pieces']], tags: ['Tokyo'],
    contains: ['gluten', 'dairy'],
  }),
  mk('souvenirs', 'tokyo-milk-cheese', 'Tokyo Milk Cheese Factory Salt & Camembert', 'Tokyo Milk Cheese Factory', {
    nameJa: 'ソルト＆カマンベールクッキー', type: 'Cookie', size: '9 pieces', price: 1458, looks: ['cookie', 'cheese', 'gift', 'tokyo'],
    summary: 'Cookies made with Hokkaido milk and Guérande salt, sandwiching a camembert-rich chocolate plate.',
    facts: [['Cheese', '73% of it camembert'], ['Salt', 'Guérande, France'], ['Best before', '60+ days on delivery']], tags: ['Tokyo'],
    contains: ['dairy'], ingredients: ing([['Hokkaido milk', 'Cookie dough'], ['Camembert cheese', 'Flavor'], ['Cheese powder', 'Flavor'], ['Guérande salt', 'Seasoning'], ['Chocolate coating', 'Filling']]),
    howTo: ['Keep in a cool place, away from sunlight and humidity'], ...TIPS,
  }),
  mk('souvenirs', 'press-butter-sand', 'PRESS BUTTER SAND', 'BAKE', {
    nameJa: 'プレスバターサンド', type: 'Butter sandwich cookie', size: '5 pieces', price: 1215, looks: ['cookie', 'butter', 'caramel', 'gift'],
    summary: 'A press-baked cookie filled with two layers: rich butter cream and smooth butter caramel.',
    facts: [['Allergens', 'Egg, milk, wheat, soy'], ['Best before', 'About 17 to 20 days'], ['Storage', 'Cool place, under 25 °C']], tags: ['Butter'],
    contains: ['gluten', 'dairy', 'soy'], ingredients: ing([['Butter', 'Cream and caramel'], ['Wheat flour', 'Cookie'], ['Powdered sugar', 'Sweetness'], ['Egg white', 'Cookie'], ['Semi-sweet chocolate', 'Filling']]),
    howTo: ['Store below 25 °C away from sunlight', 'If frozen, thaw in the fridge for about 8 hours'], ...TIPS,
  }),
  mk('souvenirs', 'hiyoko', 'Hiyoko', 'Hiyoko Honpo Yoshinodo', {
    nameJa: '名菓ひよ子', type: 'Bean-paste cake', size: '7 pieces', price: 1372, looks: ['chick', 'cake', 'gift'],
    summary: 'A chick-shaped cake: sweet yolk bean paste wrapped in a soft baked skin of egg and flour.',
    facts: [['Allergens', 'Wheat, egg'], ['Best before', '21 days from making'], ['Storage', 'Room temperature']], tags: ['Fukuoka'],
    contains: ['gluten'], ingredients: ing([['Yolk bean paste', 'Filling'], ['Wheat flour', 'Skin'], ['Sugar', 'Sweetness'], ['Egg', 'Skin'], ['Starch syrup', 'Sweetness']]),
  }),
  // The nationwide matcha mini sold now is "Koi Matcha" (rich matcha); the id stays for saved lists.
  mk('souvenirs', 'kitkat-uji-matcha', 'KitKat Mini Koi Matcha', 'Nestlé Japan', {
    nameJa: 'キットカット ミニ 濃い抹茶', type: 'Chocolate wafer', size: '10 pieces', looks: ['kitkat', 'matcha', 'chocolate', 'green'],
    summary: 'Crisp wafer fingers in a deep matcha chocolate, individually wrapped: the green bag Japan’s supermarkets and drugstores sell everywhere.',
    facts: [['Energy', '63 kcal per piece (on the pack)'], ['Pack', '10 wrapped minis'], ['Allergens', 'Milk, wheat (retail listing)']], tags: ['Matcha', 'Easy to share'],
    contains: ['dairy', 'gluten'],
  }),
  // Added Dec 11 2026 (beyond the 40): facts from Toraya's own online shop.
  mk('souvenirs', 'toraya-small-yokan', 'Toraya Small Yokan, Box of 5', 'Toraya', {
    nameJa: 'とらや 小形羊羹 5本入', type: 'Yokan (bean jelly)', size: '5 bars', grams: 307, price: 1782, looks: ['yokan', 'wagashi', 'gift', 'tokyo', 'bean'],
    summary: 'Five small bars of yokan, a firm sweet jelly of red beans, each in its own sleeve: Yoru no Ume (red bean), Omokage (brown sugar), Shinryoku (matcha), Hachimitsu (honey) and Wakocha (Japanese black tea). A Toraya gift since 1930.',
    facts: [['Flavors', 'Red bean, brown sugar, matcha, honey, black tea'], ['Allergens', 'None listed'], ['Best before', '1 year from making'], ['Box', '15 × 8.6 × 2.3 cm']], tags: ['Long shelf life', 'Gift'],
    contains: [],
    howTo: ['The honey bar contains honey: not for babies under 1', 'Keeps about a year from making, so it travels well'], ...TIPS,
  }),
  // Drinks
  mk('drinks', 'oi-ocha', 'ITO EN Oi Ocha Green Tea', 'ITO EN', {
    nameJa: 'お～いお茶 緑茶', type: 'Green tea', size: '600 mL', grams: 600, price: 220, priceNote: 'before tax', looks: ['green tea', 'tea', 'bottle', 'green'],
    summary: 'Fragrant, mellow bottled green tea made from 100% Japanese tea leaves. Unsweetened, 0 kcal.',
    facts: [['Energy', '0 kcal'], ['Caffeine', '13 mg / 100 mL'], ['Allergens', 'None']], tags: ['0 kcal'],
    contains: [], ingredients: ing([['Green tea (Japan)', 'Tea'], ['Vitamin C', 'Antioxidant']]),
  }),
  mk('drinks', 'iyemon', 'Suntory Iyemon Green Tea', 'Suntory', {
    nameJa: '伊右衛門', type: 'Green tea', size: '600 mL', grams: 600, price: 220, priceNote: 'before tax', looks: ['green tea', 'tea', 'bottle'],
    summary: 'Unsweetened green tea blending umami-rich first-flush leaves with roasted leaves, for a layered aroma and mellow taste.',
    facts: [['Energy', '0 kcal'], ['Caffeine', 'About 10 mg / 100 mL'], ['Allergens', 'None']], tags: ['0 kcal'],
    contains: [], ingredients: ing([['Green tea (Japan)', 'Tea'], ['Vitamin C', 'Antioxidant'], ['Yeast powder', 'Taste']]),
  }),
  mk('drinks', 'calpis-water', 'Calpis Water', 'Asahi Calpis', {
    nameJa: 'カルピスウォーター', type: 'Soft drink', size: '500 mL', grams: 500, price: 220, priceNote: 'before tax', looks: ['calpis', 'milky', 'bottle', 'white'],
    summary: 'Ready-to-drink Calpis: a sweet and tangy drink made by lactic-acid fermentation of milk, mixed with pure water.',
    facts: [['Energy', '46 kcal / 100 mL'], ['Allergens', 'Milk, soy']], tags: ['Contains milk, soy'],
    contains: ['dairy', 'soy'], ingredients: ing([['Glucose-fructose syrup', 'Sweetener'], ['Skim milk powder', 'Milk'], ['Lactic acid bacteria drink', 'Tang'], ['Soy polysaccharide', 'Stabilizer']]),
  }),
  mk('drinks', 'mitsuya-cider', 'Mitsuya Cider', 'Asahi', {
    nameJa: '三ツ矢サイダー', type: 'Soda', size: '500 mL', grams: 500, price: 220, priceNote: 'before tax', looks: ['soda', 'cider', 'bottle', 'fizzy'],
    summary: 'Japan’s classic clear soda: clean, crisp and lightly sweet.',
    facts: [['Energy', '42 kcal / 100 mL'], ['Allergens', 'None']], tags: ['Clear soda'],
    contains: [], ingredients: ing([['Glucose-fructose syrup', 'Sweetener'], ['Carbonation', 'Fizz'], ['Flavoring, acidulant', 'Taste']]),
  }),
  mk('drinks', 'boss-rainbow', 'BOSS Rainbow Mountain Blend', 'Suntory', {
    nameJa: 'ボス レインボーマウンテンブレンド', type: 'Canned coffee', size: '185 g', grams: 185, price: 185, priceNote: 'before tax', looks: ['coffee', 'can', 'boss'],
    summary: 'A full-bodied canned coffee with milk and sugar, built around a blend that features Guatemalan beans.',
    facts: [['Energy', '35 kcal / 100 g'], ['Caffeine', 'About 60 mg / 100 g'], ['Allergens', 'Milk']], tags: ['Milk coffee'],
    contains: ['dairy'], ingredients: ing([['Milk (Japan)', 'Milk'], ['Sugar', 'Sweetener'], ['Coffee', 'Coffee'], ['Dextrin, dairy products', 'Body']]),
  }),
  mk('drinks', 'cc-lemon', 'C.C. Lemon', 'Suntory', {
    nameJa: 'C.C.レモン', type: 'Lemon soda', size: '500 mL', grams: 500, price: 220, priceNote: 'before tax', looks: ['lemon', 'soda', 'yellow', 'bottle'],
    summary: 'A sweet lemon soda with lemon juice and enough vitamin C to count as a nutrient-function food (vitamin C).',
    facts: [['Energy', '180 kcal per bottle'], ['Vitamin C', '600–1000 mg per bottle'], ['Allergens', 'None listed']], tags: ['Vitamin C'],
    contains: [], ingredients: ing([['Glucose-fructose syrup, sugar', 'Sweetener'], ['Lemon juice', 'Flavor'], ['Carbonation', 'Fizz'], ['Vitamin C, B6, pantothenic acid', 'Vitamins']]),
  }),
  mk('drinks', 'kirin-milk-tea', 'Kirin Afternoon Tea Milk Tea', 'Kirin', {
    nameJa: '午後の紅茶 ミルクティー', type: 'Milk tea', size: '500 mL', grams: 500, price: 220, priceNote: 'before tax', looks: ['milk tea', 'tea', 'bottle'],
    summary: 'A rich milk tea made with Japanese fresh milk, with Sri Lankan Kandy tea leaves as 20% of the blend.',
    facts: [['Energy', '35 kcal / 100 mL'], ['Caffeine', '21 mg / 100 mL'], ['Allergens', 'Milk']], tags: ['Contains milk'],
    contains: ['dairy'], ingredients: ing([['Milk (Japan)', 'Milk'], ['Sugar', 'Sweetener'], ['Black tea (20% Kandy, Sri Lanka)', 'Tea'], ['Whole and skim milk powder', 'Milk']]),
  }),
  mk('drinks', 'hata-ramune', 'Hata Ramune Original', 'Hata Kosen', {
    nameJa: '瓶ラムネ オリジナル', type: 'Ramune soda', size: '200 mL', grams: 200, looks: ['ramune', 'soda', 'glass', 'marble'],
    summary: 'Classic ramune soda in a glass bottle sealed with a marble, from an Osaka maker.',
    facts: [['Flavor', 'Ramune'], ['Bottle', 'Glass, marble seal']], tags: ['Glass bottle'],
  }),
];
