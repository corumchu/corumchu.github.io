(function () {
  const body = document.body;
  const contentUrl = body && body.getAttribute("data-tp-content");
  if (!contentUrl) return;
  const assetPrefix = body.getAttribute("data-asset-prefix") || "../";

  function esc(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function resolveAsset(path) {
    const raw = String(path || "").trim();
    if (!raw) return "";
    if (/^(https?:\/\/|\/)/.test(raw)) return raw;
    return assetPrefix + raw.replace(/^(\.\.\/|\.\/)+/, "");
  }

  function linkifyEmail(str) {
    return esc(str).replace(
      /([A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,})/g,
      '<a href="mailto:$1" style="text-decoration: underline;">$1</a>'
    );
  }

  function getPath(obj, path) {
    return path.split(".").reduce((acc, k) => (acc && acc[k] !== undefined ? acc[k] : undefined), obj);
  }

  function setText(key, value) {
    if (value === undefined || value === null) return;
    const el = document.querySelector(`[data-cms="${key}"]`);
    if (el) el.textContent = value;
  }

  fetch(contentUrl, { cache: "no-store" })
    .then((res) => (res.ok ? res.json() : null))
    .then((data) => {
      if (!data) return;

      if (data.seo && data.seo.title) document.title = data.seo.title;

      const simpleKeys = [
        "hero.eyebrow",
        "hero.title",
        "hero.subtitleEn",
        "hero.quote",
        "hero.primaryCtaLabel",
        "hero.secondaryCtaLabel",
        "hero.photoCaption",
        "practice.eyebrow",
        "practice.heading",
        "practice.intro",
        "practice.definitionQuote",
        "practice.definitionSource",
        "practice.compareHeading",
        "practice.compareIntro",
        "practice.colDimension",
        "practice.colPhototherapy",
        "practice.colTherapeutic",
        "practice.tableNote",
        "framework.eyebrow",
        "framework.heading",
        "framework.intro",
        "interlude.photoCaption",
        "ethos.eyebrow",
        "ethos.heading",
        "ethos.intro",
        "workshop.eyebrow",
        "workshop.heading",
        "workshop.intro",
        "workshop.ctaLabel",
        "workshop.sessionsEyebrow",
        "faq.eyebrow",
        "faq.heading",
        "closing.eyebrow",
        "closing.sub",
        "closing.primaryCtaLabel",
        "closing.secondaryCtaLabel",
      ];
      simpleKeys.forEach((k) => setText(k, getPath(data, k)));

      // Multi-paragraph hero body
      const heroBodyEl = document.querySelector('[data-cms="hero.body"]');
      if (heroBodyEl && data.hero && typeof data.hero.body === "string") {
        const paras = data.hero.body
          .split(/\r?\n\s*\r?\n/)
          .map((p) => p.trim())
          .filter(Boolean);
        if (paras.length) {
          heroBodyEl.innerHTML = paras.map((p) => `<p class="tp-lead">${esc(p)}</p>`).join("");
        }
      }

      // Hero & interlude images
      const heroImg = document.querySelector('[data-cms-img="hero.photo"]');
      if (heroImg && data.hero && data.hero.photo) {
        heroImg.src = resolveAsset(data.hero.photo);
        if (data.hero.photoAlt) heroImg.alt = data.hero.photoAlt;
      }

      const interludeImg = document.querySelector('[data-cms-img="interlude.photo"]');
      if (interludeImg && data.interlude && data.interlude.photo) {
        interludeImg.src = resolveAsset(data.interlude.photo);
        if (data.interlude.photoAlt) interludeImg.alt = data.interlude.photoAlt;
      }

      // Comparison rows
      const compareBody = document.querySelector('[data-cms="practice.compareRows"]');
      if (compareBody && data.practice && Array.isArray(data.practice.compareRows)) {
        compareBody.innerHTML = data.practice.compareRows
          .map(
            (r) =>
              `<tr><th scope="row">${esc(r.dimension)}</th><td>${esc(r.phototherapy)}</td><td class="is-focus">${esc(r.therapeutic)}</td></tr>`
          )
          .join("");
      }

      // Three steps
      const stepsEl = document.querySelector('[data-cms="framework.steps"]');
      if (stepsEl && data.framework && Array.isArray(data.framework.steps)) {
        stepsEl.innerHTML = data.framework.steps
          .map(
            (s) =>
              `<article class="pillar-card"><span class="pillar-num">${esc(s.num)}</span><h3 class="pillar-title">${esc(s.title)}</h3><div class="pillar-sub">${esc(s.subtitle)}</div><p class="pillar-desc">${esc(s.description)}</p></article>`
          )
          .join("");
      }

      // Principles
      const principlesEl = document.querySelector('[data-cms="ethos.principles"]');
      if (principlesEl && data.ethos && Array.isArray(data.ethos.principles)) {
        principlesEl.innerHTML = data.ethos.principles
          .map(
            (p) =>
              `<div class="principle-card"><h3 class="principle-title">${esc(p.title)}</h3><p class="principle-desc">${esc(p.description)}</p></div>`
          )
          .join("");
      }

      // Workshop details ledger
      const detailsEl = document.querySelector('[data-cms="workshop.details"]');
      if (detailsEl && data.workshop && Array.isArray(data.workshop.details)) {
        detailsEl.innerHTML = data.workshop.details
          .map(
            (d) =>
              `<div class="ledger-row"><span class="ledger-key">${esc(d.key)}</span><span class="ledger-val">${esc(d.value)}</span></div>`
          )
          .join("");
      }

      // Past sessions gallery
      const sessionsEl = document.querySelector('[data-cms="workshop.sessions"]');
      if (sessionsEl && data.workshop && Array.isArray(data.workshop.sessions)) {
        sessionsEl.innerHTML = data.workshop.sessions
          .map(
            (s) =>
              `<figure><div class="session-frame"><img src="${esc(resolveAsset(s.photo))}" alt="${esc(s.alt || s.caption)}" loading="lazy" /></div><figcaption class="session-caption">${esc(s.caption)}</figcaption></figure>`
          )
          .join("");
      }

      // FAQ items
      const faqEl = document.querySelector('[data-cms="faq.items"]');
      if (faqEl && data.faq && Array.isArray(data.faq.items)) {
        faqEl.innerHTML = data.faq.items
          .map(
            (item) =>
              `<article class="faq-item"><h3 class="faq-q">${esc(item.question)}</h3><p class="faq-a">${linkifyEmail(item.answer)}</p></article>`
          )
          .join("");
      }

      // Closing quote (supports line breaks)
      const closingQuoteEl = document.querySelector('[data-cms="closing.quote"]');
      if (closingQuoteEl && data.closing && typeof data.closing.quote === "string") {
        closingQuoteEl.innerHTML = esc(data.closing.quote).replace(/\r?\n/g, "<br />");
      }
    })
    .catch(() => {
      // Static HTML already rendered cleanly — fail silently on network/local file errors
    });
})();
