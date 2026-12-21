# Adding a product

Each product is a folder inside `products/`. The folder name becomes the
product's web address, so use lower-case letters, numbers and dashes:

```
products/
└── robin-christmas-card/
    ├── product.txt
    ├── 1.jpg          the first photo (by name) is the main one
    └── 2.jpg
```

`product.txt` looks like this:

```
name: Robin Christmas card
price: 3.50
category: Cards
stock: 40
buy_link: https://buy.stripe.com/...
wholesale_price: 1.75
wholesale_min: 12
---
Hand-printed robin on recycled card, with a kraft envelope.

A second paragraph, if you like.
```

| Field | Needed? | What it is |
|---|---|---|
| `name` | yes | The product name |
| `price` | yes | Retail price in pounds, e.g. `3.50` |
| `category` | no | e.g. Cards, Prints, Ceramics |
| `stock` | no | How many are left. `0` shows "Sold out" |
| `buy_link` | no | The Stripe payment link for this product |
| `wholesale_price` | no | Trade price per item |
| `wholesale_min` | no | Minimum trade order |
| `wholesale_pack` | no | Trade pack size, if sold in packs |
| `order` | no | A number to pin products to the top (1 first) |
| `hidden` | no | `yes` keeps it off the site without deleting it |

Everything after the `---` line is the description. A blank line starts a new
paragraph.

If something's wrong (a missing price, a word where a number should be, a link
that isn't a Stripe link), the site won't publish and the Actions tab says
exactly which file and line to fix.
