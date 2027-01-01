// Counts documents whose reference points to nothing. Every line must show 0.
// Run: mongosh "$MONGODB_URI" data/check_references.js
function orphans(from, localField, to) {
  const [result] = db.getCollection(from).aggregate([
    { $match: { [localField]: { $ne: null } } },
    { $lookup: { from: to, localField, foreignField: "_id", as: "found" } },
    { $match: { found: { $size: 0 } } },
    { $count: "n" }
  ]).toArray();
  print(`${from}.${localField} -> ${to}: ${result ? result.n : 0} orphaned`);
}
orphans("menu_items", "restaurantId", "restaurants");
orphans("orders", "customerId", "customers");
orphans("orders", "restaurant._id", "restaurants");
orphans("orders", "courier._id", "couriers");

// items is an array, so each item is checked separately.
const [items] = db.orders.aggregate([
  { $unwind: "$items" },
  { $lookup: { from: "menu_items", localField: "items.itemId", foreignField: "_id", as: "found" } },
  { $match: { found: { $size: 0 } } },
  { $count: "n" }
]).toArray();
print(`orders.items.itemId -> menu_items: ${items ? items.n : 0} orphaned`);
