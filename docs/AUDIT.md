# Audit du site et refonte (décembre 2026)

Audit réalisé sur le code de l'ancien site, puis refonte complète. Ce document garde la trace de ce qui a été constaté, de ce qui a été corrigé et de ce qui reste à décider.

## Résultats

| Mesure | Avant | Après |
|---|---|---|
| Poids des images | ≈ 6,7 Mo (JPEG/PNG, dont `og-image.png` 2,9 Mo) | ≈ 0,5 Mo (WebP, `og-image.jpg` 139 Ko) |
| Poids de la page au chargement (mobile) | ≈ 2,5 Mo d'images seules (estimé d'après les fichiers) | ≤ 1,2 Mo, mesuré et testé |
| Requêtes tierces | 5 services (jsDelivr, Google Fonts, cdnjs, placeholder.com, picsum) | 0 (hors Supabase pour les données) |
| JavaScript | ≈ 740 lignes en ligne dans `index.html` + 6 modules jamais chargés | 9 petits modules, un seul système |
| `<h1>` | 4 | 1 |
| Tests automatiques | 0 | 35 (statique, unitaires, navigateur) |

## Sécurité

| Constat | Gravité | État |
|---|---|---|
| XSS stocké (`innerHTML` sur nom, avis, titre, contenu) | Critique | ✅ Corrigé (`textContent`, contenu converti en texte) |
| Formulaire d'avis public sans modération | Critique | ✅ Avis « en attente » ; ⚠️ nécessite `supabase/schema.sql` |
| RLS Supabase non vérifiable depuis le code | Élevée | ⚠️ **À faire** : exécuter `supabase/schema.sql` puis [SUPABASE.md §5](SUPABASE.md) |
| Pas de SRI ni de CSP | Élevée | ✅ Plus de ressources tierces ; CSP stricte |
| `target="_blank"` sans `rel`, `console.log` en production | Faible | ✅ Corrigé |
| En-têtes HTTP (clickjacking) impossibles sur GitHub Pages | Moyenne | ⚠️ Limite de l'hébergeur ([SECURITY.md](SECURITY.md)) |

## Backend / code

| Constat | État |
|---|---|
| JavaScript dupliqué (inline + `js/`), fonctions définies deux fois | ✅ Un seul système (modules) |
| Incohérence `categories` / `categorie` (catégorie « undefined ») | ✅ Corrigé |
| Cache `window.articlesCache` jamais lu (variable `let`) | ✅ Supprimé (inutile pour ce volume) |
| `select('*')` sans limite | ✅ Colonnes choisies, `limit=30` |
| Lien de partage `?article=` jamais traité | ✅ Ouvre l'article au chargement |
| Réponse 201 vide de Supabase lue comme du JSON | ✅ Détecté par les tests, corrigé |
| Blog/avis invisibles pour Google (rendus côté client) | ⏳ Non traité : demanderait une page par article générée à l'avance (étape de build) |

## Frontend / accessibilité

| Constat | État |
|---|---|
| Images lourdes, sans dimensions, sans `srcset` | ✅ WebP, `width`/`height`, `srcset` sur le héros, chargement différé |
| Burger en `<div>`, pas de clavier | ✅ `<button aria-expanded>`, Échap, focus |
| `<button>` dans `<a>` (HTML invalide) | ✅ Liens stylés en boutons |
| Panneau d'article sans `role`/gestion du focus | ✅ `<dialog>` natif |
| Icône `fa-clock-o` inexistante en Font Awesome 6 | ✅ Icônes SVG maison |
| Contrastes, focus visible, `prefers-reduced-motion` | ✅ Vérifié par axe-core (WCAG 2.1 AA) |

## SEO

| Constat | État |
|---|---|
| JSON-LD : `"@type": "1017070"` invalide, logo sur un autre domaine | ✅ `PostalAddress`, logo corrigé, FAQ ajoutée |
| `og:image` déclarée 1200×630 mais fichier 1536×1024 | ✅ Image recadrée en 1200×630 |
| `sitemap.xml` : espace de noms en `https` (invalide), date ancienne | ✅ Corrigé |
| `robots.txt` bloquait `/assets/` (photos non indexables) | ✅ Corrigé |
| Manifest : chemins absolus cassés sur GitHub Pages | ✅ Chemins relatifs |
| Pas de `canonical`, copyright figé en 2025 | ✅ Corrigé (année automatique) |

## Conversion (attirer plus de clients)

| Levier | État |
|---|---|
| Bouton WhatsApp flottant, présent partout | ✅ |
| Messages WhatsApp prérémplis par produit (encodés) | ✅ |
| Section « Commander, c'est simple » en 3 étapes | ✅ |
| FAQ (+ données structurées) | ✅ |
| NutriSkin : promesses « brûleur de graisses / perte de poids » remplacées par un discours prudent + mention complément alimentaire | ✅ À valider par Tata Léo (voir ci-dessous) |
| **Prix** des jus et yaourts | ⚠️ « À partir de 2 $ » = **estimation** demandée par Tata Léo, à confirmer |
| **Zones de livraison** | ✅ Tout Kinshasa et Lubumbashi (visible, FAQ, données structurées) |
| **Frais, délais, paiement** | ⏳ À fournir |
| Fiche Google Business Profile, catalogue WhatsApp Business, domaine propre, analytics | ⏳ Actions hors code, voir [README](../README.md) |
| Parrainage, packs/abonnements, offres entreprises & événements, Reels/TikTok | ⏳ Idées commerciales à décider |

### Points à valider par Tata Léo

- **Textes NutriSkin** : les allégations santé ont été adoucies (« soutien de l'éclat de la peau », « silhouette », « prise de poids équilibrée »). Si NutriSkin a une composition ou une certification, l'afficher : c'est le meilleur levier de confiance.
- **Prix des jus et yaourts** : estimation à confirmer avant promotion.
- **Livraison** : « tout Kinshasa et Lubumbashi » (indiqué par Tata Léo) ; frais et délais restent à préciser sur WhatsApp.
- **Probiotiques** (yaourts) : affirmation conservée depuis l'ancien site.

## Non vérifié

- Le comportement réel de Supabase (les tests le simulent) et ses règles RLS actuelles.
- Le site en ligne : la refonte n'a pas encore été déployée au moment de l'audit.
- Les performances sur réseau mobile réel (Lighthouse n'a pas pu être exécuté ici).
