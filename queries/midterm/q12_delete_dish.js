// Q12 (operation 11). The restaurant removes a dish that nobody has ordered.
// How do we make sure that no order loses its dish? (Run Q8 first: it adds the dish.)
const dish = db.menu_items.findOne({
  restaurantId: ObjectId("69f53e800001000000000001"), name: "Sutlac"
});
if (!dish) throw new Error("The dish is not on the menu, run Q8 first");

const order = db.orders.findOne({ "items.itemId": dish._id }, { _id: 1 });
if (order) {
  // Already ordered: hide it, so that items.itemId still points to a document.
  print(db.menu_items.updateOne({ _id: dish._id }, { $set: { isAvailable: false, updatedAt: new Date() } }));
} else {
  print(db.menu_items.deleteOne({ _id: dish._id }));
}
