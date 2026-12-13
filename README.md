# Tata Léo – site vitrine

Site statique (HTML + CSS + JavaScript natif, **aucune étape de build**) pour Tata Léo : jus naturels, yaourts maison et NutriSkin, à Kinshasa. Commande via WhatsApp, avis clients et blog alimentés par Supabase.

Publié par GitHub Pages : <https://dydy45.github.io/Tata-Leo/>

## Structure

```
index.html            Page unique (contenu, SEO, données structurées, CSP)
css/style.css         Styles et identité visuelle (voir docs/DESIGN.md)
fonts/                Polices hébergées localement (Fredoka, Nunito, Pacifico – licence OFL)
js/
  boot.js             Marque la page « JS actif » avant l'affichage
  main.js             Point d'entrée
  config.js           URL Supabase, limites, temporisation
  api.js              Appels à Supabase (fetch, sans SDK)
  format.js           Fonctions pures : nettoyage de texte, dates, validation
  dom.js              Création d'éléments sûrs (textContent, jamais de HTML brut)
  testimonials.js     Avis clients + formulaire
  blog.js             Articles + fenêtre de lecture + liens partagés ?article=ID
  ui.js               Menu mobile, année du pied de page
  reveal.js           Apparition douce des blocs au défilement
images/               Photos optimisées (WebP), image de partage, motif wax, vague, feuille (SVG)
mon_favicon/          Icônes et manifest
supabase/schema.sql   Règles de sécurité de la base (à exécuter une fois)
scripts/              Outil d'optimisation d'images
tests/                Tests automatiques
docs/                 Documentation (voir ci-dessous)
.claude/skills/       Skill de design ui-ux-pro-max (pour les sessions Claude Code)
```

## Documentation

| Fichier | Contenu |
|---|---|
| [docs/SUPABASE.md](docs/SUPABASE.md) | **À faire une fois** : activer les règles de sécurité, modérer les avis, publier un article |
| [docs/DESIGN.md](docs/DESIGN.md) | Identité visuelle : palette, typographie, formes, animations, usage du skill ui-ux-pro-max |
| [docs/SECURITY.md](docs/SECURITY.md) | Modèle de sécurité, ce qui est protégé et comment |
| [docs/AUDIT.md](docs/AUDIT.md) | Audit initial, ce qui a été corrigé, ce qui reste à décider |

## Travailler en local

```bash
python3 -m http.server 8000      # puis ouvrir http://localhost:8000
```

Les modules JavaScript exigent un serveur HTTP : ouvrir `index.html` directement (`file://`) ne fonctionne pas.

## Tests

```bash
cd tests
npm install                      # une seule fois
npx playwright install chromium  # une seule fois (si Chromium n'est pas déjà présent)
npm test
```

| Suite | Ce qu'elle vérifie |
|---|---|
| `static.test.mjs` | HTML valide, un seul `<h1>`, images avec `alt`/dimensions, CSP stricte, aucune ressource tierce, liens WhatsApp bien encodés, JSON-LD, sitemap/robots/manifest, prix et livraison, polices locales, budgets de poids, absence d'`innerHTML` |
| `unit.test.mjs` | Fonctions pures de `js/format.js` (nettoyage HTML, URL d'image, dates, validation d'avis) |
| `e2e.test.mjs` | Chromium bureau + mobile avec Supabase simulé : aucune erreur console, pas de débordement, accessibilité WCAG 2.1 AA (axe-core), toutes les images chargées, animations (et contenu visible sans JS ou en « réduire les animations »), charge XSS neutralisée, blog, formulaire d'avis, anti-spam, Supabase en panne, menu mobile, poids de page |

Les tests tournent aussi automatiquement sur GitHub à chaque envoi (`.github/workflows/tests.yml`).

## Modifier le contenu

| Je veux… | Je modifie… |
|---|---|
| Changer un texte, un produit, la FAQ | `index.html` (si vous modifiez la FAQ, mettez aussi à jour le bloc JSON-LD `FAQPage` : un test le vérifie) |
| Changer les **prix** | `index.html`, lignes `class="price"` |
| Changer le numéro WhatsApp | Rechercher `243975412676` dans `index.html` (les tests vérifient tous les liens) |
| Ajouter une photo | `python3 scripts/optimize-images.py photo.jpg images/nom.webp 800`, puis la référencer avec `width` et `height` |
| Publier un article | Supabase > Table Editor > `articles` (voir [docs/SUPABASE.md](docs/SUPABASE.md)) |
| Valider un avis client | Supabase > Table Editor > `temoignages` > cocher `approuve` |

## À compléter par vous (le site ne peut pas l'inventer)

- [ ] **Confirmer les prix** : « à partir de 2 $ » (jus, yaourts) est une **estimation**, à remplacer par vos vrais tarifs et formats (lignes `class="price"` de `index.html`). NutriSkin « à partir de 15 $ » vient de l'ancien site
- [ ] **Frais de livraison**, délais et **moyens de paiement** (Mobile Money, espèces…) : à ajouter dans la section « Commander » et la FAQ
- [ ] Composition / mode d'emploi de NutriSkin (renforce la confiance)
- [ ] Un **nom de domaine** (`tata-leo.com` était cité dans l'ancien code) : puis mettre à jour les URL `https://dydy45.github.io/Tata-Leo/` dans `index.html`, `sitemap.xml`, `robots.txt`
- [ ] Une fiche **Google Business Profile** (Google Maps) pour Kinshasa
- [ ] Une mesure d'audience respectueuse de la vie privée (Plausible, Umami…) : demande d'ajuster la CSP (`script-src`, `connect-src`)

## Déploiement

GitHub Pages sert la branche principale à la racine. Aucune compilation. Après fusion, le site est en ligne en une minute environ.

> Note : les dossiers `tests/`, `docs/`, `supabase/` et `scripts/` sont aussi servis par GitHub Pages. Ils ne contiennent aucun secret (la clé Supabase « anon » est publique par conception).
