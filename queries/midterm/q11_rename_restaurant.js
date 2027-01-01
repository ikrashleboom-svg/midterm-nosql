// Q11 (operation 10). The restaurant changes its name.
// How do all its orders get the new name too?
const restaurantId = ObjectId("69f53e800001000000000001");
const newName = "Sultan Kebab House";

// Step 1: the restaurant document is the source of truth.
print(db.restaurants.updateOne({ _id: restaurantId }, { $set: { name: newName } }));

// Step 2: the copies. If this step fails, some orders keep the old name;
// running the file again repairs exactly those orders.
print(db.orders.updateMany(
  { "restaurant._id": restaurantId, "restaurant.name": { $ne: newName } },
  { $set: { "restaurant.name": newName } }
));

const stale = db.orders.countDocuments({ "restaurant._id": restaurantId, "restaurant.name": { $ne: newName } });
print("orders with the old name: " + stale);
