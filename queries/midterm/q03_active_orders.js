// Q3 (operation 3). Which orders of the customer are still on their way,
// what is their status and who delivers them?
print(
  db.orders.find(
    {
      customerId: ObjectId("6a1ccb800003000000000006"),
      $nor: [{ status: "delivered" }, { status: "cancelled" }]
    },
    { status: 1, restaurant: 1, courier: 1, items: 1, totalKzt: 1, statusHistory: 1 }
  ).sort({ createdAt: -1 }).toArray()
);
