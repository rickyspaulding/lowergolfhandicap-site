#!/usr/bin/env node
/* Build article pages, the blog index, the privacy page, sitemap, robots, and llms.txt.
   Home (index.html) and drill-plan.html are maintained directly.
   Run from anywhere: node scripts/build.mjs
*/
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const ORIGIN = 'https://lowergolfhandicap.com';
const DATE = '2026-12-16';
// Update when the home page, blog index or drill plan changes.
const SITE_UPDATED = '2027-01-01';

const HOWTO = new Set([
  'how-to-stop-3-putting-lag-putting-drills',
  'putting-stroke-tips-smooth-repeatable',
  'pre-round-putting-warmup-routine',
  'how-long-should-you-practice-putting-each-day'
]);

const RELATED = {
  'how-to-lower-golf-handicap': ['how-is-a-golf-handicap-calculated', 'how-to-stop-3-putting-lag-putting-drills', 'how-long-should-you-practice-putting-each-day'],
  'how-to-stop-3-putting-lag-putting-drills': ['how-to-lower-golf-handicap', 'putting-stroke-tips-smooth-repeatable', 'how-many-putts-per-round-15-handicap'],
  'putting-stroke-tips-smooth-repeatable': ['how-to-stop-3-putting-lag-putting-drills', 'pre-round-putting-warmup-routine'],
  'pre-round-putting-warmup-routine': ['how-to-stop-3-putting-lag-putting-drills', 'how-long-should-you-practice-putting-each-day'],
  'how-many-putts-per-round-15-handicap': ['how-to-lower-golf-handicap', 'how-to-stop-3-putting-lag-putting-drills', 'how-is-a-golf-handicap-calculated'],
  'how-is-a-golf-handicap-calculated': ['how-to-lower-golf-handicap', 'how-many-putts-per-round-15-handicap', 'how-to-stop-3-putting-lag-putting-drills'],
  'how-long-should-you-practice-putting-each-day': ['how-to-stop-3-putting-lag-putting-drills', 'pre-round-putting-warmup-routine']
};

const MARK = '<img class="mark" src="/assets/brand-mark.svg" alt="">';

const PHOTOS = {
  'how-to-lower-golf-handicap': {
    src: '/assets/photos/fairway-morning.webp', w: 1400, h: 900,
    alt: 'Morning light across a wide fairway, with trees casting long shadows.'
  },
  'how-to-stop-3-putting-lag-putting-drills': {
    src: '/assets/photos/flag-green.webp', w: 1400, h: 900,
    alt: 'A yellow flagstick on a closely mown putting green.'
  },
  'putting-stroke-tips-smooth-repeatable': {
    src: '/assets/photos/swing.webp', w: 1400, h: 900,
    alt: 'A golfer mid-swing on a fairway, shown from the waist down, with the ball in the air.'
  },
  'pre-round-putting-warmup-routine': {
    src: '/assets/photos/ball-tee.webp', w: 1400, h: 900,
    alt: 'A white golf ball on a tee in warm light, with a soft green behind it.'
  },
  'how-many-putts-per-round-15-handicap': {
    src: '/assets/photos/ball-grass.webp', w: 1400, h: 900,
    alt: 'A single white golf ball sitting on short green grass.'
  },
  'how-is-a-golf-handicap-calculated': {
    src: '/assets/photos/pines-green.webp', w: 1400, h: 900,
    alt: 'A wide golf green among pines, with water along the right side.'
  },
  'how-long-should-you-practice-putting-each-day': {
    src: '/assets/photos/green-water.webp', w: 1400, h: 900,
    alt: 'A putting green beside a pond, with a white flag and trees.'
  }
};
const DRILL_TAGS = new Set([
  'how-to-stop-3-putting-lag-putting-drills',
  'putting-stroke-tips-smooth-repeatable',
  'pre-round-putting-warmup-routine'
]);
function readMins(md) {
  const words = plain(md).split(/\s+/).filter(Boolean).length;
  return Math.max(3, Math.round(words / 220));
}
function photoTag(photo, lazy) {
  const loading = lazy ? ' loading="lazy"' : ' fetchpriority="high"';
  return `<img src="${photo.src}" width="${photo.w}" height="${photo.h}" alt="${escAttr(photo.alt)}"${loading} decoding="async">`;
}

function esc(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}
function escAttr(s) {
  return esc(s).replace(/"/g, '&quot;');
}
function prettyDate(iso) {
  const months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const [y, m, d] = iso.split('-').map(Number);
  return `${months[m - 1]} ${d}, ${y}`;
}
function jsonScript(obj) {
  const json = JSON.stringify(obj, null, 2).replace(/</g, '\\u003c');
  return `<script type="application/ld+json">\n${json}\n</script>`;
}
function linkHtml(text, url) {
  const external = /^https?:/i.test(url);
  const amazon = /amazon\.com/i.test(url);
  const rel = [];
  if (amazon) rel.push('sponsored');
  if (external) rel.push('noopener');
  const attrs = [`href="${escAttr(url)}"`];
  if (external) attrs.push('target="_blank"');
  if (rel.length) attrs.push(`rel="${rel.join(' ')}"`);
  return `<a ${attrs.join(' ')}>${esc(text)}</a>`;
}
function inline(src) {
  const re = /\[([^\]]+)\]\(([^)\s]+)\)|\*\*([^*]+)\*\*|\*([^*]+)\*/g;
  let out = '';
  let last = 0;
  let m;
  while ((m = re.exec(src))) {
    out += esc(src.slice(last, m.index));
    if (m[1] != null) out += linkHtml(m[1], m[2]);
    else if (m[3] != null) out += `<strong>${esc(m[3])}</strong>`;
    else out += `<em>${esc(m[4])}</em>`;
    last = m.index + m[0].length;
  }
  out += esc(src.slice(last));
  return out;
}
function plain(src) {
  return src
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '$1')
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/\*([^*]+)\*/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();
}
function splitRow(line) {
  return line.trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map((c) => c.trim());
}
function isSep(line) {
  const cells = splitRow(line);
  return cells.length > 1 && cells.every((c) => /^:?-{3,}:?$/.test(c));
}
function parseBlocks(md) {
  const lines = md.replace(/\r\n/g, '\n').split('\n');
  const blocks = [];
  let i = 0;
  const para = [];
  function flushPara() {
    if (!para.length) return;
    const raw = para.join(' ').trim();
    para.length = 0;
    if (raw) blocks.push({ type: 'p', raw });
  }
  while (i < lines.length) {
    const line = lines[i];
    if (line.trim() === '') { flushPara(); i++; continue; }
    const h = /^(#{1,3})\s+(.*)$/.exec(line);
    if (h) {
      flushPara();
      blocks.push({ type: 'h' + h[1].length, raw: h[2].trim() });
      i++;
      continue;
    }
    if (line.startsWith('|')) {
      flushPara();
      const rows = [];
      while (i < lines.length && lines[i].startsWith('|')) { rows.push(lines[i]); i++; }
      blocks.push({ type: 'table', rows });
      continue;
    }
    if (/^[-*]\s+/.test(line)) {
      flushPara();
      const items = [];
      while (i < lines.length && /^[-*]\s+/.test(lines[i])) {
        items.push(lines[i].replace(/^[-*]\s+/, ''));
        i++;
      }
      blocks.push({ type: 'ul', items });
      continue;
    }
    if (/^\d+\.\s+/.test(line)) {
      flushPara();
      const items = [];
      while (i < lines.length && /^\d+\.\s+/.test(lines[i])) {
        items.push(lines[i].replace(/^\d+\.\s+/, ''));
        i++;
      }
      blocks.push({ type: 'ol', items });
      continue;
    }
    para.push(line.trim());
    i++;
  }
  flushPara();
  return blocks;
}
function renderTable(rows) {
  const parsed = rows.map(splitRow);
  let header = null;
  let body = parsed;
  if (rows.length > 1 && isSep(rows[1])) {
    header = parsed[0];
    body = parsed.slice(2);
  }
  let html = '<div class="table-wrap"><table class="data">';
  if (header) html += '<thead><tr>' + header.map((c) => `<th scope="col">${inline(c)}</th>`).join('') + '</tr></thead>';
  html += '<tbody>' + body.map((r) => '<tr>' + r.map((c) => `<td>${inline(c)}</td>`).join('') + '</tr>').join('') + '</tbody></table></div>';
  return html;
}
function headingLabel(raw) {
  return raw === 'FAQ' ? 'Frequently asked questions' : raw;
}
function skipHowTo(heading) {
  return /faq|frequently asked|what gear helps|where do these numbers|sources|pinterest/i.test(heading);
}
function renderBody(md, slug) {
  const blocks = parseBlocks(md);
  let html = '';
  let skipH1 = true;
  let heading = '';
  let inFaq = false;
  let faqOpen = false;
  let opener = true;
  let takeawaysUsed = false;
  let currentQ = null;
  const faq = [];
  const howtoSections = [];
  function closeQ() {
    if (currentQ && currentQ.parts.length) faq.push({ q: currentQ.q, a: currentQ.parts.join(' ') });
    currentQ = null;
  }
  function closeFaqItem() {
    if (faqOpen) { html += '</div></details>\n'; faqOpen = false; }
  }
  for (const b of blocks) {
    if (b.type === 'h1' && skipH1) { skipH1 = false; continue; }
    if (b.type === 'h1' || b.type === 'h2' || b.type === 'h3') {
      if (b.type === 'h2') {
        closeQ();
        closeFaqItem();
        if (inFaq && b.raw !== 'FAQ') html += '</div>\n';
        inFaq = b.raw === 'FAQ';
        if (inFaq) {
          heading = b.raw;
          html += `<h2 id="faq">${inline(headingLabel(b.raw))}</h2>\n<div class="faq-list">\n`;
          continue;
        }
      }
      if (b.type === 'h3' && inFaq) {
        closeQ();
        closeFaqItem();
        currentQ = { q: plain(b.raw), parts: [] };
        heading = b.raw;
        html += `<details class="faq-item" open><summary>${inline(b.raw)}</summary><div class="faq-a">\n`;
        faqOpen = true;
        continue;
      }
      heading = b.raw;
      html += `<${b.type}>${inline(headingLabel(b.raw))}</${b.type}>\n`;
      continue;
    }
    if (b.type === 'p') {
      const cls = [];
      if (opener || b.raw.startsWith('**Short answer:**')) cls.push('answer');
      opener = false;
      if (/Amazon Associate/.test(b.raw)) cls.push('disclosure');
      html += `<p${cls.length ? ` class="${cls.join(' ')}"` : ''}>${inline(b.raw)}</p>\n`;
      if (currentQ) currentQ.parts.push(plain(b.raw));
      continue;
    }
    if (b.type === 'ul' || b.type === 'ol') {
      const drillSteps = b.type === 'ol' && HOWTO.has(slug) && heading && !skipHowTo(heading) && !inFaq;
      const takeaway = b.type === 'ul' && !inFaq && !takeawaysUsed && b.items.length >= 3 && heading && !/gear|source|pinterest|faq|where do these/i.test(heading);
      if (takeaway) {
        takeawaysUsed = true;
        html += `<aside class="takeaways"><p class="takeaways-label">Key takeaways</p><ul>\n${b.items.map((item) => `<li>${inline(item)}</li>`).join('\n')}\n</ul></aside>\n`;
      } else if (drillSteps) {
        html += `<ol class="steps">\n${b.items.map((item) => `<li>${inline(item)}</li>`).join('\n')}\n</ol>\n`;
      } else {
        html += `<${b.type}>\n${b.items.map((item) => `<li>${inline(item)}</li>`).join('\n')}\n</${b.type}>\n`;
      }
      if (currentQ) b.items.forEach((item) => currentQ.parts.push(plain(item)));
      if (drillSteps) {
        const name = headingLabel(heading);
        let section = howtoSections.find((s) => s.name === name);
        if (!section) { section = { name, steps: [] }; howtoSections.push(section); }
        for (const item of b.items) {
          const text = plain(item);
          if (text) section.steps.push(text);
        }
      }
      continue;
    }
    if (b.type === 'table') html += renderTable(b.rows) + '\n';
  }
  closeQ();
  closeFaqItem();
  if (inFaq) html += '</div>\n';
  return { html, faq, howtoSections };
}

function header(current) {
  const item = (href, label, key) => `<a href="${href}"${current === key ? ' aria-current="page"' : ''}>${label}</a>`;
  return `<header class="topbar">
  <div class="topbar-inner">
    <a class="brand" href="/" aria-label="Lower Golf Handicap home">${MARK}<span class="word"><span class="word-main">Lower Golf</span><span class="word-sub">Handicap</span><span class="brand-tagline">From 18.2 toward scratch.</span></span></a>
    <button class="nav-toggle" type="button" aria-expanded="false" aria-controls="site-nav" aria-label="Open menu"><span class="nav-toggle-bars"></span><span class="sr">Menu</span></button>
    <nav class="site-nav" id="site-nav" aria-label="Main">
      ${item('/#calculator', 'Calculator', 'calculator')}
      ${item('/blog/', 'Putting tips', 'blog')}
      ${item('/drill-plan.html', 'Drill plan', 'plan')}
      ${item('/#about', 'About', 'about')}
    </nav>
  </div>
</header>`;
}
const MARK_LIGHT = '<img class="mark" src="/assets/brand-mark-light.svg" alt="">';
function footer() {
  return `<footer class="site-foot">
  <div class="foot-grid">
    <a class="brand" href="/" aria-label="Lower Golf Handicap home">${MARK_LIGHT}<span class="word"><span class="word-main">Lower Golf</span><span class="word-sub">Handicap</span><span class="brand-tagline">From 18.2 toward scratch.</span></span></a>
    <nav class="foot-links" aria-label="Footer">
      <a href="/#calculator">Handicap calculator</a>
      <a href="/blog/">Putting tips</a>
      <a href="/drill-plan.html">Drill plan</a>
      <a href="/privacy/">Privacy</a>
      <a href="https://www.amazon.com/shop/swissarmykn01" rel="sponsored noopener" target="_blank">Amazon Storefront</a>
    </nav>
    <p class="disclosure">#ad — As an Amazon Associate I earn from qualifying purchases. Scores you enter in the calculator stay in your browser and are never sent or stored.</p>
  </div>
</footer>`;
}
function signupBox() {
  return `<section class="signup-band email" id="signup" aria-labelledby="signup-h">
  <div class="book" aria-hidden="true">
    <p class="book-kicker">Free plan</p>
    <p class="book-title">Lower Your Handicap in 30 Days</p>
    <p class="book-rule"></p>
    <p class="book-note">Putting drills<br>15 minutes a day</p>
  </div>
  <div>
    <p class="signup-note">Email signup isn't connected yet. Nothing you type is sent or stored.</p>
    <h2 id="signup-h">Want a plan, not just a drill?</h2>
    <p class="hint">Get the free <strong>Lower Your Handicap in 30 Days</strong> putting plan, plus the <a href="/#calculator">handicap calculator</a> to see where your strokes are going.</p>
    <form class="signup-form" method="post" action="" onsubmit="return false">
      <div class="email-row">
        <label class="sr" for="email">Email address</label>
        <input id="email" name="email_address" type="email" autocomplete="email" placeholder="you@example.com" required>
        <button type="submit" class="btn light">Get the plan</button>
      </div>
      <label class="check"><input type="checkbox" data-lessons value="yes"> I'm interested in virtual putting/golf lessons</label>
    </form>
    <p class="hint small">Free. You'll also get my short newsletter about twice a month, with tips and the occasional offer. Unsubscribe anytime.</p>
    <p class="email-msg" data-signup-msg role="status" hidden></p>
  </div>
</section>`;
}
function authorBox() {
  return `<aside class="card author" id="author">
  <div class="author-row">
    <p class="monogram" aria-hidden="true">RS</p>
    <div>
      <h2>About the author</h2>
      <p>Ricky runs <a href="/#about">Lower Golf Handicap</a>. He went from an 18.2 handicap to a 4 at his best, slipped back to a 7 when life got busy, and is working back down with the same drills he shares here. He built the <a href="/#calculator">free handicap calculator</a> on this site to help golfers see where their strokes are going.</p>
    </div>
  </div>
</aside>`;
}
function shell({ title, description, canonical, ogType, published, body, current, jsonLd }) {
  const image = `${ORIGIN}/assets/og-image.png`;
  const articleMeta = published ? `
<meta property="article:published_time" content="${published}">
<meta property="article:modified_time" content="${published}">
<meta property="article:author" content="Ricky Spaulding">` : '';
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${escAttr(description)}">
<link rel="canonical" href="${escAttr(canonical)}">
<meta name="robots" content="index,follow">
<meta name="theme-color" content="#14382b">
<meta property="og:type" content="${ogType}">
<meta property="og:site_name" content="Lower Golf Handicap">
<meta property="og:title" content="${escAttr(title)}">
<meta property="og:description" content="${escAttr(description)}">
<meta property="og:url" content="${escAttr(canonical)}">
<meta property="og:image" content="${image}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">${articleMeta}
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${escAttr(title)}">
<meta name="twitter:description" content="${escAttr(description)}">
<meta name="twitter:image" content="${image}">
<link rel="icon" href="/assets/favicon.svg" type="image/svg+xml">
<link rel="preload" href="/assets/fonts/outfit.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="/assets/fonts/fraunces.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/assets/site.css">
<script>document.documentElement.classList.add("js")</script>
${jsonLd.join('\n')}
</head>
<body>
<a class="skip" href="#content">Skip to content</a>
${header(current)}
<main id="content">
${body}
</main>
${footer()}
<script src="/assets/nav.js"></script>
<script src="/assets/config.js"></script>
<script src="/assets/signup.js"></script>
</body>
</html>
`;
}

function parseArticle(raw) {
  const m = raw.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
  if (!m) throw new Error('missing front matter');
  const fm = {};
  for (const line of m[1].split('\n')) {
    const i = line.indexOf(':');
    if (i === -1) continue;
    const key = line.slice(0, i).trim();
    let val = line.slice(i + 1).trim();
    if (val.startsWith('"') && val.endsWith('"')) val = val.slice(1, -1);
    fm[key] = val;
  }
  let body = m[2];
  const pin = body.search(/\n## Pinterest pin headline ideas\b/);
  if (pin !== -1) body = body.slice(0, pin);
  return { fm, body };
}

function articlePage(article, bySlug) {
  const { fm } = article;
  const slug = fm.slug;
  const url = `${ORIGIN}/${slug}/`;
  const updated = fm.updated || DATE;
  const rendered = renderBody(article.body, slug);
  const photo = PHOTOS[slug];
  const mins = readMins(article.body);
  const related = (RELATED[slug] || []).map((s) => bySlug[s]).filter(Boolean);
  const relatedHtml = related.length ? `<aside class="card related">
  <h2>What should you read next?</h2>
  <ul>
    ${related.map((r) => `<li><a href="/${r.fm.slug}/">${esc(r.fm.title)}</a></li>`).join('\n    ')}
  </ul>
</aside>` : '';
  const crumbs = `<nav class="crumbs" aria-label="Breadcrumb"><a href="/">Home</a> / <a href="/blog/">Putting tips</a> / <span>${esc(fm.title)}</span></nav>`;
  const hero = photo ? `<figure class="article-hero">${photoTag(photo, false)}</figure>` : '';
  const body = `${hero}
<div class="measure">
${crumbs}
<article>
  <p class="updated"><time datetime="${updated}">Last updated ${prettyDate(updated)}</time> · ${mins} min read</p>
  <h1>${esc(fm.title)}</h1>
  <div class="prose">
${rendered.html}  </div>
</article>
${relatedHtml}
${signupBox()}
${authorBox()}
</div>`;
  const graph = [];
  graph.push({
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: fm.title,
    description: fm.meta_description,
    author: { '@type': 'Person', name: 'Ricky Spaulding', url: `${ORIGIN}/#about` },
    publisher: { '@type': 'Organization', name: 'Lower Golf Handicap', url: `${ORIGIN}/` },
    datePublished: updated,
    dateModified: updated,
    image: photo ? `${ORIGIN}${photo.src}` : `${ORIGIN}/assets/og-image.png`,
    mainEntityOfPage: url
  });
  if (rendered.faq.length) {
    graph.push({
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: rendered.faq.map((item) => ({
        '@type': 'Question',
        name: item.q,
        acceptedAnswer: { '@type': 'Answer', text: item.a }
      }))
    });
  }
  if (HOWTO.has(slug) && rendered.howtoSections.length) {
    let position = 1;
    graph.push({
      '@context': 'https://schema.org',
      '@type': 'HowTo',
      name: fm.title,
      description: fm.meta_description,
      step: rendered.howtoSections.map((section) => ({
        '@type': 'HowToSection',
        name: section.name,
        itemListElement: section.steps.map((text) => ({
          '@type': 'HowToStep',
          position: position++,
          text
        }))
      }))
    });
  }
  graph.push({
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: `${ORIGIN}/` },
      { '@type': 'ListItem', position: 2, name: 'Putting tips', item: `${ORIGIN}/blog/` },
      { '@type': 'ListItem', position: 3, name: fm.title, item: url }
    ]
  });
  return shell({
    title: fm.seo_title,
    description: fm.meta_description,
    canonical: url,
    ogType: 'article',
    published: updated,
    current: '',
    body,
    jsonLd: graph.map(jsonScript)
  });
}

function blogPage(articles) {
  const description = 'Putting drills and plain-language answers for golfers who want fewer 3-putts and a lower handicap.';
  const cards = articles.map((a) => {
    const photo = PHOTOS[a.fm.slug];
    const tag = DRILL_TAGS.has(a.fm.slug) ? 'Drills' : 'Q&A';
    const mins = readMins(a.body);
    return `<a class="post-card" href="/${a.fm.slug}/">
  ${photo ? photoTag(photo, true) : ''}
  <div><span class="tag">${tag}</span><h2>${esc(a.fm.title)}</h2><span class="meta">${mins} min read</span></div>
</a>`;
  }).join('\n');
  const body = `<div class="page-intro measure">
  <p class="section-kicker">The journal</p>
  <h1>Putting tips</h1>
  <p class="hint">Short guides on lag putting, a repeatable stroke, and the questions golfers ask about putts and handicaps. Each one links to the free <a href="/#calculator">handicap calculator</a>.</p>
</div>
<div class="card-grid blog-grid">
${cards}
</div>`;
  const jsonLd = jsonScript({
    '@context': 'https://schema.org',
    '@type': 'Blog',
    name: 'Putting Tips',
    url: `${ORIGIN}/blog/`,
    description,
    publisher: { '@type': 'Organization', name: 'Lower Golf Handicap', url: `${ORIGIN}/` },
    blogPost: articles.map((a) => ({
      '@type': 'BlogPosting',
      headline: a.fm.title,
      description: a.fm.meta_description,
      url: `${ORIGIN}/${a.fm.slug}/`,
      datePublished: a.fm.updated || DATE,
      author: { '@type': 'Person', name: 'Ricky Spaulding' }
    }))
  });
  return shell({
    title: 'Putting Tips | Lower Golf Handicap',
    description,
    canonical: `${ORIGIN}/blog/`,
    ogType: 'website',
    current: 'blog',
    body,
    jsonLd: [jsonLd]
  });
}

const PRIVACY_DATE = '2027-01-01';
function privacyPage() {
  const description = 'How Lower Golf Handicap handles the handicap calculator, the email signup, and Amazon affiliate links.';
  const body = `<div class="measure prose"><p class="updated"><time datetime="${PRIVACY_DATE}">Last updated ${prettyDate(PRIVACY_DATE)}</time></p>
<h1>Privacy</h1>
<p>This page explains what Lower Golf Handicap does with information on lowergolfhandicap.com. The site is run by Ricky Spaulding.</p>
<h2>What does the handicap calculator store?</h2>
<p>The calculator runs in your browser. The scores, course ratings, and slopes you type stay on your device. The site does not send them anywhere and does not store them.</p>
<h2>What does the quiz store?</h2>
<p>The quiz runs in your browser. Your answers and practice scores are saved on your device so your plan can open. If you sign up to get the full plan, your email address and your weak spot, such as putting, are sent to Kit so Ricky can send tips and offers that fit. Your scores and other answers are not sent.</p>
<h2>What does the email form collect?</h2>
<p>The signup form asks for an email address so you can get the free Lower Your Handicap in 30 Days putting plan and a short newsletter about twice a month. The newsletter has golf tips and sometimes offers for free or paid products. An optional checkbox reads "I'm interested in virtual putting/golf lessons." Leave it unchecked if you do not want that note.</p>
<p>Signups go to Kit (kit.com), the email service that stores the list and sends the emails. Kit receives your email address and, if you check the box, the fact that you want to hear when virtual lessons are available. Kit may also record basic details of the signup, such as the time and your IP address. The scores you enter in the calculator are not sent with it. Signing up adds you to the newsletter list right away. Every newsletter has an unsubscribe link, and you can use it anytime. The site does not sell email addresses.</p>
<h2>What about Amazon links?</h2>
<p>Some pages link to Amazon, including Ricky's Amazon Storefront and product pages. Those are affiliate links. #ad — As an Amazon Associate I earn from qualifying purchases. Pages that include those links show that disclosure next to the links and in the footer.</p>
<p>If you follow a link, you are on Amazon, and Amazon's own privacy policy applies. This site does not control Amazon's cookies or accounts.</p>
<h2>Does the site use analytics cookies?</h2>
<p>The site does not set advertising or analytics cookies of its own. It is a static site.</p>
<h2>Who can you contact?</h2>
<p>Questions about this page: <a href="mailto:ricky@lowergolfhandicap.com">ricky@lowergolfhandicap.com</a>.</p>
<h2>Which photos are on this site?</h2>
<p>Photos are real pictures downloaded from Pexels, saved in this site as WebP files, and shown with width and height set. They are free to use under the Pexels License. The pages do not hotlink them. None of the photos are of famous golfers, and none were chosen to show a brand logo.</p>
<ul>
  <li>Golden-hour green on the home page: <a href="https://www.pexels.com/photo/2828725/" rel="noopener" target="_blank">Thomas Ward on Pexels</a>.</li>
  <li>Morning fairway in the About section: <a href="https://www.pexels.com/photo/green-leaf-trees-on-grass-field-914682/" rel="noopener" target="_blank">10 Star on Pexels</a>.</li>
  <li>Green beside the water: <a href="https://www.pexels.com/photo/2828724/" rel="noopener" target="_blank">Thomas Ward on Pexels</a>.</li>
  <li>Flagstick on the putting green: <a href="https://www.pexels.com/photo/2828726/" rel="noopener" target="_blank">Thomas Ward on Pexels</a>.</li>
  <li>Green among the pines: <a href="https://www.pexels.com/photo/164250/" rel="noopener" target="_blank">Pixabay on Pexels</a>.</li>
  <li>Golfer mid-swing: <a href="https://www.pexels.com/photo/person-grass-sport-outdoors-114972/" rel="noopener" target="_blank">Markus Spiske on Pexels</a>.</li>
  <li>Golf ball on grass: <a href="https://www.pexels.com/photo/6256758/" rel="noopener" target="_blank">cottonbro studio on Pexels</a>.</li>
  <li>Golf ball on a tee: <a href="https://www.pexels.com/photo/6572957/" rel="noopener" target="_blank">Kindel Media on Pexels</a>.</li>
</ul></div>`;
  const jsonLd = jsonScript({
    '@context': 'https://schema.org',
    '@type': 'WebPage',
    name: 'Privacy',
    url: `${ORIGIN}/privacy/`,
    description,
    isPartOf: { '@type': 'WebSite', name: 'Lower Golf Handicap', url: `${ORIGIN}/` },
    dateModified: DATE
  });
  return shell({
    title: 'Privacy | Lower Golf Handicap',
    description,
    canonical: `${ORIGIN}/privacy/`,
    ogType: 'website',
    current: '',
    body,
    jsonLd: [jsonLd]
  });
}

function writeRobots() {
  const bots = ['*', 'Googlebot', 'Bingbot', 'GPTBot', 'OAI-SearchBot', 'ChatGPT-User', 'PerplexityBot', 'ClaudeBot', 'Google-Extended'];
  const rules = ['Allow: /', 'Disallow: /content/', 'Disallow: /scripts/', 'Disallow: /tests/'].join('\n');
  const groups = bots.map((bot) => `User-agent: ${bot}\n${rules}`).join('\n\n');
  const text = `# Public pages are open to search engines and answer engines.\n# Source notes and tests are not pages.\n\n${groups}\n\nSitemap: ${ORIGIN}/sitemap.xml\n`;
  fs.writeFileSync(path.join(root, 'robots.txt'), text);
}

function writeSitemap(locs) {
  const urls = locs.map(([loc, date]) => `  <url><loc>${loc.replace(/&/g, '&amp;')}</loc><lastmod>${date}</lastmod></url>`).join('\n');
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
  fs.writeFileSync(path.join(root, 'sitemap.xml'), xml);
}

function writeLlms() {
  const text = `# Lower Golf Handicap
> Free golf handicap calculator and putting tips to help golfers lower their handicap.

## Tools
- [Free Golf Handicap Calculator](${ORIGIN}/#calculator): estimates a Handicap Index from recent rounds using the World Handicap System method.
- [Golf practice quiz](${ORIGIN}/quiz/): 9 questions that estimate your handicap, find your weak spot, and build a 30-day practice plan.
- [4-week drill plan](${ORIGIN}/drill-plan.html): printable drills for putting, approach shots, driving, and penalties.

## Start here
- [How to Lower Your Golf Handicap: 6 Steps](${ORIGIN}/how-to-lower-golf-handicap/)

## Putting guides
- [How to Stop 3-Putting: 3 Lag Putting Drills](${ORIGIN}/how-to-stop-3-putting-lag-putting-drills/)
- [Putting Stroke Tips](${ORIGIN}/putting-stroke-tips-smooth-repeatable/)
- [Pre-Round Putting Warmup](${ORIGIN}/pre-round-putting-warmup-routine/)

## Questions answered
- [How Many Putts Per Round Should a 15-Handicap Have?](${ORIGIN}/how-many-putts-per-round-15-handicap/)
- [How Is a Golf Handicap Calculated?](${ORIGIN}/how-is-a-golf-handicap-calculated/)
- [How Long Should You Practice Putting Each Day?](${ORIGIN}/how-long-should-you-practice-putting-each-day/)

## Also on this site
- [Putting tips](${ORIGIN}/blog/)
- [Privacy](${ORIGIN}/privacy/)
`;
  fs.writeFileSync(path.join(root, 'llms.txt'), text);
}

const contentDir = path.join(root, 'content', 'articles');
const files = fs.readdirSync(contentDir).filter((f) => f.endsWith('.md')).sort();
const articles = files.map((file) => {
  const parsed = parseArticle(fs.readFileSync(path.join(contentDir, file), 'utf8'));
  if (!/^[a-z0-9-]+$/.test(parsed.fm.slug || '')) throw new Error('bad slug in ' + file);
  parsed.file = file;
  return parsed;
});
const bySlug = Object.fromEntries(articles.map((a) => [a.fm.slug, a]));

for (const article of articles) {
  const dir = path.join(root, article.fm.slug);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'index.html'), articlePage(article, bySlug));
  console.log('page', article.fm.slug);
}
fs.mkdirSync(path.join(root, 'blog'), { recursive: true });
fs.mkdirSync(path.join(root, 'privacy'), { recursive: true });
fs.writeFileSync(path.join(root, 'blog', 'index.html'), blogPage(articles));
fs.writeFileSync(path.join(root, 'privacy', 'index.html'), privacyPage());
writeRobots();
writeLlms();
writeSitemap([
  [`${ORIGIN}/`, SITE_UPDATED],
  [`${ORIGIN}/blog/`, SITE_UPDATED],
  [`${ORIGIN}/quiz/`, SITE_UPDATED],
  [`${ORIGIN}/drill-plan.html`, SITE_UPDATED],
  [`${ORIGIN}/privacy/`, PRIVACY_DATE],
  ...articles.map((a) => [`${ORIGIN}/${a.fm.slug}/`, a.fm.updated || DATE])
]);
console.log('built', articles.length, 'articles');
