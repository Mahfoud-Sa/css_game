export interface BugStep {
  id: string;
  label: string;
  check: (doc: Document, html: string, css: string) => boolean;
}

export interface BugLevel {
  id: number;
  title: string;
  siteUrl: string;
  topic: 'Syntax' | 'Flexbox' | 'Grid' | 'Box Model' | 'HTML' | 'Positioning';
  difficulty: 'Easy' | 'Medium';
  report: string;
  initialTab: 'html' | 'css';
  focusFile: 'html' | 'css';
  focusSelector: string;
  focusInstruction: string;
  focusBlock: string;
  focusSearchText: string;
  focusLineMatches: string[];
  starterHtml: string;
  starterCss: string;
  hint: string;
  explanation: string;
  steps: BugStep[];
}

export interface FocusRange {
  startLine: number;
  endLine: number;
  prefix: string;
  editable: string;
  suffix: string;
  hiddenBeforeCount: number;
  hiddenAfterCount: number;
}

export function getFocusRange(level: BugLevel): FocusRange {
  const source = level.focusFile === 'html' ? level.starterHtml : level.starterCss;
  const idx = source.indexOf(level.focusBlock);
  if (idx === -1) {
    const lines = source.split('\n');
    return {
      startLine: 1,
      endLine: lines.length,
      prefix: '',
      editable: source,
      suffix: '',
      hiddenBeforeCount: 0,
      hiddenAfterCount: 0,
    };
  }

  const prefix = source.slice(0, idx);
  const editable = level.focusBlock;
  const suffix = source.slice(idx + editable.length);

  const prefixLines = prefix.length === 0 ? [] : prefix.replace(/\n$/, '').split('\n');
  const suffixLines = suffix.length === 0 ? [] : suffix.replace(/^\n/, '').split('\n');
  const editableLines = editable.split('\n');

  const startLine = prefixLines.length + 1;
  const endLine = startLine + editableLines.length - 1;

  return {
    startLine,
    endLine,
    prefix,
    editable,
    suffix,
    hiddenBeforeCount: prefixLines.length,
    hiddenAfterCount: suffixLines.length,
  };
}

export function buildFullFileCode(level: BugLevel, editable: string): { html: string; css: string } {
  const range = getFocusRange(level);
  const updated = `${range.prefix}${editable}${range.suffix}`;
  if (level.focusFile === 'html') {
    return { html: updated, css: level.starterCss };
  }
  return { html: level.starterHtml, css: updated };
}

export function getTargetLineOffsets(level: BugLevel, editable: string): number[] {
  const lines = editable.split('\n');
  const matches = new Set<number>();
  for (const needle of level.focusLineMatches) {
    lines.forEach((line, idx) => {
      if (line.includes(needle)) {
        matches.add(idx);
      }
    });
  }
  if (matches.size === 0) {
    // Fallback to the first non-comment, non-blank line inside the block
    const fallbackIdx = lines.findIndex(
      (line) => line.trim().length > 0 && !line.trim().startsWith('/*')
    );
    if (fallbackIdx !== -1) matches.add(fallbackIdx);
  }
  return Array.from(matches).sort((a, b) => a - b);
}

const IMG_MERIDIAN = '/src/assets/images/meridian_studio_hero_1798125675218.jpg';
const IMG_ROAST = '/src/assets/images/roast_coffee_pour_1798125673946.jpg';
const IMG_HOTEL = '/src/assets/images/north_hotel_coast_1798125675043.jpg';
const IMG_LEDGER = '/src/assets/images/ledger_team_office_1798125673504.jpg';
const IMG_JOURNAL = '/src/assets/images/field_notes_desk_1798125675671.jpg';
const IMG_PACK = '/src/assets/images/kestrel_canvas_pack_1798125675579.jpg';

export function buildPreviewSrcDoc(html: string, css: string): string {
  const baseHref = typeof window !== 'undefined' ? `${window.location.origin}/` : '/';
  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <base href="${baseHref}" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <style>
      *, *::before, *::after {
        box-sizing: border-box;
      }
      html, body {
        margin: 0;
        padding: 0;
        font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
        background: #f8fafc;
        color: #0f172a;
        -webkit-font-smoothing: antialiased;
      }
      img {
        display: block;
        max-width: 100%;
      }
      ${css}
    </style>
  </head>
  <body>
    ${html}
  </body>
</html>`;
}

export const BUG_LEVELS: BugLevel[] = [
  {
    id: 1,
    title: 'Missing Closing Brace',
    siteUrl: 'meridian-studio.local',
    topic: 'Syntax',
    difficulty: 'Easy',
    report:
      'A single missing closing curly brace inside .topbar breaks the rest of the stylesheet, collapsing the entire Meridian Studio landing page.',
    initialTab: 'css',
    focusFile: 'css',
    focusSelector: '.topbar',
    focusInstruction: 'Add the missing closing brace } at the bottom of the .topbar block.',
    focusBlock: `.topbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 14px 28px;
  background: #ffffff;
  border-bottom: 1px solid #e2e8f0;`,
    focusSearchText: 'border-bottom: 1px solid #e2e8f0;',
    focusLineMatches: ['border-bottom: 1px solid #e2e8f0;'],
    starterHtml: `<div class="page">
  <header class="topbar">
    <a class="brand" href="#top">Meridian</a>
    <nav class="nav">
      <a href="#services">Services</a>
      <a href="#work">Work</a>
      <a href="#team">Team</a>
    </nav>
    <button class="nav-cta" type="button">Start Project</button>
  </header>

  <section class="hero">
    <div class="hero-copy">
      <p class="eyebrow">Copenhagen · Design Studio</p>
      <h1>Websites crafted with clarity.</h1>
      <p class="lead">
        Our small studio designs and builds fast, calm interfaces for ambitious teams.
      </p>
      <button class="primary" type="button">View Work</button>
    </div>
    <img
      class="hero-img"
      src="${IMG_MERIDIAN}"
      alt="Designer working on laptop in a sunlit architectural studio"
    />
  </section>
</div>`,
    starterCss: `.page {
  min-height: 100vh;
  background: #f4f6f9;
}

.topbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 14px 28px;
  background: #ffffff;
  border-bottom: 1px solid #e2e8f0;

.brand {
  font-size: 16px;
  font-weight: 800;
  color: #0f172a;
  text-decoration: none;
}

.nav {
  display: flex;
  gap: 20px;
}

.nav a {
  font-size: 13px;
  color: #475569;
  text-decoration: none;
}

.nav-cta {
  padding: 8px 14px;
  background: #0062cf;
  color: #ffffff;
  border: none;
  border-radius: 6px;
  font-size: 12px;
  font-weight: 600;
}

.hero {
  display: flex;
  align-items: center;
  gap: 26px;
  padding: 34px 28px;
  background: #ffffff;
}

.hero-copy {
  flex: 1;
}

.eyebrow {
  margin: 0 0 8px;
  font-size: 11px;
  font-weight: 700;
  color: #0062cf;
}

.hero h1 {
  margin: 0 0 10px;
  font-size: 26px;
  line-height: 1.15;
  color: #0f172a;
}

.lead {
  margin: 0 0 18px;
  font-size: 13px;
  line-height: 1.55;
  color: #475569;
}

.primary {
  padding: 9px 16px;
  background: #0f172a;
  color: #ffffff;
  border: none;
  border-radius: 6px;
  font-size: 12px;
  font-weight: 600;
}

.hero-img {
  width: 245px;
  height: 165px;
  object-fit: cover;
  border-radius: 10px;
  flex-shrink: 0;
  background: #e2e8f0;
}`,
    hint: 'Add a closing curly brace } on the line after border-bottom: 1px solid #e2e8f0;',
    explanation: 'Every CSS rule that opens with { must close with }. Leaving it open swallows every rule that comes after it.',
    steps: [
      {
        id: 'close-brace',
        label: 'Close the .topbar rule with }',
        check: (_doc, _html, css) => {
          const open = (css.match(/\{/g) ?? []).length;
          const close = (css.match(/\}/g) ?? []).length;
          return open > 0 && open === close;
        },
      },
      {
        id: 'layout-restored',
        label: 'Restore the .hero and .topbar layout',
        check: (doc) => {
          const topbar = doc.querySelector('.topbar');
          const hero = doc.querySelector('.hero');
          return Boolean(
            topbar &&
              hero &&
              doc.defaultView?.getComputedStyle(topbar).display === 'flex' &&
              doc.defaultView?.getComputedStyle(hero).display === 'flex'
          );
        },
      },
    ],
  },
  {
    id: 2,
    title: 'Missing Semicolon',
    siteUrl: 'roast-and-co.local',
    topic: 'Syntax',
    difficulty: 'Easy',
    report:
      'A missing semicolon after background breaks both the dark banner background and its white text color.',
    initialTab: 'css',
    focusFile: 'css',
    focusSelector: '.hero-banner',
    focusInstruction: 'Add the missing semicolon ; at the end of the background line.',
    focusBlock: `.hero-banner {
  background: #102a43
  color: #ffffff;
  padding: 32px 26px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 24px;
}`,
    focusSearchText: 'background: #102a43',
    focusLineMatches: ['background: #102a43'],
    starterHtml: `<div class="site">
  <header class="topbar">
    <strong class="brand">Roast &amp; Co.</strong>
    <span class="meta">Freshly Roasted · Portland</span>
  </header>

  <section class="hero-banner">
    <div class="copy">
      <p class="kicker">Morning Harvest</p>
      <h1>Small-batch coffee shipped the next day.</h1>
      <p class="desc">Picked at peak ripeness from family farms and roasted every Tuesday.</p>
      <button class="cta" type="button">Shop Coffee</button>
    </div>
    <img class="photo" src="${IMG_ROAST}" alt="Specialty pour-over coffee brewed with a copper kettle" />
  </section>
</div>`,
    starterCss: `.site {
  min-height: 100vh;
  background: #f8fafc;
}

.topbar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 14px 26px;
  background: #ffffff;
  border-bottom: 1px solid #e2e8f0;
}

.brand {
  font-size: 15px;
  color: #0f172a;
}

.meta {
  font-size: 12px;
  color: #64748b;
}

.hero-banner {
  background: #102a43
  color: #ffffff;
  padding: 32px 26px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 24px;
}

.copy {
  flex: 1;
}

.kicker {
  margin: 0 0 8px;
  font-size: 11px;
  font-weight: 700;
  color: #7cc8df;
}

.copy h1 {
  margin: 0 0 10px;
  font-size: 25px;
  line-height: 1.15;
}

.desc {
  margin: 0 0 18px;
  font-size: 13px;
  line-height: 1.55;
  opacity: 0.88;
}

.cta {
  padding: 9px 16px;
  background: #eb6800;
  color: #ffffff;
  border: none;
  border-radius: 6px;
  font-size: 12px;
  font-weight: 600;
}

.photo {
  width: 230px;
  height: 165px;
  object-fit: cover;
  border-radius: 10px;
  flex-shrink: 0;
}`,
    hint: 'Add ; right after #102a43 so CSS separates background from color.',
    explanation: 'Without a semicolon ; to end a declaration, CSS merges it with the next line and ignores both rules.',
    steps: [
      {
        id: 'banner-bg',
        label: 'Restore the dark blue banner background',
        check: (doc) => {
          const banner = doc.querySelector('.hero-banner');
          return Boolean(
            banner && doc.defaultView?.getComputedStyle(banner).backgroundColor === 'rgb(16, 42, 67)'
          );
        },
      },
      {
        id: 'banner-color',
        label: 'Restore white text color on .hero-banner',
        check: (doc) => {
          const banner = doc.querySelector('.hero-banner');
          return Boolean(
            banner && doc.defaultView?.getComputedStyle(banner).color === 'rgb(255, 255, 255)'
          );
        },
      },
    ],
  },
  {
    id: 3,
    title: 'Unclosed Heading Tag',
    siteUrl: 'north-house.local',
    topic: 'Syntax',
    difficulty: 'Easy',
    report:
      'The <h1> heading is missing its closing slash /, turning the paragraph, button, and stats below it into huge heading text.',
    initialTab: 'html',
    focusFile: 'html',
    focusSelector: '<h1>',
    focusInstruction: 'Add the missing slash / in the closing tag so it becomes </h1>.',
    focusBlock: `      <h1>Quiet stays facing the Pacific.<h1>`,
    focusSearchText: '<h1>Quiet stays facing the Pacific.<h1>',
    focusLineMatches: ['Quiet stays facing the Pacific.'],
    starterHtml: `<div class="page">
  <header class="header">
    <span class="logo">North House</span>
    <span class="meta">Big Sur · California Coast</span>
  </header>

  <section class="hero">
    <div class="hero-card">
      <p class="eyebrow">Autumn Availability</p>
      <h1>Quiet stays facing the Pacific.<h1>
      <p class="body-copy">Twelve oceanfront cedar suites with morning bakery delivery and quiet coastal trails.</p>
      <button class="cta" type="button">Check Dates</button>
    </div>
  </section>
</div>`,
    starterCss: `.page {
  min-height: 100vh;
  background: #0c1f33;
}

.header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 14px 26px;
  background: #0c1f33;
  border-bottom: 1px solid rgba(255, 255, 255, 0.1);
}

.logo {
  font-size: 15px;
  font-weight: 800;
  color: #f8fafc;
}

.meta {
  font-size: 12px;
  color: #cbd5e1;
}

.hero {
  display: flex;
  justify-content: center;
  align-items: center;
  min-height: 315px;
  padding: 24px;
  background:
    linear-gradient(rgba(12, 31, 51, 0.42), rgba(12, 31, 51, 0.56)),
    url('${IMG_HOTEL}') center / cover no-repeat;
}

.hero-card {
  max-width: 360px;
  padding: 26px 24px;
  text-align: center;
  background: rgba(255, 255, 255, 0.95);
  border-radius: 12px;
  color: #0f172a;
}

.eyebrow {
  margin: 0 0 6px;
  font-size: 11px;
  font-weight: 700;
  color: #0062cf;
}

.hero-card h1 {
  margin: 0 0 8px;
  font-size: 24px;
  line-height: 1.2;
}

.body-copy {
  margin: 0 0 18px;
  font-size: 13px;
  line-height: 1.5;
  color: #475569;
}

.cta {
  padding: 10px 20px;
  background: #0c1f33;
  color: #ffffff;
  border: none;
  border-radius: 7px;
  font-size: 12px;
  font-weight: 600;
}`,
    hint: 'Change the second <h1> to </h1> right after Pacific.',
    explanation: 'Without the closing slash /, HTML opens a second heading tag that wraps the rest of the card inside giant bold heading styling.',
    steps: [
      {
        id: 'single-h1',
        label: 'Close the heading properly with </h1>',
        check: (doc) => doc.querySelectorAll('h1').length === 1,
      },
      {
        id: 'unwrap-body',
        label: 'Keep the paragraph outside the <h1> tag',
        check: (doc) => {
          const h1 = doc.querySelector('h1');
          const copy = doc.querySelector('.body-copy');
          return Boolean(h1 && copy && !h1.contains(copy));
        },
      },
    ],
  },
  {
    id: 4,
    title: 'Unclosed CSS Comment',
    siteUrl: 'kestrel-goods.local',
    topic: 'Syntax',
    difficulty: 'Easy',
    report:
      'A missing slash / at the end of a CSS comment hides the entire stylesheet from the browser, leaving the whole page completely unstyled.',
    initialTab: 'css',
    focusFile: 'css',
    focusSelector: '/* ... *',
    focusInstruction: 'Add the missing slash / at the end of the comment so it closes with */.',
    focusBlock: `/* Product page layout styles *`,
    focusSearchText: '/* Product page layout styles *',
    focusLineMatches: ['/* Product page layout styles'],
    starterHtml: `<div class="page">
  <header class="header">
    <strong>Kestrel Goods</strong>
    <nav>
      <a href="#packs">Packs</a>
      <a href="#materials">Materials</a>
    </nav>
  </header>

  <main class="product-layout">
    <img class="pack-img" src="${IMG_PACK}" alt="Slate-green waxed canvas daypack with leather straps" />
    <div class="details">
      <p class="eyebrow">Weatherproof Collection</p>
      <h1>Summit Canvas Pack</h1>
      <p class="price">$94.00</p>
      <button class="buy-btn" type="button">Add to Bag</button>
    </div>
  </main>
</div>`,
    starterCss: `/* Product page layout styles *
.page {
  min-height: 100vh;
  background: #f4f6f9;
}

.header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 14px 26px;
  background: #ffffff;
  border-bottom: 1px solid #e2e8f0;
  font-size: 13px;
  color: #0f172a;
}

.header nav {
  display: flex;
  gap: 18px;
}

.header a {
  color: #475569;
  text-decoration: none;
}

.product-layout {
  display: flex;
  align-items: center;
  gap: 28px;
  padding: 36px 26px;
}

.pack-img {
  width: 240px;
  height: 230px;
  object-fit: cover;
  border-radius: 12px;
  flex-shrink: 0;
}

.details {
  flex: 1;
}

.eyebrow {
  margin: 0 0 6px;
  font-size: 11px;
  font-weight: 700;
  color: #009952;
}

.details h1 {
  margin: 0 0 6px;
  font-size: 24px;
  color: #0f172a;
}

.price {
  margin: 0 0 18px;
  font-size: 16px;
  font-weight: 700;
  color: #0f172a;
}

.buy-btn {
  width: 100%;
  padding: 11px 16px;
  background: #0062cf;
  color: #ffffff;
  border: none;
  border-radius: 8px;
  font-size: 13px;
  font-weight: 600;
}`,
    hint: 'Change /* Product page layout styles * to /* Product page layout styles */',
    explanation: 'A CSS comment starts with /* and ignores everything until it sees */. A missing slash disables your entire stylesheet.',
    steps: [
      {
        id: 'close-comment',
        label: 'Close the CSS comment with */',
        check: (_doc, _html, css) => css.includes('*/'),
      },
      {
        id: 'styles-active',
        label: 'Restore the product page styles',
        check: (doc) => {
          const layout = doc.querySelector('.product-layout');
          return Boolean(layout && doc.defaultView?.getComputedStyle(layout).display === 'flex');
        },
      },
    ],
  },
  {
    id: 5,
    title: 'Cards Packed Left',
    siteUrl: 'meridian-studio.local',
    topic: 'Flexbox',
    difficulty: 'Easy',
    report:
      'In the Meridian Studio landing page, the three service cards are pushed together on the left. Give them equal space between so they fit cleanly across the section.',
    initialTab: 'css',
    focusFile: 'css',
    focusSelector: '.cards-row',
    focusInstruction: 'Change justify-content from flex-start to space-between so the 3 cards spread evenly.',
    focusBlock: `/* BUG: The 3 cards are aligned left with no space between */
.cards-row {
  display: flex;
  justify-content: flex-start;
  align-items: stretch;
}`,
    focusSearchText: 'justify-content: flex-start;',
    focusLineMatches: ['justify-content:'],
    starterHtml: `<div class="page">
  <header class="topbar">
    <a class="brand" href="#top">Meridian</a>
    <nav class="nav">
      <a href="#services">Services</a>
      <a href="#work">Selected Work</a>
      <a href="#team">Team</a>
    </nav>
    <button class="nav-cta" type="button">Start Project</button>
  </header>

  <section class="hero">
    <div class="hero-copy">
      <p class="eyebrow">Copenhagen · Design &amp; Engineering</p>
      <h1>Digital products shaped with clarity.</h1>
      <p class="lead">
        Hannah Lind and our 14-person team design, build, and launch durable web products for ambitious founders.
      </p>
      <div class="actions">
        <button class="primary" type="button">View Case Studies</button>
        <span class="note">Booking Q1 2027</span>
      </div>
    </div>
    <img
      class="hero-img"
      src="${IMG_MERIDIAN}"
      alt="Designer working on laptop in a sunlit architectural studio"
    />
  </section>

  <section class="services" id="services">
    <div class="section-head">
      <h2 class="section-title">Core Services</h2>
      <span class="section-sub">End-to-end delivery</span>
    </div>
    <div class="cards-row">
      <article class="card">
        <span class="index">01 · Identity</span>
        <h3>Brand Systems</h3>
        <p>Typography, color architecture, and clear guidelines built to scale across teams.</p>
      </article>
      <article class="card featured">
        <span class="index">02 · Code</span>
        <h3>Web Engineering</h3>
        <p>Fast, responsive web applications crafted with modern frontend standards.</p>
      </article>
      <article class="card">
        <span class="index">03 · Scale</span>
        <h3>Design Systems</h3>
        <p>Accessible component libraries that keep product squads aligned and shipping.</p>
      </article>
    </div>
  </section>
</div>`,
    starterCss: `.page {
  min-height: 100vh;
  background: #f4f6f9;
}

.topbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 14px 28px;
  background: #ffffff;
  border-bottom: 1px solid #e2e8f0;
}

.brand {
  font-size: 16px;
  font-weight: 800;
  color: #0f172a;
  text-decoration: none;
  letter-spacing: -0.02em;
}

.nav {
  display: flex;
  gap: 20px;
}

.nav a {
  font-size: 13px;
  color: #475569;
  text-decoration: none;
}

.nav-cta {
  padding: 8px 14px;
  background: #1d4ed8;
  color: #ffffff;
  border: none;
  border-radius: 6px;
  font-size: 12px;
  font-weight: 600;
}

.hero {
  display: flex;
  align-items: center;
  gap: 26px;
  padding: 28px;
  background: #ffffff;
  border-bottom: 1px solid #e2e8f0;
}

.hero-copy {
  flex: 1;
}

.eyebrow {
  margin: 0 0 8px;
  font-size: 11px;
  font-weight: 700;
  color: #1d4ed8;
}

.hero h1 {
  margin: 0 0 10px;
  font-size: 26px;
  line-height: 1.12;
  letter-spacing: -0.025em;
  color: #0f172a;
}

.lead {
  margin: 0 0 16px;
  font-size: 13px;
  line-height: 1.55;
  color: #475569;
}

.actions {
  display: flex;
  align-items: center;
  gap: 14px;
}

.primary {
  padding: 9px 16px;
  background: #0f172a;
  color: #ffffff;
  border: none;
  border-radius: 6px;
  font-size: 12px;
  font-weight: 600;
}

.note {
  font-size: 12px;
  color: #64748b;
}

.hero-img {
  width: 250px;
  height: 165px;
  object-fit: cover;
  border-radius: 10px;
  flex-shrink: 0;
  background: #e2e8f0;
}

.services {
  padding: 26px 28px 34px;
}

.section-head {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  margin-bottom: 16px;
}

.section-title {
  margin: 0;
  font-size: 16px;
  font-weight: 700;
  color: #0f172a;
}

.section-sub {
  font-size: 12px;
  color: #64748b;
}

/* BUG: The 3 cards are aligned left with no space between */
.cards-row {
  display: flex;
  justify-content: flex-start;
  align-items: stretch;
}

.card {
  width: 31%;
  background: #ffffff;
  border: 1px solid #e2e8f0;
  border-radius: 10px;
  padding: 18px 16px;
}

.card.featured {
  background: #0f172a;
  border-color: #0f172a;
  color: #ffffff;
}

.index {
  display: block;
  font-size: 11px;
  font-weight: 700;
  color: #1d4ed8;
  margin-bottom: 8px;
}

.card.featured .index {
  color: #93c5fd;
}

.card h3 {
  margin: 0 0 6px;
  font-size: 15px;
  color: inherit;
}

.card p {
  margin: 0;
  font-size: 12px;
  line-height: 1.5;
  color: #475569;
}

.card.featured p {
  color: #cbd5e1;
}`,
    hint: 'In styles.css, change justify-content: flex-start; inside .cards-row to justify-content: space-between;',
    explanation: 'justify-content: space-between anchors the outer cards to the edges and adds equal space between all three.',
    steps: [
      {
        id: 'flex',
        label: 'Keep display: flex on .cards-row',
        check: (doc) => {
          const row = doc.querySelector('.cards-row');
          return Boolean(row && doc.defaultView?.getComputedStyle(row).display === 'flex');
        },
      },
      {
        id: 'space-between',
        label: 'Set justify-content: space-between on .cards-row',
        check: (doc) => {
          const row = doc.querySelector('.cards-row');
          return Boolean(
            row && doc.defaultView?.getComputedStyle(row).justifyContent === 'space-between'
          );
        },
      },
    ],
  },
  {
    id: 6,
    title: 'Stacked Header Navigation',
    siteUrl: 'roast-and-co.local',
    topic: 'Flexbox',
    difficulty: 'Easy',
    report:
      'On the Roast & Co. coffee roaster landing page, the header brand, navigation links, and Order button are stacked vertically instead of on one clean row.',
    initialTab: 'css',
    focusFile: 'css',
    focusSelector: '.navbar',
    focusInstruction: 'Change flex-direction from column to row so the brand, links, and button sit on one line.',
    focusBlock: `/* BUG: The header items stack vertically */
.navbar {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: space-between;
  gap: 14px;
  padding: 14px 26px;
  background: #291b12;
  color: #ffffff;
}`,
    focusSearchText: 'flex-direction: column;',
    focusLineMatches: ['flex-direction:'],
    starterHtml: `<div class="site">
  <header class="navbar">
    <a class="brand" href="#home">Roast &amp; Co.</a>
    <nav class="links">
      <a href="#menu">Menu</a>
      <a href="#beans">Single Origin</a>
      <a href="#cafes">Portland Cafes</a>
    </nav>
    <button class="order-btn" type="button">Order Beans</button>
  </header>

  <section class="hero">
    <div class="hero-copy">
      <p class="kicker">Small-Batch Roastery · Est. 2018</p>
      <h1>Morning pours, roasted fresh every Tuesday.</h1>
      <p>Sourced directly from family farms in Ethiopia and Colombia, shipped the morning after roasting.</p>
      <div class="hero-actions">
        <button class="primary" type="button">Shop Harvest</button>
        <span class="meta">Free shipping over $35</span>
      </div>
    </div>
    <div class="photo-card">
      <img src="${IMG_ROAST}" alt="Specialty pour-over coffee brewed with a copper kettle" />
      <div class="caption">
        <strong>Ethiopia Guji Natural</strong>
        <span>Bergamot · White Peach · $19</span>
      </div>
    </div>
  </section>
</div>`,
    starterCss: `.site {
  min-height: 100vh;
  background: #faf6f1;
}

/* BUG: The header items stack vertically */
.navbar {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: space-between;
  gap: 14px;
  padding: 14px 26px;
  background: #291b12;
  color: #ffffff;
}

.brand {
  font-weight: 800;
  font-size: 16px;
  color: #fef3c7;
  text-decoration: none;
  white-space: nowrap;
}

.links {
  display: flex;
  gap: 20px;
  font-size: 13px;
}

.links a {
  color: #e7e5e4;
  text-decoration: none;
}

.order-btn {
  padding: 8px 14px;
  background: #b45309;
  color: #ffffff;
  border: none;
  border-radius: 6px;
  font-size: 12px;
  font-weight: 600;
  white-space: nowrap;
}

.hero {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 26px;
  padding: 32px 26px;
}

.hero-copy {
  flex: 1;
}

.kicker {
  margin: 0 0 8px;
  font-size: 11px;
  font-weight: 700;
  color: #b45309;
}

.hero-copy h1 {
  margin: 0 0 10px;
  font-size: 26px;
  line-height: 1.15;
  color: #291b12;
}

.hero-copy p {
  margin: 0 0 18px;
  font-size: 13px;
  line-height: 1.55;
  color: #57534e;
}

.hero-actions {
  display: flex;
  align-items: center;
  gap: 14px;
}

.primary {
  padding: 9px 16px;
  background: #291b12;
  color: #fef3c7;
  border: none;
  border-radius: 6px;
  font-size: 12px;
  font-weight: 600;
}

.meta {
  font-size: 12px;
  color: #78716c;
}

.photo-card {
  width: 245px;
  flex-shrink: 0;
  background: #ffffff;
  border-radius: 12px;
  overflow: hidden;
  border: 1px solid #e7e5e4;
}

.photo-card img {
  width: 100%;
  height: 165px;
  object-fit: cover;
  background: #d6d3d1;
}

.caption {
  padding: 12px 14px;
}

.caption strong {
  display: block;
  font-size: 13px;
  color: #291b12;
}

.caption span {
  display: block;
  margin-top: 2px;
  font-size: 11px;
  color: #78716c;
}`,
    hint: 'In styles.css, change flex-direction: column; inside .navbar to flex-direction: row;',
    explanation: 'flex-direction: row arranges the brand, navigation links, and Order button along one clean top bar.',
    steps: [
      {
        id: 'flex',
        label: 'Keep display: flex on .navbar',
        check: (doc) => {
          const nav = doc.querySelector('.navbar');
          return Boolean(nav && doc.defaultView?.getComputedStyle(nav).display === 'flex');
        },
      },
      {
        id: 'row',
        label: 'Change flex-direction to row',
        check: (doc) => {
          const nav = doc.querySelector('.navbar');
          return Boolean(nav && doc.defaultView?.getComputedStyle(nav).flexDirection === 'row');
        },
      },
    ],
  },
  {
    id: 7,
    title: 'Off-Center Hero Card',
    siteUrl: 'north-house.local',
    topic: 'Flexbox',
    difficulty: 'Easy',
    report:
      'On the North House coastal hotel landing page, the booking card sits stuck in the top-left corner instead of centered over the twilight ocean photo.',
    initialTab: 'css',
    focusFile: 'css',
    focusSelector: '.hero',
    focusInstruction: 'Change both justify-content and align-items from flex-start to center to center the card.',
    focusBlock: `/* BUG: The booking card sits in the top-left corner */
.hero {
  display: flex;
  justify-content: flex-start;
  align-items: flex-start;
  min-height: 315px;
  padding: 24px;
  background:
    linear-gradient(rgba(12, 31, 51, 0.42), rgba(12, 31, 51, 0.56)),
    url('${IMG_HOTEL}') center / cover no-repeat;
}`,
    focusSearchText: 'justify-content: flex-start;',
    focusLineMatches: ['justify-content:', 'align-items:'],
    starterHtml: `<div class="page">
  <header class="header">
    <span class="logo">North House</span>
    <span class="meta">Big Sur · California Coast</span>
  </header>

  <section class="hero">
    <div class="hero-card">
      <p class="eyebrow">Autumn Availability</p>
      <h1>Quiet stays facing the Pacific.</h1>
      <p>Twelve cedar-lined ocean suites with wood-burning stoves, cedar sauna, and morning bakery delivery.</p>
      <button class="cta" type="button">Check Dates · From $340</button>
    </div>
  </section>

  <section class="strip">
    <div><strong>12 Suites</strong><span>Unobstructed ocean views</span></div>
    <div><strong>4.9 / 5</strong><span>380 guest reviews</span></div>
    <div><strong>1:00 PM</strong><span>Relaxed late check-out</span></div>
  </section>
</div>`,
    starterCss: `.page {
  min-height: 100vh;
  background: #0c1f33;
}

.header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 14px 26px;
  background: #0c1f33;
  border-bottom: 1px solid rgba(255, 255, 255, 0.1);
}

.logo {
  font-size: 15px;
  font-weight: 800;
  color: #f8fafc;
}

.meta {
  font-size: 12px;
  color: #cbd5e1;
}

/* BUG: The booking card sits in the top-left corner */
.hero {
  display: flex;
  justify-content: flex-start;
  align-items: flex-start;
  min-height: 315px;
  padding: 24px;
  background:
    linear-gradient(rgba(12, 31, 51, 0.42), rgba(12, 31, 51, 0.56)),
    url('${IMG_HOTEL}') center / cover no-repeat;
}

.hero-card {
  max-width: 340px;
  padding: 26px 24px;
  text-align: center;
  background: rgba(255, 255, 255, 0.94);
  border-radius: 12px;
  color: #0f172a;
}

.eyebrow {
  margin: 0 0 6px;
  font-size: 11px;
  font-weight: 700;
  color: #b45309;
}

.hero-card h1 {
  margin: 0 0 8px;
  font-size: 22px;
  line-height: 1.2;
}

.hero-card p {
  margin: 0 0 18px;
  font-size: 13px;
  line-height: 1.5;
  color: #475569;
}

.cta {
  padding: 10px 20px;
  background: #0c1f33;
  color: #ffffff;
  border: none;
  border-radius: 7px;
  font-size: 12px;
  font-weight: 600;
}

.strip {
  display: flex;
  justify-content: space-around;
  padding: 18px 24px;
  background: #ffffff;
  text-align: center;
}

.strip strong {
  display: block;
  font-size: 14px;
  color: #0f172a;
}

.strip span {
  font-size: 11px;
  color: #64748b;
}`,
    hint: 'In styles.css, set both justify-content: center; and align-items: center; inside .hero.',
    explanation: 'justify-content: center and align-items: center position the booking card cleanly at the center of the ocean photo.',
    steps: [
      {
        id: 'jc',
        label: 'Set justify-content: center on .hero',
        check: (doc) => {
          const hero = doc.querySelector('.hero');
          return Boolean(
            hero && doc.defaultView?.getComputedStyle(hero).justifyContent === 'center'
          );
        },
      },
      {
        id: 'ai',
        label: 'Set align-items: center on .hero',
        check: (doc) => {
          const hero = doc.querySelector('.hero');
          return Boolean(hero && doc.defaultView?.getComputedStyle(hero).alignItems === 'center');
        },
      },
    ],
  },
  {
    id: 8,
    title: 'Collapsed Pricing Grid',
    siteUrl: 'ledger-cloud.local',
    topic: 'Grid',
    difficulty: 'Easy',
    report:
      'On the Ledger Cloud pricing page, all three subscription plans are stretched vertically in one column instead of sitting side by side in 3 equal columns.',
    initialTab: 'css',
    focusFile: 'css',
    focusSelector: '.pricing-grid',
    focusInstruction: 'Change grid-template-columns from 1fr to repeat(3, 1fr) for three equal columns.',
    focusBlock: `/* BUG: Only 1 column is defined instead of 3 equal columns */
.pricing-grid {
  display: grid;
  grid-template-columns: 1fr;
  gap: 16px;
}`,
    focusSearchText: 'grid-template-columns: 1fr;',
    focusLineMatches: ['grid-template-columns:'],
    starterHtml: `<div class="page">
  <header class="top">
    <span class="brand">Ledger Cloud</span>
    <span class="sub">Trusted by 2,400 finance teams</span>
  </header>

  <section class="banner">
    <img src="${IMG_LEDGER}" alt="Bright minimalist office space with oak shelving" />
    <div class="banner-overlay">
      <h1>Simple, transparent pricing</h1>
      <p>Start free for 14 days. Upgrade or cancel anytime.</p>
    </div>
  </section>

  <section class="pricing">
    <div class="pricing-grid">
      <article class="plan">
        <h3>Starter</h3>
        <p class="price">$12<span>/mo</span></p>
        <ul>
          <li>3 active ledgers</li>
          <li>Daily backups</li>
          <li>Email support</li>
        </ul>
        <button type="button">Get Starter</button>
      </article>

      <article class="plan featured">
        <h3>Pro</h3>
        <p class="price">$29<span>/mo</span></p>
        <ul>
          <li>Unlimited ledgers</li>
          <li>Custom domains</li>
          <li>Priority support</li>
        </ul>
        <button class="primary" type="button">Get Pro</button>
      </article>

      <article class="plan">
        <h3>Team</h3>
        <p class="price">$79<span>/mo</span></p>
        <ul>
          <li>10 team seats</li>
          <li>Role permissions</li>
          <li>Dedicated advisor</li>
        </ul>
        <button type="button">Contact Sales</button>
      </article>
    </div>
  </section>
</div>`,
    starterCss: `.page {
  min-height: 100vh;
  background: #f8fafc;
}

.top {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 13px 26px;
  background: #ffffff;
  border-bottom: 1px solid #e2e8f0;
}

.brand {
  font-weight: 800;
  font-size: 15px;
  color: #0f172a;
}

.sub {
  font-size: 12px;
  color: #64748b;
}

.banner {
  position: relative;
  height: 130px;
  overflow: hidden;
  background: #1e293b;
}

.banner img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.banner-overlay {
  position: absolute;
  inset: 0;
  background: linear-gradient(to right, rgba(15, 23, 42, 0.84), rgba(15, 23, 42, 0.45));
  color: #ffffff;
  display: flex;
  flex-direction: column;
  justify-content: center;
  padding: 0 26px;
}

.banner-overlay h1 {
  margin: 0 0 4px;
  font-size: 22px;
}

.banner-overlay p {
  margin: 0;
  font-size: 13px;
  color: #e2e8f0;
}

.pricing {
  padding: 24px 26px 32px;
}

/* BUG: Only 1 column is defined instead of 3 equal columns */
.pricing-grid {
  display: grid;
  grid-template-columns: 1fr;
  gap: 16px;
}

.plan {
  background: #ffffff;
  border: 1px solid #e2e8f0;
  border-radius: 10px;
  padding: 18px 15px;
  display: flex;
  flex-direction: column;
}

.plan.featured {
  border: 2px solid #1d4ed8;
  background: #eff6ff;
}

.plan h3 {
  margin: 0 0 6px;
  font-size: 13px;
  color: #475569;
}

.price {
  margin: 0 0 12px;
  font-size: 26px;
  font-weight: 800;
  color: #0f172a;
}

.price span {
  font-size: 12px;
  font-weight: 500;
  color: #64748b;
}

.plan ul {
  margin: 0 0 16px;
  padding-left: 16px;
  font-size: 12px;
  line-height: 1.65;
  color: #475569;
  flex: 1;
}

.plan button {
  padding: 8px 12px;
  background: #ffffff;
  color: #0f172a;
  border: 1px solid #cbd5e1;
  border-radius: 6px;
  font-size: 12px;
  font-weight: 600;
}

.plan button.primary {
  background: #1d4ed8;
  color: #ffffff;
  border-color: #1d4ed8;
}`,
    hint: 'In styles.css, replace grid-template-columns: 1fr; inside .pricing-grid with repeat(3, 1fr);',
    explanation: 'repeat(3, 1fr) divides the pricing section into three balanced equal columns.',
    steps: [
      {
        id: 'grid',
        label: 'Keep display: grid on .pricing-grid',
        check: (doc) => {
          const grid = doc.querySelector('.pricing-grid');
          return Boolean(grid && doc.defaultView?.getComputedStyle(grid).display === 'grid');
        },
      },
      {
        id: 'cols',
        label: 'Set grid-template-columns to repeat(3, 1fr)',
        check: (doc) => {
          const grid = doc.querySelector('.pricing-grid');
          if (!grid || !doc.defaultView) return false;
          const cols = doc.defaultView.getComputedStyle(grid).gridTemplateColumns.trim();
          return cols !== 'none' && cols.split(/\s+/).length === 3;
        },
      },
    ],
  },
  {
    id: 9,
    title: 'Overflowing Newsletter Input',
    siteUrl: 'field-notes.local',
    topic: 'Box Model',
    difficulty: 'Medium',
    report:
      'In the Field Notes editorial landing page, the email input pokes past the right border of the white card because padding adds on top of its 100% width.',
    initialTab: 'css',
    focusFile: 'css',
    focusSelector: '.email-input',
    focusInstruction: 'Change box-sizing from content-box to border-box so padding fits inside width: 100%.',
    focusBlock: `/* BUG: content-box makes padding overflow past width: 100% */
.email-input {
  width: 100%;
  padding: 12px 16px;
  border: 2px solid #a8a29e;
  border-radius: 8px;
  box-sizing: content-box;
  font-size: 13px;
  margin-bottom: 12px;
}`,
    focusSearchText: 'box-sizing: content-box;',
    focusLineMatches: ['box-sizing:'],
    starterHtml: `<div class="page">
  <header class="masthead">
    <strong>Field Notes</strong>
    <span>Edited by David Morales · Issue 42</span>
  </header>

  <main class="split">
    <img
      class="cover"
      src="${IMG_JOURNAL}"
      alt="Open linen notebook beside brass pen and coffee cup on stone table"
    />

    <div class="card">
      <p class="tag">Weekly Dispatch</p>
      <h1>One practical design lesson every Friday.</h1>
      <p class="copy">Read by 18,400 product designers and engineers exploring layout, spacing, and typography.</p>
      <input
        class="email-input"
        type="email"
        value="maya@studio.design"
        aria-label="Email address"
      />
      <button class="sub-btn" type="button">Subscribe Free</button>
    </div>
  </main>
</div>`,
    starterCss: `.page {
  min-height: 100vh;
  background: #f5f2ec;
}

.masthead {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 14px 26px;
  background: #1c1917;
  color: #fafaf9;
  font-size: 13px;
}

.masthead span {
  color: #d6d3d1;
  font-size: 12px;
}

.split {
  display: flex;
  align-items: center;
  gap: 24px;
  padding: 36px 26px;
}

.cover {
  width: 44%;
  height: 270px;
  object-fit: cover;
  border-radius: 12px;
  background: #e7e5e4;
}

.card {
  flex: 1;
  padding: 24px;
  background: #ffffff;
  border: 2px solid #d6d3d1;
  border-radius: 12px;
}

.tag {
  margin: 0 0 8px;
  font-size: 11px;
  font-weight: 700;
  color: #92400e;
}

.card h1 {
  margin: 0 0 8px;
  font-size: 20px;
  line-height: 1.25;
  color: #1c1917;
}

.copy {
  margin: 0 0 18px;
  font-size: 13px;
  line-height: 1.5;
  color: #57534e;
}

/* BUG: content-box makes padding overflow past width: 100% */
.email-input {
  width: 100%;
  padding: 12px 16px;
  border: 2px solid #a8a29e;
  border-radius: 8px;
  box-sizing: content-box;
  font-size: 13px;
  margin-bottom: 12px;
}

.sub-btn {
  width: 100%;
  padding: 11px;
  background: #1c1917;
  color: #ffffff;
  border: none;
  border-radius: 8px;
  font-size: 13px;
  font-weight: 600;
}`,
    hint: 'In styles.css, change box-sizing: content-box; inside .email-input to box-sizing: border-box;',
    explanation: 'border-box includes padding and border inside width: 100% so the input aligns flush inside the card.',
    steps: [
      {
        id: 'border-box',
        label: 'Change box-sizing to border-box on .email-input',
        check: (doc) => {
          const input = doc.querySelector('.email-input');
          return Boolean(
            input && doc.defaultView?.getComputedStyle(input).boxSizing === 'border-box'
          );
        },
      },
    ],
  },
  {
    id: 10,
    title: 'Broken Button Markup',
    siteUrl: 'kestrel-goods.local',
    topic: 'HTML',
    difficulty: 'Easy',
    report:
      'On the Kestrel Goods product landing page, "Add to Bag" is coded as a plain <div> instead of a real HTML <button>, breaking keyboard focus and accessibility.',
    initialTab: 'html',
    focusFile: 'html',
    focusSelector: '<div class="buy-btn">',
    focusInstruction: 'Replace the opening <div> and closing </div> tags with <button> and </button>.',
    focusBlock: `      <div class="buy-btn">Add to Bag</div>`,
    focusSearchText: '<div class="buy-btn">Add to Bag</div>',
    focusLineMatches: ['buy-btn'],
    starterHtml: `<div class="page">
  <header class="header">
    <strong>Kestrel Goods</strong>
    <nav>
      <a href="#packs">Packs</a>
      <a href="#materials">Materials</a>
      <a href="#bag">Bag (0)</a>
    </nav>
  </header>

  <main class="product-layout">
    <div class="gallery">
      <img src="${IMG_PACK}" alt="Slate-green waxed canvas daypack with leather straps" />
    </div>

    <div class="details">
      <p class="eyebrow">Weatherproof Collection · Seattle</p>
      <h1>Summit Canvas Pack 24L</h1>
      <p class="price">$94.00</p>
      <p class="desc">
        Waxed cotton shell, padded 16-inch laptop sleeve, and solid brass buckles finished for daily commutes and weekend trains.
      </p>
      <div class="buy-btn">Add to Bag</div>
      <p class="ship">Ships within 24 hours · Lifetime stitch guarantee</p>
    </div>
  </main>
</div>`,
    starterCss: `.page {
  min-height: 100vh;
  background: #f4f4f0;
}

.header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 14px 26px;
  background: #ffffff;
  border-bottom: 1px solid #e4e4dc;
  font-size: 13px;
  color: #1f2d28;
}

.header nav {
  display: flex;
  gap: 18px;
}

.header a {
  color: #4b5563;
  text-decoration: none;
}

.product-layout {
  display: flex;
  align-items: center;
  gap: 28px;
  padding: 36px 26px;
}

.gallery {
  flex: 1;
}

.gallery img {
  width: 100%;
  height: 260px;
  object-fit: cover;
  border-radius: 12px;
  background: #e4e4dc;
}

.details {
  flex: 1;
}

.eyebrow {
  margin: 0 0 6px;
  font-size: 11px;
  font-weight: 700;
  color: #2f4f47;
}

.details h1 {
  margin: 0 0 6px;
  font-size: 24px;
  color: #1f2d28;
}

.price {
  margin: 0 0 12px;
  font-size: 16px;
  font-weight: 700;
  color: #1f2d28;
}

.desc {
  margin: 0 0 18px;
  font-size: 13px;
  line-height: 1.55;
  color: #4b5563;
}

.buy-btn {
  width: 100%;
  display: block;
  text-align: center;
  padding: 11px 16px;
  background: #2f4f47;
  color: #ffffff;
  border: none;
  border-radius: 8px;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
}

.ship {
  margin: 10px 0 0;
  font-size: 11px;
  color: #6b7280;
  text-align: center;
}`,
    hint: 'In index.html, replace <div class="buy-btn">Add to Bag</div> with <button class="buy-btn">Add to Bag</button>.',
    explanation: 'Real <button> elements automatically support Tab focus, Enter/Space activation, and assistive technologies.',
    steps: [
      {
        id: 'button-tag',
        label: 'Replace the <div> with a <button class="buy-btn">',
        check: (doc) => Boolean(doc.querySelector('button.buy-btn')),
      },
      {
        id: 'remove-div',
        label: 'Make sure no div.buy-btn remains',
        check: (doc) => !doc.querySelector('div.buy-btn'),
      },
    ],
  },
];
