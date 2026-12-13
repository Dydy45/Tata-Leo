-- =====================================================================
-- Tata Léo – règles de sécurité Supabase (RLS)
-- À exécuter UNE FOIS dans Supabase > SQL Editor. Le script est rejouable.
-- Explications : docs/SUPABASE.md
-- =====================================================================

-- ---------- Table des avis clients : public.temoignages ----------
alter table public.temoignages add column if not exists approuve boolean not null default false;
alter table public.temoignages alter column date_creation set default now();

alter table public.temoignages enable row level security;

-- Validation côté serveur (NOT VALID : n'invalide pas les anciennes lignes)
alter table public.temoignages drop constraint if exists temoignages_contenu_valide;
alter table public.temoignages add constraint temoignages_contenu_valide check (
  char_length(btrim(nom))  between 1 and 60
  and char_length(btrim(avis)) between 10 and 500
  and note between 1 and 5
) not valid;

drop policy if exists "avis : lecture des avis approuvés" on public.temoignages;
drop policy if exists "avis : envoi en attente de validation" on public.temoignages;

-- Le public ne voit QUE les avis approuvés
create policy "avis : lecture des avis approuvés"
  on public.temoignages for select to anon, authenticated
  using (approuve = true);

-- Le public peut envoyer un avis, mais toujours « en attente »
create policy "avis : envoi en attente de validation"
  on public.temoignages for insert to anon, authenticated
  with check (approuve = false);

-- Aucune policy UPDATE / DELETE pour le public : impossible de modifier ou supprimer.

-- ---------- Table des articles : public.articles ----------
alter table public.articles enable row level security;

drop policy if exists "articles : lecture publique" on public.articles;
create policy "articles : lecture publique"
  on public.articles for select to anon, authenticated
  using (true);

-- Aucune policy INSERT / UPDATE / DELETE : les articles se publient uniquement
-- depuis le tableau de bord Supabase (Table Editor), jamais depuis le site.

-- ---------- Avis déjà publiés avant la mise en place de la modération ----------
-- Après les avoir relus dans le Table Editor, rendez-les visibles :
--   update public.temoignages set approuve = true where approuve = false and id in (...);
