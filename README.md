# crafts-website

A shop for lino-printed cards and crafts, for both shoppers and trade
buyers. Built on [site-kit](https://github.com/matthew-brooksmith/site-kit): plain
HTML, CSS and JavaScript on GitHub Pages, plus a tiny free checkout worker.
No monthly cost.

## The files you edit

| File | What it's for |
|---|---|
| `products/` | One folder per product. See [PRODUCTS.md](PRODUCTS.md). |
| `config.js` | Shop name, section order, checkout address, trade and about text, the enquiry form key |
| `style.css` | The look. Colours and fonts are at the top |

Everything else (`kit/`, `.github/`) is shared with the other sites. Update it
with `bash kit/sync.sh`, never by hand.

## How buying works

Shoppers add things to a basket (kept in their own browser) and press
Checkout. A small checkout worker hands the basket to Stripe, which takes
the card details on its own page, adds delivery, and emails the receipt. No
payment information ever touches this site. Setup is in
[worker/README.md](worker/README.md); until it's done, Checkout says online
payment isn't switched on yet.

Sold-out products (`stock: 0`) drop off the shop automatically.

## How trade enquiries work

The Trade page has an enquiry form: contact details, one drop-down per
design they're interested in ("+ item" adds another), and a message. No
trade prices are shown anywhere. It's sent by email through
[Web3Forms](https://web3forms.com/) (free), with an hCaptcha spam check:

1. Make a key at web3forms.com with the shop's email, and paste it into
   `web3formsKey` in `config.js`.
2. In the Web3Forms dashboard, open the form's settings and choose
   **hCaptcha** as its spam protection.

## Preview and publish

```sh
python3 kit/build.py --serve     # http://localhost:8000/
git push                         # publishes in about a minute
```

## The sample products

The `products/sample-*` folders are placeholders to show the layout. Delete
them once real products are in.
