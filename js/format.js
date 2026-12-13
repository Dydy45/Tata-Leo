// Fonctions pures (sans DOM) : testées dans tests/unit.test.mjs

const ENTITIES = { '&amp;': '&', '&lt;': '<', '&gt;': '>', '&quot;': '"', '&#39;': "'", '&apos;': "'", '&nbsp;': ' ' };

/** Transforme un contenu éventuellement HTML en texte brut (paragraphes séparés par une ligne vide). */
export function htmlToText(input) {
  return String(input ?? '')
    .replace(/<\s*(script|style)[^>]*>[\s\S]*?<\s*\/\s*\1\s*>/gi, '')
    .replace(/<\s*\/\s*(p|div|li|h[1-6]|ul|ol)\s*>|<\s*br\s*\/?\s*>/gi, '\n\n')
    .replace(/<[^>]*>/g, '')
    .replace(/&(?:amp|lt|gt|quot|#39|apos|nbsp);/g, (m) => ENTITIES[m])
    .replace(/\r/g, '')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

/** Découpe un texte en paragraphes non vides. */
export function toParagraphs(text) {
  return htmlToText(text).split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);
}

/** Extrait court, coupé proprement sur un mot. */
export function excerpt(text, max = 150) {
  const flat = htmlToText(text).replace(/\s+/g, ' ');
  if (flat.length <= max) return flat;
  const cut = flat.slice(0, max);
  return cut.slice(0, Math.max(cut.lastIndexOf(' '), max * 0.6)).trim() + '…';
}

/** N'accepte que des images https (jamais javascript:, data:, http:). */
export function safeImageUrl(url) {
  try {
    const u = new URL(String(url ?? ''));
    return u.protocol === 'https:' ? u.href : null;
  } catch {
    return null;
  }
}

/** Note entière entre 1 et 5 (0 si invalide). */
export function clampRating(value) {
  const n = Math.round(Number(value));
  return Number.isFinite(n) ? Math.min(5, Math.max(0, n)) : 0;
}

export function formatDate(value) {
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString('fr-FR', { year: 'numeric', month: 'long', day: 'numeric' });
}

export function relativeDate(value, now = Date.now()) {
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '';
  const days = Math.floor((now - d.getTime()) / 86_400_000);
  if (days <= 0) return "Aujourd'hui";
  if (days === 1) return 'Hier';
  if (days < 7) return `Il y a ${days} jours`;
  if (days < 30) {
    const w = Math.floor(days / 7);
    return `Il y a ${w} semaine${w > 1 ? 's' : ''}`;
  }
  return formatDate(value);
}

/** Valide le formulaire d'avis. Retourne { ok, errors, values }. */
export function validateReview({ nom, avis, note }, limits) {
  const values = {
    nom: String(nom ?? '').trim(),
    avis: String(avis ?? '').trim(),
    note: clampRating(note),
  };
  const errors = {};
  if (!values.nom) errors.nom = 'Indiquez votre prénom.';
  else if (values.nom.length > limits.nom) errors.nom = `${limits.nom} caractères maximum.`;
  if (values.note < 1) errors.note = 'Choisissez une note de 1 à 5.';
  if (values.avis.length < limits.avisMin) errors.avis = `Écrivez au moins ${limits.avisMin} caractères.`;
  else if (values.avis.length > limits.avis) errors.avis = `${limits.avis} caractères maximum.`;
  return { ok: Object.keys(errors).length === 0, errors, values };
}
