// Q6 (operation 6). Which open restaurants in Esil or Saryarka are worth showing first:
// rated above 4.4, or popular (at least 100 completed orders)?
print(
  db.restaurants.find(
    {
      $and: [
        { isOpen: true },
        { district: { $in: ["Esil", "Saryarka"] } },
        { $or: [{ "stats.ratingAvg": { $gt: 4.4 } }, { "stats.completedOrders": { $gte: 100 } }] }
      ]
    },
    { _id: 0, name: 1, cuisine: 1, district: 1, "stats.ratingAvg": 1, "stats.completedOrders": 1 }
  ).sort({ "stats.ratingAvg": -1 }).limit(10).toArray()
);
