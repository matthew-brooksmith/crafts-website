/* ══════════════════════════════════════════════════════════════════════
   The shop engine. You shouldn't need to edit this: words live in
   config.js and products in products/.

   Views live in the URL so every page can be linked:
     #/              the shop: everything available, grouped by category
     #/p/<folder>    one product
     #/basket        the basket and checkout
     #/thanks        where Stripe sends people after paying
     #/trade         the trade enquiry form
     #/about

   Everything from config.js and products.json is inserted with
   textContent, never innerHTML, so no text can become markup.
   ══════════════════════════════════════════════════════════════════════ */
(() => {
  "use strict";

  // config.js declares a top-level const, which is not a window property.
  const C = typeof CONFIG !== "undefined" ? CONFIG : {};
  const $ = (id) => document.getElementById(id);
  const cur = C.currency || "£";
  const PRODUCTS_URL = "products/products.json";
  const BASKET_KEY = "basket";
  const ID_RE = /^[a-z0-9][a-z0-9-]*$/;
  const IMG_RE = /^[^/\\]+\.(jpe?g|png|webp|gif|avif)$/i;
  const MAX_QTY = 50;

  let products = [];
  const byId = (id) => products.find((p) => p.id === id);

  /* ── small helpers ─────────────────────────────────────────────── */
  function el(tag, props = {}, ...kids) {
    const n = document.createElement(tag);
    for (const [k, v] of Object.entries(props)) {
      if (k === "text") n.textContent = v;
      else if (k === "class") n.className = v;
      else n.setAttribute(k, v);
    }
    for (const k of kids) if (k) n.append(k);
    return n;
  }
  const money = (n) => cur + Number(n).toFixed(2).replace(/\.00$/, "");
  const imgSrc = (p, f) => `products/${p.id}/${f}`;
  const available = (p) => p.stock === undefined || p.stock > 0;
  function safeLink(href) {
    try {
      const u = new URL(href, location.href);
      return u.protocol === "https:" || u.protocol === "mailto:" ? u.href : null;
    } catch { return null; }
  }
  function stockLabel(p) {
    if (p.stock === undefined) return "";
    if (p.stock <= 0) return "Sold out";
    if (p.stock <= 5) return `Only ${p.stock} left`;
    return "In stock";
  }
  function paragraphs(target, list) {
    target.replaceChildren(...(list || []).map((t) => el("p", { text: t })));
  }

  /* ── basket: { productId: quantity }, kept in this browser only ── */
  function readBasket() {
    try {
      const raw = JSON.parse(localStorage.getItem(BASKET_KEY) || "{}");
      const out = {};
      for (const [id, q] of Object.entries(raw))
        if (ID_RE.test(id) && Number.isInteger(q) && q > 0) out[id] = Math.min(q, MAX_QTY);
      return out;
    } catch { return {}; }
  }
  function writeBasket(b) {
    try { localStorage.setItem(BASKET_KEY, JSON.stringify(b)); } catch { /* private mode */ }
    updateCount();
  }
  const maxFor = (p) => Math.min(MAX_QTY, p.stock === undefined ? MAX_QTY : p.stock);
  function setQty(id, q) {
    const p = byId(id);
    const b = readBasket();
    if (!p || q <= 0) delete b[id];
    else b[id] = Math.min(q, maxFor(p));
    writeBasket(b);
  }
  // Only lines for products that still exist and are in stock count.
  function basketLines() {
    return Object.entries(readBasket())
      .map(([id, qty]) => ({ p: byId(id), qty }))
      .filter((l) => l.p && available(l.p))
      .map((l) => ({ ...l, qty: Math.min(l.qty, maxFor(l.p)) }));
  }
  function updateCount() {
    const n = basketLines().reduce((s, l) => s + l.qty, 0);
    const c = $("basket-count");
    c.hidden = n === 0;
    c.textContent = n ? ` (${n})` : "";
  }

  /* ── fixed text from config.js ─────────────────────────────────── */
  function fillStatic() {
    const name = C.name || "Shop";
    $("wordmark").textContent = name;
    $("foot-name").textContent = `© ${new Date().getFullYear()} ${name}`;
    $("delivery-note").textContent = C.deliveryNote || "";

    $("trade-heading").textContent = (C.trade && C.trade.heading) || "Trade";
    paragraphs($("trade-intro"), C.trade && C.trade.intro);

    const about = C.about || {};
    $("about-heading").textContent = about.heading || "About";
    paragraphs($("about-body"), about.body);
    $("about-links").replaceChildren(
      ...(about.links || [])
        .map((l) => [l, safeLink(l.href)])
        .filter(([, href]) => href)
        .map(([l, href]) => el("li", {}, el("a", { href, text: l.label || href, rel: "noopener noreferrer" })))
    );
  }

  /* ── products ──────────────────────────────────────────────────── */
  function clean(list) {
    // products.json is built and checked by kit/build.py; this is a second
    // line of defence so a tampered file can't point the page anywhere odd.
    if (!Array.isArray(list)) return [];
    return list.filter((p) => p && ID_RE.test(p.id) && typeof p.name === "string"
      && Number.isFinite(p.price) && p.price > 0
      && Array.isArray(p.images) && p.images.length && p.images.every((f) => IMG_RE.test(f)));
  }

  async function loadProducts() {
    try {
      const r = await fetch(PRODUCTS_URL, { cache: "no-cache" });
      if (!r.ok) throw new Error(r.status);
      products = clean(await r.json());
    } catch {
      products = [];
    }
  }

  /* ── shop: one page, a section per category ────────────────────── */
  function renderShop() {
    const shown = products.filter(available);
    const order = C.sectionOrder || [];
    const cats = [...new Set(shown.map((p) => p.category || "More"))]
      .sort((a, b) => {
        const ia = order.indexOf(a), ib = order.indexOf(b);
        return (ia < 0 ? 999 : ia) - (ib < 0 ? 999 : ib);
      });

    $("empty").hidden = shown.length > 0;
    $("sections").replaceChildren(...cats.map((cat) => {
      const items = shown.filter((p) => (p.category || "More") === cat);
      return el("section", { class: "shelf" },
        el("h2", { class: "shelf-title", text: cat }),
        el("ul", { class: "grid" }, ...items.map((p, i) => {
          const low = p.stock !== undefined && p.stock <= 5;
          return el("li", { class: "card" },
            el("a", { href: `#/p/${p.id}` },
              el("span", { class: "card-img" },
                el("img", { src: imgSrc(p, p.images[0]), alt: p.name, loading: i < 4 ? "eager" : "lazy", decoding: "async" })),
              el("span", { class: "card-meta" },
                el("span", { class: "card-name", text: p.name }),
                el("span", { class: "card-price", text: money(p.price) })),
              low ? el("span", { class: "card-note", text: stockLabel(p) }) : null));
        })));
    }));
  }

  /* ── product view ──────────────────────────────────────────────── */
  function renderProduct(id) {
    const p = byId(id);
    if (!p) { location.replace("#/"); return false; }

    document.title = `${p.name} · ${C.name || "Shop"}`;
    const main = $("p-main");
    const show = (f) => { main.src = imgSrc(p, f); main.alt = p.name; };
    show(p.images[0]);
    $("p-thumbs").replaceChildren(...(p.images.length > 1 ? p.images.map((f, i) => {
      const b = el("button", { type: "button", class: "thumb", "aria-label": `Photo ${i + 1}` },
        el("img", { src: imgSrc(p, f), alt: "" }));
      b.addEventListener("click", () => show(f));
      return b;
    }) : []));

    $("p-cat").textContent = p.category || "";
    $("p-name").textContent = p.name;
    $("p-price").textContent = money(p.price);
    $("p-stock").textContent = stockLabel(p);
    $("p-stock").className = "stock" + (available(p) ? "" : " out");
    paragraphs($("p-desc"), p.description);

    const add = $("p-add");
    add.dataset.id = p.id;
    add.disabled = !available(p);
    add.textContent = available(p) ? "Add to basket" : "Sold out";
    $("p-view-basket").hidden = !readBasket()[p.id];
    return true;
  }

  function wireAddButton() {
    const add = $("p-add");
    add.addEventListener("click", () => {
      const p = byId(add.dataset.id);
      if (!p || !available(p)) return;
      const have = readBasket()[p.id] || 0;
      if (have >= maxFor(p)) {
        add.textContent = "That's all we have";
      } else {
        setQty(p.id, have + 1);
        add.textContent = have ? `Added (${have + 1} in basket)` : "Added to basket";
      }
      $("p-view-basket").hidden = false;
      clearTimeout(add._t);
      add._t = setTimeout(() => { add.textContent = "Add to basket"; }, 2200);
    });
  }

  /* ── basket view ───────────────────────────────────────────────── */
  function renderBasket() {
    const lines = basketLines();
    $("basket-empty").hidden = lines.length > 0;
    $("basket-foot").hidden = lines.length === 0;
    $("checkout-status").textContent = "";

    $("basket-lines").replaceChildren(...lines.map(({ p, qty }) => {
      const minus = el("button", { type: "button", class: "qty-btn", "aria-label": `One fewer ${p.name}`, text: "−" });
      const plus = el("button", { type: "button", class: "qty-btn", "aria-label": `One more ${p.name}`, text: "+" });
      const remove = el("button", { type: "button", class: "link-btn", text: "Remove" });
      minus.addEventListener("click", () => { setQty(p.id, qty - 1); renderBasket(); });
      plus.addEventListener("click", () => { setQty(p.id, qty + 1); renderBasket(); });
      remove.addEventListener("click", () => { setQty(p.id, 0); renderBasket(); });
      plus.disabled = qty >= maxFor(p);
      return el("li", { class: "line" },
        el("a", { href: `#/p/${p.id}`, class: "line-img" }, el("img", { src: imgSrc(p, p.images[0]), alt: "" })),
        el("div", { class: "line-info" },
          el("a", { href: `#/p/${p.id}`, class: "line-name", text: p.name }),
          el("span", { class: "line-each", text: `${money(p.price)} each` }),
          el("div", { class: "qty" }, minus, el("span", { class: "qty-n", text: String(qty), "aria-live": "polite" }), plus, remove)),
        el("span", { class: "line-total", text: money(p.price * qty) }));
    }));
    $("basket-total").textContent = money(lines.reduce((s, l) => s + l.p.price * l.qty, 0));
  }

  function wireCheckout() {
    const btn = $("checkout");
    const say = (kind, text) => { const s = $("checkout-status"); s.className = "form-status " + kind; s.textContent = text; };
    btn.addEventListener("click", async () => {
      const items = basketLines().map((l) => ({ id: l.p.id, qty: l.qty }));
      if (!items.length) return;
      const url = safeLink(C.checkoutUrl || "");
      if (!url || !url.startsWith("https://")) return say("info", "Online payment isn't switched on yet. Please check back soon.");
      btn.disabled = true;
      btn.textContent = "Taking you to payment…";
      try {
        const r = await fetch(url, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ items }),
        });
        const data = await r.json();
        if (!r.ok || typeof data.url !== "string" || !data.url.startsWith("https://checkout.stripe.com/"))
          throw new Error(data.error || "No checkout link");
        location.href = data.url;
      } catch (e) {
        say("err", "Sorry, we couldn't start the payment. Please try again in a minute.");
        btn.disabled = false;
        btn.textContent = "Checkout";
      }
    });
  }

  /* ── trade form: item drop-downs and the spam check ────────────── */
  let captcha = null;
  function itemRow(first) {
    const options = [el("option", { value: "", text: "Choose a design…" }),
      ...products.filter(available).map((p) => el("option", { value: p.id, text: p.name }))];
    const select = el("select", { name: "item", "aria-label": "Design" }, ...options);
    const row = el("div", { class: "item-row" }, select);
    if (!first) {
      const rm = el("button", { type: "button", class: "link-btn", "aria-label": "Remove this item", text: "Remove" });
      rm.addEventListener("click", () => { row.remove(); });
      row.append(rm);
    }
    return row;
  }
  function renderTrade() {
    const rows = $("item-rows");
    if (!rows.children.length) rows.append(itemRow(true));
    // hCaptcha is fetched only when someone opens the trade page.
    if (!captcha && window.SiteKitCaptcha) captcha = window.SiteKitCaptcha.mount($("captcha"));
  }
  function wireItems() {
    $("add-item").addEventListener("click", () => {
      const row = itemRow(false);
      $("item-rows").append(row);
      row.querySelector("select").focus();
    });
  }

  /* ── enquiry form ──────────────────────────────────────────────── */
  function wireForm() {
    const form = $("enquiry");
    const status = $("enquiry-status");
    const btn = $("enquiry-send");
    let lastSent = 0;
    let sent = 0;
    const say = (kind, text) => { status.className = "form-status " + kind; status.textContent = text; };

    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const fd = new FormData(form);
      const get = (k) => String(fd.get(k) || "").trim();
      if (get("botcheck")) return;                    // a bot filled the hidden field
      if (!get("name") || !get("message")) return say("err", "Please add your name and a message.");
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(get("email"))) return say("err", "That email address doesn't look right.");
      if (Date.now() - lastSent < 30000) return say("info", "That's just been sent. Give it a moment before sending another.");
      if (sent >= 3) return say("info", "Thanks, we've got your messages and will be in touch.");
      const token = captcha ? captcha.token() : "";
      if (!token) return say("err", captcha && captcha.unavailable()
        ? "The spam check couldn't load. Please turn off any blocker for this page, or try again later."
        : "Please tick the box to show you're not a robot.");
      if (!C.web3formsKey) return say("info", "The enquiry form isn't connected yet. Please try again soon.");
      const items = [...new Set(fd.getAll("item").map(String).filter(Boolean))]
        .map((id) => byId(id)).filter(Boolean).map((p) => p.name);

      btn.disabled = true;
      btn.textContent = "Sending…";
      try {
        const r = await fetch("https://api.web3forms.com/submit", {
          method: "POST",
          headers: { "Content-Type": "application/json", Accept: "application/json" },
          body: JSON.stringify({
            access_key: C.web3formsKey,
            subject: `Trade enquiry: ${get("business") || get("name")}`,
            from_name: C.name || "Shop",
            replyto: get("email"),
            Name: get("name"),
            Business: get("business") || "–",
            Email: get("email"),
            Town: get("town") || "–",
            Designs: items.length ? items.join(", ") : "None chosen",
            Message: get("message"),
            botcheck: "",
            "h-captcha-response": token,
          }),
        });
        const data = await r.json();
        if (!data.success) throw new Error(data.message);
        lastSent = Date.now();
        sent++;
        say("ok", `Thanks ${get("name").split(" ")[0]}, that's with us. We'll reply by email, usually within two working days.`);
        form.reset();
        $("item-rows").replaceChildren(itemRow(true));
      } catch {
        say("err", "Something went wrong sending that. Please try again in a few minutes.");
      } finally {
        if (captcha) captcha.reset();
        btn.disabled = false;
        btn.textContent = "Send enquiry";
      }
    });
  }

  /* ── routing ───────────────────────────────────────────────────── */
  function route() {
    const path = (location.hash.replace(/^#/, "") || "/").split("?")[0];
    let view = "shop";
    document.title = C.name || "Shop";

    const m = path.match(/^\/p\/([a-z0-9-]+)$/);
    if (m) { if (!renderProduct(m[1])) return; view = "product"; }
    else if (path === "/basket") { renderBasket(); view = "basket"; }
    else if (path === "/thanks") { writeBasket({}); view = "thanks"; }
    else if (path === "/trade") { renderTrade(); view = "trade"; }
    else if (path === "/about") view = "about";
    else renderShop();

    for (const s of document.querySelectorAll(".view")) s.hidden = s.id !== `view-${view}`;
    const navFor = view === "product" || view === "thanks" ? "shop" : view;
    for (const a of document.querySelectorAll("[data-nav]"))
      a.toggleAttribute("aria-current", a.dataset.nav === navFor);
    window.scrollTo(0, 0);
  }

  async function start() {
    // Stripe sends buyers back to ?order=done after paying.
    if (new URLSearchParams(location.search).get("order") === "done")
      history.replaceState(null, "", location.pathname + "#/thanks");
    fillStatic();
    wireForm();
    wireItems();
    wireAddButton();
    wireCheckout();
    await loadProducts();
    updateCount();
    window.addEventListener("hashchange", route);
    // Another tab changed the basket: keep the count (and basket page) in step.
    window.addEventListener("storage", (e) => {
      if (e.key !== BASKET_KEY) return;
      updateCount();
      if (!$("view-basket").hidden) renderBasket();
    });
    route();
  }

  start();
})();
