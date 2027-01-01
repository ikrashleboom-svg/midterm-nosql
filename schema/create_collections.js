// Creates the 5 collections of the food delivery database with validators.
// Run on an empty database: mongosh "$MONGODB_URI" schema/create_collections.js

const DISTRICTS = ["Esil", "Saryarka", "Almaty", "Baikonur", "Nura"];
const ORDER_STATUSES = ["pending", "confirmed", "preparing", "on_the_way", "delivered", "cancelled"];
const PHONE = "^\\+7[0-9]{10}$";

// "number" + multipleOf 1 = a whole number, whichever BSON type the client sends.
const wholeNumber = (minimum) => ({ bsonType: "number", multipleOf: 1, minimum });
const text = { bsonType: "string", minLength: 1 };

function create(name, schema) {
  db.createCollection(name, {
    validator: { $jsonSchema: { bsonType: "object", ...schema } },
    validationLevel: "strict",
    validationAction: "error"
  });
  print("created " + name);
}

create("restaurants", {
  required: ["name", "cuisine", "district", "address", "hours", "isOpen", "stats"],
  properties: {
    name: { bsonType: "string", minLength: 2 },
    cuisine: { bsonType: "array", minItems: 1, maxItems: 5, uniqueItems: true, items: text },
    district: { enum: DISTRICTS },
    address: {
      bsonType: "object",
      required: ["street", "city"],
      properties: { street: text, city: text }
    },
    hours: {
      bsonType: "object",
      required: ["open", "close"],
      properties: {
        open: { bsonType: "string", pattern: "^([01][0-9]|2[0-3]):[0-5][0-9]$" },
        close: { bsonType: "string", pattern: "^([01][0-9]|2[0-3]):[0-5][0-9]$" }
      }
    },
    isOpen: { bsonType: "bool" },
    // Computed pattern: ratingAvg = ratingSum / ratingCount
    stats: {
      bsonType: "object",
      required: ["ratingSum", "ratingCount", "ratingAvg", "completedOrders"],
      properties: {
        ratingSum: wholeNumber(0),
        ratingCount: wholeNumber(0),
        ratingAvg: { bsonType: "number", minimum: 0, maximum: 5 },
        completedOrders: wholeNumber(0)
      }
    }
  }
});

create("menu_items", {
  required: ["restaurantId", "name", "category", "priceKzt", "isAvailable", "updatedAt"],
  properties: {
    restaurantId: { bsonType: "objectId" },
    name: { bsonType: "string", minLength: 2 },
    category: { enum: ["Starters", "Main Courses", "Desserts", "Drinks"] },
    description: { bsonType: "string", maxLength: 500 },
    priceKzt: wholeNumber(1),
    weightG: wholeNumber(1),
    isAvailable: { bsonType: "bool" },
    updatedAt: { bsonType: "date" }
  }
});

create("customers", {
  required: ["fullName", "phone", "addresses"],
  properties: {
    fullName: { bsonType: "string", minLength: 2 },
    phone: { bsonType: "string", pattern: PHONE },
    email: { bsonType: "string", pattern: "^[^@ ]+@[^@ ]+\\.[^@ ]+$" },
    addresses: {
      bsonType: "array",
      minItems: 1,
      maxItems: 5,
      items: {
        bsonType: "object",
        required: ["label", "street", "city"],
        properties: { label: text, street: text, apt: text, city: text }
      }
    }
  }
});

create("couriers", {
  required: ["fullName", "phone", "vehicleType", "status", "currentZone"],
  properties: {
    fullName: { bsonType: "string", minLength: 2 },
    phone: { bsonType: "string", pattern: PHONE },
    vehicleType: { enum: ["bike", "scooter", "car"] },
    status: { enum: ["available", "busy", "offline"] },
    currentZone: { enum: DISTRICTS }
  }
});

create("orders", {
  required: ["customerId", "restaurant", "courier", "status", "items", "totalKzt",
    "deliveryAddress", "paymentType", "statusHistory", "createdAt"],
  properties: {
    customerId: { bsonType: "objectId" },
    restaurant: {
      bsonType: "object",
      required: ["_id", "name"],
      properties: { _id: { bsonType: "objectId" }, name: text }
    },
    // null until a courier is assigned
    courier: {
      bsonType: ["object", "null"],
      required: ["_id", "fullName", "phone"],
      properties: {
        _id: { bsonType: "objectId" },
        fullName: text,
        phone: { bsonType: "string", pattern: PHONE }
      }
    },
    status: { enum: ORDER_STATUSES },
    items: {
      bsonType: "array",
      minItems: 1,
      maxItems: 15,
      items: {
        bsonType: "object",
        required: ["itemId", "name", "unitPriceKzt", "qty"],
        properties: {
          itemId: { bsonType: "objectId" },
          name: text,
          unitPriceKzt: wholeNumber(1),
          qty: wholeNumber(1)
        }
      }
    },
    totalKzt: wholeNumber(1),
    deliveryAddress: {
      bsonType: "object",
      required: ["street", "city"],
      properties: { street: text, apt: text, city: text }
    },
    paymentType: { enum: ["card", "cash"] },
    statusHistory: {
      bsonType: "array",
      minItems: 1,
      maxItems: 6,
      items: {
        bsonType: "object",
        required: ["status", "at"],
        properties: { status: { enum: ORDER_STATUSES }, at: { bsonType: "date" } }
      }
    },
    // only after delivery, when the customer rates the order
    rating: { ...wholeNumber(1), maximum: 5 },
    createdAt: { bsonType: "date" }
  }
});

// A validator checks one document at a time, so uniqueness needs an index.
db.customers.createIndex({ phone: 1 }, { unique: true });
db.couriers.createIndex({ phone: 1 }, { unique: true });
