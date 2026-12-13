# Sécurité

## Menaces traitées

| Risque (ancien site) | Protection actuelle | Vérifié par |
|---|---|---|
| **XSS stocké** : nom, avis, titre ou contenu d'article injectés par `innerHTML` | Tout texte est inséré via `textContent` ; le contenu des articles est converti en texte brut (`htmlToText`) ; aucune API d'injection HTML dans `js/` | `static.test` (interdit `innerHTML` & co), `unit.test`, `e2e.test` « anti-XSS » (charge `<img onerror>` + `<script>` : rien ne s'exécute) |
| Images piégées (`javascript:`, `data:`) | Seules les URL `https:` sont acceptées (`safeImageUrl`) | `unit.test`, `e2e.test` |
| Formulaire d'avis ouvert à tous | Avis « en attente » jusqu'à validation (RLS), validation de longueur côté client **et** serveur, champ piège, temporisation | `e2e.test`, [SUPABASE.md](SUPABASE.md) |
| Écriture libre dans `articles` | Aucune policy d'écriture : publication uniquement via le tableau de bord | `supabase/schema.sql` |
| Scripts/CDN tiers sans contrôle (Supabase SDK, Font Awesome, Google Fonts) | **Plus aucune ressource tierce** : appels Supabase en `fetch`, icônes SVG, polices système | `static.test`, `e2e.test` (aucune requête hors site + Supabase) |
| Aucune politique de contenu | **CSP** stricte : `script-src 'self'`, pas de `unsafe-inline`, `connect-src` limité à Supabase, `object-src 'none'` | `static.test` |
| `target="_blank"` sans `rel` | `rel="noopener noreferrer"` partout | `static.test` |
| Fuite de logs (`console.log` de données de formulaire) | Supprimés | `static.test` |

## Limites (GitHub Pages)

- GitHub Pages n'autorise pas les en-têtes HTTP personnalisés : la CSP est donnée par une balise `<meta>`, qui ne couvre pas `frame-ancestors` (anti-clickjacking). Pour l'obtenir, placer le site derrière Cloudflare (gratuit) et ajouter `X-Frame-Options: DENY` / `Content-Security-Policy: frame-ancestors 'none'`.
- La clé Supabase « anon » est publique par conception. Sa protection dépend des règles RLS : à vérifier avec [SUPABASE.md §5](SUPABASE.md).

## Si vous ajoutez un outil externe

Toute nouvelle ressource (analytics, widget…) sera **bloquée** par la CSP tant que vous n'ajoutez pas son domaine à `script-src` / `connect-src` / `img-src` dans la balise `<meta http-equiv="Content-Security-Policy">` de `index.html`. Le test `static.test` « aucune ressource tierce » devra être ajusté en conséquence : c'est volontaire, pour que l'ajout soit une décision consciente.

## Signaler un problème

Ne publiez pas de détails d'une faille dans une issue publique : contactez directement la personne qui gère le dépôt.
