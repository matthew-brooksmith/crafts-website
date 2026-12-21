/* ══════════════════════════════════════════════════════════════════════
   CONFIG — the shop's words and settings. This and the products/ folder
   are the only things you normally edit.

   PRODUCTS live in products/, one folder each. See PRODUCTS.md.

   Everything here is inserted as plain text, never as markup, so nothing
   typed here can turn into code on the page.
   ══════════════════════════════════════════════════════════════════════ */
const CONFIG = {
  name: "Deeds",          // the wordmark, top-left (shown in capitals)
  currency: "£",

  // ── Shop sections ───────────────────────────────────────────────────
  // The shop is one page, grouped by each product's "category". List the
  // categories here in the order they should appear; any others follow.
  sectionOrder: ["Lino-printed cards", "Present tags", "Prints", "Gifts"],

  // ── Basket and checkout ─────────────────────────────────────────────
  // The address of the checkout worker (see worker/README.md). Until it's
  // set, the basket works but Checkout says payments aren't switched on.
  checkoutUrl: "",
  deliveryNote: "Delivery is added at checkout.",

  // ── Trade (wholesale) ───────────────────────────────────────────────
  trade: {
    heading: "Stock Deeds in your shop",
    intro: [
      "Independent shops, galleries and cafés: we'd love to hear from you.",
      "Tell us which designs you're interested in and roughly how many, and we'll reply with trade terms, stock and lead times.",
    ],
  },

  // ── Enquiry form ────────────────────────────────────────────────────
  // A free Web3Forms key delivers enquiries to the email it was made with.
  // Get one at https://web3forms.com/ (enter the shop email, copy the key).
  // Keys are public by design: one can only ever send mail to that inbox.
  // Leave "" and the form politely says it isn't connected yet.
  web3formsKey: "",

  // ── About ───────────────────────────────────────────────────────────
  about: {
    heading: "About",
    body: [
      "Every card is carved into lino, inked and pulled by hand, one print at a time, so no two are quite the same.",
      "Rewrite this in your own words.",
    ],
    // Only https and mailto links are accepted; anything else is dropped.
    links: [
      // { label: "Instagram", href: "https://instagram.com/yourshop" },
      // { label: "Email",     href: "mailto:hello@yourshop.com" },
    ],
  },
};
