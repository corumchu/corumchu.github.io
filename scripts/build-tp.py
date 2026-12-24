#!/usr/bin/env python3
"""
Builds static SEO/GEO-ready HTML for:
  - therapeutic-photography/index.html      (from content/tp-en.json)
  - zh/therapeutic-photography/index.html   (from content/tp-zh.json)

Run automatically by GitHub Actions whenever Pages CMS saves content/tp-*.json,
or manually via: python3 scripts/build-tp.py
"""

from __future__ import annotations

import html
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
EMAIL_RE = re.compile(r"([A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,})")


def esc(value: str | None) -> str:
    return html.escape(str(value or ""), quote=True)


def asset_url(path: str | None, prefix: str) -> str:
    raw = (path or "").strip()
    if not raw:
        return ""
    if raw.startswith(("http://", "https://", "/")):
        return raw
    while raw.startswith("./"):
        raw = raw[2:]
    while raw.startswith("../"):
        raw = raw[3:]
    return f"{prefix}{raw}"


def abs_site_url(path: str | None) -> str:
    raw = (path or "").strip()
    if not raw:
        return "https://corumchu.com/photos/workshop-hkust.jpg"
    if raw.startswith(("http://", "https://")):
        return raw
    raw = raw.lstrip("/")
    while raw.startswith("./"):
        raw = raw[2:]
    while raw.startswith("../"):
        raw = raw[3:]
    return f"https://corumchu.com/{raw}"


def linkify_email(text: str | None) -> str:
    escaped = esc(text)
    return EMAIL_RE.sub(
        r'<a href="mailto:\1" style="text-decoration: underline;">\1</a>',
        escaped,
    )


def format_multiline(text: str | None) -> str:
    return esc(text).replace("\r\n", "\n").replace("\n", "<br />")


def render_paragraphs(body: str | None, css_class: str) -> str:
    chunks = [p.strip() for p in re.split(r"\r?\n\s*\r?\n", (body or "").strip()) if p.strip()]
    return "\n".join(
        f'            <p class="{css_class}">\n              {esc(p)}\n            </p>'
        for p in chunks
    )


def render_page(cfg: dict, lang: str) -> str:
    is_zh = lang == "zh"
    prefix = "../../" if is_zh else "../"
    content_path = "../../content/tp-zh.json" if is_zh else "../content/tp-en.json"
    css_href = "../../therapeutic-photography/tp.css" if is_zh else "tp.css"
    cms_js_src = "../../therapeutic-photography/tp-cms.js" if is_zh else "tp-cms.js"

    html_lang = "zh-Hant-HK" if is_zh else "en"
    canonical = (
        "https://corumchu.com/zh/therapeutic-photography/"
        if is_zh
        else "https://corumchu.com/therapeutic-photography/"
    )
    alt_href = "../../therapeutic-photography/" if is_zh else "../zh/therapeutic-photography/"
    alt_lang = "en" if is_zh else "zh-Hant-HK"
    mailto_subject = (
        "%E7%99%82%E7%99%92%E6%94%9D%E5%BD%B1%E5%B7%A5%E4%BD%9C%E5%9D%8A%E6%9F%A5%E8%A9%A2"
        if is_zh
        else "Therapeutic%20Photography%20Workshop%20Inquiry"
    )
    mailto_href = f"mailto:contact@corumchu.com?subject={mailto_subject}"

    seo = cfg.get("seo", {})
    hero = cfg.get("hero", {})
    practice = cfg.get("practice", {})
    framework = cfg.get("framework", {})
    interlude = cfg.get("interlude", {})
    ethos = cfg.get("ethos", {})
    workshop = cfg.get("workshop", {})
    faq = cfg.get("faq", {})
    closing = cfg.get("closing", {})

    # Build JSON-LD dynamically from CMS data so SEO & GEO always stay in sync
    service_obj: dict = {
        "@type": "Service",
        "name": seo.get("serviceName", ""),
        "serviceType": "療癒攝影工作坊" if is_zh else "Therapeutic Photography Workshop",
        "description": seo.get("serviceDescription", ""),
        "url": canonical,
        "areaServed": {
            "@type": "Place",
            "name": "香港" if is_zh else "Hong Kong",
        },
        "offers": {
            "@type": "Offer",
            "price": "0",
            "priceCurrency": "HKD",
            "description": (
                "全免費義務性質（Pro Bono），歡迎學校、非牟利機構及社區團體邀約。"
                if is_zh
                else "Pro-bono (free of charge) for schools, NGOs and community groups."
            ),
        },
        "provider": {
            "@type": "Person",
            "name": "Corum Chu",
            "url": "https://corumchu.com",
            "email": "mailto:contact@corumchu.com",
            "alumniOf": (
                [
                    {"@type": "CollegeOrUniversity", "name": "香港中文大學"},
                    {"@type": "CollegeOrUniversity", "name": "華威商學院（Warwick Business School, University of Warwick）"},
                    {"@type": "CollegeOrUniversity", "name": "香港科技大學"},
                ]
                if is_zh
                else [
                    {"@type": "CollegeOrUniversity", "name": "The Chinese University of Hong Kong"},
                    {"@type": "CollegeOrUniversity", "name": "Warwick Business School, University of Warwick"},
                    {"@type": "CollegeOrUniversity", "name": "The Hong Kong University of Science and Technology"},
                ]
            ),
            "hasCredential": (
                [
                    {"@type": "EducationalOccupationalCredential", "name": "英國牛津大學療癒攝影進修（University of Oxford）"},
                    {"@type": "EducationalOccupationalCredential", "name": "賓夕法尼亞大學正向心理學證書（University of Pennsylvania）"},
                ]
                if is_zh
                else [
                    {"@type": "EducationalOccupationalCredential", "name": "Therapeutic Photography Training — University of Oxford"},
                    {"@type": "EducationalOccupationalCredential", "name": "Certificate in Positive Psychology — University of Pennsylvania"},
                ]
            ),
        },
    }
    if is_zh:
        service_obj = {
            "@type": "Service",
            "name": service_obj["name"],
            "alternateName": "Therapeutic Photography Workshop Hong Kong",
            **{k: v for k, v in service_obj.items() if k not in ("@type", "name")},
        }

    faq_entities = [
        {
            "@type": "Question",
            "name": item.get("question", ""),
            "acceptedAnswer": {
                "@type": "Answer",
                "text": item.get("answer", ""),
            },
        }
        for item in faq.get("items", [])
        if item.get("question") and item.get("answer")
    ]

    ld_json = json.dumps(
        {
            "@context": "https://schema.org",
            "@graph": [
                service_obj,
                {
                    "@type": "FAQPage",
                    "mainEntity": faq_entities,
                },
            ],
        },
        ensure_ascii=False,
        indent=2,
    )
    ld_json_indented = "\n".join("  " + line for line in ld_json.splitlines())

    hreflang_block = (
        '  <link rel="alternate" hreflang="zh-Hant-HK" href="https://corumchu.com/zh/therapeutic-photography/" />\n'
        '  <link rel="alternate" hreflang="en" href="https://corumchu.com/therapeutic-photography/" />\n'
        '  <link rel="alternate" hreflang="x-default" href="https://corumchu.com/therapeutic-photography/" />'
        if is_zh
        else '  <link rel="alternate" hreflang="en" href="https://corumchu.com/therapeutic-photography/" />\n'
        '  <link rel="alternate" hreflang="zh-Hant-HK" href="https://corumchu.com/zh/therapeutic-photography/" />\n'
        '  <link rel="alternate" hreflang="x-default" href="https://corumchu.com/therapeutic-photography/" />'
    )

    lang_nav = (
        '    <nav class="lang-switch" aria-label="語言切換">\n'
        '      <a class="lang-pill" href="../../therapeutic-photography/" lang="en">EN</a>\n'
        '      <a class="lang-pill is-active" href="./" aria-current="page">繁中</a>\n'
        '    </nav>'
        if is_zh
        else '    <nav class="lang-switch" aria-label="Language switcher">\n'
        '      <a class="lang-pill is-active" href="./" aria-current="page">EN</a>\n'
        '      <a class="lang-pill" href="../zh/therapeutic-photography/" lang="zh-Hant-HK">繁中</a>\n'
        '    </nav>'
    )

    subtitle_en_val = (hero.get("subtitleEn") or "").strip()
    subtitle_en_html = (
        f'\n            <div class="tp-subtitle-en" data-cms="hero.subtitleEn">{esc(subtitle_en_val)}</div>'
        if subtitle_en_val
        else ""
    )

    hero_body_html = render_paragraphs(hero.get("body", ""), "tp-lead")

    compare_rows_html = "\n".join(
        f"""              <tr>
                <th scope="row">{esc(row.get("dimension"))}</th>
                <td>{esc(row.get("phototherapy"))}</td>
                <td class="is-focus">{esc(row.get("therapeutic"))}</td>
              </tr>"""
        for row in practice.get("compareRows", [])
    )

    steps_html = "\n\n".join(
        f"""          <article class="pillar-card">
            <span class="pillar-num">{esc(step.get("num"))}</span>
            <h3 class="pillar-title">{esc(step.get("title"))}</h3>
            <div class="pillar-sub">{esc(step.get("subtitle"))}</div>
            <p class="pillar-desc">
              {esc(step.get("description"))}
            </p>
          </article>"""
        for step in framework.get("steps", [])
    )

    principles_html = "\n".join(
        f"""          <div class="principle-card">
            <h3 class="principle-title">{esc(item.get("title"))}</h3>
            <p class="principle-desc">{esc(item.get("description"))}</p>
          </div>"""
        for item in ethos.get("principles", [])
    )

    details_html = "\n".join(
        f"""            <div class="ledger-row">
              <span class="ledger-key">{esc(item.get("key"))}</span>
              <span class="ledger-val">{esc(item.get("value"))}</span>
            </div>"""
        for item in workshop.get("details", [])
    )

    sessions_html = "\n".join(
        f"""            <figure>
              <div class="session-frame">
                <img src="{esc(asset_url(item.get("photo"), prefix))}" alt="{esc(item.get("alt") or item.get("caption"))}" loading="lazy" />
              </div>
              <figcaption class="session-caption">{esc(item.get("caption"))}</figcaption>
            </figure>"""
        for item in workshop.get("sessions", [])
    )

    faq_html = "\n".join(
        f"""          <article class="faq-item">
            <h3 class="faq-q">{esc(item.get("question"))}</h3>
            <p class="faq-a">{linkify_email(item.get("answer"))}</p>
          </article>"""
        for item in faq.get("items", [])
    )

    interlude_aria = "旅行攝影視覺留白" if is_zh else "Travel photograph visual interlude"
    footer_copy = "© 2026 Corum Chu · 香港" if is_zh else "© 2026 Corum Chu · Hong Kong"
    footer_home = "Corum Chu 主頁" if is_zh else "Corum Chu Home"
    footer_photo = "攝影作品頁" if is_zh else "As Photographer"
    ld_comment = (
        "Structured Data (SEO & GEO: Service + Person + FAQPage in Traditional Chinese)"
        if is_zh
        else "Structured Data (SEO & GEO: Service + Person + FAQPage)"
    )

    return f"""<!DOCTYPE html>
<html lang="{html_lang}">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>{esc(seo.get("title"))}</title>
  <meta name="description" content="{esc(seo.get("description"))}" />
  <link rel="canonical" href="{canonical}" />
{hreflang_block}

  <meta property="og:type" content="article" />
  <meta property="og:title" content="{esc(seo.get("ogTitle") or seo.get("title"))}" />
  <meta property="og:description" content="{esc(seo.get("ogDescription") or seo.get("description"))}" />
  <meta property="og:url" content="{canonical}" />
  <meta property="og:image" content="{esc(abs_site_url(seo.get("ogImage")))}" />
  <meta name="twitter:card" content="summary_large_image" />
  <link rel="icon" type="image/svg+xml" href="{prefix}favicon.svg" />
  <link rel="apple-touch-icon" href="{prefix}apple-touch-icon.png" />

  <link rel="preload" href="{prefix}fonts/outfit-variable.woff2" as="font" type="font/woff2" crossorigin />
  <link rel="stylesheet" href="{css_href}" />

  <!-- {ld_comment} -->
  <script type="application/ld+json">
{ld_json_indented}
  </script>
</head>
<body data-tp-content="{content_path}" data-asset-prefix="{prefix}">
  <header class="tp-header">
    <a class="tp-back" href="{prefix}#photography">← Corum Chu</a>
{lang_nav}
  </header>

  <main>
    <!-- HERO -->
    <section class="tp-hero">
      <div class="container">
        <div class="tp-hero-grid">
          <div class="tp-hero-inner">
            <span class="eyebrow" data-cms="hero.eyebrow">{esc(hero.get("eyebrow"))}</span>
            <h1 class="tp-title" data-cms="hero.title">{esc(hero.get("title"))}</h1>{subtitle_en_html}
            <blockquote class="tp-quote" data-cms="hero.quote">{esc(hero.get("quote"))}</blockquote>
            <div data-cms="hero.body">
{hero_body_html}
            </div>
            <div class="tp-hero-actions">
              <a class="btn-luxury btn-luxury--gold" href="{mailto_href}" data-cms="hero.primaryCtaLabel">
                {esc(hero.get("primaryCtaLabel"))}
              </a>
              <a class="btn-luxury btn-luxury--gold" href="#workshop-details" data-cms="hero.secondaryCtaLabel">
                {esc(hero.get("secondaryCtaLabel"))}
              </a>
            </div>
          </div>

          <figure class="tp-hero-figure">
            <div class="tp-hero-media">
              <img data-cms-img="hero.photo" src="{esc(asset_url(hero.get("photo"), prefix))}" alt="{esc(hero.get("photoAlt"))}" />
            </div>
            <figcaption class="tp-hero-caption" data-cms="hero.photoCaption">{esc(hero.get("photoCaption"))}</figcaption>
          </figure>
        </div>
      </div>
    </section>

    <!-- PRACTICE & COMPARISON -->
    <section class="tp-band tp-band--white">
      <div class="container">
        <span class="eyebrow" data-cms="practice.eyebrow">{esc(practice.get("eyebrow"))}</span>
        <h2 class="sec-heading" data-cms="practice.heading">{esc(practice.get("heading"))}</h2>
        <p class="sec-intro" data-cms="practice.intro">
          {esc(practice.get("intro"))}
        </p>

        <div class="definition-box">
          <p class="definition-quote" data-cms="practice.definitionQuote">
            {esc(practice.get("definitionQuote"))}
          </p>
          <div class="definition-source" data-cms="practice.definitionSource">{esc(practice.get("definitionSource"))}</div>
        </div>

        <h3 class="sec-heading" style="font-size: clamp(1.25rem, 2.2vw, 1.65rem); margin-bottom: 0.65rem;" data-cms="practice.compareHeading">
          {esc(practice.get("compareHeading"))}
        </h3>
        <p class="sec-intro" style="margin-bottom: 1.35rem;" data-cms="practice.compareIntro">
          {esc(practice.get("compareIntro"))}
        </p>

        <div class="compare-wrap">
          <table class="compare-table">
            <thead>
              <tr>
                <th scope="col" data-cms="practice.colDimension">{esc(practice.get("colDimension"))}</th>
                <th scope="col" data-cms="practice.colPhototherapy">{esc(practice.get("colPhototherapy"))}</th>
                <th scope="col" class="is-focus" data-cms="practice.colTherapeutic">{esc(practice.get("colTherapeutic"))}</th>
              </tr>
            </thead>
            <tbody data-cms="practice.compareRows">
{compare_rows_html}
            </tbody>
          </table>
        </div>
        <p class="table-note" data-cms="practice.tableNote">
          {esc(practice.get("tableNote"))}
        </p>
      </div>
    </section>

    <!-- THREE PILLARS -->
    <section class="tp-band tp-band--ivory">
      <div class="container">
        <span class="eyebrow" data-cms="framework.eyebrow">{esc(framework.get("eyebrow"))}</span>
        <h2 class="sec-heading" data-cms="framework.heading">{esc(framework.get("heading"))}</h2>
        <p class="sec-intro" data-cms="framework.intro">
          {esc(framework.get("intro"))}
        </p>

        <div class="pillars-grid" data-cms="framework.steps">
{steps_html}
        </div>
      </div>
    </section>

    <!-- VISUAL INTERLUDE -->
    <section class="tp-interlude" aria-label="{interlude_aria}">
      <div class="container">
        <figure>
          <div class="tp-interlude-frame">
            <img data-cms-img="interlude.photo" src="{esc(asset_url(interlude.get("photo"), prefix))}" alt="{esc(interlude.get("photoAlt"))}" loading="lazy" />
          </div>
          <figcaption class="tp-interlude-caption" data-cms="interlude.photoCaption">{esc(interlude.get("photoCaption"))}</figcaption>
        </figure>
      </div>
    </section>

    <!-- SAFE SPACE PRINCIPLES -->
    <section class="tp-band tp-band--soft-dark">
      <div class="container">
        <span class="eyebrow" data-cms="ethos.eyebrow">{esc(ethos.get("eyebrow"))}</span>
        <h2 class="sec-heading" data-cms="ethos.heading">{esc(ethos.get("heading"))}</h2>
        <p class="sec-intro" data-cms="ethos.intro">
          {esc(ethos.get("intro"))}
        </p>

        <div class="principles-grid" data-cms="ethos.principles">
{principles_html}
        </div>
      </div>
    </section>

    <!-- WORKSHOP DETAILS & PAST SESSIONS -->
    <section id="workshop-details" class="tp-band tp-band--white">
      <div class="container">
        <div class="ledger-grid">
          <div>
            <span class="eyebrow" data-cms="workshop.eyebrow">{esc(workshop.get("eyebrow"))}</span>
            <h2 class="sec-heading" data-cms="workshop.heading">{esc(workshop.get("heading"))}</h2>
            <p class="sec-intro" style="margin-bottom: 1.5rem;" data-cms="workshop.intro">
              {esc(workshop.get("intro"))}
            </p>
            <a class="btn-luxury btn-luxury--ink" href="{mailto_href}" data-cms="workshop.ctaLabel">
              {esc(workshop.get("ctaLabel"))}
            </a>
          </div>

          <div class="ledger-list" data-cms="workshop.details">
{details_html}
          </div>
        </div>

        <div class="sessions-block">
          <span class="eyebrow" data-cms="workshop.sessionsEyebrow">{esc(workshop.get("sessionsEyebrow"))}</span>
          <div class="sessions-grid" data-cms="workshop.sessions">
{sessions_html}
          </div>
        </div>
      </div>
    </section>

    <!-- FAQ -->
    <section class="tp-band tp-band--ivory">
      <div class="container">
        <span class="eyebrow" data-cms="faq.eyebrow">{esc(faq.get("eyebrow"))}</span>
        <h2 class="sec-heading" data-cms="faq.heading">{esc(faq.get("heading"))}</h2>

        <div class="faq-list" data-cms="faq.items">
{faq_html}
        </div>
      </div>
    </section>

    <!-- CLOSING RESONANCE -->
    <section class="tp-band tp-band--dark">
      <div class="container">
        <div class="closing-inner">
          <span class="eyebrow" data-cms="closing.eyebrow">{esc(closing.get("eyebrow"))}</span>
          <p class="closing-quote" data-cms="closing.quote">
            {format_multiline(closing.get("quote"))}
          </p>
          <p class="closing-sub" data-cms="closing.sub">
            {esc(closing.get("sub"))}
          </p>
          <div class="closing-actions">
            <a class="btn-luxury btn-luxury--gold" href="{mailto_href}" data-cms="closing.primaryCtaLabel">
              {esc(closing.get("primaryCtaLabel"))}
            </a>
            <a class="btn-luxury btn-luxury--gold" href="{alt_href}" lang="{alt_lang}" data-cms="closing.secondaryCtaLabel">
              {esc(closing.get("secondaryCtaLabel"))}
            </a>
          </div>
        </div>
      </div>
    </section>
  </main>

  <footer class="tp-footer">
    <div class="container">
      <div class="tp-footer-inner">
        <span>{footer_copy}</span>
        <div class="tp-footer-links">
          <a href="{prefix}">{footer_home}</a>
          <a href="{prefix}#photography">{footer_photo}</a>
          <a href="https://www.instagram.com/corum.photo/" target="_blank" rel="noopener noreferrer">@corum.photo ↗</a>
          <a href="mailto:contact@corumchu.com">contact@corumchu.com</a>
        </div>
      </div>
    </div>
  </footer>

  <script src="{cms_js_src}" defer></script>
</body>
</html>
"""


def main() -> None:
    targets = [
        ("en", ROOT / "content" / "tp-en.json", ROOT / "therapeutic-photography" / "index.html"),
        ("zh", ROOT / "content" / "tp-zh.json", ROOT / "zh" / "therapeutic-photography" / "index.html"),
    ]
    for lang, src, dst in targets:
        data = json.loads(src.read_text(encoding="utf-8"))
        rendered = render_page(data, lang)
        dst.parent.mkdir(parents=True, exist_ok=True)
        dst.write_text(rendered, encoding="utf-8")
        print(f"Built {dst.relative_to(ROOT)} from {src.relative_to(ROOT)}")


if __name__ == "__main__":
    main()
