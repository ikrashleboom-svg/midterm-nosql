// Shows a document the validator rejects: 6 addresses, while the limit is 5.
// Run: mongosh "$MONGODB_URI" schema/rejected_insert.js
try {
  db.customers.insertOne({
    fullName: "Test Customer",
    phone: "+77000000000",
    addresses: [1, 2, 3, 4, 5, 6].map((n) => ({
      label: "Address " + n, street: "Abay Ave " + n, city: "Astana"
    }))
  });
  print("ERROR: the document was accepted");
} catch (e) {
  print(e.message);
  const [field] = e.errInfo.details.schemaRulesNotSatisfied[0].propertiesNotSatisfied;
  const { consideredValue, ...rule } = field.details[0]; // the value itself is long, skip it
  print({ code: e.code, field: field.propertyName, rule });
}
