// Generates the whole dataset as Extended JSON files in data/.
// Run: node data/generate.js   (no packages needed)
// The random generator is seeded, so every run produces the same data.
// All people, phones and restaurants are invented.
const fs = require("fs");
const path = require("path");

const COUNT = { restaurants: 40, customers: 300, couriers: 40, orders: 3000, active: 24 };
const START = Date.parse("2026-07-01T00:00:00Z");
const NOW = Date.parse("2026-12-31T14:30:00Z"); // "current moment" of the data, 19:30 in Astana
const MIN = 60 * 1000, HOUR = 60 * MIN, DAY = 24 * HOUR;
const UTC_OFFSET = 5 * HOUR;

// ---------- random helpers ----------
let seed = 2539;
function rnd() { // mulberry32
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
const int = (a, b) => a + Math.floor(rnd() * (b - a + 1));
const pick = (list) => list[int(0, list.length - 1)];
const chance = (p) => rnd() < p;
function shuffle(list) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) { const j = int(0, i); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
// Picks by weight: weights [5, 1] return the first value 5 times more often.
function weighted(list, weights) {
  let r = rnd() * weights.reduce((s, w) => s + w, 0);
  for (let i = 0; i < list.length; i++) if ((r -= weights[i]) < 0) return list[i];
  return list[list.length - 1];
}
// Few popular values, many rare ones: 1, 1/2^s, 1/3^s, ...
const zipf = (n, s) => Array.from({ length: n }, (_, i) => 1 / (i + 1) ** s);

// ---------- Extended JSON helpers ----------
const date = (ms) => ({ $date: new Date(ms).toISOString() });
// 8 hex digits of time + 4 of collection + 12 of counter = a valid, repeatable ObjectId
const oid = (ms, kind, n) => ({
  $oid: Math.floor(ms / 1000).toString(16).padStart(8, "0") + kind + n.toString(16).padStart(12, "0")
});

// ---------- dictionaries ----------
const DISTRICTS = ["Esil", "Saryarka", "Almaty", "Baikonur", "Nura"];
const STREETS = ["Kabanbay Batyr Ave", "Mangilik El Ave", "Abay Ave", "Respublika Ave", "Turan Ave",
  "Dostyk St", "Syganak St", "Kenesary St", "Imanov St", "Beibitshilik St", "Tauelsizdik Ave", "Saryarka Ave"];
const FIRST = ["Aruzhan", "Aigerim", "Dana", "Madina", "Kamila", "Saule", "Alina", "Zhanel", "Nurlan", "Timur",
  "Alikhan", "Dias", "Arman", "Yerlan", "Sanzhar", "Ruslan", "Miras", "Askar"];
const LAST = ["Omar", "Kim", "Nurgali", "Serik", "Bolat", "Abay", "Tulegen", "Marat", "Zhaksylyk", "Kairat",
  "Ermek", "Sagyn", "Li", "Daulet", "Amir", "Baizhan"];

const M = "Main Courses", S = "Starters", D = "Desserts", R = "Drinks";
// [name, category, price KZT, weight g]
const DISHES = {
  Kazakh: [["Beshbarmak", M, 4800, 450], ["Kuyrdak", M, 3900, 350], ["Syrne", M, 5600, 400], ["Zharma", M, 1900, 350],
    ["Sorpa", S, 1800, 400], ["Baursak", S, 1000, 200], ["Kazy", S, 3900, 150], ["Karta", S, 3400, 150],
    ["Shelpek", S, 700, 120], ["Zhent", D, 1400, 100], ["Irimshik", D, 1300, 100], ["Kumis", R, 1500, 300]],
  Uzbek: [["Plov", M, 2900, 400], ["Lagman", M, 2700, 450], ["Lamb Shashlik", M, 2400, 200], ["Dimlama", M, 3200, 400],
    ["Manty", M, 2500, 300], ["Shurpa", S, 2100, 400], ["Samsa", S, 900, 150], ["Achichuk Salad", S, 1400, 200],
    ["Tandoor Bread", S, 500, 250], ["Naryn", M, 2600, 300], ["Chak-chak", D, 1500, 150], ["Halva", D, 1200, 100]],
  Georgian: [["Adjarian Khachapuri", M, 3300, 400], ["Khinkali", M, 2900, 350], ["Chakhokhbili", M, 3600, 350],
    ["Ojakhuri", M, 3700, 400], ["Chicken Tabaka", M, 4200, 450], ["Kharcho", S, 2400, 400], ["Pkhali", S, 2200, 200],
    ["Lobio", S, 2000, 300], ["Eggplant Rolls", S, 2300, 180], ["Churchkhela", D, 1400, 100], ["Pelamushi", D, 1500, 150],
    ["Tarragon Lemonade", R, 1100, 400]],
  Italian: [["Margherita Pizza", M, 3200, 450], ["Pepperoni Pizza", M, 3800, 480], ["Four Cheese Pizza", M, 4200, 460],
    ["Carbonara", M, 3500, 320], ["Bolognese", M, 3400, 340], ["Lasagna", M, 3700, 350], ["Mushroom Risotto", M, 3600, 300],
    ["Minestrone", S, 2100, 350], ["Bruschetta", S, 1900, 180], ["Caprese", S, 2600, 220], ["Tiramisu", D, 2200, 150],
    ["Panna Cotta", D, 1900, 150]],
  Japanese: [["Philadelphia Roll", M, 3600, 260], ["California Roll", M, 3200, 250], ["Salmon Nigiri", M, 1600, 80],
    ["Chicken Ramen", M, 3300, 500], ["Teriyaki Chicken", M, 3100, 350], ["Yakisoba", M, 2900, 350], ["Tuna Roll", M, 2700, 180],
    ["Miso Soup", S, 1400, 300], ["Gyoza", S, 2200, 180], ["Seaweed Salad", S, 1700, 150], ["Mochi", D, 1500, 90],
    ["Matcha Cheesecake", D, 2300, 130]],
  American: [["Classic Burger", M, 2600, 300], ["Cheeseburger", M, 2900, 320], ["Double Burger", M, 3900, 430],
    ["Chicken Burger", M, 2500, 290], ["Hot Dog", M, 1700, 220], ["BBQ Ribs", M, 5200, 450], ["Buffalo Wings", S, 2700, 300],
    ["French Fries", S, 1100, 150], ["Onion Rings", S, 1300, 150], ["Coleslaw", S, 1200, 180], ["Brownie", D, 1700, 120],
    ["Milkshake", R, 1800, 400]],
  Turkish: [["Adana Kebab", M, 3800, 350], ["Iskender", M, 4300, 400], ["Chicken Doner", M, 1900, 350], ["Pide", M, 2800, 350],
    ["Lahmacun", M, 2100, 250], ["Lentil Soup", S, 1500, 300], ["Hummus", S, 1700, 200], ["Falafel", S, 1900, 200],
    ["Sigara Borek", S, 1600, 180], ["Baklava", D, 1900, 120], ["Kunefe", D, 2400, 180], ["Ayran", R, 700, 300]],
  Korean: [["Bibimbap", M, 3300, 450], ["Bulgogi", M, 4400, 350], ["Kimchi Jjigae", M, 3100, 450], ["Japchae", M, 2900, 320],
    ["Tteokbokki", M, 2600, 350], ["Korean Fried Chicken", M, 3900, 400], ["Kimbap", S, 2100, 250], ["Kimchi", S, 1100, 150],
    ["Mandu", S, 2200, 200], ["Corn Dog", S, 1500, 150], ["Hotteok", D, 1400, 120], ["Bingsu", D, 2500, 350]]
};
const COMMON = [["Black Tea", R, 600, 400], ["Green Tea", R, 600, 400], ["Americano", R, 900, 250], ["Cappuccino", R, 1200, 300],
  ["Latte", R, 1300, 350], ["Still Water", R, 400, 500], ["Sparkling Water", R, 450, 500], ["Cola", R, 700, 500],
  ["Orange Juice", R, 1400, 300], ["Berry Mors", R, 900, 400], ["Caesar Salad", S, 2400, 250], ["Greek Salad", S, 2200, 250],
  ["Chicken Noodle Soup", S, 1600, 350], ["Cheesecake", D, 2000, 130], ["Honey Cake", D, 1700, 130], ["Ice Cream", D, 1100, 120]];
const NAMES = {
  Kazakh: ["Beshbarmak House", "Dala Kitchen", "Altyn Shanyrak", "Qazan Table", "Nomad Yurt"],
  Uzbek: ["Plov Corner", "Silk Road Chaikhana", "Golden Tandoor", "Samsa Yard", "Blue Teapot"],
  Georgian: ["Khinkali Street", "Little Tiflis", "Sunny Batumi", "Grape Courtyard", "Mountain Feast"],
  Italian: ["Pasta Lab", "Pizza Forno", "Nonna's Table", "Basil & Tomato", "Crust Club"],
  Japanese: ["Sakura Rolls", "Ramen Point", "Tokyo Box", "Umami Bar", "Salmon Wave"],
  American: ["Burger Yard", "Smoke & Grill", "Route Diner", "Crispy Wings", "Patty Place"],
  Turkish: ["Bosphorus Grill", "Doner Port", "Anatolia Table", "Sultan Kebab", "Pide Oven"],
  Korean: ["Seoul Bowl", "Kimchi House", "Bulgogi Time", "Busan Kitchen", "Hot Tteok"]
};

const street = () => `${pick(STREETS)} ${int(1, 90)}`;
const fullName = () => `${pick(FIRST)} ${pick(LAST)}`;
const round50 = (x) => Math.round(x / 50) * 50;
// Unique by construction: the counter is part of the number.
const phone = (prefix, n) => `+7${prefix}${String(1000000 + n * 7919).slice(0, 7)}`;

// ---------- restaurants ----------
const cuisines = Object.keys(DISHES);
const restaurants = shuffle(cuisines.flatMap((c) => NAMES[c].map((name) => ({ name, c }))))
  .slice(0, COUNT.restaurants)
  .map(({ name, c }, i) => ({
    _id: oid(START - 60 * DAY, "0001", i + 1),
    name,
    cuisine: ["Kazakh", "Uzbek"].includes(c) ? [c, "Central Asian"] : [c],
    district: weighted(DISTRICTS, [35, 25, 20, 10, 10]),
    address: { street: street(), city: "Astana" },
    hours: { open: pick(["09:00", "10:00", "11:00"]), close: pick(["22:00", "23:00"]) },
    isOpen: chance(0.93), // some are closed today for technical reasons
    stats: { ratingSum: 0, ratingCount: 0, ratingAvg: 0, completedOrders: 0 }
  }));

// ---------- menu_items ----------
const menuItems = [];
const menus = restaurants.map((r) => {
  const own = DISHES[r.cuisine[0]];
  const level = 0.85 + rnd() * 0.45; // cheap and expensive restaurants
  const menu = shuffle([...own, ...shuffle(COMMON).slice(0, int(8, COMMON.length))]);
  return menu.map(([name, category, base, weightG], i) => {
    const isNew = i >= menu.length - 2; // just added, nobody has ordered them yet
    const price = round50(base * level);
    const changed = !isNew && chance(0.35); // the price went up once during the period
    const updatedAt = isNew ? NOW - int(1, 20) * HOUR : changed ? START + int(20, 180) * DAY : START - int(1, 50) * DAY;
    const doc = {
      _id: oid(START - 50 * DAY, "0002", menuItems.length + 1),
      restaurantId: r._id,
      name, category,
      description: `${name} from our ${category.toLowerCase()} menu`,
      priceKzt: changed ? round50(price * 1.1) + 50 : price,
      weightG,
      isAvailable: isNew || chance(0.92),
      updatedAt: date(updatedAt)
    };
    menuItems.push(doc);
    return { doc, isNew, priceAt: (t) => (changed && t < updatedAt ? price : doc.priceKzt) };
  });
});

// ---------- customers ----------
const LABELS = ["Home", "Work", "Parents", "Gym", "Friend"];
const customers = Array.from({ length: COUNT.customers }, (_, i) => {
  const name = fullName();
  const doc = { _id: oid(START - 30 * DAY, "0003", i + 1), fullName: name, phone: phone("701", i) };
  if (chance(0.8)) doc.email = `${name.toLowerCase().replace(" ", ".")}${i + 1}@example.com`;
  doc.addresses = LABELS.slice(0, weighted([1, 2, 3, 4, 5], [50, 30, 12, 5, 3]))
    .map((label) => ({ label, street: street(), apt: String(int(1, 200)), city: "Astana" }));
  return doc;
});

// ---------- couriers ----------
const couriers = Array.from({ length: COUNT.couriers }, (_, i) => ({
  _id: oid(START - 40 * DAY, "0004", i + 1),
  fullName: fullName(),
  phone: phone("702", i),
  vehicleType: weighted(["bike", "scooter", "car"], [30, 45, 25]),
  status: weighted(["available", "offline"], [55, 45]), // "busy" is set by active orders below
  currentZone: weighted(DISTRICTS, [35, 25, 20, 10, 10])
}));

// ---------- orders ----------
const restaurantWeights = zipf(restaurants.length, 0.9);
const restaurantIndexes = restaurants.map((_, i) => i);
const customerWeights = zipf(customers.length, 0.4);
const courierWeights = zipf(couriers.length, 0.4);
const quality = restaurants.map(() => 3.6 + rnd() * 1.3);

// The service grows, and weekends are busier.
const days = Array.from({ length: Math.floor((NOW - START) / DAY) }, (_, i) => i); // full days only
const dayWeights = days.map((i) => {
  const weekday = new Date(START + i * DAY).getUTCDay();
  return (1 + i / days.length) * (weekday === 0 || weekday === 6 ? 1.4 : 1);
});
const hours = [11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21];
const hourWeights = [4, 12, 14, 7, 4, 4, 7, 14, 16, 11, 4]; // lunch and dinner peaks
const pastMoment = () =>
  START + weighted(days, dayWeights) * DAY + weighted(hours, hourWeights) * HOUR + int(0, 3599) * 1000 - UTC_OFFSET;

const moments = [
  ...Array.from({ length: COUNT.orders - COUNT.active }, () => ({ t: pastMoment(), active: false })),
  ...Array.from({ length: COUNT.active }, () => ({ t: NOW - int(1, 40 * 60) * 1000, active: true }))
].sort((a, b) => a.t - b.t);

const freeCouriers = shuffle(couriers.filter((c) => c.status === "available"));

const orders = moments.map(({ t, active }, i) => {
  let r;
  do r = weighted(restaurantIndexes, restaurantWeights);
  while (active && !restaurants[r].isOpen);
  const customer = weighted(customers, customerWeights);

  const menu = menus[r].filter((m) => !m.isNew);
  const weights = zipf(menu.length, 0.8);
  const chosen = new Set();
  const size = weighted([1, 2, 3, 4, 5, 6, 8], [22, 30, 22, 13, 7, 4, 2]);
  while (chosen.size < size) chosen.add(weighted(menu, weights));
  const items = [...chosen].map((m) => ({
    itemId: m.doc._id, name: m.doc.name, unitPriceKzt: m.priceAt(t), qty: weighted([1, 2, 3, 4], [70, 20, 7, 3])
  }));

  // Walk through the life of the order; an active order stops at NOW.
  const plan = [["pending", 0], ["confirmed", int(1, 4)], ["preparing", int(2, 5)], ["on_the_way", int(10, 25)], ["delivered", int(10, 30)]];
  if (!active && chance(0.07)) plan.splice(int(1, 2), 9, ["cancelled", int(2, 8)]);
  const statusHistory = [];
  let at = t;
  for (const [status, minutes] of plan) {
    at += minutes * MIN;
    if (active && (at > NOW || status === "delivered")) break;
    statusHistory.push({ status, at: date(at) });
  }
  const status = statusHistory.at(-1).status;

  let courier = null;
  if (status === "on_the_way") { courier = freeCouriers.pop(); courier.status = "busy"; }
  if (status === "delivered") courier = weighted(couriers, courierWeights);

  const { label, ...deliveryAddress } = weighted(customer.addresses, zipf(customer.addresses.length, 1.5));
  const order = {
    _id: oid(t, "0005", i + 1),
    customerId: customer._id,
    restaurant: { _id: restaurants[r]._id, name: restaurants[r].name },
    courier: courier && { _id: courier._id, fullName: courier.fullName, phone: courier.phone },
    status,
    items,
    totalKzt: items.reduce((s, x) => s + x.unitPriceKzt * x.qty, 0),
    deliveryAddress,
    paymentType: weighted(["card", "cash"], [85, 15]),
    statusHistory,
    createdAt: date(t)
  };

  if (status === "delivered") {
    const { stats } = restaurants[r];
    stats.completedOrders++;
    if (chance(0.45)) {
      order.rating = Math.min(5, Math.max(1, Math.round(quality[r] + (rnd() + rnd() - 1) * 1.8)));
      stats.ratingSum += order.rating;
      stats.ratingCount++;
      stats.ratingAvg = Math.round((stats.ratingSum / stats.ratingCount) * 100) / 100;
    }
  }
  return order;
});

// ---------- files ----------
const sampleOrder = orders.findLast((o) => o.status === "on_the_way");
const samples = {
  restaurants: restaurants.find((r) => r._id === sampleOrder.restaurant._id),
  menu_items: menuItems.find((m) => m._id === sampleOrder.items[0].itemId),
  customers: customers.find((c) => c._id === sampleOrder.customerId),
  couriers: couriers.find((c) => c._id === sampleOrder.courier._id),
  orders: sampleOrder
};
fs.mkdirSync(path.join(__dirname, "samples"), { recursive: true });
for (const [name, docs] of Object.entries({ restaurants, menu_items: menuItems, customers, couriers, orders })) {
  fs.writeFileSync(path.join(__dirname, `${name}.json`), "[\n" + docs.map((d) => JSON.stringify(d)).join(",\n") + "\n]\n");
  fs.writeFileSync(path.join(__dirname, "samples", `${name}.json`), JSON.stringify(samples[name], null, 2) + "\n");
  console.log(name.padEnd(12), docs.length);
}
