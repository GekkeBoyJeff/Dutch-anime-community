-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

CREATE TABLE public.blocks (
  id        bigint                   GENERATED ALWAYS AS IDENTITY NOT NULL,
  day_id    bigint                   NOT NULL,
  starts_at timestamp with time zone NOT NULL,
  ends_at   timestamp with time zone NOT NULL
);

CREATE POLICY "Members read the blocks of the cons they see" ON public.blocks
  FOR SELECT
  TO authenticated
  USING ((EXISTS ( SELECT 1
   FROM public.con_edition_days day
  WHERE (day.id = blocks.day_id))));

COMMENT ON TABLE public.blocks IS 'One block of the roster of a con on one day. There is no write grant, so only generate_blocks(), for the event team, writes blocks.';

ALTER TABLE public.blocks
  ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.blocks
  ADD CONSTRAINT blocks_check CHECK (ends_at > starts_at);

ALTER TABLE public.blocks
  ADD CONSTRAINT blocks_day_id_starts_at_key UNIQUE (day_id, starts_at);

ALTER TABLE public.blocks
  ADD CONSTRAINT blocks_pkey PRIMARY KEY (id);

ALTER TABLE public.blocks
  ADD CONSTRAINT blocks_day_id_fkey FOREIGN KEY (day_id) REFERENCES public.con_edition_days(id) ON DELETE CASCADE;

GRANT SELECT ON public.blocks TO authenticated;