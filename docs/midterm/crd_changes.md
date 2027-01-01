# Changes to the model since Assignment 3

The instructor gave no comments on Assignment 3. We found the changes below ourselves while writing the validators, the data generator and the queries.

![Final CRD](crd.svg)

## Changed fields

| Collection | Assignment 3 | Midterm | Reason |
|---|---|---|---|
| `restaurants` | `stats.ordersCount` in the CRD, `completedOrders` in the field list | `stats.completedOrders` | Two names for one field |
| `restaurants` | `stats` without the sum of ratings | `stats.ratingSum` added | `$inc` cannot update an average. It updates the sum and the count, and the average is computed from them (Q10) |
| `restaurants` | `hours` in the ERD only | `hours: { open, close }` added | The restaurant page (operation 1) shows opening hours |
| `restaurants` | "5 recent reviews" in the size estimate only | not stored | No operation reads review texts |
| `menu_items` | `price` in the CRD, `priceKzt` in the field list | `priceKzt` | Two names for one field |
| `menu_items` | `description` in the ERD only | optional `description` added | It was missing from the field list |
| `customers` | "basic preferences" in the size estimate only | not stored | No operation reads them |
| `couriers` | `rating` in the CRD only | removed | No operation reads or writes it |
| `orders` | `items.price` in the CRD, `unitPriceKzt` in the field list | `items.unitPriceKzt` | Two names for one field |
| `orders` | `payment_type` in the ERD only | `paymentType` added | It was missing from the field list |
| `orders` | no source for the restaurant rating | optional `rating` (1–5) added | `stats.ratingAvg` had nothing to be computed from |
| `orders` | `totalKzt`, `deliveryAddress`, `statusHistory`, `createdAt` missing in the CRD | shown in the CRD | The CRD did not match the field list |

## Limits

The limit of five addresses was checked only by the application. Now the validator enforces it, together with 1–15 items per order and at most 6 status changes.

## New operations

| # | Operation | Reason |
|---|---|---|
| 9 | Rate a delivered order | Produces the data for `stats.ratingAvg` |
| 10 | Rename a restaurant | Keeps the copies of the name in `orders` up to date (Extended Reference) |
| 11 | Remove a dish from the menu | Deletes only dishes that no order refers to |

## Indexes

Only the unique indexes on `customers.phone` and `couriers.phone` exist now, because they protect the data. The other indexes planned in Assignment 3 only affect speed, and they are not created yet.
