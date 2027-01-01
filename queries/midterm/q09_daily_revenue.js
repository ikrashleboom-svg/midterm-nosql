// Q9 (operation 8). How many orders did the restaurant complete each day
// from 24 to 30 December, and what was the revenue?
// A day starts at midnight in Astana (UTC+5), which is 19:00 UTC of the day before.
print(
  db.orders.aggregate([
    {
      $match: {
        "restaurant._id": ObjectId("69f53e800001000000000001"),
        status: "delivered",
        createdAt: { $gte: ISODate("2026-12-23T19:00:00Z"), $lte: ISODate("2026-12-30T18:59:59.999Z") }
      }
    },
    {
      $group: {
        _id: { $dateToString: { date: "$createdAt", format: "%Y-%m-%d", timezone: "+05:00" } },
        completedOrders: { $sum: 1 },
        revenueKzt: { $sum: "$totalKzt" }
      }
    },
    { $sort: { _id: 1 } }
  ]).toArray()
);
