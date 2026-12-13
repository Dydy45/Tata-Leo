# Identité visuelle et système de design

## Intention

Un site **chaleureux, solaire et artisanal**, qui ressemble à Tata Léo plutôt qu'à un modèle générique : les couleurs du logo (mangue, feuille, sarcelle), l'esprit de l'illustration de partage (wax, feuilles tropicales, hibiscus) et des formes franches, comme des étiquettes collées à la main.

## Comment cette direction a été choisie

Le skill **ui-ux-pro-max** (installé dans `.claude/skills/ui-ux-pro-max/`, voir sa provenance dans `SOURCE.md`) a été interrogé, et ses résultats filtrés selon sa propre règle : « vérifier que le résultat convient au produit avant de l'appliquer ».

| Recherche | Résultat du skill | Décision |
|---|---|---|
| `--design-system` « food beverage natural juice… » | Minimalism & Swiss, accent rose | **Rejeté** : c'est le rendu « neutre » à quitter ; le rose est étranger à la marque |
| `--design-system` « vibrant organic food brand… » `--variance 7 --motion 5` | Liquid Glass, noir & or, Cormorant | **Rejeté** : univers luxe/Apple, hors sujet pour des jus artisanaux |
| `--domain product` « food restaurant local business » | **Vibrant & Block-based** + motion, couleurs chaudes, imagerie appétissante | **Retenu** (structure, couleurs vives, blocs) |
| `--domain style` « organic natural earthy warm » | **Nature Distilled** (artisanal, chaleur, textures) | **Retenu** (motif, chaleur, formes organiques) |
| `--domain typography` « playful warm friendly » | **Fredoka + Nunito** (« Playful Creative ») | **Retenu**, + Pacifico (police de l'ancien logo) pour la marque |
| `--domain gsap` « scroll reveal stagger » | Apparition douce, y 8–24 px, 300–600 ms, ≤ 8 éléments décalés, `reduced-motion` respecté | **Retenu en CSS/JS natif**, sans GSAP (voir ci-dessous) |

**Écarts volontaires au skill**
- **Pas de GSAP ni de Google Fonts en ligne** : ils ajouteraient des scripts ou requêtes tiers, interdits par la CSP du site (voir [SECURITY.md](SECURITY.md)). Les animations sont en CSS + `IntersectionObserver` (`js/reveal.js`), les polices sont hébergées dans `fonts/`.

## Palette (`css/style.css`, `:root`)

| Jeton | Couleur | Rôle |
|---|---|---|
| `--mango` | `#f4a233` | Fond du héros, accents |
| `--sun` | `#ffc94d` | Section avis, pastilles, bouton sur fond vert |
| `--leaf` | `#1e7b45` | Puces ✓, feuilles |
| `--forest` | `#0f4d2e` | Section « Commander » |
| `--ink` | `#16302f` | Texte, bordures, ombres franches, bandeau, pied de page |
| `--hibiscus` | `#c8372d` | Pastille « 100 % naturel », signature, focus clavier |
| `--cream` / `--sand` / `--milk` | `#fff6e5` / `#f7e6c4` / `#fdf1f0` | Fonds |
| `--wa` | `#0a7c42` | Boutons WhatsApp (texte blanc) |

Règle de contraste : le texte est toujours `--ink` sur les fonds clairs et colorés (mangue, soleil), blanc sur `--forest`, `--wa` et `--ink`. Les contrastes sont vérifiés automatiquement (axe-core, WCAG 2.1 AA) **après** révélation des blocs animés.

## Typographie

| Usage | Police | Taille |
|---|---|---|
| Titres, boutons, étiquettes | Fredoka 500–700 | h1 2,4 → 4,2 rem (fluide) |
| Texte | Nunito 400–800 | 17 px, interligne 1,65 |
| Marque, signature | Pacifico | Logo texte, « Tata Léo » manuscrit |

## Signatures visuelles

- **Ombre franche** (`--pop` : `6px 6px 0` encre) + bordure 2,5 px : cartes, boutons, FAQ, galerie, au survol l'objet « se soulève ».
- **Motif wax** (`images/motif.svg`) en filigrane : héros, pied de page, images d'articles sans photo.
- **Vagues** (`images/vague.svg`, via `mask`) en haut des sections colorées.
- **Bandeau défilant** des produits (décoratif, `aria-hidden`).
- **Formes organiques** : photo du héros et portrait en « galet », feuilles, pastille rouge tournée.
- **Soulignement ondulé** sous chaque titre de section, mot surligné dans le h1.

## Mouvement

| Élément | Animation | Condition |
|---|---|---|
| Blocs `[data-reveal]` | fondu + montée de 16 px, 500 ms, décalage 80 ms (max 8) | JS actif **et** pas de « réduire les animations » |
| Bandeau | défilement continu 28 s | idem |
| Pastille « 100 % naturel » | flottement 4 s | idem |
| Cartes, boutons | soulèvement au survol 200–250 ms | toujours (aucun si « réduire les animations ») |

Sans JavaScript ou avec « réduire les animations », **tout le contenu est visible immédiatement** (test automatisé).

## Utiliser le skill pour la suite

Dans une session Claude Code ouverte sur ce dépôt, le skill est chargé automatiquement. Exemples :

```bash
cd .claude/skills/ui-ux-pro-max
python3 scripts/search.py "hero social-proof" --domain landing
python3 scripts/search.py "form error inline validation" --domain ux
```

Toute nouvelle couleur doit passer par un jeton de `:root`, et tout nouveau bloc animé par `data-reveal`.
