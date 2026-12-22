#!/usr/bin/env node
// Builds Novanta Pizza's demo fixture from REAL engine output (contract C-16).
//
// It creates a throwaway database on the engine's LOCAL stack (Postgres
// template + PostgREST + Supabase Auth, all on this computer), configures the
// fictional restaurant through the engine's own owner API — exactly what an
// owner would do in the dashboard — and snapshots what the database returns:
// the admin menu, settings and configuration. It also records real quotes for
// varied carts (src/demo/parity.json) so the demo engine can be checked
// against the database (tests/demo-parity.test.mjs).
//
// Needs the engine's private workspace (the sibling restaurant-engine repo,
// with `npm run db:start` running):
//   RTE_WORKSPACE=../../../restaurant-engine npm run snapshot-fixture
// Local only; it never contacts a hosted service. Fictional business,
// reserved example domains, 555-01xx phone numbers.
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const site = path.resolve(here, '..');
const workspace = path.resolve(process.env.RTE_WORKSPACE || path.join(site, '..', '..', '..', 'restaurant-engine'));
if (!fs.existsSync(path.join(workspace, 'testing', 'local-stack', 'gateway.mjs'))) {
  console.error(`The engine workspace was not found at ${workspace}. Set RTE_WORKSPACE.`);
  process.exit(1);
}
// An isolated database, state file and ports: never the engine's own preview.
const DB = 'rte_novanta_fixture';
process.env.RTE_HARNESS_DB = DB;
process.env.RTE_HARNESS_STATE = path.join(os.tmpdir(), 'rte-novanta-fixture.json');
process.env.RTE_HARNESS_GATEWAY_PORT = '54861';
process.env.RTE_HARNESS_POSTGREST_PORT = '54862';
process.env.RTE_HARNESS_AUTH_PORT = '54863';
const { prepareDatabase, startStack } = await import(path.join(workspace, 'testing', 'local-stack', 'gateway.mjs'));
const H = await import(path.join(workspace, 'apps', 'admin-harness', 'scripts', 'harness.mjs'));

const OWNER = { email: 'gio@novanta-pizza.example', password: 'novanta-owner-local-only' };
const PHOTOS = JSON.parse(fs.readFileSync(path.join(site, 'src', 'demo', 'photos.json'), 'utf8'));

await prepareDatabase(DB, { fresh: true, auth: true });
const stack = await startStack({ database: DB, auth: true, siteUrl: 'http://127.0.0.1:5610', gatewayPort: 54861, postgrestPort: 54862, authPort: 54863 });
try {
  const service = H.serviceClient();
  const created = await service.auth.admin.createUser({ email: OWNER.email, password: OWNER.password, email_confirm: true });
  if (created.error) throw new Error(created.error.message);
  await H.superuser((db) => db.query("select restaurant.grant_role($1, 'owner')", [OWNER.email]));
  const owner = await H.signedIn(OWNER);
  const call = (fn, args) => H.call(owner, fn, args);

  // ---- The business -------------------------------------------------------
  await call('restaurant_admin_update_settings', {
    p_patch: {
      businessName: 'Novanta Pizza', phone: '+14015550164', email: 'hello@novanta-pizza.example',
      addressLine1: '41 Wickham Row', locality: 'Providence', region: 'RI', postcode: '02903', countryCode: 'US',
      currency: 'USD', locale: 'en-US', timeZone: 'America/New_York',
      pickupEnabled: true, pickupPrepMinutes: 20, deliveryEnabled: true, deliveryPrepMinutes: 40,
      acceptanceMode: 'manual', acceptanceExpiryMinutes: 15, laterTodayEnabled: true, scheduledDaysAhead: 1, slotMinutes: 15,
      // A fictional combined rate for prepared food (the owner sets the real one).
      taxMode: 'exclusive', taxRatePpm: 80000, taxLabel: 'Sales & meals tax', taxDeliveryFee: false,
    },
  });
  const P = (weekday, opens, closes) => ({ weekday, opens, closes });
  // Closed Mondays; evenings Tuesday–Thursday; all day Friday to Sunday.
  await call('restaurant_admin_save_hours', {
    p_kind: 'opening',
    p_hours: [P(2, '16:30', '22:00'), P(3, '16:30', '22:00'), P(4, '16:30', '22:00'), P(5, '12:00', '23:00'), P(6, '12:00', '23:00'), P(7, '12:00', '21:00')],
  });
  // Online ordering around the clock, so the DEMO takes orders whenever someone
  // tries it (a demo convenience: a real restaurant sets its own ordering hours).
  await call('restaurant_admin_save_hours', { p_kind: 'ordering', p_hours: [1, 2, 3, 4, 5, 6, 7].map((d) => P(d, '00:00', '00:00')) });
  await call('restaurant_admin_save_zone', { p_zone: { name: 'Federal Hill', fee: 299, minimum: 1800, freeOver: 4500, active: true } });
  await call('restaurant_admin_save_zone', { p_zone: { name: 'Downcity', fee: 299, minimum: 1800, active: true, postcodes: [{ postcode: '02903' }] } });
  await call('restaurant_admin_save_zone', { p_zone: { name: 'Fox Point', fee: 399, minimum: 2200, active: true, postcodes: [{ postcode: '02906' }] } });
  await call('restaurant_admin_save_zone', { p_zone: { name: 'Pawtucket', fee: 599, minimum: 3000, active: false, postcodes: [{ postcode: '02860' }] } });
  await call('restaurant_admin_save_payment_methods', { p_methods: [{ code: 'cash', enabled: true, pickup: true, delivery: true }, { code: 'card_in_person', enabled: true, pickup: true, delivery: false }] });

  // ---- Option groups --------------------------------------------------------
  // What an option brings into a dish. Every dish that offers it says "may contain",
  // so a choice never adds an allergen the page did not mention.
  const BRINGS = {
    'Anchovies': ['fish'],
    'Buffalo mozzarella': ['milk'],
    'Dark chocolate': ['milk'],
    'Fior di latte': ['milk'],
    'Pistachio': ['milk', 'nuts'],
  };
  const broughtBy = new Map();
  const group = async (g) => {
    const { id } = await call('restaurant_admin_save_modifier_group', { p_group: g });
    broughtBy.set(id, g.options.flatMap((x) => BRINGS[x.name] ?? []));
    return id;
  };
  const withOptions = (i) => {
    if (!i.allergens) return i;
    const stated = new Set(i.allergens.map((x) => x.code));
    const added = [...new Set((i.groupIds ?? []).flatMap((id) => broughtBy.get(id) ?? []))].filter((code) => !stated.has(code));
    // A dish is not called gluten-free or dairy-free when one of its own options is not.
    const off = [added.includes('gluten') && 'gluten_free', added.includes('milk') && 'dairy_free'];
    return {
      ...i,
      allergens: [...i.allergens, ...added.map((code) => ({ code, level: 'may_contain' }))],
      ...(i.dietaryTags ? { dietaryTags: i.dietaryTags.filter((tag) => !off.includes(tag)) } : {}),
    };
  };
  const o = (name, priceDelta = 0, isDefault = false) => ({ name, priceDelta, isDefault });
  const toppings = await group({
    name: 'Add toppings', description: 'Up to five.', min: 0, max: 5,
    options: [o('Buffalo mozzarella', 350), o('Fior di latte', 250), o('Spicy nduja', 350), o('Fennel sausage', 350), o('Prosciutto', 400),
      o('Roasted mushrooms', 250), o('Calabrian chili', 150), o('Castelvetrano olives', 150), o('Anchovies', 250), o('Arugula', 150), o('Hot honey', 150)],
  });
  const base = await group({ name: 'Base', description: 'Gluten-free bases are baked in the same oven.', min: 0, max: 1, options: [o('Gluten-free base', 400)] });
  const oil = await group({ name: 'Oil for the crust', min: 0, max: 2, options: [o('Chili oil', 100), o('Garlic oil', 100)] });
  const gelato = await group({ name: 'Two scoops', min: 2, max: 2, options: [o('Fior di latte'), o('Pistachio', 75), o('Dark chocolate'), o('Lemon sorbetto')] });
  const soda = await group({ name: 'Flavor', min: 1, max: 1, options: [o('Blood orange', 0, true), o('Lemon'), o('Bitter chinotto')] });

  // ---- Menu -------------------------------------------------------------------
  const cat = async (c) => (await call('restaurant_admin_save_category', { p_category: c })).id;
  const rosse = await cat({ name: 'Rosse', description: 'Tomato base. 12" for one, 16" to share. Ninety seconds at 905°F.' });
  const bianche = await cat({ name: 'Bianche', description: 'No tomato. Cream, cheese and the good oil.' });
  const weekend = await cat({ name: 'Weekend pie', description: 'Friday to Sunday, until the dough runs out.', windows: [5, 6, 7].map((d) => ({ weekday: d, start: '12:00', end: '23:00' })) });
  const fritti = await cat({ name: 'Fritti & starters', description: 'For the table while the oven works.' });
  const salads = await cat({ name: 'Salads' });
  const dolci = await cat({ name: 'Dolci' });
  const drinks = await cat({ name: 'Drinks', description: 'All non-alcoholic.' });

  const A = (codes, may = []) => ({ allergenInfo: 'provided', allergens: [...codes.map((code) => ({ code, level: 'contains' })), ...may.map((code) => ({ code, level: 'may_contain' }))] });
  const v = (name, price) => ({ name, price });
  const ids = {};
  const item = async (i) => { ids[i.name] = (await call('restaurant_admin_save_item', { p_item: { allowInstructions: true, ...withOptions(i) } })).id; return ids[i.name]; };
  const pie = (categoryId, name, description, p12, p16, allergens, tags = []) => item({
    categoryId, name, description, variants: [v('12"', p12), v('16"', p16)], groupIds: [toppings, base, oil], ...allergens, dietaryTags: tags,
  });
  await pie(rosse, 'Marinara', 'San Marzano tomato, garlic, oregano, olive oil. The original.', 1400, 1900, A(['gluten']), ['vegan']);
  await pie(rosse, 'Margherita', 'Tomato, fior di latte, basil, olive oil.', 1600, 2200, A(['gluten', 'milk']), ['vegetarian']);
  await pie(rosse, 'Margherita DOP', 'Tomato, buffalo mozzarella, basil, aged pecorino.', 1900, 2500, A(['gluten', 'milk']), ['vegetarian']);
  await pie(rosse, 'Diavola', 'Tomato, fior di latte, spicy salami, Calabrian chili.', 1900, 2500, A(['gluten', 'milk']), ['spicy']);
  await pie(rosse, 'Capricciosa', 'Tomato, fior di latte, ham, mushrooms, artichokes, olives.', 2000, 2600, A(['gluten', 'milk']));
  await pie(rosse, 'Nduja & hot honey', 'Tomato, fior di latte, spicy nduja, hot honey, basil.', 2000, 2600, A(['gluten', 'milk']), ['spicy']);
  await pie(bianche, 'Quattro formaggi', 'Fior di latte, gorgonzola, fontina, pecorino, black pepper.', 1900, 2500, A(['gluten', 'milk']), ['vegetarian']);
  await pie(bianche, 'Funghi e salsiccia', 'Fior di latte, roasted mushrooms, fennel sausage, thyme.', 2000, 2600, A(['gluten', 'milk']));
  await pie(bianche, 'Patate e rosmarino', 'Thin potato, rosemary, fior di latte, sea salt.', 1800, 2400, A(['gluten', 'milk']), ['vegetarian']);
  await pie(bianche, 'Prosciutto e rucola', 'Fior di latte, prosciutto added after the oven, arugula, parmigiano.', 2100, 2700, A(['gluten', 'milk']));
  await item({ categoryId: weekend, name: 'Pizza del forno', description: 'Whatever the oven crew is proud of this weekend. Ask when you pick up.', variants: [v('12"', 2100), v('16"', 2800)], groupIds: [base], ...A(['gluten', 'milk']) });
  await item({ categoryId: fritti, name: 'Montanara', description: 'Fried pizza dough, tomato, pecorino, basil.', price: 900, ...A(['gluten', 'milk']), dietaryTags: ['vegetarian'] });
  await item({ categoryId: fritti, name: 'Arancini (3)', description: 'Saffron rice, peas, fior di latte, with marinara.', price: 1100, ...A(['gluten', 'milk', 'eggs']), dietaryTags: ['vegetarian'] });
  await item({ categoryId: fritti, name: 'Burrata & tomatoes', description: 'Burrata, marinated tomatoes, basil oil, grilled bread.', price: 1450, ...A(['gluten', 'milk']), dietaryTags: ['vegetarian'] });
  await item({ categoryId: fritti, name: 'Garlic knots (6)', description: 'Pizza dough, garlic butter, parsley, parmigiano.', price: 750, ...A(['gluten', 'milk']), dietaryTags: ['vegetarian'] });
  await item({ categoryId: fritti, name: 'Meatballs al forno', description: 'Beef and pork, tomato, ricotta, focaccia.', price: 1350, ...A(['gluten', 'milk', 'eggs']) });
  await item({ categoryId: salads, name: 'Rucola', description: 'Arugula, shaved parmigiano, lemon, olive oil.', price: 1050, ...A(['milk']), dietaryTags: ['vegetarian', 'gluten_free'] });
  await item({ categoryId: salads, name: 'Little gem Caesar', description: 'Anchovy dressing, pizza-crust croutons, pecorino.', price: 1250, ...A(['gluten', 'milk', 'eggs', 'fish']) });
  await item({ categoryId: salads, name: 'Farro & roasted squash', description: 'Kale, pepitas, pickled onion, sherry vinaigrette.', price: 1300, ...A(['gluten']), dietaryTags: ['vegan'] });
  await item({ categoryId: dolci, name: 'Tiramisù', description: 'Espresso, mascarpone, cocoa. Made every morning.', price: 900, ...A(['gluten', 'milk', 'eggs']), dietaryTags: ['vegetarian'] });
  await item({ categoryId: dolci, name: 'Gelato', description: 'Two scoops from a local creamery.', price: 700, groupIds: [gelato], ...A(['milk'], ['nuts']), dietaryTags: ['vegetarian', 'gluten_free'] });
  await item({ categoryId: dolci, name: 'Hazelnut pizzetta', description: 'Small dough, chocolate hazelnut spread, powdered sugar.', price: 1000, ...A(['gluten', 'milk', 'nuts']), dietaryTags: ['vegetarian'] });
  await item({ categoryId: drinks, name: 'Italian soda', price: 450, groupIds: [soda], ...A([]), dietaryTags: ['vegan', 'gluten_free'], maxQuantity: 8 });
  await item({ categoryId: drinks, name: 'House lemonade', variants: [v('Regular', 450), v('Large', 600)], ...A([]), dietaryTags: ['vegan', 'gluten_free'], maxQuantity: 8 });
  await item({ categoryId: drinks, name: 'Sparkling water', price: 300, ...A([]), dietaryTags: ['vegan', 'gluten_free'] });
  await item({ categoryId: drinks, name: 'Cold brew', price: 450, ...A([]), dietaryTags: ['vegan', 'gluten_free'] });

  // Tonight: the 16" DOP and the burrata are gone (the engine marks them; the site only shows it).
  const adminMenu = await call('restaurant_admin_get_menu');
  const dop16 = adminMenu.categories.flatMap((c) => c.items).find((i) => i.id === ids['Margherita DOP']).variants.find((x) => x.name === '16"');
  // Sold out "until I turn it back on", so the demo's examples never expire (a dated "available again"
  // time would quietly end them). Real restaurants choose their own; production behaviour is unchanged.
  await call('restaurant_admin_set_sold_out', { p_kind: 'variant', p_id: dop16.id, p_until: 'indefinitely' });
  await call('restaurant_admin_set_sold_out', { p_kind: 'item', p_id: ids['Burrata & tomatoes'], p_until: 'indefinitely' });
  // The engine opens online ordering only after one test order went through the kitchen.
  const tcart = { fulfillment: { method: 'pickup' }, lines: [{ itemId: ids.Marinara, quantity: 1, variantId: adminMenu.categories.flatMap((c) => c.items).find((i) => i.id === ids.Marinara).variants[0].id }] };
  const tq = await call('restaurant_admin_quote_test_order', { p_cart: tcart });
  const tr = await call('restaurant_admin_place_test_order', {
    p_request: { idempotencyKey: crypto.randomBytes(32).toString('base64url'), cart: tcart, quoteFingerprint: tq.fingerprint, customer: { name: 'Test order', phone: '+14015550100', email: OWNER.email }, paymentMethod: 'cash' },
  });
  const tid = await H.idOf(owner, tr.code);
  for (const to of ['accepted', 'preparing', 'ready', 'completed']) await H.transition(owner, tid, to);
  await call('restaurant_admin_open_ordering');

  // ---- Snapshot -------------------------------------------------------------
  const menu = await call('restaurant_admin_get_menu');
  const settings = await call('restaurant_admin_get_settings');
  const configuration = await call('restaurant_admin_get_configuration');
  // Photos are the starter's own files (public/photos), listed by item name in src/demo/photos.json.
  const missingPhotos = [];
  for (const c of menu.categories) for (const i of c.items) {
    const file = PHOTOS.items[i.name];
    if (file) {
      if (!fs.existsSync(path.join(site, 'public', file))) missingPhotos.push(file);
      i.image = file;
    }
  }
  const pick = (x, keys) => Object.fromEntries(keys.map((k) => [k, x[k]]));
  const fixture = {
    format: 'restaurant-engine-demo-fixture@1',
    source: 'Snapshot of restaurant_admin_get_menu / _get_settings / _get_configuration from a local engine database configured by scripts/snapshot-fixture.mjs (fictional data).',
    menu: { ...menu, revision: 1 },
    settings: pick(settings, ['businessName', 'phone', 'email', 'addressLine1', 'addressLine2', 'locality', 'region', 'postcode', 'countryCode',
      'currency', 'locale', 'timeZone', 'taxMode', 'taxRatePpm', 'taxLabel', 'taxDeliveryFee', 'acceptanceMode', 'acceptanceExpiryMinutes',
      'emailRequired', 'pickupEnabled', 'pickupPrepMinutes', 'pickupMinimum', 'deliveryEnabled', 'deliveryPrepMinutes', 'laterTodayEnabled',
      'scheduledDaysAhead', 'slotMinutes', 'slotCapacity', 'maxLines', 'maxQuantityPerLine', 'maxItemsPerOrder', 'maxOpenOrdersPerPhone',
      'ordersPerHourCap', 'retentionDays', 'trackingAccessDays']),
    configuration: { hours: configuration.hours, closures: [], deliveryZones: configuration.deliveryZones, paymentMethods: configuration.paymentMethods },
  };

  // ---- Parity evidence: the public menu and real quotes for varied carts ----
  const visitor = H.client();
  const publicMenu = await H.call(visitor, 'restaurant_get_menu');
  const status = await H.call(visitor, 'restaurant_get_ordering_status');
  const orderable = publicMenu.categories.flatMap((c) => c.items).filter((i) => i.available && (i.variants.length ? i.variants.some((x) => x.available) : i.price !== null));
  let seed = 29;
  const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const choice = (a) => a[Math.floor(rand() * a.length)];
  const zones = status.methods.delivery.zones ?? [];
  const carts = [];
  for (let n = 0; n < 60; n++) {
    const lines = [];
    for (let k = 0, count = 1 + Math.floor(rand() * 4); k < count; k++) {
      const it = choice(orderable);
      const line = { itemId: it.id, quantity: 1 + Math.floor(rand() * 3) };
      if (it.variants.length) line.variantId = choice(it.variants.filter((x) => x.available)).id;
      const options = [];
      for (const g of it.modifierGroups) {
        const avail = g.options.filter((x) => x.available);
        const want = Math.max(g.min, Math.floor(rand() * 3));
        for (const op of avail.slice(0, Math.min(want, g.max ?? want, avail.length))) options.push(op.id);
      }
      if (options.length) line.options = options;
      lines.push(line);
    }
    const zone = choice(zones);
    carts.push({ fulfillment: n % 3 === 0 && zone ? { method: 'delivery', zoneId: zone.id, ...(zone.postcodeRequired ? { postcode: zone.name === 'Fox Point' ? '02906' : '02903' } : {}) } : { method: 'pickup' }, lines });
  }
  const sized = orderable.find((i) => i.variants.length);
  carts.push({ fulfillment: { method: 'pickup' }, lines: [{ itemId: sized.id, quantity: 1 }] }); // a missing size: refused
  carts.push({ fulfillment: { method: 'pickup' }, lines: [{ itemId: ids['Burrata & tomatoes'], quantity: 1 }] }); // sold out: refused
  carts.push({ fulfillment: { method: 'pickup' }, lines: [] });
  const quotes = [];
  for (const cart of carts) {
    const { data } = await visitor.rpc('restaurant_quote', { p_cart: cart });
    quotes.push({ cart, answer: data });
  }

  fs.writeFileSync(path.join(site, 'src', 'demo', 'fixture.json'), `${JSON.stringify(fixture, null, 2)}\n`);
  fs.writeFileSync(path.join(site, 'src', 'demo', 'parity.json'), `${JSON.stringify({ publicMenu, quotes }, null, 2)}\n`);
  const items = menu.categories.reduce((n, c) => n + c.items.length, 0);
  console.log(`Wrote src/demo/fixture.json: ${menu.categories.length} categories, ${items} items, ${menu.modifierGroups.length} option groups, ${configuration.deliveryZones.length} delivery areas.`);
  console.log(`Wrote src/demo/parity.json: ${quotes.length} real quotes (${quotes.filter((q) => q.answer.ok).length} priced, ${quotes.filter((q) => !q.answer.ok).length} refused).`);
  if (missingPhotos.length) console.log(`Photos listed but not in public/: ${missingPhotos.join(', ')}`);
} finally {
  await stack.stop();
  await H.superuser(async () => {}).catch(() => {});
}
process.exit(0);
