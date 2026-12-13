import { SUPABASE_URL, SUPABASE_ANON_KEY, REQUEST_TIMEOUT_MS } from './config.js';

async function request(path, options = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/${path}`, {
      ...options,
      signal: controller.signal,
      headers: {
        apikey: SUPABASE_ANON_KEY,
        Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
        'Content-Type': 'application/json',
        ...options.headers,
      },
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const text = await res.text(); // 201/204 : corps vide
    return text ? JSON.parse(text) : null;
  } finally {
    clearTimeout(timer);
  }
}

/** Avis déjà validés (la RLS filtre aussi côté serveur). */
export const fetchTestimonials = () =>
  request('temoignages?select=id,nom,avis,note,date_creation&approuve=eq.true&order=date_creation.desc&limit=30');

/** Envoie un avis ; il reste invisible tant qu'il n'est pas approuvé. */
export const submitTestimonial = ({ nom, avis, note }) =>
  request('temoignages', {
    method: 'POST',
    headers: { Prefer: 'return=minimal' },
    body: JSON.stringify({ nom, avis, note }),
  });

export const fetchArticles = () =>
  request('articles?select=id,titre,contenu,auteur,image_url,categorie,date_publication&order=date_publication.desc&limit=30');
