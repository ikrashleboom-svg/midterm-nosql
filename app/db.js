// Opens the connection, runs the work and always closes the connection.
const { MongoClient } = require("mongodb");

async function withDb(work) {
  const uri = process.env.MONGODB_URI;
  if (!uri) throw new Error("Set MONGODB_URI first, see .env.example");

  const client = new MongoClient(uri);
  try {
    return await work(client.db()); // the database name comes from the connection string
  } finally {
    await client.close();
  }
}

module.exports = { withDb };
