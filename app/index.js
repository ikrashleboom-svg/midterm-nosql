// Usage:
//   node app/index.js history <customerId>
//   node app/index.js deliver <orderId>
const { ObjectId } = require("mongodb");
const { withDb } = require("./db");
const { getOrderHistory, markDelivered } = require("./orders");

const commands = {
  async history(db, customerId) {
    const orders = await getOrderHistory(db, customerId);
    console.table(orders.map((order) => ({
      order: order._id.toString(),
      created: order.createdAt.toISOString(),
      restaurant: order.restaurant.name,
      status: order.status,
      totalKzt: order.totalKzt
    })));
  },

  async deliver(db, orderId) {
    const order = await markDelivered(db, orderId);
    console.log(`Order ${order._id} from ${order.restaurant.name} is ${order.status}`);
  }
};

async function main() {
  const [command, id] = process.argv.slice(2);
  if (!Object.hasOwn(commands, command ?? "") || !/^[0-9a-f]{24}$/i.test(id ?? "")) {
    throw new Error("Usage: node app/index.js history <customerId> | deliver <orderId>");
  }
  await withDb((db) => commands[command](db, new ObjectId(id)));
}

main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
