// Q5 (operation 5). What are the last 10 orders of the customer,
// newest first, without the cancelled ones?
print(
  db.orders.find(
    { customerId: ObjectId("6a1ccb800003000000000006"), status: { $ne: "cancelled" } },
    { _id: 0, "restaurant.name": 1, status: 1, totalKzt: 1, createdAt: 1 }
  ).sort({ createdAt: -1 }).limit(10).toArray()
);
