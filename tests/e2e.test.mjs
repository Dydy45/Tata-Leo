// Tests navigateur (Chromium) : le site est servi en local, Supabase est simulé.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { join, extname, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import assert from 'node:assert/strict';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const axeSource = await readFile(require.resolve('axe-core/axe.min.js'), 'utf8');
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.jpg': 'image/jpeg',
  '.png': 'image/png', '.svg': 'image/svg+xml', '.ico': 'image/x-icon', '.webmanifest': 'application/manifest+json' };

const server = createServer(async (req, res) => {
  try {
    const path = new URL(req.url, 'http://x').pathname;
    const file = join(root, path === '/' ? 'index.html' : decodeURIComponent(path));
    if (!file.startsWith(root)) throw new Error('hors racine');
    res.writeHead(200, { 'Content-Type': MIME[extname(file)] || 'application/octet-stream' });
    res.end(await readFile(file));
  } catch { res.writeHead(404).end('404'); }
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const BASE = `http://127.0.0.1:${server.address().port}/`;
const browser = await chromium.launch();

const XSS = '<img src=x onerror="window.__xss=1">';
const TESTIMONIALS = [
  { id: 1, nom: XSS, avis: `Super ${XSS}<script>window.__xss=2</script>`, note: 5, date_creation: new Date().toISOString() },
  { id: 2, nom: 'Marie', avis: 'Le jus de bissap est délicieux, je recommande vivement.', note: 4, date_creation: '2026-01-10T10:00:00Z' },
];
const ARTICLES = [
  { id: 7, titre: `Recette ${XSS}`, contenu: `<p>Premier paragraphe ${XSS}</p><p>Deuxième paragraphe</p>`, auteur: 'Léo', categorie: 'Recettes',
    image_url: 'javascript:window.__xss=3', date_publication: '2026-02-01T08:00:00Z' },
  { id: 8, titre: 'Gingembre', contenu: 'Un texte simple sur le gingembre.', auteur: 'Léo', categorie: 'Conseils',
    image_url: null, date_publication: '2026-02-02T08:00:00Z' },
];

/** Ouvre une page avec Supabase simulé ; retourne aussi les erreurs et requêtes enregistrées. */
async function open(t, { viewport = { width: 1280, height: 800 }, fail = false, url = BASE } = {}) {
  const ctx = await browser.newContext({ viewport, locale: 'fr-FR' });
  t.after(() => ctx.close());
  const page = await ctx.newPage();
  const log = { errors: [], posts: [], external: [] };
  page.on('console', (m) => { if (m.type() === 'error') log.errors.push(m.text()); });
  page.on('pageerror', (e) => log.errors.push(String(e)));
  await page.route(/supabase\.co/, async (route) => {
    const req = route.request();
    const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' };
    if (req.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: cors });
    if (fail) return route.fulfill({ status: 500, headers: cors, body: '{}' });
    if (req.method() === 'POST') { log.posts.push({ url: req.url(), body: req.postDataJSON() }); return route.fulfill({ status: 201, headers: cors, body: '' }); }
    const body = req.url().includes('/temoignages') ? TESTIMONIALS : ARTICLES;
    return route.fulfill({ status: 200, headers: { ...cors, 'content-type': 'application/json' }, body: JSON.stringify(body) });
  });
  page.on('request', (r) => { const u = new URL(r.url()); if (!/^(127\.0\.0\.1|[\w-]+\.supabase\.co)$/.test(u.hostname) && u.protocol.startsWith('http')) log.external.push(r.url()); });
  await page.goto(url, { waitUntil: 'networkidle' });
  return { page, log };
}

for (const [name, viewport] of [['desktop', { width: 1280, height: 800 }], ['mobile', { width: 390, height: 844 }]]) {
  test(`[${name}] chargement sans erreur, sans requête tierce, sans débordement`, async (t) => {
    const { page, log } = await open(t, { viewport });
    assert.deepEqual(log.errors, []);
    assert.deepEqual(log.external, []);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    assert.ok(overflow <= 0, `débordement horizontal : ${overflow}px`);
    assert.equal(await page.locator('h1').count(), 1);
    assert.equal(await page.locator('.testimonial').count(), 2);
    assert.equal(await page.locator('.article-card').count(), 2);
    assert.equal(await page.evaluate(() => document.getElementById('year').textContent), String(new Date().getFullYear()));
  });

  test(`[${name}] accessibilité (axe-core, WCAG 2.1 AA)`, async (t) => {
    const { page } = await open(t, { viewport });
    // Révéler les blocs animés pour que leurs contrastes soient réellement vérifiés
    await page.evaluate(() => document.querySelectorAll('[data-reveal]').forEach((el) => el.classList.add('is-visible')));
    await page.waitForTimeout(700);
    await page.evaluate(axeSource);
    const result = await page.evaluate(() => axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'best-practice'] }));
    const summary = result.violations.map((v) => `${v.id} (${v.impact}) : ${v.nodes.map((n) => n.target.join(' ')).join(' | ')}`);
    assert.deepEqual(summary, []);
  });
}

test('toutes les images se chargent (y compris le chargement différé)', async (t) => {
  const { page } = await open(t);
  await page.evaluate(async () => {
    for (let y = 0; y < document.body.scrollHeight; y += 400) { scrollTo(0, y); await new Promise((r) => setTimeout(r, 120)); }
  });
  await page.waitForFunction(() => [...document.images].every((i) => i.complete), null, { timeout: 10000 });
  const broken = await page.evaluate(() => [...document.images].filter((i) => !i.naturalWidth).map((i) => i.getAttribute('src')));
  assert.deepEqual(broken, []);
  assert.equal(await page.evaluate(() => document.querySelectorAll('.gallery img').length), 6);
});

test('animations : apparition au défilement, rien de caché en mode réduit ni sans JavaScript', async (t) => {
  const opacity = (page) => page.evaluate(() => getComputedStyle(document.querySelector('#faq details')).opacity);
  // Animations actives : la FAQ (bas de page) est masquée puis apparaît au défilement
  const { page } = await open(t);
  assert.equal(await opacity(page), '0');
  await page.locator('#faq').scrollIntoViewIfNeeded();
  await page.waitForFunction(() => getComputedStyle(document.querySelector('#faq details')).opacity === '1');

  // Moins d'animations demandé : tout est visible immédiatement, bandeau immobile
  const ctx = await browser.newContext({ reducedMotion: 'reduce' });
  t.after(() => ctx.close());
  const reduced = await ctx.newPage();
  await reduced.route(/supabase\.co/, (r) => r.fulfill({ status: 200, headers: { 'access-control-allow-origin': '*', 'content-type': 'application/json' }, body: '[]' }));
  await reduced.goto(BASE, { waitUntil: 'networkidle' });
  assert.equal(await opacity(reduced), '1');
  assert.equal(await reduced.evaluate(() => getComputedStyle(document.querySelector('.marquee-track')).animationName), 'none');

  // JavaScript désactivé : contenu visible, menu accessible
  const noJs = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 390, height: 844 } });
  t.after(() => noJs.close());
  const plain = await noJs.newPage();
  await plain.goto(BASE, { waitUntil: 'load' });
  assert.equal(await opacity(plain), '1');
  assert.equal(await plain.locator('#site-nav a[href="#produits"]').isVisible(), true);
});

test('anti-XSS : un avis ou un article malveillant reste du texte', async (t) => {
  const { page, log } = await open(t);
  assert.equal(await page.evaluate(() => window.__xss), undefined);
  assert.equal(await page.locator('#testimonials-list img, #testimonials-list script, #blog-list img').count(), 0);
  assert.ok((await page.locator('#testimonials-list .testimonial').first().innerText()).includes('<img src=x'));
  // Ouverture de l'article piégé : le HTML est neutralisé, l'image javascript: n'est pas chargée
  await page.locator('.article-card button').first().click();
  await page.waitForSelector('#article-dialog[open]');
  assert.equal(await page.locator('#article-dialog img').count(), 0);
  assert.equal(await page.evaluate(() => window.__xss), undefined);
  assert.deepEqual(log.errors, []);
});

test('blog : ouverture, fermeture (Échap), lien partagé ?article=', async (t) => {
  const { page } = await open(t);
  await page.locator('.article-card button').nth(1).click();
  await page.waitForSelector('#article-dialog[open]');
  assert.equal(await page.locator('#article-title').innerText(), 'Gingembre');
  assert.match(page.url(), /\?article=8/);
  await page.keyboard.press('Escape');
  assert.equal(await page.locator('#article-dialog[open]').count(), 0);
  await page.waitForFunction(() => !location.search.includes('article=')); // l'événement close est asynchrone

  const deep = await open(t, { url: `${BASE}?article=7` });
  await deep.page.waitForSelector('#article-dialog[open]');
  assert.match(await deep.page.locator('#article-title').innerText(), /^Recette/);
  assert.equal(await deep.page.locator('#article-body p').count(), 2);
});

test('formulaire d\'avis : validation, envoi minimal, anti-spam', async (t) => {
  const { page, log } = await open(t);
  await page.click('#review-toggle');
  assert.equal(await page.getAttribute('#review-toggle', 'aria-expanded'), 'true');
  await page.click('#review-form button[type=submit]');
  assert.match(await page.locator('#review-name-error').innerText(), /prénom/);
  assert.match(await page.locator('#review-text-error').innerText(), /au moins/);
  assert.equal(log.posts.length, 0);

  await page.fill('#review-name', 'Dylan');
  await page.selectOption('#review-rating', '5');
  await page.fill('#review-text', 'Excellent, livraison rapide et produits frais !');
  await page.click('#review-form button[type=submit]');
  await page.waitForFunction(() => /Merci/.test(document.getElementById('review-feedback').textContent));
  assert.equal(log.posts.length, 1);
  assert.deepEqual(log.posts[0].body, { nom: 'Dylan', avis: 'Excellent, livraison rapide et produits frais !', note: 5 });

  // Deuxième envoi immédiat : bloqué par la temporisation
  await page.fill('#review-name', 'Dylan');
  await page.selectOption('#review-rating', '4');
  await page.fill('#review-text', 'Un autre avis tout aussi sincère.');
  await page.click('#review-form button[type=submit]');
  assert.match(await page.locator('#review-feedback').innerText(), /patienter/);
  assert.equal(log.posts.length, 1);
});

test('formulaire d\'avis : le champ piège n\'envoie rien', async (t) => {
  const { page, log } = await open(t);
  await page.click('#review-toggle');
  await page.fill('#review-name', 'Robot');
  await page.selectOption('#review-rating', '5');
  await page.fill('#review-text', 'Achetez des montres bon marché ici !!!');
  await page.evaluate(() => { document.getElementById('review-website').value = 'http://spam.example'; });
  await page.click('#review-form button[type=submit]');
  assert.equal(log.posts.length, 0);
});

test('Supabase en panne : le site reste utilisable avec des messages clairs', async (t) => {
  const { page } = await open(t, { fail: true });
  assert.match(await page.locator('#testimonials-status').innerText(), /pas disponibles/);
  assert.match(await page.locator('#blog-status').innerText(), /pas disponible/);
  assert.equal(await page.locator('.btn-whatsapp:visible').count() > 0, true);
});

test('menu mobile : ouverture, fermeture au clic et à Échap', async (t) => {
  const { page } = await open(t, { viewport: { width: 390, height: 844 } });
  const nav = page.locator('#site-nav');
  assert.equal(await nav.isVisible(), false);
  await page.click('.nav-toggle');
  assert.equal(await nav.isVisible(), true);
  assert.equal(await page.getAttribute('.nav-toggle', 'aria-expanded'), 'true');
  await page.keyboard.press('Escape');
  assert.equal(await nav.isVisible(), false);
  await page.click('.nav-toggle');
  await page.click('#site-nav a[href="#produits"]');
  assert.equal(await nav.isVisible(), false);
});

test('poids de la page au chargement initial ≤ 1,2 Mo', async (t) => {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
  t.after(() => ctx.close());
  const page = await ctx.newPage();
  let bytes = 0;
  page.on('response', async (r) => { try { bytes += (await r.body()).length; } catch { /* redirigé */ } });
  await page.route(/supabase\.co/, (r) => r.fulfill({ status: 200, headers: { 'access-control-allow-origin': '*', 'content-type': 'application/json' }, body: '[]' }));
  await page.goto(BASE, { waitUntil: 'networkidle' });
  assert.ok(bytes <= 1_200_000, `${bytes} octets`);
});

test.after(async () => { await browser.close(); server.close(); });
