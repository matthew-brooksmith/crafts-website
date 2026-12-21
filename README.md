# crafts-website

A shop for handmade cards and crafts, for both shoppers and trade buyers.
Built on [site-kit](https://github.com/matthew-brooksmith/site-kit): plain
HTML, CSS and JavaScript on GitHub Pages, with no server and no monthly cost.

## The files you edit

| File | What it's for |
|---|---|
| `products/` | One folder per product. See [PRODUCTS.md](PRODUCTS.md). |
| `config.js` | Shop name, tagline, the scrolling banner, trade and about text, the enquiry form key |
| `style.css` | The look. Colours and fonts are at the top |

Everything else (`kit/`, `.github/`) is shared with the other sites. Update it
with `bash kit/sync.sh`, never by hand.

## How buying works

Each product can have a Stripe **payment link** (`buy_link` in its
`product.txt`). In the Stripe dashboard: Product catalogue → add the product →
Create payment link → copy the `https://buy.stripe.com/...` address. Stripe
hosts the checkout, takes the card details and emails the receipt, so no
payment information ever touches this site. There's no monthly fee; Stripe
takes a small fee per sale.

A product with no `buy_link`, or with `stock: 0`, shows "Ask about stock"
instead of a buy button.

## How trade enquiries work

The Trade page lists every product that has a `wholesale_price`, and has an
enquiry form. The form sends an email through [Web3Forms](https://web3forms.com/)
(free): make a key with the shop's email address and paste it into
`web3formsKey` in `config.js`.

## Preview and publish

```sh
python3 kit/build.py --serve     # http://localhost:8000/
git push                         # publishes in about a minute
```

## The sample products

The `products/sample-*` folders are placeholders to show the layout. Delete
them once real products are in.
