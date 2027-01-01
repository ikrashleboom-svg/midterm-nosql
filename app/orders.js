// Operations on orders. Every function gets the database as its first argument.

// Read (operation 5, the same query as Q5): the last orders of a customer, newest first.
function getOrderHistory(db, customerId, limit = 10) {
  return db.collection("orders")
    .find(
      { customerId, status: { $ne: "cancelled" } },
      { projection: { "restaurant.name": 1, status: 1, totalKzt: 1, createdAt: 1 } }
    )
    .sort({ createdAt: -1 })
    .limit(limit)
    .toArray();
}

// Write (operation 4, the step after Q4): the courier has delivered the order.
async function markDelivered(db, orderId) {
  // The filter checks the status, so an order cannot be delivered twice.
  const order = await db.collection("orders").findOneAndUpdate(
    { _id: orderId, status: "on_the_way" },
    {
      $set: { status: "delivered" },
      $push: { statusHistory: { status: "delivered", at: new Date() } }
    },
    { returnDocument: "after", writeConcern: { w: "majority" } }
  );
  if (!order) throw new Error("No order on the way with this id");

  // Computed pattern: the counter is stored in the restaurant.
  await db.collection("restaurants").updateOne(
    { _id: order.restaurant._id },
    { $inc: { "stats.completedOrders": 1 } }
  );
  await db.collection("couriers").updateOne(
    { _id: order.courier._id, status: "busy" },
    { $set: { status: "available" } }
  );
  return order;
}

module.exports = { getOrderHistory, markDelivered };
