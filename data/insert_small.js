// Loads the three smaller collections with insertMany.
// Run from the project root: mongosh "$MONGODB_URI" data/insert_small.js
// EJSON.parse turns {"$oid": ...} and {"$date": ...} into real ObjectIds and dates.
const fs = require("fs");
for (const name of ["restaurants", "customers", "couriers"]) {
  const docs = EJSON.parse(fs.readFileSync(`data/${name}.json`, "utf8"));
  const result = db.getCollection(name).insertMany(docs);
  print(name + ": inserted " + Object.keys(result.insertedIds).length);
}
