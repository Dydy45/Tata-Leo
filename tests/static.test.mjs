// Contrôles statiques : HTML valide, sécurité, SEO, liens, poids.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync, statSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { HtmlValidate } from 'html-validate';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (f) => readFileSync(join(root, f), 'utf8');
const html = read('index.html');

test('HTML valide (html-validate)', async () => {
  const validator = new HtmlValidate({
    extends: ['html-validate:recommended'],
    rules: {
      'no-inline-style': 'off', // le sprite SVG utilise une classe, mais l'attribut style de la CSP est testé ci-dessous
      'void-style': 'off', 'attr-quotes': 'off', 'no-trailing-whitespace': 'off',
      'long-title': 'off', 'prefer-native-element': 'off', 'no-redundant-role': 'off',
    },
  });
  const report = await validator.validateString(html, 'index.html');
  const msgs = report.results.flatMap((r) => r.messages.map((m) => `${m.line}:${m.column} ${m.ruleId} ${m.message}`));
  assert.deepEqual(msgs, []);
});

test('un seul <h1>, pas de saut de niveau de titre', () => {
  assert.equal((html.match(/<h1[\s>]/g) || []).length, 1);
  const levels = [...html.matchAll(/<h([1-6])[\s>]/g)].map((m) => Number(m[1]));
  levels.reduce((prev, cur) => { assert.ok(cur <= prev + 1, `saut h${prev} → h${cur}`); return cur; });
});

test('prix et livraison affichés (Kinshasa + Lubumbashi)', () => {
  assert.equal((html.match(/class="price">À partir de <strong>\d+ \$<\/strong>/g) || []).length, 3, 'un prix par produit');
  assert.match(html, /Livraison Kinshasa &amp; Lubumbashi/);
  assert.match(html, /<summary>Où livrez-vous \?<\/summary>\s*<p>[^<]*Lubumbashi/);
});

test('chaque image a alt + width + height', () => {
  for (const tag of html.match(/<img\b[^>]*>/g)) {
    assert.match(tag, /\balt=/, tag);
    assert.match(tag, /\bwidth=/, tag);
    assert.match(tag, /\bheight=/, tag);
  }
});

test('compatibilité CSP : aucun style/script/handler en ligne', () => {
  assert.doesNotMatch(html, /<style[\s>]/i);
  assert.doesNotMatch(html, /\sstyle=/i);
  assert.doesNotMatch(html, /\son[a-z]+\s*=/i, 'handler on*=');
  for (const m of html.matchAll(/<script\b([^>]*)>/g)) {
    if (/application\/ld\+json/.test(m[1])) continue;
    assert.match(m[1], /\bsrc=/, `script en ligne : ${m[0]}`);
  }
});

test('CSP présente et stricte', () => {
  const csp = html.match(/Content-Security-Policy"\s+content="([^"]+)"/)?.[1];
  assert.ok(csp, 'CSP absente');
  assert.match(csp, /default-src 'self'/);
  assert.match(csp, /script-src 'self'(;|$)/);
  assert.doesNotMatch(csp, /unsafe-(inline|eval)/);
  assert.match(csp, /object-src 'none'/);
});

test('aucune ressource tierce chargée (hors liens sortants et Supabase)', () => {
  const loaded = [...html.matchAll(/<(?:script|link|img|source)\b[^>]*?(?:src|href|srcset)="(https?:[^"]+)"/g)]
    .map((m) => m[1])
    .filter((u) => !/rel="(canonical)"/.test(u));
  const allowed = /^https:\/\/dydy45\.github\.io\/Tata-Leo\//; // canonical, OG
  for (const url of loaded) {
    const tag = html.match(new RegExp(`<[^>]*${url.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}[^>]*>`))[0];
    if (/<a\b/.test(tag) || /rel="canonical"/.test(tag) || allowed.test(url)) continue;
    assert.fail(`ressource externe : ${url}`);
  }
});

test('liens externes : rel="noopener noreferrer"', () => {
  for (const tag of html.match(/<a\b[^>]*target="_blank"[^>]*>/g)) assert.match(tag, /rel="noopener noreferrer"/, tag);
});

test('liens WhatsApp : bon numéro, texte encodé', () => {
  const links = [...html.matchAll(/href="(https:\/\/wa\.me\/[^"]+)"/g)].map((m) => m[1]);
  assert.ok(links.length >= 6);
  for (const l of links) {
    assert.match(l, /^https:\/\/wa\.me\/243975412676(\?text=[A-Za-z0-9%._~-]+)?$/, l);
    if (l.includes('?text=')) assert.match(decodeURIComponent(l.split('text=')[1]), /^Bonjour Tata Léo/);
  }
});

test('ancres internes : chaque #lien existe', () => {
  const ids = new Set([...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]));
  for (const [, a] of html.matchAll(/href="#([^"]+)"/g)) assert.ok(ids.has(a), `#${a} introuvable`);
});

test('fichiers locaux référencés existent', () => {
  const refs = [...html.matchAll(/(?:src|href)="((?!https?:|#|data:)[^"]+)"/g)].map((m) => m[1]);
  const srcsets = [...html.matchAll(/srcset="([^"]+)"/g)].flatMap((m) => m[1].split(',').map((s) => s.trim().split(/\s+/)[0]));
  for (const f of [...refs, ...srcsets]) assert.ok(existsSync(join(root, f)), `manquant : ${f}`);
});

test('JSON-LD valide et cohérent', () => {
  const blocks = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => JSON.parse(m[1]));
  assert.equal(blocks.length, 2);
  const biz = blocks.find((b) => b['@type'] === 'LocalBusiness');
  assert.equal(biz.address['@type'], 'PostalAddress');
  assert.equal(biz.telephone, '+243975412676');
  assert.deepEqual(biz.areaServed.map((a) => a.name), ['Kinshasa', 'Lubumbashi']);
  assert.ok(biz.logo.startsWith('https://dydy45.github.io/Tata-Leo/'));
  const faq = blocks.find((b) => b['@type'] === 'FAQPage');
  for (const q of faq.mainEntity) assert.ok(html.includes(`<summary>${q.name}</summary>`), `FAQ non visible : ${q.name}`);
});

test('SEO : title, description, canonical, OG', () => {
  assert.ok(html.match(/<title>([^<]+)<\/title>/)[1].length <= 70);
  const d = html.match(/name="description" content="([^"]+)"/)[1];
  assert.ok(d.length >= 70 && d.length <= 175, `description ${d.length} car.`);
  assert.match(html, /rel="canonical" href="https:\/\/dydy45\.github\.io\/Tata-Leo\/"/);
  assert.ok(existsSync(join(root, 'images/og-image.jpg')));
});

test('sitemap, robots, manifest', () => {
  const sitemap = read('sitemap.xml');
  assert.match(sitemap, /xmlns="http:\/\/www\.sitemaps\.org\/schemas\/sitemap\/0\.9"/);
  assert.match(sitemap, /<loc>https:\/\/dydy45\.github\.io\/Tata-Leo\/<\/loc>/);
  const robots = read('robots.txt');
  assert.match(robots, /Sitemap: https:\/\/dydy45\.github\.io\/Tata-Leo\/sitemap\.xml/);
  assert.doesNotMatch(robots, /Disallow:\s*\/assets/);
  const manifest = JSON.parse(read('mon_favicon/site.webmanifest'));
  for (const icon of manifest.icons) assert.ok(existsSync(join(root, 'mon_favicon', icon.src)), icon.src);
  assert.ok(manifest.icons.some((i) => i.purpose === 'any'));
});

test('budget de poids : images ≤ 700 Ko, polices ≤ 120 Ko, HTML+CSS+JS ≤ 80 Ko', () => {
  const size = (dir, ext) => readdirSync(join(root, dir)).filter((f) => ext.test(f)).reduce((n, f) => n + statSync(join(root, dir, f)).size, 0);
  const images = size('images', /\.(webp|jpg|png|svg)$/);
  assert.ok(images <= 700_000, `images : ${images} o`);
  const fonts = size('fonts', /\.woff2$/);
  assert.ok(fonts <= 120_000, `polices : ${fonts} o`);
  const code = size('js', /\.js$/) + size('css', /\.css$/) + statSync(join(root, 'index.html')).size;
  assert.ok(code <= 80_000, `code : ${code} o`);
});

test('polices locales déclarées et présentes', () => {
  const css = read('css/style.css');
  const urls = [...css.matchAll(/url\("\.\.\/(fonts\/[^"]+)"\)/g)].map((m) => m[1]);
  assert.equal(urls.length, 3);
  for (const f of urls) assert.ok(existsSync(join(root, f)), f);
  for (const m of css.matchAll(/url\("\.\.\/(images\/[^"]+)"\)/g)) assert.ok(existsSync(join(root, m[1])), m[1]);
});

test('code JS : pas d\'innerHTML/eval/document.write', () => {
  for (const f of readdirSync(join(root, 'js'))) {
    const src = read(`js/${f}`);
    assert.doesNotMatch(src, /innerHTML|outerHTML|insertAdjacentHTML|document\.write|\beval\(|new Function/, f);
    assert.doesNotMatch(src, /console\.log/, f);
  }
});
