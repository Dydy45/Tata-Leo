import { fetchTestimonials, submitTestimonial } from './api.js';
import { LIMITS, REVIEW_COOLDOWN_MS } from './config.js';
import { clampRating, relativeDate, validateReview } from './format.js';
import { el, icon, setStatus } from './dom.js';

const COOLDOWN_KEY = 'tataleo:last-review';

function stars(rating) {
  const n = clampRating(rating);
  const wrap = el('span', { class: 'stars', role: 'img', 'aria-label': `${n} étoile${n > 1 ? 's' : ''} sur 5` });
  for (let i = 1; i <= 5; i++) {
    const s = icon('i-star');
    if (i > n) s.classList.add('off');
    wrap.append(s);
  }
  return wrap;
}

function card(t) {
  return el('figure', { class: 'testimonial' },
    stars(t.note),
    el('blockquote', { text: String(t.avis ?? '') }),
    el('figcaption', {}, el('strong', { text: String(t.nom ?? '') }), ' · ', relativeDate(t.date_creation)),
  );
}

async function render(list, status) {
  try {
    const rows = await fetchTestimonials();
    list.replaceChildren(...rows.map(card));
    setStatus(status, rows.length ? '' : 'Aucun avis pour le moment : soyez la première personne à partager votre expérience !');
  } catch {
    list.replaceChildren();
    setStatus(status, 'Les avis ne sont pas disponibles pour le moment.');
  }
}

function initForm() {
  const toggle = document.getElementById('review-toggle');
  const form = document.getElementById('review-form');
  const feedback = document.getElementById('review-feedback');
  const fields = {
    nom: document.getElementById('review-name'),
    note: document.getElementById('review-rating'),
    avis: document.getElementById('review-text'),
  };
  const errorNodes = { nom: 'review-name-error', note: 'review-rating-error', avis: 'review-text-error' };

  toggle.addEventListener('click', () => {
    const open = form.hidden;
    form.hidden = !open;
    toggle.setAttribute('aria-expanded', String(open));
    toggle.textContent = open ? 'Fermer' : 'Laisser un avis';
    if (open) fields.nom.focus();
  });

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    feedback.textContent = '';
    feedback.className = 'form-feedback';

    // Anti-spam : champ piège rempli = robot (on fait comme si c'était envoyé).
    if (form.elements.website.value) {
      feedback.textContent = 'Merci ! Votre avis sera publié après validation.';
      return;
    }

    const { ok, errors, values } = validateReview(
      { nom: fields.nom.value, avis: fields.avis.value, note: fields.note.value }, LIMITS);
    for (const [key, id] of Object.entries(errorNodes)) {
      document.getElementById(id).textContent = errors[key] || '';
      fields[key].toggleAttribute('aria-invalid', Boolean(errors[key]));
    }
    if (!ok) {
      fields[Object.keys(errors)[0]].focus();
      return;
    }

    const last = Number(localStorage.getItem(COOLDOWN_KEY) || 0);
    if (Date.now() - last < REVIEW_COOLDOWN_MS) {
      feedback.textContent = 'Merci de patienter une minute avant de renvoyer un avis.';
      feedback.classList.add('is-error');
      return;
    }

    const button = form.querySelector('button[type="submit"]');
    button.disabled = true;
    try {
      await submitTestimonial(values);
      localStorage.setItem(COOLDOWN_KEY, String(Date.now()));
      form.reset();
      feedback.textContent = 'Merci ! Votre avis sera publié après validation.';
    } catch {
      feedback.textContent = "L'envoi a échoué. Réessayez, ou écrivez-nous sur WhatsApp.";
      feedback.classList.add('is-error');
    } finally {
      button.disabled = false;
    }
  });
}

export function initTestimonials() {
  initForm();
  return render(document.getElementById('testimonials-list'), document.getElementById('testimonials-status'));
}
