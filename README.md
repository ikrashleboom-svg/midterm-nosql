# Food Delivery Platform — MongoDB

Semester project for Advanced Databases (NoSQL), Topic 2: restaurants, menu items, customers, couriers and orders in Astana.

## Requirements

- MongoDB Community Server 8.x (or an Atlas cluster)
- mongosh 2.x
- MongoDB Database Tools 100.x (`mongoimport`)
- Node.js 20.19 or newer (the `mongodb` driver is installed in step 10)

## Rebuild the database

Run every command from the project root, in a bash terminal (Git Bash on Windows).

```bash
# 1. Connection string, see .env.example
export MONGODB_URI="mongodb://localhost:27017/food_delivery"

# 2. Only if the database already exists: delete it
mongosh "$MONGODB_URI" --eval "db.dropDatabase()"

# 3. Create the collections with validators
mongosh "$MONGODB_URI" schema/create_collections.js

# 4. Generate the data files (always the same data)
node data/generate.js

# 5. Load restaurants, customers and couriers with insertMany
mongosh "$MONGODB_URI" data/insert_small.js

# 6. Load menu_items and orders with mongoimport
mongoimport --uri "$MONGODB_URI" --collection menu_items --file data/menu_items.json --jsonArray
mongoimport --uri "$MONGODB_URI" --collection orders --file data/orders.json --jsonArray

# 7. Check that no reference is broken: every line must show 0
mongosh "$MONGODB_URI" data/check_references.js

# 8. Show a document that the validator rejects
mongosh "$MONGODB_URI" schema/rejected_insert.js

# 9. Run the queries, in order: Q12 deletes a dish that Q8 adds
for f in queries/midterm/q*.js; do echo "== $f"; mongosh --quiet "$MONGODB_URI" "$f"; done

# 10. Install the driver and run the application: one read and one write
npm ci --prefix app
node app/index.js history 6a1ccb800003000000000006
node app/index.js deliver 6b365ed90005000000000ba7
```

`history` prints the last 10 orders of a customer, `deliver` marks an order as delivered. An order can be delivered only once, so the second run of the same command reports an error.

Some queries change the data. To get the original data back, repeat steps 2–6.

## Collections

| Collection | Documents | Loaded with | References |
|---|---|---|---|
| `restaurants` | 40 | insertMany | — |
| `customers` | 300 | insertMany | — |
| `couriers` | 40 | insertMany | — |
| `menu_items` | 949 | mongoimport | `restaurantId` |
| `orders` | 3000 | mongoimport | `customerId`, `restaurant._id`, `courier._id`, `items.itemId` |

The data covers 1 July – 31 December 2026. All people, phones and restaurants are invented.

## Queries and the workload

Operations 1–8 come from Assignment 3. Operations 9–11 were added in the Midterm: nothing in the first workload produced the ratings, kept the copied restaurant name up to date or removed a dish.

| # | Operation | Query |
|---|---|---|
| 1 | Browse a restaurant page with its active menu items and rating | Q1 |
| 2 | Place a new order | Q2 |
| 3 | View active order details and live delivery status | Q3 |
| 4 | Update order status and assign a courier | Q4, `app` deliver |
| 5 | List a customer's recent orders | Q5, `app` history |
| 6 | Search restaurants by cuisine, district or rating | Q6 |
| 7 | Update menu items: price, availability, new dishes | Q7, Q8 |
| 8 | Calculate daily completed orders and revenue per restaurant | Q9 |
| 9 | Rate a delivered order (new) | Q10 |
| 10 | Rename a restaurant (new) | Q11 |
| 11 | Remove a dish from the menu (new) | Q12 |

## Structure

```text
├── app/         Node.js application: index.js (commands), orders.js (operations), db.js (connection)
├── docs/a3/     ERD and CRD from Assignment 3
├── docs/midterm/  report, final CRD and its changes, slides, use case and sequence diagrams (.puml sources, .svg images)
├── data/        generator, JSON files, loading and checking scripts, samples/
├── schema/      collections with validators, rejected insert
└── queries/midterm/   q01 ... q12, one query per file
```
