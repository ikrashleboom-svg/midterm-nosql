// Q10 (operation 9). The customer gives 5 stars to the last delivered order.
// How does the rating of the restaurant change?
const order = db.orders.find({
  customerId: ObjectId("6a1ccb800003000000000006"), status: "delivered", rating: { $exists: false }
}).sort({ createdAt: -1 }).limit(1).toArray()[0];
if (!order) throw new Error("No order to rate");

const fields = { name: 1, stats: 1 };
print("before:");
print(db.restaurants.findOne({ _id: order.restaurant._id }, fields));

// The filter repeats the condition, so an order is never rated twice.
const rated = db.orders.updateOne(
  { _id: order._id, rating: { $exists: false } },
  { $set: { rating: 5 } }
);

if (rated.modifiedCount === 1) {
  db.restaurants.updateOne(
    { _id: order.restaurant._id },
    { $inc: { "stats.ratingSum": 5, "stats.ratingCount": 1 } }
  );
  // $inc cannot divide, so the average is computed from the stored fields by a pipeline update.
  db.restaurants.updateOne(
    { _id: order.restaurant._id },
    [{ $set: { "stats.ratingAvg": { $round: [{ $divide: ["$stats.ratingSum", "$stats.ratingCount"] }, 2] } } }]
  );
}

print("after:");
print(db.restaurants.findOne({ _id: order.restaurant._id }, fields));
