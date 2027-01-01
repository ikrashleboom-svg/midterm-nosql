// Q8 (operation 7). How does the restaurant add three new dishes to its menu at once?
const restaurantId = ObjectId("69f53e800001000000000001");
const common = { restaurantId, isAvailable: true, updatedAt: new Date() };

const result = db.menu_items.insertMany([
  { ...common, name: "Ali Nazik", category: "Main Courses", priceKzt: 4600, weightG: 380 },
  { ...common, name: "Beyti Kebab", category: "Main Courses", priceKzt: 4900, weightG: 400 },
  { ...common, name: "Sutlac", category: "Desserts", priceKzt: 1800, weightG: 200 }
]);
print(result);
