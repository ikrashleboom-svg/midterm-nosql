// Q1 (operation 1). What does the customer see on the restaurant page:
// the restaurant with its rating, and the dishes available right now?
const restaurantId = ObjectId("69f53e800001000000000001");

const restaurant = db.restaurants.findOne(
  { _id: restaurantId },
  { name: 1, cuisine: 1, address: 1, hours: 1, isOpen: 1, "stats.ratingAvg": 1 }
);

// The second query follows the reference menu_items.restaurantId.
const menu = db.menu_items.find(
  { restaurantId: restaurant._id, isAvailable: true },
  { _id: 0, name: 1, category: 1, priceKzt: 1, weightG: 1 }
).sort({ category: 1, name: 1 }).toArray();

print({ restaurant, menu });
