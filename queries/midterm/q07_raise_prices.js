// Q7 (operation 7). The restaurant raises by 50 KZT every drink
// that has not been updated since 1 September. How many dishes change?
const result = db.menu_items.updateMany(
  {
    restaurantId: ObjectId("69f53e800001000000000001"),
    category: "Drinks",
    updatedAt: { $not: { $gte: ISODate("2026-09-01T00:00:00Z") } }
  },
  { $inc: { priceKzt: 50 }, $set: { updatedAt: new Date() } }
);
print(result);

print(
  db.menu_items.find(
    { restaurantId: ObjectId("69f53e800001000000000001"), category: "Drinks" },
    { _id: 0, name: 1, priceKzt: 1, updatedAt: 1 }
  ).sort({ updatedAt: -1 }).toArray()
);
