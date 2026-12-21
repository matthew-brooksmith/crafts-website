# Checkout worker

The basket on the site hands its contents to this small Cloudflare Worker,
which asks Stripe for a checkout page and sends the buyer there. Stripe
takes the card details, emails the receipt and pays out to the shop's bank.

It lives in its own folder and is **never published to the website**
(site.conf doesn't list it). It runs on Cloudflare's free plan
(100,000 requests a day).

## Why a worker at all?

Stripe's single-product payment links need no server, but a basket of
several things needs Stripe's secret key, which must never be in the site's
code. The worker keeps the key, and re-reads prices from the live
`products.json`, so nobody can change a price in their browser.

## One-time setup (about 15 minutes)

1. **Stripe:** sign up at stripe.com, then Developers → API keys. Copy the
   *secret* key (`sk_test_...` to try it out first, `sk_live_...` for real).
2. **Delivery (optional):** Stripe dashboard → Product catalogue → Shipping
   rates → create one (e.g. "UK Royal Mail, £2"). Copy its id (`shr_...`).
3. **Cloudflare:** sign up free at cloudflare.com. Then in this folder:

   ```sh
   npx wrangler login
   npx wrangler secret put STRIPE_SECRET_KEY    # paste the sk_... key
   npx wrangler secret put SHIPPING_RATE        # paste shr_..., optional
   npx wrangler deploy
   ```

   It prints the worker's address, like
   `https://shop-checkout.<your-name>.workers.dev`.
4. Put that address in `checkoutUrl` in `config.js`, commit and push.
5. If the shop moves to its own domain, change `SITE_URL` in
   `wrangler.toml` and run `npx wrangler deploy` again.

## Stock

Stripe doesn't change `stock:` in the product files. After posting orders,
lower the numbers in the matching `product.txt` files and push; the site
and the worker both pick it up within a minute or so.
