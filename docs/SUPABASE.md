# Supabase – mise en place et exploitation

Le site lit et écrit dans deux tables : `temoignages` (avis clients) et `articles` (blog). La clé « anon » est visible dans le code : **c'est normal**. Ce sont les règles RLS (Row Level Security) qui décident de ce que le public peut faire.

## 1. Activer les règles de sécurité (à faire une fois)

1. Ouvrir le projet Supabase > **SQL Editor** > *New query*.
2. Coller le contenu de [`supabase/schema.sql`](../supabase/schema.sql) et cliquer **Run**. Le script peut être relancé sans risque.
3. **Rendre visibles les avis existants** : le site n'affiche désormais que les avis `approuve = true`. Dans **Table Editor > temoignages**, relisez les avis déjà présents et cochez `approuve` pour ceux à garder (ou exécutez `update public.temoignages set approuve = true where id in (...)`).

> Tant que l'étape 2 n'est pas faite, la section « avis » affiche « Les avis ne sont pas disponibles pour le moment » (la colonne `approuve` n'existe pas encore). Le reste du site fonctionne.

## 2. Ce que le public peut et ne peut pas faire

| Table | Lire | Créer | Modifier / supprimer |
|---|---|---|---|
| `temoignages` | Seulement `approuve = true` | Oui, mais toujours `approuve = false` (nom ≤ 60 car., avis 10–500 car., note 1–5) | Non |
| `articles` | Oui | Non | Non |

Un avis envoyé via le site reste invisible jusqu'à votre validation.

## 3. Modérer les avis

Table Editor > `temoignages` : filtrer `approuve = false`, lire, puis cocher `approuve` pour publier ou supprimer la ligne pour refuser.

## 4. Publier un article

Table Editor > `articles` > *Insert row* :

| Colonne | Contenu |
|---|---|
| `titre` | Titre |
| `contenu` | Texte brut ; une ligne vide = nouveau paragraphe. Le HTML est supprimé à l'affichage (sécurité) |
| `auteur` | Nom affiché |
| `categorie` | Ex. « Recettes », « Conseils » |
| `image_url` | URL **https** d'une image (facultatif) |
| `date_publication` | Date (par défaut : maintenant) |

Chaque article a un lien partageable : `https://dydy45.github.io/Tata-Leo/?article=<id>`.

## 5. Vérifier que la protection fonctionne

Depuis un terminal (remplacer `ANON_KEY` par la clé de `js/config.js`) :

```bash
URL=https://pbyghuwvqagkirkwcpda.supabase.co/rest/v1
KEY=ANON_KEY
# Doit refuser (401/403/42501) : publier un article
curl -s -X POST "$URL/articles" -H "apikey: $KEY" -H "Authorization: Bearer $KEY" -H "Content-Type: application/json" -d '{"titre":"test"}'
# Doit refuser : publier un avis déjà approuvé
curl -s -X POST "$URL/temoignages" -H "apikey: $KEY" -H "Authorization: Bearer $KEY" -H "Content-Type: application/json" -d '{"nom":"x","avis":"avis de test valide","note":5,"approuve":true}'
# Doit répondre [] ou seulement des avis approuvés
curl -s "$URL/temoignages?select=nom,approuve" -H "apikey: $KEY" -H "Authorization: Bearer $KEY"
```

## 6. Limites connues

- Les règles RLS ne limitent pas le **débit** d'envoi : un robot peut remplir la file « en attente ». Le site a un champ piège et une temporisation d'une minute, mais ils ne protègent que contre les robots simples. Si la file est spammée, ajoutez un captcha (Cloudflare Turnstile) ou passez par une Edge Function.
- La clé « anon » étant publique, ne jamais mettre la clé `service_role` dans ce dépôt.
