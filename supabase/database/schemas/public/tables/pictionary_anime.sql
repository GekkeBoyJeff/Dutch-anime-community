-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

CREATE TABLE public.pictionary_anime (
  mal_id     integer NOT NULL,
  hints_from integer,
  hints      jsonb
);

CREATE POLICY "Who may change Apps adds Pictionary hints" ON public.pictionary_anime
  FOR INSERT
  TO authenticated
  WITH CHECK ((( SELECT private.access_level('apps'::public.dashboard_module) AS access_level) = 'edit'::public.access));

CREATE POLICY "Who may change Apps changes Pictionary hints" ON public.pictionary_anime
  FOR UPDATE
  TO authenticated
  USING ((( SELECT private.access_level('apps'::public.dashboard_module) AS access_level) = 'edit'::public.access))
  WITH CHECK ((( SELECT private.access_level('apps'::public.dashboard_module) AS access_level) = 'edit'::public.access));

CREATE POLICY "Who may open Apps reads the Pictionary hints" ON public.pictionary_anime
  FOR SELECT
  TO authenticated
  USING ((( SELECT private.access_level('apps'::public.dashboard_module) AS access_level) <> 'none'::public.access));

COMMENT ON TABLE public.pictionary_anime IS 'The hints of each anime for Anime Pictionary. Whoever may open Apps reads them and whoever may change Apps adds and changes them; there is no delete grant and hints_from is in neither grant, so no row goes and which anime a sequel shares its hints with stays as it was made. mal_id is in the update grant because the game saves with an upsert, and an upsert through the API sets every column it sends, the key included.';

ALTER TABLE public.pictionary_anime
  ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.pictionary_anime
  ADD CONSTRAINT pictionary_anime_hint_texts_short CHECK (private.are_pictionary_hint_texts_short(hints)) NOT VALID;

ALTER TABLE public.pictionary_anime
  ADD CONSTRAINT pictionary_anime_hints_check CHECK (private.are_pictionary_hints_valid(hints));

ALTER TABLE public.pictionary_anime
  ADD CONSTRAINT pictionary_anime_pkey PRIMARY KEY (mal_id);

ALTER TABLE public.pictionary_anime
  ADD CONSTRAINT pictionary_anime_hints_from_fkey FOREIGN KEY (hints_from) REFERENCES public.pictionary_anime(mal_id);

GRANT INSERT (hints, mal_id), UPDATE (hints, mal_id) ON public.pictionary_anime TO authenticated;

GRANT SELECT ON public.pictionary_anime TO authenticated;