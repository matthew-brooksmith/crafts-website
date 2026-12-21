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

   Use, from a site's own script:

     const captcha = SiteKitCaptcha.mount(document.getElementById("captcha"));
     ...
     const token = captcha.token();        // "" until the visitor solves it
     payload["h-captcha-response"] = token;
     ...
     captcha.reset();                      // after a send, success or not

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
    let failed = false;
    load()
      .then((h) => { widget = h.render(container, { sitekey: SITEKEY }); })
      .catch(() => { failed = true; });
    return {
      token() {
        if (widget === null || !window.hcaptcha) return "";
        return window.hcaptcha.getResponse(widget) || "";
      },
      reset() { if (widget !== null && window.hcaptcha) window.hcaptcha.reset(widget); },
      // true if hCaptcha couldn't be reached (blocked by an extension, offline)
      unavailable() { return failed; },
    };
  }

  window.SiteKitCaptcha = { mount };
})();
