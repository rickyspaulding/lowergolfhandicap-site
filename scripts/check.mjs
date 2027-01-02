#!/usr/bin/env node
/* Checks built HTML: links, JSON-LD, signup placeholder, disclosures, SEO files. */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const errors = [];
function fail(msg) { errors.push(msg); }

const SKIP_DIRS = new Set(['content', 'scripts', 'tests', 'node_modules', '.git']);
function walk(dir, acc = []) {
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    if (ent.name.startsWith('.')) continue;
    const p = path.join(dir, ent.name);
    if (ent.isDirectory()) {
      if (dir === root && SKIP_DIRS.has(ent.name)) continue;
      walk(p, acc);
    } else if (ent.name.endsWith('.html')) acc.push(p);
  }
  return acc;
}

function resolveHref(fromAbs, href) {
  const hashIdx = href.indexOf('#');
  const hash = hashIdx >= 0 ? href.slice(hashIdx + 1) : '';
  const pathPart = hashIdx >= 0 ? href.slice(0, hashIdx) : href;
  if (pathPart === '') return { file: fromAbs, hash };
  let file;
  if (pathPart.startsWith('/')) {
    let rel = pathPart.slice(1);
    if (rel === '' || rel.endsWith('/')) rel += 'index.html';
    file = path.join(root, rel);
  } else {
    file = path.normalize(path.join(path.dirname(fromAbs), pathPart));
    if (file.endsWith(path.sep)) file += 'index.html';
  }
  return { file, hash };
}

function norm(html) {
  const stripped = html
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ');
  return stripped
    .replace(/&#x([0-9a-fA-F]+);/g, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&')
    .replace(/\s+/g, ' ');
}

const pages = walk(root);
if (!pages.length) fail('no html pages');

const howtoSlugs = new Set([
  'how-to-stop-3-putting-lag-putting-drills',
  'putting-stroke-tips-smooth-repeatable',
  'pre-round-putting-warmup-routine',
  'how-long-should-you-practice-putting-each-day'
]);
const articleSlugs = [
  'how-to-lower-golf-handicap',
  'how-to-stop-3-putting-lag-putting-drills',
  'putting-stroke-tips-smooth-repeatable',
  'pre-round-putting-warmup-routine',
  'how-many-putts-per-round-15-handicap',
  'how-is-a-golf-handicap-calculated',
  'how-long-should-you-practice-putting-each-day'
];

for (const file of pages) {
  const html = fs.readFileSync(file, 'utf8');
  const rel = path.relative(root, file);
  const h1 = html.replace(/<script[\s\S]*?<\/script>/gi, '').match(/<h1[\s>]/g) || [];
  if (h1.length !== 1) fail(`${rel}: expected 1 h1, found ${h1.length}`);
  if (!/rel="canonical" href="https:\/\/lowergolfhandicap\.com/.test(html)) fail(`${rel}: missing canonical`);
  if (/\$\d/.test(html)) fail(`${rel}: looks like a price`);
  if (/<form[^>]*\saction="https?:/i.test(html)) fail(`${rel}: form posts to a URL`);

  for (const control of html.matchAll(/<(input|select|textarea)\b([^>]*)>/gi)) {
    const tag = control[0];
    const attrs = control[2];
    if (/type="hidden"/i.test(attrs) || /aria-label="[^"]+"/i.test(attrs)) continue;
    const id = /\sid="([^"]+)"/i.exec(attrs);
    const hasFor = id && new RegExp('<label\\b[^>]*\\bfor="' + id[1] + '"', 'i').test(html);
    const pos = control.index;
    const openLabel = html.lastIndexOf('<label', pos);
    const closeLabel = html.lastIndexOf('</label>', pos);
    const wrapped = openLabel > closeLabel && html.indexOf('</label>', pos) !== -1;
    if (!hasFor && !wrapped) fail(`${rel}: form control needs an accessible label: ${tag}`);
  }

  const ids = [...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]);
  const seen = new Set();
  for (const id of ids) {
    if (seen.has(id)) fail(`${rel}: duplicate id ${id}`);
    seen.add(id);
  }

  const text = norm(html);
  const blocks = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)];
  if ((!blocks.length) && !/name=\"robots\" content=\"noindex/.test(html)) fail(`${rel}: no JSON-LD`);
  const types = [];
  for (const block of blocks) {
    let data;
    try { data = JSON.parse(block[1]); }
    catch (err) { fail(`${rel}: JSON-LD ${err.message}`); continue; }
    const list = data['@graph'] ? data['@graph'] : [data];
    for (const node of list) {
      const t = node['@type'];
      if (Array.isArray(t)) types.push(...t);
      else if (t) types.push(t);
      if (t === 'FAQPage') {
        for (const q of node.mainEntity || []) {
          if (!text.includes(q.name)) fail(`${rel}: FAQ question not visible: ${q.name}`);
          if (!q.acceptedAnswer || !q.acceptedAnswer.text) fail(`${rel}: empty FAQ answer`);
          else if (!text.includes(q.acceptedAnswer.text)) fail(`${rel}: FAQ answer not visible: ${q.name}`);
        }
      }
      if (t === 'HowTo') {
        const sections = node.step || [];
        for (const section of sections) {
          const steps = section['@type'] === 'HowToStep' ? [section] : (section.itemListElement || []);
          for (const step of steps) {
            if (!step.text || !text.includes(step.text)) fail(`${rel}: HowTo step not visible: ${(step.text || '').slice(0, 80)}`);
          }
        }
      }
    }
  }

  for (const match of html.matchAll(/<a\s+([^>]+)>/g)) {
    const tag = match[1];
    const hrefM = /href="([^"]*)"/.exec(tag);
    if (!hrefM) continue;
    const href = hrefM[1];
    if (/amazon\.com/i.test(href)) {
      if (!/rel="[^"]*sponsored/.test(tag)) fail(`${rel}: amazon link missing rel=sponsored ${href}`);
    }
    if (!href || href.startsWith('http:') || href.startsWith('https:') || href.startsWith('mailto:') || href.startsWith('javascript:')) continue;
    const target = resolveHref(file, href);
    if (!fs.existsSync(target.file)) fail(`${rel}: broken link ${href} -> ${path.relative(root, target.file)}`);
    else if (target.hash) {
      const dest = fs.readFileSync(target.file, 'utf8');
      if (!dest.includes(`id="${target.hash}"`)) fail(`${rel}: missing #${target.hash} for ${href}`);
    }
  }

  if (/amazon\.com/i.test(html)) {
    if (!html.includes('#ad')) fail(`${rel}: amazon link without #ad`);
    if (!html.includes('As an Amazon Associate I earn from qualifying purchases')) fail(`${rel}: missing Associates disclosure`);
  }
}

const home = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const blog = fs.readFileSync(path.join(root, 'blog', 'index.html'), 'utf8');
const checkbox = "I'm interested in virtual putting/golf lessons";
if (!norm(home).includes(checkbox)) fail('home missing lessons checkbox');
if (!home.includes('Find out what\'s costing you strokes, then fix it in 30 days.')) fail('home missing default signup copy');
if (!home.includes('data-signup-title')) fail('home missing post-result signup hook');
if ((home.match(/class="signup-form"/g) || []).length !== 2) fail('home should have two signup forms: result and page bottom');
if (!home.includes('id="sample-rounds"') || !home.includes('id="clear-rounds"')) fail('home missing sample or clear round actions');
if (!home.includes('id="course-form"') || !home.includes('Course Rating') || !home.includes('Break 90') || !home.includes('Break 80')) fail('home missing course handicap and target score calculator');
if (!fs.readFileSync(path.join(root, 'assets', 'calc.js'), 'utf8').includes('function courseHandicap')) fail('calculator math missing Course Handicap calculation');
const drill = fs.readFileSync(path.join(root, 'drill-plan.html'), 'utf8');
for (const id of ['putting-plan-form', 'plan-bracket', 'plan-minutes', 'putting-checklist', 'print-plan']) {
  if (!drill.includes(`id="${id}"`)) fail(`drill plan missing ${id}`);
}

for (const slug of articleSlugs) {
  const file = path.join(root, slug, 'index.html');
  const html = fs.readFileSync(file, 'utf8');
  if (!html.includes(checkbox)) fail(`${slug}: missing checkbox`);
  if (!html.includes('Want a plan, not just a drill?')) fail(`${slug}: missing article signup`);
  if (!html.includes('18.2 handicap to a 4 at his best')) fail(`${slug}: missing author bio`);
  const calcLinks = html.match(/href="\/#calculator"/g) || [];
  if (calcLinks.length < 2) fail(`${slug}: expected calculator link in the body and near the end, found ${calcLinks.length}`);
  if (!html.includes('"@type": "Article"') && !html.includes('"@type": "Article"')) fail(`${slug}: missing Article schema`);
  if (!html.includes('"@type": "FAQPage"')) fail(`${slug}: missing FAQPage`);
  if (howtoSlugs.has(slug) && !html.includes('"@type": "HowTo"')) fail(`${slug}: missing HowTo`);
  if (!howtoSlugs.has(slug) && html.includes('"@type": "HowTo"')) fail(`${slug}: unexpected HowTo`);
  if (!home.includes(`/${slug}/`)) fail(`home does not link to ${slug}`);
  if (!blog.includes(`/${slug}/`)) fail(`blog does not link to ${slug}`);

  const md = fs.readFileSync(path.join(root, 'content', 'articles', fs.readdirSync(path.join(root, 'content', 'articles')).find((f) => {
    const raw = fs.readFileSync(path.join(root, 'content', 'articles', f), 'utf8');
    return raw.includes(`slug: ${slug}`);
  })), 'utf8');
  const amazon = [...md.matchAll(/https:\/\/www\.amazon\.com[^)\s]*/g)].map((m) => m[0]);
  for (const url of amazon) {
    if (!html.includes(url)) fail(`${slug}: missing affiliate URL ${url}`);
  }
}

const cname = fs.readFileSync(path.join(root, 'CNAME'), 'utf8').trim();
if (cname !== 'lowergolfhandicap.com') fail('CNAME is ' + cname);
const robots = fs.readFileSync(path.join(root, 'robots.txt'), 'utf8');
for (const bot of ['Googlebot', 'Bingbot', 'GPTBot', 'OAI-SearchBot', 'ChatGPT-User', 'PerplexityBot', 'ClaudeBot', 'Google-Extended']) {
  if (!robots.includes('User-agent: ' + bot)) fail('robots missing ' + bot);
}
if (!robots.includes('Allow: /')) fail('robots missing Allow');
if (!robots.includes('Sitemap: https://lowergolfhandicap.com/sitemap.xml')) fail('robots missing sitemap');
const llms = fs.readFileSync(path.join(root, 'llms.txt'), 'utf8');
const sitemap = fs.readFileSync(path.join(root, 'sitemap.xml'), 'utf8');
for (const slug of articleSlugs) {
  if (!llms.includes(`https://lowergolfhandicap.com/${slug}/`)) fail('llms.txt missing ' + slug);
  if (!sitemap.includes(`https://lowergolfhandicap.com/${slug}/`)) fail('sitemap missing ' + slug);
}
for (const loc of ['https://lowergolfhandicap.com/</loc>', 'https://lowergolfhandicap.com/blog/</loc>', 'https://lowergolfhandicap.com/drill-plan.html</loc>', 'https://lowergolfhandicap.com/privacy/</loc>']) {
  if (!sitemap.includes(loc)) fail('sitemap missing ' + loc);
}
const signup = fs.readFileSync(path.join(root, 'assets', 'signup.js'), 'utf8');
if (/localStorage|sessionStorage|fetch\(|XMLHttpRequest|sendBeacon/.test(signup)) fail('signup.js stores or sends on its own');
const configHits = [];
function scanConfig(dir) {
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    if (ent.name.startsWith('.') || ent.name === 'node_modules') continue;
    const p = path.join(dir, ent.name);
    if (ent.isDirectory()) scanConfig(p);
    else if (/\.(js|html|mjs)$/.test(ent.name)) {
      const text = fs.readFileSync(p, 'utf8');
      if (text.includes('kitFormAction')) configHits.push(path.relative(root, p));
    }
  }
}
scanConfig(root);
const allowedConfig = new Set(['assets/config.js', 'assets/signup.js', 'scripts/check.mjs']);
for (const hit of configHits) {
  if (!allowedConfig.has(hit)) fail('kitFormAction mentioned outside config: ' + hit);
}

if (errors.length) {
  console.error(errors.join('\n'));
  console.error(`\n${errors.length} check(s) failed`);
  process.exit(1);
}
console.log(`OK ${pages.length} pages, links, JSON-LD, signup placeholder, disclosures`);
