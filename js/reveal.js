// Apparition douce des blocs au défilement.
// Sans JavaScript, ou si la personne demande moins d'animations, tout reste visible (voir css/style.css).
export function initReveal() {
  const items = [...document.querySelectorAll('[data-reveal]')];
  const show = (el) => el.classList.add('is-visible');
  if (!('IntersectionObserver' in window)) { items.forEach(show); return; }

  // Léger décalage entre éléments voisins d'un même groupe (8 au maximum)
  for (const el of items) {
    const siblings = [...el.parentElement.children].filter((c) => c.hasAttribute('data-reveal'));
    el.style.setProperty('--i', String(Math.min(siblings.indexOf(el), 7)));
  }

  const observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (entry.isIntersecting) { show(entry.target); observer.unobserve(entry.target); }
    }
  }, { rootMargin: '0px 0px -40px 0px', threshold: 0.02 });
  items.forEach((el) => observer.observe(el));
}
