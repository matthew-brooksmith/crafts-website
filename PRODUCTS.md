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
category: Lino-printed cards
stock: 40
---
Hand-printed robin on recycled card, with a kraft envelope.

A second paragraph, if you like.
```

| Field | Needed? | What it is |
|---|---|---|
| `name` | yes | The product name |
| `price` | yes | Retail price in pounds, e.g. `3.50` |
| `category` | no | The shop section it appears in, e.g. Lino-printed cards, Present tags. Set the order of sections in `config.js` |
| `stock` | no | How many are left. At `0` it disappears from the shop; at 5 or fewer it says "Only N left" |
| `order` | no | A number to pin products to the top (1 first) |
| `hidden` | no | `yes` keeps it off the site without deleting it |

Everything after the `---` line is the description. A blank line starts a new
paragraph.

If something's wrong (a missing price, or a word where a number should be), the site won't publish and the Actions tab says
exactly which file and line to fix.
