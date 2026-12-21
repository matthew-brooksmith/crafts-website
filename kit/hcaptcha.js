/* ══════════════════════════════════════════════════════════════════════
   hCaptcha for Web3Forms enquiry forms. Part of site-kit: don't edit it in
   a site; change it in site-kit and run kit/sync.sh.

   Web3Forms checks hCaptcha for free with its own shared sitekey, so there
   are no keys to manage. Two things are needed besides this file:

     1. In app.web3forms.com, open the form's settings and choose hCaptcha
        as its spam protection. Until then the captcha shows but isn't
        enforced.
     2. The page's Content Security Policy must allow hCaptcha:
          script-src  'self' https://hcaptcha.com https://*.hcaptcha.com;
          frame-src   https://hcaptcha.com https://*.hcaptcha.com;
          style-src   'self' https://hcaptcha.com https://*.hcaptcha.com;
          connect-src ... https://hcaptcha.com https://*.hcaptcha.com;

   It runs invisibly: nothing is drawn on the page. The check happens when
   the visitor presses the form's button, and only a visitor hCaptcha finds
   suspicious is shown a puzzle, in a pop-up.

   Use, from a site's own script:

     const captcha = SiteKitCaptcha.mount(document.getElementById("captcha"));
     ...on submit:
     const token = await captcha.execute();   // throws if it can't be done
     payload["h-captcha-response"] = token;
     ...after the send, success or not:
     captcha.reset();

   The container is any empty element inside the form; it stays invisible.

   hCaptcha's script is only fetched when a form with a captcha is on the
   page, so pages without one make no third-party requests at all.
   ══════════════════════════════════════════════════════════════════════ */
(() => {
  "use strict";

  // Web3Forms' shared sitekey for free plans (docs.web3forms.com, hCaptcha).
  const SITEKEY = "50b2fe65-b00b-4b9e-ad62-3ba471098be2";
  const API = "https://js.hcaptcha.com/1/api.js?render=explicit&recaptchacompat=off&onload=__siteKitCaptchaReady";

  let ready = null;
  function load() {
    if (ready) return ready;
    ready = new Promise((resolve, reject) => {
      window.__siteKitCaptchaReady = () => resolve(window.hcaptcha);
      const s = document.createElement("script");
      s.src = API;
      s.async = true;
      s.onerror = () => { ready = null; reject(new Error("hCaptcha failed to load")); };
      document.head.append(s);
    });
    return ready;
  }

  function mount(container) {
    let widget = null;
    const rendered = load().then((h) => {
      widget = h.render(container, { sitekey: SITEKEY, size: "invisible" });
      return h;
    });
    rendered.catch(() => {});   // reported by execute() instead
    return {
      // Runs the check; resolves with the token, or rejects with
      // err.code "unavailable" (hCaptcha couldn't load: offline or blocked)
      // or "cancelled" (the visitor closed the puzzle).
      async execute() {
        let h;
        try { h = await rendered; } catch {
          throw Object.assign(new Error("hCaptcha unavailable"), { code: "unavailable" });
        }
        try {
          const { response } = await h.execute(widget, { async: true });
          return response;
        } catch (e) {
          throw Object.assign(new Error(String(e)), { code: e === "challenge-closed" ? "cancelled" : "unavailable" });
        }
      },
      reset() { if (widget !== null && window.hcaptcha) window.hcaptcha.reset(widget); },
    };
  }

  window.SiteKitCaptcha = { mount };
})();
