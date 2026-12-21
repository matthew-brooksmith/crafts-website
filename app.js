/* ══════════════════════════════════════════════════════════════════════
   The shop engine. You shouldn't need to edit this: words live in
   config.js and products in products/.

   Views live in the URL so every page can be linked:
     #/              the shop (optionally #/?c=Cards to filter)
     #/p/<folder>    one product
     #/trade         trade prices and the enquiry form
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
  const STRIPE_RE = /^https:\/\/buy\.stripe\.com\/[A-Za-z0-9_\/-]+$/;
  const ID_RE = /^[a-z0-9][a-z0-9-]*$/;
  const IMG_RE = /^[^/\\]+\.(jpe?g|png|webp|gif|avif)$/i;

  let products = [];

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

  /* ── fixed text from config.js ─────────────────────────────────── */
  function fillStatic() {
    const name = C.name || "Shop";
    $("wordmark").textContent = name;
    $("foot-name").textContent = `© ${new Date().getFullYear()} ${name}`;
    $("tagline").textContent = C.tagline || "";

    // Marquee: the phrase list twice, so the loop is seamless.
    const phrases = (C.marquee || []).filter(Boolean);
    const track = $("marquee");
    if (phrases.length) {
      for (let i = 0; i < 2; i++)
        for (const t of phrases) track.append(el("span", { text: t }), el("span", { class: "star", text: "❦" }));
    } else {
      track.parentElement.hidden = true;
    }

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
      && Array.isArray(p.images) && p.images.length && p.images.every((f) => IMG_RE.test(f)))
      .map((p) => ({ ...p, buy_link: STRIPE_RE.test(p.buy_link || "") ? p.buy_link : null }));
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

  /* ── shop view ─────────────────────────────────────────────────── */
  function renderShop(params) {
    const cats = [...new Set(products.map((p) => p.category).filter(Boolean))];
    const active = cats.includes(params.get("c")) ? params.get("c") : null;

    const chip = (label, cat) => el("a", {
      class: "chip" + ((cat || null) === active ? " on" : ""),
      href: cat ? `#/?c=${encodeURIComponent(cat)}` : "#/",
      text: label,
    });
    $("filters").replaceChildren(...(cats.length > 1 ? [chip("Everything", null), ...cats.map((c) => chip(c, c))] : []));

    const shown = products.filter((p) => !active || p.category === active);
    $("empty").hidden = shown.length > 0;
    $("grid").replaceChildren(...shown.map((p, i) => {
      const tag = stockLabel(p);
      return el("li", { class: "card" },
        el("a", { href: `#/p/${p.id}` },
          el("span", { class: "card-img" },
            el("img", { src: imgSrc(p, p.images[0]), alt: p.name, loading: i < 6 ? "eager" : "lazy", decoding: "async" }),
            tag && tag !== "In stock" ? el("span", { class: "sticker" + (p.stock <= 0 ? " out" : ""), text: tag }) : null),
          el("span", { class: "card-meta" },
            el("span", { class: "card-name", text: p.name }),
            el("span", { class: "card-price", text: money(p.price) }))));
    }));
  }

  /* ── product view ──────────────────────────────────────────────── */
  function renderProduct(id) {
    const p = products.find((x) => x.id === id);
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
    $("p-stock").className = "stock" + (p.stock <= 0 ? " out" : "");
    paragraphs($("p-desc"), p.description);

    const buy = $("p-buy");
    const canBuy = p.buy_link && !(p.stock <= 0);
    buy.hidden = !canBuy;
    if (canBuy) buy.href = p.buy_link;

    $("p-ask").href = `#/trade?about=${encodeURIComponent(p.id)}`;

    const hasTrade = p.wholesale_price !== undefined;
    $("p-trade").hidden = !hasTrade;
    if (hasTrade) {
      let t = `${money(p.wholesale_price)} each to stockists`;
      if (p.wholesale_min) t += `, minimum ${p.wholesale_min}`;
      if (p.wholesale_pack) t += `, in packs of ${p.wholesale_pack}`;
      $("p-trade-text").textContent = t + ".";
    }
    return true;
  }

  /* ── trade view ────────────────────────────────────────────────── */
  function renderTrade(params) {
    const rows = products.filter((p) => p.wholesale_price !== undefined);
    $("trade-rows").replaceChildren(...(rows.length ? rows.map((p) => el("tr", {},
      el("th", { scope: "row" }, el("a", { href: `#/p/${p.id}`, text: p.name })),
      el("td", { text: money(p.price) }),
      el("td", { text: money(p.wholesale_price) }),
      el("td", { text: p.wholesale_min ? String(p.wholesale_min) : "–" }),
      el("td", { text: stockLabel(p) || "Ask" }))) :
      [el("tr", {}, el("td", { colspan: "5", text: "Trade prices coming soon. Ask below." }))]));

    const about = products.find((p) => p.id === params.get("about"));
    const msg = $("enquiry-message");
    if (about && !msg.value) {
      msg.value = `Hello, could you tell me about stock of "${about.name}"?`;
      $("enquiry").elements.kind.value = "Checking stock of a product";
    }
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
      if (!C.web3formsKey) return say("info", "The enquiry form isn't connected yet. Please try again soon.");

      btn.disabled = true;
      btn.textContent = "Sending…";
      try {
        const r = await fetch("https://api.web3forms.com/submit", {
          method: "POST",
          headers: { "Content-Type": "application/json", Accept: "application/json" },
          body: JSON.stringify({
            access_key: C.web3formsKey,
            subject: `${get("kind")}: ${get("business") || get("name")}`,
            from_name: C.name || "Shop",
            replyto: get("email"),
            Name: get("name"),
            Business: get("business") || "–",
            Email: get("email"),
            Town: get("town") || "–",
            About: get("kind"),
            Message: get("message"),
            botcheck: "",
          }),
        });
        const data = await r.json();
        if (!data.success) throw new Error(data.message);
        lastSent = Date.now();
        sent++;
        say("ok", `Thanks ${get("name").split(" ")[0]}, that's with us. We'll reply by email, usually within two working days.`);
        form.reset();
      } catch {
        say("err", "Something went wrong sending that. Please try again in a few minutes.");
      } finally {
        btn.disabled = false;
        btn.textContent = "Send enquiry";
      }
    });
  }

  /* ── routing ───────────────────────────────────────────────────── */
  function route() {
    const raw = location.hash.replace(/^#/, "") || "/";
    const [path, query] = raw.split("?");
    const params = new URLSearchParams(query || "");
    let view = "shop";
    document.title = C.name || "Shop";

    const m = path.match(/^\/p\/([a-z0-9-]+)$/);
    if (m) { if (!renderProduct(m[1])) return; view = "product"; }
    else if (path === "/trade") { renderTrade(params); view = "trade"; }
    else if (path === "/about") view = "about";
    else renderShop(params);

    for (const s of document.querySelectorAll(".view")) s.hidden = s.id !== `view-${view}`;
    for (const a of document.querySelectorAll("[data-nav]"))
      a.toggleAttribute("aria-current", a.dataset.nav === (view === "product" ? "shop" : view));
    if (!params.has("c")) window.scrollTo(0, 0);
  }

  async function start() {
    fillStatic();
    wireForm();
    await loadProducts();
    window.addEventListener("hashchange", route);
    route();
  }

  start();
})();
