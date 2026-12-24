(function () {
  const cfg = window.SITE_CONFIG;
  if (!cfg) return;

  const state = {
    view: "portal",
    filter: "all",
    swapMode: false,
    lightboxList: "gallery",
    lightboxIndex: -1,
    customPhotos: {},
  };

  function cleanMediaPath(p) {
    if (!p) return "";
    return p.replace(/^\/+/, "");
  }

  function escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function loadThreadsEmbedScript() {
    if (window.__PREVIEW_MODE__) return;
    if (window.thrd && typeof window.thrd.process === "function") {
      try {
        window.thrd.process();
      } catch (_) {}
      return;
    }
    const existing = document.getElementById("threads-embed-script");
    if (existing) existing.remove();
    const script = document.createElement("script");
    script.id = "threads-embed-script";
    script.async = true;
    script.src = "https://www.threads.com/embed.js";
    document.body.appendChild(script);
  }

  async function hydrateFromCMS() {
    try {
      const [homeRes, bizRes, photoRes] = await Promise.all([
        fetch("content/home.json", { cache: "no-store" }),
        fetch("content/business.json", { cache: "no-store" }),
        fetch("content/photography.json", { cache: "no-store" }),
      ]);

      if (homeRes.ok) {
        const h = await homeRes.json();
        if (h.name) cfg.identity.name = h.name;
        if (h.location) cfg.identity.location = h.location;
        if (h.email) {
          cfg.identity.email = h.email;
          cfg.links.email = "mailto:" + h.email;
        }
        if (h.eyebrow) cfg.copy.portal.eyebrow = h.eyebrow;
        if (h.subhead) cfg.copy.portal.subhead = h.subhead;
        if (h.tagline) cfg.copy.portal.tagline = h.tagline;
        if (h.prompt) cfg.copy.portal.prompt = h.prompt;
        if (h.identityLeft) {
          if (h.identityLeft.photo) cfg.photos.portalStrategist = cleanMediaPath(h.identityLeft.photo);
          if (h.identityLeft.eyebrow) cfg.copy.portal.leftEyebrowFull = h.identityLeft.eyebrow;
          if (h.identityLeft.title) cfg.copy.portal.leftTitle = h.identityLeft.title;
          if (h.identityLeft.summary) cfg.copy.portal.leftSubtitle = h.identityLeft.summary;
          if (h.identityLeft.highlights) cfg.copy.portal.leftHighlights = h.identityLeft.highlights;
          if (h.identityLeft.cta) cfg.copy.portal.leftCta = h.identityLeft.cta;
        }
        if (h.identityRight) {
          if (h.identityRight.photo) cfg.photos.portalPhotographer = cleanMediaPath(h.identityRight.photo);
          if (h.identityRight.eyebrow) cfg.copy.portal.rightEyebrowFull = h.identityRight.eyebrow;
          if (h.identityRight.title) cfg.copy.portal.rightTitle = h.identityRight.title;
          if (h.identityRight.summary) cfg.copy.portal.rightSubtitle = h.identityRight.summary;
          if (h.identityRight.highlights) cfg.copy.portal.rightHighlights = h.identityRight.highlights;
          if (h.identityRight.cta) cfg.copy.portal.rightCta = h.identityRight.cta;
        }
        if (h.aboutEyebrow) cfg.copy.portal.overviewEyebrow = h.aboutEyebrow;
        if (h.aboutTitle) cfg.copy.portal.overviewTitle = h.aboutTitle;
        if (h.aboutBody) cfg.copy.portal.overviewBody = h.aboutBody;
        if (h.links) {
          if (h.links.linkedin) cfg.links.business.linkedin = h.links.linkedin;
          if (h.links.facebook) cfg.links.business.facebook = h.links.facebook;
          if (h.links.instagramBusiness) cfg.links.business.instagram = h.links.instagramBusiness;
          if (h.links.threads) cfg.links.business.threads = h.links.threads;
          if (h.links.instagramPhoto) cfg.links.photography.instagram = h.links.instagramPhoto;
        }
      }

      if (bizRes.ok) {
        const b = await bizRes.json();
        const s = cfg.copy.strategist;
        if (b.eyebrow) s.eyebrow = b.eyebrow;
        if (b.title) s.title = b.title;
        if (b.bio) s.bio = b.bio;
        if (b.editorialPhoto) cfg.photos.strategistEditorial = cleanMediaPath(b.editorialPhoto);
        if (Array.isArray(b.dossierSections) && b.dossierSections.length) s.dossierSections = b.dossierSections;
        if (b.speakingEyebrow) s.speakingEyebrow = b.speakingEyebrow;
        if (Array.isArray(b.speakingPhotos) && b.speakingPhotos.length) {
          cfg.speakingPhotos = b.speakingPhotos.map((item, idx) => ({
            id: "speak-" + idx,
            src: cleanMediaPath(item.src),
            caption: item.caption || "",
          }));
        }
        if (b.channelEyebrow) s.channelEyebrow = b.channelEyebrow;
        if (b.channelTitle) s.channelTitle = b.channelTitle;
        if (b.channelBody) s.channelBody = b.channelBody;
        if (b.threadsProfileUrl) s.threadsProfileUrl = b.threadsProfileUrl;
        if (Array.isArray(b.threadsPosts)) s.threadsPosts = b.threadsPosts;
      }

      if (photoRes.ok) {
        const p = await photoRes.json();
        const ph = cfg.copy.photography;
        if (p.eyebrow) ph.eyebrow = p.eyebrow;
        if (p.title) ph.title = p.title;
        if (p.avatarPhoto) cfg.photos.photographerAvatar = cleanMediaPath(p.avatarPhoto);
        if (p.lead) ph.lead = p.lead;
        if (p.galleryEyebrow) ph.galleryEyebrow = p.galleryEyebrow;
        if (p.galleryTitle) ph.galleryTitle = p.galleryTitle;
        if (p.galleryHint) ph.galleryHint = p.galleryHint;
        if (p.zineNote) ph.zineNote = p.zineNote;
        if (Array.isArray(p.gallery) && p.gallery.length) {
          cfg.gallery = p.gallery.map((item, idx) => ({
            id: "cms-" + idx,
            src: cleanMediaPath(item.src),
            category: item.category || "ipa",
            badge: item.badge || "",
            title: item.title || "",
            location: item.location || "",
            story: item.story || "",
          }));
        }
        if (p.journalEyebrow) ph.journalEyebrow = p.journalEyebrow;
        if (p.journalTitle) ph.journalTitle = p.journalTitle;
        if (p.journalLead) ph.journalLead = p.journalLead;
        if (Array.isArray(p.journalPhotos) && p.journalPhotos.length) {
          cfg.journalPhotos = p.journalPhotos.map((item, idx) => ({
            id: "journal-" + idx,
            src: cleanMediaPath(item.src),
            badge: "30+ Countries",
            title: item.title || "",
            location: item.location || "",
            story: item.story || "",
          }));
        }
        if (p.workshopEyebrow) ph.workshopEyebrow = p.workshopEyebrow;
        if (p.workshopTitle) ph.workshopTitle = p.workshopTitle;
        if (p.workshopQuote) ph.workshopQuote = p.workshopQuote;
        if (p.workshopBody) ph.workshopBody = p.workshopBody;
        if (Array.isArray(p.workshopDetails) && p.workshopDetails.length) ph.workshopDetails = p.workshopDetails;
        if (p.workshopMomentsLabel) ph.workshopMomentsLabel = p.workshopMomentsLabel;
        if (Array.isArray(p.workshopGallery) && p.workshopGallery.length) {
          cfg.workshopGallery = p.workshopGallery.map((item, idx) => ({
            id: "ws-" + idx,
            src: cleanMediaPath(item.src),
            caption: item.caption || "",
          }));
        }
      }

      render();
    } catch (_) {
      // Static fallback already loaded via site-config.js
    }
  }

  function resolvePhoto(slotKey, fallbackSrc) {
    return state.customPhotos[slotKey] || fallbackSrc;
  }

  function resolveInitialView() {
    const hash = (window.location.hash || "").replace("#", "").toLowerCase();
    if (hash === "strategist" || hash === "marketing" || hash === "business") return "strategist";
    if (hash === "photography" || hash === "photo" || hash === "gallery") return "photography";
    return "portal";
  }

  function setView(nextView, pushHash = true) {
    state.view = nextView;
    if (pushHash) {
      const targetHash = nextView === "portal" ? "" : "#" + nextView;
      if (window.location.hash !== targetHash) {
        try {
          history.pushState(null, "", targetHash || window.location.pathname + window.location.search);
        } catch (_) {}
      }
    }
    window.scrollTo({ top: 0, behavior: "instant" });
    render();
  }

  function toggleSwapMode() {
    state.swapMode = !state.swapMode;
    document.body.classList.toggle("swap-mode", state.swapMode);
    render();
  }

  const fileInput = document.createElement("input");
  fileInput.type = "file";
  fileInput.accept = "image/*";
  fileInput.style.display = "none";
  document.body.appendChild(fileInput);

  let activeSlotKey = null;
  fileInput.addEventListener("change", (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file || !activeSlotKey) return;
    const objectUrl = URL.createObjectURL(file);
    state.customPhotos[activeSlotKey] = objectUrl;
    fileInput.value = "";
    render();
  });

  function triggerPhotoReplace(slotKey, ev) {
    if (ev) ev.stopPropagation();
    activeSlotKey = slotKey;
    fileInput.click();
  }

  function getFilteredGallery() {
    if (state.filter === "all") return cfg.gallery;
    return cfg.gallery.filter((item) => item.category === state.filter);
  }

  function getActiveLightboxItems() {
    return state.lightboxList === "journal" ? cfg.journalPhotos || [] : getFilteredGallery();
  }

  function openLightbox(listName, idx) {
    state.lightboxList = listName;
    const items = getActiveLightboxItems();
    if (!items[idx]) return;
    state.lightboxIndex = idx;
    renderLightbox();
  }

  function closeLightbox() {
    state.lightboxIndex = -1;
    const lb = document.getElementById("lightbox");
    if (lb) lb.classList.remove("is-open");
  }

  function stepLightbox(delta) {
    const items = getActiveLightboxItems();
    if (!items.length) return;
    state.lightboxIndex = (state.lightboxIndex + delta + items.length) % items.length;
    renderLightbox();
  }

  function renderLightbox() {
    const lb = document.getElementById("lightbox");
    const items = getActiveLightboxItems();
    const item = items[state.lightboxIndex];
    if (!lb || !item) return;

    const slotPrefix = state.lightboxList === "journal" ? "journal-" : "gallery-";
    const imgSrc = resolvePhoto(slotPrefix + item.id, item.src);
    document.getElementById("lb-img").src = imgSrc;
    document.getElementById("lb-img").alt = item.title;
    document.getElementById("lb-badge").textContent = item.badge || "";
    document.getElementById("lb-title").textContent = item.title;
    document.getElementById("lb-loc").textContent = item.location;
    document.getElementById("lb-story").textContent = item.story;
    lb.classList.add("is-open");
  }

  function renderThreadsEmbed(s) {
    const container = document.getElementById("threads-feed-container");
    const openLink = document.getElementById("threads-feed-open");
    const profileUrl = s.threadsProfileUrl || cfg.links.business.threads || "https://www.threads.com/@corum.business.psychology/";
    if (openLink) openLink.href = profileUrl;
    if (!container) return;

    const urls =
      Array.isArray(s.threadsPosts) && s.threadsPosts.filter(Boolean).length
        ? s.threadsPosts.filter(Boolean)
        : [profileUrl];

    const key = urls.join("|");
    if (container.dataset.renderedKey === key) {
      if (state.view === "strategist") loadThreadsEmbedScript();
      return;
    }

    if (window.__PREVIEW_MODE__) {
      container.innerHTML = `
        <div class="fb-preview-note">
          <span class="eyebrow" style="margin: 0;">OFFICIAL THREADS EMBED</span>
          <p style="color: var(--ink); font-size: 1rem; font-weight: 500;">@corum.business.psychology</p>
          <p>Meta's official Threads embed (<code>threads.com/embed.js</code>) loads live automatically on <strong>corumchu.com</strong> — displaying your live Threads profile card and any featured post links you add in Pages CMS. External scripts are blocked inside this offline preview sandbox.</p>
          <div>
            <a class="btn-luxury" href="${escapeHtml(profileUrl)}" target="_blank" rel="noopener noreferrer" style="padding: 0.65rem 1.25rem;">Open Threads Profile ↗</a>
          </div>
        </div>`;
      container.dataset.renderedKey = key;
      return;
    }

    container.innerHTML = urls
      .map(
        (u) => `
      <blockquote class="text-post-media" data-text-post-permalink="${escapeHtml(u)}" data-text-post-version="0" style="background:#FFF; border:0; border-radius:0; margin:0 auto 1rem; max-width:540px; min-width:270px; width:100%;">
        <a href="${escapeHtml(u)}" target="_blank" rel="noopener noreferrer">View @corum.business.psychology on Threads ↗</a>
      </blockquote>`
      )
      .join("");
    container.dataset.renderedKey = key;
    if (state.view === "strategist") loadThreadsEmbedScript();
  }

  function render() {
    const t = cfg.copy;

    const header = document.getElementById("site-header");
    if (state.view === "photography") {
      document.body.dataset.theme = "dark";
      header.className = "site-header is-dark";
    } else {
      document.body.dataset.theme = "light";
      header.className = "site-header is-light";
    }

    document.title =
      state.view === "strategist"
        ? "Corum Chu — As Marketer & Business Psychologist"
        : state.view === "photography"
        ? "Corum Chu — As Street & Travel Photographer"
        : "Corum Chu — Marketer, Business Psychologist & Photographer";

    document.getElementById("nav-home").textContent = t.nav.home;
    document.getElementById("nav-strategist").textContent = t.nav.strategist;
    document.getElementById("nav-photography").textContent = t.nav.photography;
    document.getElementById("nav-home").classList.toggle("is-active", state.view === "portal");
    document.getElementById("nav-strategist").classList.toggle("is-active", state.view === "strategist");
    document.getElementById("nav-photography").classList.toggle("is-active", state.view === "photography");

    const mBiz = document.getElementById("mnav-strategist");
    const mPhoto = document.getElementById("mnav-photography");
    if (mBiz) mBiz.classList.toggle("is-active", state.view === "strategist");
    if (mPhoto) mPhoto.classList.toggle("is-active", state.view === "photography");

    ["portal", "strategist", "photography"].forEach((v) => {
      document.getElementById("view-" + v).classList.toggle("is-active", state.view === v);
    });

    // Portal
    document.getElementById("portal-eyebrow").textContent = t.portal.eyebrow;
    const subheadEl = document.getElementById("portal-subhead");
    if (subheadEl) subheadEl.textContent = t.portal.subhead || "";
    document.getElementById("portal-tagline").textContent = t.portal.tagline;
    const promptEl = document.getElementById("portal-prompt");
    if (promptEl) promptEl.textContent = t.portal.prompt || "";

    document.getElementById("portal-left-img").src = resolvePhoto("portalStrategist", cfg.photos.portalStrategist);
    document.getElementById("portal-right-img").src = resolvePhoto("portalPhotographer", cfg.photos.portalPhotographer);

    document.getElementById("portal-left-eyebrow").textContent = t.portal.leftEyebrowFull || `${t.portal.leftNum} · ${t.portal.leftEyebrow}`;
    document.getElementById("portal-left-title").textContent = t.portal.leftTitle;
    document.getElementById("portal-left-sub").textContent = t.portal.leftSubtitle;
    document.getElementById("portal-left-highlights").textContent = t.portal.leftHighlights;
    document.getElementById("portal-left-cta").textContent = t.portal.leftCta;

    document.getElementById("portal-right-eyebrow").textContent = t.portal.rightEyebrowFull || `${t.portal.rightNum} · ${t.portal.rightEyebrow}`;
    document.getElementById("portal-right-title").textContent = t.portal.rightTitle;
    document.getElementById("portal-right-sub").textContent = t.portal.rightSubtitle;
    document.getElementById("portal-right-highlights").textContent = t.portal.rightHighlights;
    document.getElementById("portal-right-cta").textContent = t.portal.rightCta;

    document.getElementById("overview-eyebrow").textContent = t.portal.overviewEyebrow;
    document.getElementById("overview-title").textContent = t.portal.overviewTitle;
    document.getElementById("overview-body").textContent = t.portal.overviewBody;

    document.getElementById("strat-back").textContent = t.nav.backHome;
    document.getElementById("photo-back").textContent = t.nav.backHome;

    // Strategist View
    const s = t.strategist;
    document.getElementById("strat-eyebrow").textContent = s.eyebrow;
    document.getElementById("strat-title").textContent = s.title;
    document.getElementById("strat-bio").textContent = s.bio;
    document.getElementById("strat-img").src = resolvePhoto("strategistEditorial", cfg.photos.strategistEditorial);

    const ledgerEl = document.getElementById("strat-profile-ledger");
    if (ledgerEl && Array.isArray(s.dossierSections)) {
      ledgerEl.innerHTML = s.dossierSections
        .map((sec) => {
          const layoutClass = sec.layout === "two-col" ? "dossier-entries--two-col" : "dossier-entries--list";
          const itemsHtml = (sec.items || [])
            .map(
              (item) => `
            <div class="dossier-entry">
              <div class="dossier-primary">
                <span>${escapeHtml(item.primary)}</span>${item.tag ? `<span class="dossier-tag">${escapeHtml(item.tag)}</span>` : ""}
              </div>${item.secondary ? `\n              <div class="dossier-secondary">${escapeHtml(item.secondary)}</div>` : ""}
            </div>`
            )
            .join("");
          return `
          <div class="dossier-section">
            <div class="dossier-label-col">
              <span class="dossier-label">${escapeHtml(sec.label)}</span>
            </div>
            <div class="dossier-entries ${layoutClass}">
              ${itemsHtml}
            </div>
          </div>`;
        })
        .join("");
    }

    const speakEyebrowEl = document.getElementById("strat-speaking-eyebrow");
    if (speakEyebrowEl && s.speakingEyebrow) speakEyebrowEl.textContent = s.speakingEyebrow;

    const speakGridEl = document.getElementById("strat-speaking-grid");
    if (speakGridEl && Array.isArray(cfg.speakingPhotos)) {
      speakGridEl.innerHTML = cfg.speakingPhotos
        .map((item, idx) => {
          const slotKey = "speaking-" + (item.id || idx);
          const src = resolvePhoto(slotKey, item.src);
          const leadClass = idx === 0 && cfg.speakingPhotos.length === 3 ? "is-lead" : "";
          return `
          <figure class="speaking-card ${leadClass}">
            <div class="speaking-frame photo-slot">
              <img src="${src}" alt="${escapeHtml(item.caption)}" loading="lazy" />
              <button type="button" class="swap-overlay-btn" data-swap-slot="${slotKey}">Replace Photo</button>
            </div>
            <figcaption class="frame-caption">
              <span>${escapeHtml(item.caption)}</span>
            </figcaption>
          </figure>`;
        })
        .join("");
    }

    const chEyebrow = document.getElementById("strat-channel-eyebrow");
    if (chEyebrow && s.channelEyebrow) chEyebrow.textContent = s.channelEyebrow;
    const chTitle = document.getElementById("strat-channel-title");
    if (chTitle && s.channelTitle) chTitle.textContent = s.channelTitle;
    const chBody = document.getElementById("strat-channel-body");
    if (chBody && s.channelBody) chBody.textContent = s.channelBody;

    renderThreadsEmbed(s);

    document.getElementById("strat-switch").textContent = s.switchLabel;

    const emailAddr = cfg.identity.email || "contact@corumchu.com";
    const emailBizEl = document.getElementById("link-email-biz");
    if (emailBizEl) {
      emailBizEl.href = "mailto:" + emailAddr;
      const emailText = emailBizEl.querySelector(".contact-email-text");
      if (emailText) emailText.textContent = emailAddr;
    }
    const workshopEmailEl = document.getElementById("workshop-email");
    if (workshopEmailEl) {
      workshopEmailEl.href = `mailto:${emailAddr}?subject=Therapeutic%20Photography%20Workshop%20Inquiry`;
      workshopEmailEl.textContent = "Email: " + emailAddr;
    }

    document.getElementById("link-linkedin").href = cfg.links.business.linkedin;
    document.getElementById("link-fb").href = cfg.links.business.facebook;
    document.getElementById("link-ig-biz").href = cfg.links.business.instagram;
    document.getElementById("link-threads").href = cfg.links.business.threads;

    // Photography View
    const ph = t.photography;
    document.getElementById("photo-eyebrow").textContent = ph.eyebrow;
    document.getElementById("photo-title").textContent = ph.title;
    document.getElementById("photo-lead").textContent = ph.lead;
    const photoAvatarEl = document.getElementById("photo-avatar-img");
    if (photoAvatarEl && cfg.photos.photographerAvatar) {
      photoAvatarEl.src = resolvePhoto("photographerAvatar", cfg.photos.photographerAvatar);
    }
    document.getElementById("photo-ig-hero").href = cfg.links.photography.instagram;

    // Section I: Recognized Works ONLY
    document.getElementById("gallery-eyebrow").textContent = ph.galleryEyebrow;
    document.getElementById("gallery-title").textContent = ph.galleryTitle;
    document.getElementById("gallery-hint").textContent = ph.galleryHint;

    const filterOrder = Object.keys(ph.filters);
    document.getElementById("gallery-filters").innerHTML = filterOrder
      .map(
        (key) =>
          `<button class="filter-btn ${state.filter === key ? "is-active" : ""}" data-filter="${key}">${ph.filters[key]}</button>`
      )
      .join("");

    const filtered = getFilteredGallery();
    document.getElementById("gallery-grid").innerHTML = filtered
      .map((item, idx) => {
        const slotKey = "gallery-" + item.id;
        const src = resolvePhoto(slotKey, item.src);
        let spanClass = "";
        if (filtered.length === 1) {
          spanClass = "is-wide";
        } else if (filtered.length % 3 === 0) {
          spanClass = "is-third";
        }
        return `
        <figure class="gallery-card photo-slot ${spanClass}" data-gallery-idx="${idx}">
          <div class="gallery-img-wrap">
            <img src="${src}" alt="${escapeHtml(item.title)}" loading="lazy" />
            <button type="button" class="swap-overlay-btn" data-swap-slot="${slotKey}">Replace Photo</button>
          </div>
          <figcaption>
            <div class="gallery-meta">
              <span class="gallery-title">${escapeHtml(item.title)}</span>
              <span class="gallery-badge">${escapeHtml(item.badge)}</span>
            </div>
            <div class="gallery-loc">${escapeHtml(item.location)}</div>
          </figcaption>
        </figure>`;
      })
      .join("");

    // Section II: Street & Travel Journal (distinct treatment)
    const jEyebrow = document.getElementById("journal-eyebrow");
    const jTitle = document.getElementById("journal-title");
    const jLead = document.getElementById("journal-lead");
    const jGrid = document.getElementById("journal-grid");
    if (jEyebrow && ph.journalEyebrow) jEyebrow.textContent = ph.journalEyebrow;
    if (jTitle && ph.journalTitle) jTitle.textContent = ph.journalTitle;
    if (jLead && ph.journalLead) jLead.textContent = ph.journalLead;
    if (jGrid && Array.isArray(cfg.journalPhotos)) {
      jGrid.innerHTML = cfg.journalPhotos
        .map((item, idx) => {
          const slotKey = "journal-" + item.id;
          const src = resolvePhoto(slotKey, item.src);
          return `
          <figure class="journal-card photo-slot" data-journal-idx="${idx}">
            <div class="journal-img-wrap">
              <img src="${src}" alt="${escapeHtml(item.title)}" loading="lazy" />
              <button type="button" class="swap-overlay-btn swap-overlay-btn--mini" data-swap-slot="${slotKey}">Swap</button>
            </div>
            <figcaption class="journal-caption">
              <span class="journal-title">${escapeHtml(item.title)}</span>
              <span class="journal-loc">${escapeHtml(item.location)}</span>
            </figcaption>
          </figure>`;
        })
        .join("");
    }

    // Section III: Therapeutic Photography (Text FIRST, Past Session Photos BELOW)
    document.getElementById("workshop-eyebrow").textContent = ph.workshopEyebrow;
    document.getElementById("workshop-title").textContent = ph.workshopTitle;
    const wsQuoteEl = document.getElementById("workshop-quote");
    if (wsQuoteEl) {
      wsQuoteEl.textContent = ph.workshopQuote || "";
      wsQuoteEl.style.display = ph.workshopQuote ? "block" : "none";
    }
    document.getElementById("workshop-body").textContent = ph.workshopBody;
    document.getElementById("workshop-details").innerHTML = ph.workshopDetails
      .map(
        (d) => `
      <div class="workshop-row">
        <span class="workshop-label">${escapeHtml(d.label)}</span>
        <span class="workshop-val">${escapeHtml(d.value)}</span>
      </div>`
      )
      .join("");

    const wsLabel = document.getElementById("workshop-moments-label");
    if (wsLabel && ph.workshopMomentsLabel) wsLabel.textContent = ph.workshopMomentsLabel;

    const wsStripEl = document.getElementById("workshop-strip");
    if (wsStripEl && Array.isArray(cfg.workshopGallery)) {
      wsStripEl.innerHTML = cfg.workshopGallery
        .map((item, idx) => {
          const slotKey = "ws-" + (item.id || idx);
          const src = resolvePhoto(slotKey, item.src);
          return `
          <figure>
            <div class="workshop-strip-frame photo-slot">
              <img src="${src}" alt="${escapeHtml(item.caption)}" loading="lazy" />
              <button type="button" class="swap-overlay-btn swap-overlay-btn--mini" data-swap-slot="${slotKey}">Swap</button>
            </div>
            <figcaption class="workshop-strip-caption">${escapeHtml(item.caption)}</figcaption>
          </figure>`;
        })
        .join("");
    }

    document.getElementById("photo-switch").textContent = ph.switchLabel;
    document.getElementById("footer-copy").textContent = t.footer.copyright;
    document.getElementById("footer-ai").textContent = t.footer.aiLink;
  }

  document.addEventListener("click", (e) => {
    const swapBtn = e.target.closest("[data-swap-slot]");
    if (swapBtn) {
      triggerPhotoReplace(swapBtn.dataset.swapSlot, e);
      return;
    }

    const filterBtn = e.target.closest("[data-filter]");
    if (filterBtn) {
      state.filter = filterBtn.dataset.filter;
      render();
      return;
    }

    const galleryCard = e.target.closest("[data-gallery-idx]");
    if (galleryCard) {
      openLightbox("gallery", Number(galleryCard.dataset.galleryIdx));
      return;
    }

    const journalCard = e.target.closest("[data-journal-idx]");
    if (journalCard) {
      openLightbox("journal", Number(journalCard.dataset.journalIdx));
      return;
    }
  });

  document.getElementById("brand-home").addEventListener("click", () => setView("portal"));
  document.getElementById("nav-home").addEventListener("click", () => setView("portal"));
  document.getElementById("nav-strategist").addEventListener("click", () => setView("strategist"));
  document.getElementById("nav-photography").addEventListener("click", () => setView("photography"));
  const mBizBtn = document.getElementById("mnav-strategist");
  const mPhotoBtn = document.getElementById("mnav-photography");
  if (mBizBtn) mBizBtn.addEventListener("click", () => setView("strategist"));
  if (mPhotoBtn) mPhotoBtn.addEventListener("click", () => setView("photography"));
  document.getElementById("strat-back").addEventListener("click", () => setView("portal"));
  document.getElementById("photo-back").addEventListener("click", () => setView("portal"));

  document.getElementById("portal-left").addEventListener("click", () => setView("strategist"));
  document.getElementById("portal-right").addEventListener("click", () => setView("photography"));
  document.getElementById("portal-left").addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      setView("strategist");
    }
  });
  document.getElementById("portal-right").addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      setView("photography");
    }
  });

  document.getElementById("strat-switch").addEventListener("click", () => setView("photography"));
  document.getElementById("photo-switch").addEventListener("click", () => setView("strategist"));

  document.getElementById("lb-close").addEventListener("click", closeLightbox);
  document.getElementById("lb-prev").addEventListener("click", () => stepLightbox(-1));
  document.getElementById("lb-next").addEventListener("click", () => stepLightbox(1));
  document.getElementById("lightbox").addEventListener("click", (e) => {
    if (e.target.id === "lightbox") closeLightbox();
  });

  document.addEventListener("keydown", (e) => {
    if (state.lightboxIndex < 0) return;
    if (e.key === "Escape") closeLightbox();
    if (e.key === "ArrowLeft") stepLightbox(-1);
    if (e.key === "ArrowRight") stepLightbox(1);
  });

  window.addEventListener("hashchange", () => {
    state.view = resolveInitialView();
    render();
  });

  state.view = resolveInitialView();
  render();
  requestAnimationFrame(() => {
    document.documentElement.removeAttribute("data-initial-theme");
    document.body.classList.add("theme-ready");
  });
  hydrateFromCMS();
})();
