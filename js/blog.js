import { fetchArticles } from './api.js';
import { excerpt, formatDate, safeImageUrl, toParagraphs } from './format.js';
import { el, icon, setStatus } from './dom.js';

let articles = [];

const dialog = () => document.getElementById('article-dialog');
const byId = (id) => articles.find((a) => String(a.id) === String(id));

function articleUrl(id) {
  const url = new URL(location.href);
  url.search = `?article=${encodeURIComponent(id)}`;
  url.hash = '';
  return url.href;
}

function cardImage(article) {
  const src = safeImageUrl(article.image_url);
  return src
    ? el('img', { src, alt: '', loading: 'lazy', decoding: 'async', referrerpolicy: 'no-referrer' })
    : el('div', { class: 'article-ph', 'aria-hidden': 'true' });
}

function card(article) {
  const open = el('button', { class: 'link-btn', type: 'button', 'data-id': article.id },
    'Lire la suite ', icon('i-arrow'));
  return el('article', { class: 'article-card' },
    cardImage(article),
    el('div', { class: 'article-card-body' },
      el('p', { class: 'article-meta' }, el('span', { text: String(article.categorie ?? '') }), ' ',
        el('span', { text: formatDate(article.date_publication) })),
      el('h3', { text: String(article.titre ?? '') }),
      el('p', { text: excerpt(article.contenu) }),
      open));
}

function openArticle(article, { push = true } = {}) {
  const d = dialog();
  const src = safeImageUrl(article.image_url);
  d.querySelector('#article-media').replaceChildren(
    ...(src ? [el('img', { src, alt: '', decoding: 'async', referrerpolicy: 'no-referrer' })] : []));
  d.querySelector('#article-category').textContent = article.categorie ?? '';
  d.querySelector('#article-date').textContent = formatDate(article.date_publication);
  d.querySelector('#article-title').textContent = article.titre ?? '';
  d.querySelector('#article-author').textContent = article.auteur ? `Par ${article.auteur}` : '';
  d.querySelector('#article-body').replaceChildren(
    ...toParagraphs(article.contenu).map((p) => el('p', { text: p })));
  d.dataset.id = article.id;
  if (!d.open) d.showModal();
  d.scrollTop = 0;
  if (push) history.replaceState(null, '', articleUrl(article.id));
}

async function share() {
  const id = dialog().dataset.id;
  const article = byId(id);
  if (!article) return;
  const url = articleUrl(id);
  try {
    if (navigator.share) await navigator.share({ title: article.titre, url });
    else {
      await navigator.clipboard.writeText(url);
      const btn = document.getElementById('article-share');
      const label = btn.lastChild.textContent;
      btn.lastChild.textContent = ' Lien copié ✓';
      setTimeout(() => { btn.lastChild.textContent = label; }, 2000);
    }
  } catch { /* partage annulé par la personne : rien à faire */ }
}

export async function initBlog() {
  const list = document.getElementById('blog-list');
  const status = document.getElementById('blog-status');
  const d = dialog();

  list.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-id]');
    const article = btn && byId(btn.dataset.id);
    if (article) openArticle(article);
  });
  document.getElementById('article-close').addEventListener('click', () => d.close());
  document.getElementById('article-share').addEventListener('click', share);
  d.addEventListener('click', (e) => { if (e.target === d) d.close(); }); // clic sur l'arrière-plan
  d.addEventListener('close', () => history.replaceState(null, '', location.pathname + location.hash));

  try {
    articles = await fetchArticles();
    list.replaceChildren(...articles.map(card));
    setStatus(status, articles.length ? '' : 'De nouvelles recettes arrivent bientôt.');
    const wanted = new URLSearchParams(location.search).get('article'); // lien partagé
    const target = wanted && byId(wanted);
    if (target) openArticle(target, { push: false });
  } catch {
    list.replaceChildren();
    setStatus(status, "Le blog n'est pas disponible pour le moment.");
  }
}
