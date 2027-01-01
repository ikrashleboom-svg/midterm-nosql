// Q2 (operation 2). The customer orders two chicken doners and one ayran.
// How is the order saved so that it is never lost?
const customer = db.customers.findOne({ _id: ObjectId("6a1ccb800003000000000006") });
const restaurant = db.restaurants.findOne({ _id: ObjectId("69f53e800001000000000001"), isOpen: true });
if (!restaurant) throw new Error("The restaurant is closed");

const cart = [
  { itemId: ObjectId("6a026d800002000000000017"), qty: 2 },
  { itemId: ObjectId("6a026d800002000000000003"), qty: 1 }
];

// Names and prices are copied from the menu, not taken from the client.
const items = cart.map(({ itemId, qty }) => {
  const dish = db.menu_items.findOne({ _id: itemId, restaurantId: restaurant._id, isAvailable: true });
  if (!dish) throw new Error("Sold out: " + itemId);
  return { itemId, name: dish.name, unitPriceKzt: dish.priceKzt, qty };
});
const { street, apt, city } = customer.addresses[0];
const now = new Date();

const result = db.orders.insertOne(
  {
    customerId: customer._id,
    restaurant: { _id: restaurant._id, name: restaurant.name },
    courier: null,
    status: "pending",
    items,
    totalKzt: items.reduce((sum, item) => sum + item.unitPriceKzt * item.qty, 0),
    deliveryAddress: { street, apt, city },
    paymentType: "card",
    statusHistory: [{ status: "pending", at: now }],
    createdAt: now
  },
  { writeConcern: { w: "majority" } }
);

print(db.orders.findOne({ _id: result.insertedId }));
