// Q4 (operation 4). The oldest order in preparation is ready.
// How does a free courier take it?
const order = db.orders.find({ status: "preparing" }).sort({ createdAt: 1 }).limit(1).toArray()[0];
if (!order) throw new Error("No order is being prepared");

// Find and reserve in one atomic step, so two orders never get the same courier.
const courier = db.couriers.findOneAndUpdate(
  { status: "available" },
  { $set: { status: "busy" } },
  { returnDocument: "after" }
);
if (!courier) throw new Error("No free couriers");

const result = db.orders.updateOne(
  { _id: order._id, status: "preparing" },
  {
    $set: {
      status: "on_the_way",
      courier: { _id: courier._id, fullName: courier.fullName, phone: courier.phone }
    },
    $push: { statusHistory: { status: "on_the_way", at: new Date() } }
  }
);

// The order changed in the meantime (for example, it was cancelled): release the courier.
if (result.modifiedCount === 0) {
  db.couriers.updateOne({ _id: courier._id }, { $set: { status: "available" } });
}

print(db.orders.findOne({ _id: order._id }, { status: 1, courier: 1, statusHistory: 1 }));
