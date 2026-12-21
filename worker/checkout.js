/* ══════════════════════════════════════════════════════════════════════
   Checkout worker: turns a basket into a Stripe Checkout page.

   The shop is a static site, and Stripe needs a secret key to start a
   checkout with several items, so this tiny Cloudflare Worker (free tier)
   holds the key and does just that one job. See worker/README.md.

   Prices are NEVER taken from the browser. The worker reads the live
   products.json from the shop itself, so a visitor can't change a price,
   buy something hidden or sold out, or buy more than is in stock.

   Secrets / settings (set with wrangler, never committed):
     STRIPE_SECRET_KEY   sk_live_... (or sk_test_... while testing)
     SITE_URL            the shop's address, e.g. https://example.com/
     SHIPPING_RATE       optional: a Stripe shipping rate id, shr_...
   ══════════════════════════════════════════════════════════════════════ */

const MAX_LINES = 30;
const MAX_QTY = 50;
const ID_RE = /^[a-z0-9][a-z0-9-]*$/;

export default {
  async fetch(request, env) {
    const site = new URL(env.SITE_URL);
    const cors = {
      "Access-Control-Allow-Origin": site.origin,
      "Access-Control-Allow-Methods": "POST",
      "Access-Control-Allow-Headers": "Content-Type",
      "Access-Control-Max-Age": "86400",
      "Vary": "Origin",
    };
    const reply = (status, body) =>
      new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });

    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });
    if (request.method !== "POST") return reply(405, { error: "POST only" });
    if (request.headers.get("Origin") !== site.origin) return reply(403, { error: "Wrong origin" });

    let items;
    try {
      ({ items } = await request.json());
    } catch {
      return reply(400, { error: "Bad request" });
    }
    if (!Array.isArray(items) || !items.length || items.length > MAX_LINES) return reply(400, { error: "Empty or oversized basket" });

    // The shop's own product list is the only source of truth for prices.
    const res = await fetch(new URL("products/products.json", site), { cf: { cacheTtl: 60 } });
    if (!res.ok) return reply(502, { error: "Couldn't read the product list" });
    const products = new Map((await res.json()).map((p) => [p.id, p]));

    const form = new URLSearchParams();
    form.set("mode", "payment");
    form.set("success_url", new URL("?order=done", site).href);
    form.set("cancel_url", new URL("#/basket", site).href);
    form.set("shipping_address_collection[allowed_countries][0]", "GB");
    if (env.SHIPPING_RATE) form.set("shipping_options[0][shipping_rate]", env.SHIPPING_RATE);

    let i = 0;
    const seen = new Set();
    for (const { id, qty } of items) {
      const p = products.get(id);
      if (typeof id !== "string" || !ID_RE.test(id) || seen.has(id) || !p) return reply(400, { error: "Unknown product" });
      seen.add(id);
      const stock = p.stock === undefined ? MAX_QTY : p.stock;
      if (!Number.isInteger(qty) || qty < 1 || qty > Math.min(stock, MAX_QTY)) return reply(409, { error: `Not enough stock of ${p.name}` });
      form.set(`line_items[${i}][quantity]`, String(qty));
      form.set(`line_items[${i}][price_data][currency]`, "gbp");
      form.set(`line_items[${i}][price_data][unit_amount]`, String(Math.round(p.price * 100)));
      form.set(`line_items[${i}][price_data][product_data][name]`, p.name);
      form.set(`line_items[${i}][price_data][product_data][images][0]`, new URL(`products/${p.id}/${p.images[0]}`, site).href);
      form.set(`line_items[${i}][price_data][product_data][metadata][product_id]`, p.id);
      i++;
    }

    const stripe = await fetch("https://api.stripe.com/v1/checkout/sessions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${env.STRIPE_SECRET_KEY}`,
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: form,
    });
    const session = await stripe.json();
    if (!stripe.ok || !session.url) return reply(502, { error: "Stripe couldn't start the checkout" });
    return reply(200, { url: session.url });
  },
};
