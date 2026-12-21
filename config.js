/* ══════════════════════════════════════════════════════════════════════
   CONFIG — the shop's words and settings. This and the products/ folder
   are the only things you normally edit.

   PRODUCTS live in products/, one folder each. See PRODUCTS.md.

   Everything here is inserted as plain text, never as markup, so nothing
   typed here can turn into code on the page.
   ══════════════════════════════════════════════════════════════════════ */
const CONFIG = {
  name:    "Deeds",                    // the wordmark, top-left
  tagline: "Lino-printed cards & small things, made by hand.",

  // The scrolling strip under the header. One phrase per string.
  marquee: [
    "Hand-carved, hand-printed",
    "Free UK delivery over £30",
    "Stockists welcome: trade prices inside",
  ],

  currency: "£",

  // ── Trade (wholesale) ───────────────────────────────────────────────
  trade: {
    heading: "Stock us in your shop",
    intro: [
      "Independent shops, galleries and cafés: everything here is available at trade prices.",
      "Tell us what you're after and we'll confirm stock, lead times and delivery. No account needed.",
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
